// A panel may only capture its own WebView2 content. Never read the screen,
// another HWND or the clipboard. Keep pixels in memory until the next opening.
use base64::prelude::*;
use std::{
    collections::HashMap,
    sync::{mpsc, LazyLock, Mutex},
    time::Duration,
};
use tauri::{PhysicalPosition, PhysicalSize, WebviewWindow};
use webview2_com::{
    CapturePreviewCompletedHandler,
    Microsoft::Web::WebView2::Win32::COREWEBVIEW2_CAPTURE_PREVIEW_IMAGE_FORMAT_PNG,
};
use winapi::Win32::{
    System::Com::{IStream, STREAM_SEEK_END, STREAM_SEEK_SET},
    UI::Shell::SHCreateMemStream,
};

#[derive(Clone, Copy)]
struct Saved {
    pos: PhysicalPosition<i32>,
    size: PhysicalSize<u32>,
    id: u64,
}
static SAVED: LazyLock<Mutex<HashMap<String, Saved>>> = LazyLock::new(Default::default);
pub fn active(w: &WebviewWindow) -> bool {
    SAVED.lock().is_ok_and(|s| s.contains_key(w.label()))
}
fn child(w: &WebviewWindow) -> Result<(), ()> {
    if w.label().starts_with("module-") {
        Ok(())
    } else {
        Err(())
    }
}
fn bytes(stream: &IStream) -> Option<String> {
    let mut len = 0u64;
    // The stream was allocated by us in the callback's COM apartment.
    unsafe {
        stream.Seek(0, STREAM_SEEK_END, Some(&mut len)).ok()?;
        if !(100..=8_000_000).contains(&len) {
            return None;
        }
        stream.Seek(0, STREAM_SEEK_SET, None).ok()?;
        let mut data = vec![0u8; len as usize];
        let mut count = 0;
        stream
            .Read(data.as_mut_ptr().cast(), len as u32, Some(&mut count))
            .ok()
            .ok()?;
        if count as u64 != len || !data.starts_with(b"\x89PNG") {
            return None;
        }
        Some(BASE64_STANDARD.encode(data))
    }
}
#[tauri::command]
pub async fn flight_capture(window: WebviewWindow) -> Result<String, ()> {
    child(&window)?;
    if !window.is_visible().unwrap_or(false) {
        return Err(());
    }
    let (tx, rx) = mpsc::sync_channel(1);
    window
        .with_webview(move |wv| unsafe {
            let Some(stream) = SHCreateMemStream(None) else {
                return;
            };
            let Ok(view) = wv.controller().CoreWebView2() else {
                return;
            };
            let copy = stream.clone();
            let handler = CapturePreviewCompletedHandler::create(Box::new(move |status| {
                if status.is_ok() {
                    let _ = tx.send(bytes(&copy));
                }
                Ok(())
            }));
            let _ = view.CapturePreview(
                COREWEBVIEW2_CAPTURE_PREVIEW_IMAGE_FORMAT_PNG,
                &stream,
                &handler,
            );
        })
        .map_err(|_| ())?;
    tauri::async_runtime::spawn_blocking(move || {
        rx.recv_timeout(Duration::from_millis(900))
            .ok()
            .flatten()
            .ok_or(())
    })
    .await
    .map_err(|_| ())?
}
fn restore(w: &WebviewWindow, id: u64, show: bool) -> Result<(), ()> {
    let original = {
        let mut guard = SAVED.lock().map_err(|_| ())?;
        if guard.get(w.label()).is_some_and(|v| v.id != id) {
            return Ok(());
        }
        guard.remove(w.label())
    };
    if !show {
        let _ = w.hide();
    }
    if let Some(old) = original {
        let _ = w.set_position(old.pos);
        let _ = w.set_size(old.size);
        let _ = w.set_ignore_cursor_events(false);
    }
    if show {
        w.show().map_err(|_| ())?;
    }
    Ok(())
}
#[tauri::command]
pub fn flight_finish(window: WebviewWindow, id: u64, show: bool) -> Result<(), ()> {
    child(&window)?;
    restore(&window, id, show)
}
#[tauri::command]
pub async fn flight_begin(
    window: WebviewWindow,
    id: u64,
    anchor: [i32; 2],
) -> Result<[i32; 6], ()> {
    child(&window)?;
    let pos = window.outer_position().map_err(|_| ())?;
    // set_size takes client dimensions, not the invisible Windows resize border.
    let size = window.inner_size().map_err(|_| ())?;
    let content = window.inner_position().map_err(|_| ())?;
    let [ax, ay] = anchor;
    let x = pos.x.min(ax.saturating_sub(28));
    let y = pos.y.min(ay.saturating_sub(28));
    let w = (content.x + size.width as i32)
        .max(ax.saturating_add(28))
        .saturating_sub(x);
    let h = (content.y + size.height as i32)
        .max(ay.saturating_add(28))
        .saturating_sub(y);
    if w > 6000 || h > 4500 || w < 1 || h < 1 || w * h > 11_000_000 {
        return Err(());
    }
    {
        let mut guard = SAVED.lock().map_err(|_| ())?;
        if guard.contains_key(window.label()) {
            return Err(());
        }
        guard.insert(window.label().to_string(), Saved { pos, size, id });
    }
    let safe = window.clone();
    std::thread::spawn(move || {
        std::thread::sleep(Duration::from_secs(3));
        if SAVED
            .lock()
            .is_ok_and(|s| s.get(safe.label()).is_some_and(|v| v.id == id))
        {
            let _ = restore(&safe, id, true);
            let _ = safe.eval("window.dispatchEvent(new Event('milad-recover'))");
        }
    });
    window.set_ignore_cursor_events(true).map_err(|_| ())?;
    window
        .set_position(PhysicalPosition::new(x, y))
        .map_err(|_| ())?;
    window
        .set_size(PhysicalSize::new(w as u32, h as u32))
        .map_err(|_| ())?;
    window.show().map_err(|_| ())?;
    let origin = window.inner_position().map_err(|_| ())?;
    Ok([
        content.x - origin.x,
        content.y - origin.y,
        size.width as i32,
        size.height as i32,
        ax - origin.x,
        ay - origin.y,
    ])
}

pub fn clamp(start: i32, available: u32, position: i32, requested: u32) -> (i32, u32) {
    let size = requested.min(available);
    (
        position.clamp(start, start.saturating_add_unsigned(available - size)),
        size,
    )
}
#[test]
fn restores_within_work_area() {
    for dpi in [1., 1.5, 2.] {
        let (x, width) = clamp(-1920, 1920, 300, (1080. * dpi) as u32);
        assert!(x >= -1920 && x + width as i32 <= 0);
        assert_eq!(clamp(0, 1040, -800, (760. * dpi) as u32).0, 0);
    }
    assert_eq!(clamp(10, 800, 4000, 500), (310, 500));
}

Unicode True
Name "Milad Command"
OutFile "../evidence/Milad-Command-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\Milad Command"
RequestExecutionLevel user
Icon "../src-tauri/icons/icon.ico"
SetCompressor /SOLID lzma
!define Release "../src-tauri/target/x86_64-pc-windows-gnu/release"
!define Registry "Software\Microsoft\Windows\CurrentVersion\Uninstall\MiladCommand"
Page instfiles
UninstPage uninstConfirm
UninstPage instfiles
Section
  SetShellVarContext current
  SetOutPath "$INSTDIR"
  File "${Release}/milad-command.exe"
  File "${Release}/WebView2Loader.dll"
  File "../public/OFL-estedad.txt"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortCut "$SMPROGRAMS\Milad Command.lnk" "$INSTDIR\milad-command.exe"
  CreateShortCut "$DESKTOP\Milad Command.lnk" "$INSTDIR\milad-command.exe"
  WriteRegStr HKCU "${Registry}" "DisplayName" "Milad Command"
  WriteRegStr HKCU "${Registry}" "DisplayVersion" "0.4.0"
  WriteRegStr HKCU "${Registry}" "DisplayIcon" "$INSTDIR\milad-command.exe"
  WriteRegStr HKCU "${Registry}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd
Section "Uninstall"
  SetShellVarContext current
  Delete "$SMPROGRAMS\Milad Command.lnk"
  Delete "$DESKTOP\Milad Command.lnk"
  Delete "$INSTDIR\WebView2Loader.dll"
  Delete "$INSTDIR\milad-command.exe"
  Delete "$INSTDIR\OFL-estedad.txt"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${Registry}"
SectionEnd

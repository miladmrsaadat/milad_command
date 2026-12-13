param([string]$Executable = "$PSScriptRoot\..\Windows\milad-command.exe")
$ErrorActionPreference = 'Stop'
$exe = (Resolve-Path $Executable).Path
$env:WEBVIEW2_USER_DATA_FOLDER = Join-Path $env:TEMP ("milad-qa-web-" + [guid]::NewGuid().ToString())
$proof = Join-Path (Get-Location) 'Windows-Results'
New-Item -Type Directory -Path $proof -Force | Out-Null
$record = ($env:RUNNER_ENVIRONMENT -eq 'github-hosted' -and $env:GITHUB_REPOSITORY -eq 'miladmrsaadat/milad_command' -and $env:GITHUB_ACTIONS -eq 'true')
if ($record) {
  Add-Type -AssemblyName System.Windows.Forms
  Add-Type -AssemblyName System.Drawing
  $bounds=[Windows.Forms.Screen]::PrimaryScreen.Bounds
  $back=[Windows.Forms.Form]::new()
  $back.FormBorderStyle='None'
  $back.BackColor=[Drawing.Color]::FromArgb(10,34,35)
  $back.Bounds=$bounds
  $back.Show()
  [Windows.Forms.Application]::DoEvents()
  $bitmap=[Drawing.Bitmap]::new($bounds.Width,$bounds.Height)
  $graphics=[Drawing.Graphics]::FromImage($bitmap)
}
$process = Start-Process -FilePath $exe -ArgumentList '--verify-windows' -PassThru
$log = Join-Path $env:TEMP ("milad-check-" + $process.Id + ".txt")
$watch=[Diagnostics.Stopwatch]::StartNew()
$frame=0
$stats=@()
$series=@()
$nextSample=0
try {
  while ($watch.Elapsed.TotalSeconds -lt 90) {
    $process.Refresh()
    if ($process.HasExited) { throw 'Unexpected application exit' }
    $state=if(Test-Path $log){Get-Content $log -Raw -ErrorAction SilentlyContinue}else{''}
    if ($state -match 'done|failed') { break }
    if ($record -and $state -match 'scan' -and $frame -lt 260 -and $state -notmatch 'restored') {
      [Windows.Forms.Application]::DoEvents()
      $graphics.CopyFromScreen($bounds.Left,$bounds.Top,0,0,$bounds.Size)
      $bitmap.Save((Join-Path $proof ('frame-{0:D4}.jpg' -f $frame)),[Drawing.Imaging.ImageFormat]::Jpeg)
      $frame++
    }
    if($watch.ElapsedMilliseconds -ge $nextSample){
      $nextSample=$watch.ElapsedMilliseconds+500
      $pool=@(Get-CimInstance Win32_Process -Filter "name='msedgewebview2.exe'")
      $ids=@($process.Id)
      for($depth=0;$depth -lt 4;$depth++){
        $ids+=@($pool | Where-Object { $ids -contains $_.ParentProcessId -and $ids -notcontains $_.ProcessId } | ForEach-Object {$_.ProcessId})
      }
      $children=@($pool | Where-Object { $ids -contains $_.ProcessId })
      $cpu=$process.TotalProcessorTime.TotalMilliseconds
      $rss=$process.WorkingSet64
      foreach($proc in $children) {
        $cpu+=([double]$proc.UserModeTime+[double]$proc.KernelModeTime)/10000
        $rss+=[double]$proc.WorkingSetSize
      }
      $series+=('{0},{1},{2},{3}' -f $watch.ElapsedMilliseconds,$cpu,$rss,$children.Count)
    }
    $stats+=('{0},{1},{2},{3}' -f $watch.ElapsedMilliseconds,$process.TotalProcessorTime.TotalMilliseconds,$process.WorkingSet64,$frame)
    Start-Sleep -Milliseconds 65
  }
  @('elapsed_ms,cpu_ms,sum_rss_bytes,webview_processes')+$series | Set-Content (Join-Path $proof 'processes.csv')
  @('elapsed_ms,cpu_ms,host_rss_bytes,frame')+$stats | Set-Content (Join-Path $proof 'host.csv')
  if (!(Test-Path $log)) { throw 'No UI readiness event. Check WebView2 and the Windows event log.' }
  $observed=Get-Content $log -Raw
  $observed | Set-Content (Join-Path $proof 'checks.txt')
  Write-Output $observed
  foreach ($expected in @('scan [1-9]','panels 1 visible=2','close [1-9]','open [1-9]','reverse 1','restored 1 visible=2','done')) {
   if ($observed -notmatch $expected) {throw "Missing desktop evidence for $expected"}
  }
  $before=[regex]::Match($observed,'panels 1 visible=2 (.+)').Groups[1].Value.Trim()
  $after=[regex]::Match($observed,'restored 1 visible=2 (.+)').Groups[1].Value.Trim()
  if (!$before -or $before -ne $after) {throw "Geometry drift: $before -> $after"}
  if ($observed -match 'fallback|failed') {throw 'Unexpected motion fallback'}
  Write-Output 'PASS native desktop checks and exact restored geometry'
} finally {
  if ($record) {$graphics.Dispose();$bitmap.Dispose();$back.Dispose()}
  if (!$process.HasExited) {Stop-Process -Id $process.Id}
}

param([int]$WidgetId)
$ErrorActionPreference = 'Stop'
if ($env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or $env:GITHUB_REPOSITORY -ne 'miladmrsaadat/milad_command') { throw 'Run only in the isolated Windows test job' }
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
$process = Get-Process -Id $WidgetId
for ($i=0;$i -lt 80;$i++) {
  $process.Refresh()
  if ($process.MainWindowHandle -ne 0) { break }
  Start-Sleep -Milliseconds 200
}
$root=[Windows.Automation.AutomationElement]::FromHandle($process.MainWindowHandle)
function Find-WidgetControl([string]$label,[string]$type) {
  for ($i=0;$i -lt 55;$i++) {
    Start-Sleep -Milliseconds 275
    $elements=$root.FindAll([Windows.Automation.TreeScope]::Descendants,[Windows.Automation.Condition]::TrueCondition)
    foreach($el in $elements) {
      try {
        $control=$el.Current
        if ($control.ControlType.ProgrammaticName -eq "ControlType.$type" -and $control.IsEnabled -and $control.Name -like "$label*") {return $el}
      } catch [Windows.Automation.ElementNotAvailableException] {}
    }
  }
  $elements | Group-Object { $_.Current.ControlType.ProgrammaticName } | Select-Object Name,Count | Out-String | Write-Host
  throw "Missing $type element for $label"
}
function Invoke-WidgetButton([string]$name) {
  $button=Find-WidgetControl $name 'Button'
  $button.GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern).Invoke()
  Write-Host "Invoked $name"
  Start-Sleep -Milliseconds 600
}
function Set-WidgetField([string]$text) {
  $field=Find-WidgetControl '' 'Edit'
  $field.GetCurrentPattern([Windows.Automation.ValuePattern]::Pattern).SetValue($text)
}
Set-WidgetField 'TEST native inbox'
Invoke-WidgetButton 'Review'
Invoke-WidgetButton 'Save locally'
Set-WidgetField $env:MC_TEST_SESSION
Invoke-WidgetButton 'Connect'
Invoke-WidgetButton 'Send to portal inbox'
$null=Find-WidgetControl 'Delivered to inbox' 'Text'
Write-Host 'PASS delivery receipt rendered in WebView2'

# Runs the logic tests and the screen tests in headless Chrome. No installs needed.
# Usage:  powershell -ExecutionPolicy Bypass -File tests\run-tests.ps1
# Screenshot of one screen (phone size):  ... -Shot billing -Out shot.png   (home cart billing dues stock sales history profile form collect more)
param([string]$Shot = '', [string]$Out = "$PSScriptRoot\shot.png", [int]$W = 360, [int]$H = 760)
$chrome = @("C:\Program Files\Google\Chrome\Application\chrome.exe","C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
function Run($page, $extra) {
  $prof = Join-Path $env:TEMP ("invtest_" + [guid]::NewGuid()); $o = Join-Path $env:TEMP ("dom_" + [guid]::NewGuid() + ".txt")
  $url = "file:///" + ((Resolve-Path $page).Path -replace '\\','/') + $extra.Query
  $a = @('--headless=new','--disable-gpu','--allow-file-access-from-files',"--user-data-dir=$prof",'--virtual-time-budget=8000') + $extra.Args + @($url)
  Start-Process -FilePath $chrome -ArgumentList $a -RedirectStandardOutput $o -RedirectStandardError "$o.err" -Wait -NoNewWindow
  $r = if (Test-Path $o) { [IO.File]::ReadAllText($o) } else { '' }
  Remove-Item $prof,$o,"$o.err" -Recurse -Force -ErrorAction SilentlyContinue
  $r
}
if ($Shot) {
  # the page is shown in a frame of the phone width, because desktop Chrome will not make a window narrower than ~500px
  Run "$PSScriptRoot\frame.html" @{ Query = "?shot=$Shot&w=$W"; Args = @("--screenshot=$Out","--window-size=$($W+20),$H") } | Out-Null
  "saved $Out"; return
}
foreach ($pg in 'core-tests.html','ui-tests.html') {
  $dom = Run "$PSScriptRoot\$pg" @{ Query = ''; Args = @('--dump-dom') }
  "== $pg"
  if ($dom -match '(?s)<pre id="out"[^>]*>(.*?)</pre>') { [System.Net.WebUtility]::HtmlDecode($Matches[1]) } else { 'no result found' }
}

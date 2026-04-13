$b64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEgwJ/lWkdpwAAAABJRU5ErkJggg=="
$bytes = [Convert]::FromBase64String($b64)
$dir = Join-Path $PSScriptRoot "..\miniprogram\images\tab"
New-Item -ItemType Directory -Force -Path $dir | Out-Null
foreach ($name in @("gallery", "beasts", "shop")) {
  [IO.File]::WriteAllBytes((Join-Path $dir "$name.png"), $bytes)
  [IO.File]::WriteAllBytes((Join-Path $dir "$name-active.png"), $bytes)
}

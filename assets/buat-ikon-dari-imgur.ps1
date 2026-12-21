Add-Type -AssemblyName System.Drawing
$url = 'https://i.imgur.com/U59PW2N.jpeg'
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$tmp = Join-Path $dir 'logo-sumber.jpg'
Invoke-WebRequest -Uri $url -OutFile $tmp -UseBasicParsing
$src = [System.Drawing.Image]::FromFile($tmp)
foreach ($size in 192, 512) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.Clear([System.Drawing.Color]::FromArgb(11, 18, 32))
  $pad = [int]($size * 0.06)
  $g.DrawImage($src, $pad, $pad, $size - 2 * $pad, $size - 2 * $pad)
  $path = Join-Path $dir "icon-$size.png"
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose()
  $bmp.Dispose()
  Write-Output "Wrote $path"
}
$src.Dispose()
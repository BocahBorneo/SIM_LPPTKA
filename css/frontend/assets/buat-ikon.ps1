Add-Type -AssemblyName System.Drawing
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
foreach ($size in 192, 512) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.Clear([System.Drawing.Color]::FromArgb(11, 18, 32))
  $w = [Math]::Max(2, [int]($size * 0.02))
  $pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(212, 160, 23)), $w
  $g.DrawEllipse($pen, [int]($size * 0.22), [int]($size * 0.18), [int]($size * 0.56), [int]($size * 0.56))
  $font = New-Object System.Drawing.Font 'Segoe UI', ([single]($size * 0.09)), [System.Drawing.FontStyle]::Bold
  $brush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(212, 160, 23))
  $sf = New-Object System.Drawing.StringFormat
  $sf.Alignment = [System.Drawing.StringAlignment]::Center
  $sf.LineAlignment = [System.Drawing.StringAlignment]::Center
  $g.DrawString('LPPTKA', $font, $brush, [int]($size / 2), [int]($size * 0.78), $sf)
  $path = Join-Path $dir "icon-$size.png"
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose()
  $bmp.Dispose()
  Write-Output "Wrote $path"
}
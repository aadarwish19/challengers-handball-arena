param(
  [string]$OutPath = "c:\xampp\htdocs\challengers\challengers_desktop\Challengers.ico"
)

Add-Type -AssemblyName System.Drawing

$size = 64
$bmp = New-Object System.Drawing.Bitmap($size, $size)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias

# Dark background rounded square
$g.Clear([System.Drawing.Color]::FromArgb(255, 10, 10, 10))
$bgBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 23, 23, 23))
$goldPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 212, 175, 55), 3)
$g.FillRectangle($bgBrush, 4, 4, $size - 8, $size - 8)
$g.DrawRectangle($goldPen, 4, 4, $size - 8, $size - 8)

# 5-point Gold Star
$pts = New-Object System.Drawing.PointF[] 10
$cx = $size / 2.0
$cy = $size / 2.0
$outerR = 20.0
$innerR = 8.5
for ($i = 0; $i -lt 10; $i++) {
  $angle = (-90.0 + ($i * 36.0)) * [Math]::PI / 180.0
  $r = if ($i % 2 -eq 0) { $outerR } else { $innerR }
  $pts[$i] = New-Object System.Drawing.PointF(
    [float]($cx + $r * [Math]::Cos($angle)),
    [float]($cy + $r * [Math]::Sin($angle))
  )
}
$starPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 250, 204, 21), 3)
$starBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(80, 234, 179, 8))
$g.FillPolygon($starBrush, $pts)
$g.DrawPolygon($starPen, $pts)

$g.Dispose()

# Save proper 64x64 PNG-encoded ICO
$msPng = New-Object System.IO.MemoryStream
$bmp.Save($msPng, [System.Drawing.Imaging.ImageFormat]::Png)
$pngBytes = $msPng.ToArray()
$msPng.Dispose()
$bmp.Dispose()

$fs = [System.IO.File]::OpenWrite($OutPath)
$bw = New-Object System.IO.BinaryWriter($fs)
# ICONDIR
$bw.Write([UInt16]0)     # reserved
$bw.Write([UInt16]1)     # type = icon
$bw.Write([UInt16]1)     # count = 1
# ICONDIRENTRY
$bw.Write([Byte]$size)   # width
$bw.Write([Byte]$size)   # height
$bw.Write([Byte]0)       # color count
$bw.Write([Byte]0)       # reserved
$bw.Write([UInt16]1)     # planes
$bw.Write([UInt16]32)    # bpp
$bw.Write([UInt32]$pngBytes.Length)
$bw.Write([UInt32]22)    # offset = 6 + 16
$bw.Write($pngBytes)
$bw.Dispose()
$fs.Dispose()
Write-Output "Created icon: $OutPath ($($pngBytes.Length) bytes PNG)"

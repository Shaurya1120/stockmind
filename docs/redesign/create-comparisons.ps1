Add-Type -AssemblyName System.Drawing
$root = Join-Path $PSScriptRoot 'screenshots'
$pages = @('landing','overview','products','warehouses','orders','transfers','customers','suppliers','procurement','forecast','copilot','recommendations','automation','movements','users','audit')
$font = [System.Drawing.Font]::new('Arial', 14)
$ink = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(28,48,58))
foreach ($page in $pages) {
    $before = [System.Drawing.Image]::FromFile((Join-Path $root "before-$page.png"))
    $after = [System.Drawing.Image]::FromFile((Join-Path $root "after-$page.png"))
    $width = 720
    $height = [Math]::Max([int]($before.Height * $width / $before.Width), [int]($after.Height * $width / $after.Width))
    $canvas = [System.Drawing.Bitmap]::new($width * 2, $height + 32)
    $graphics = [System.Drawing.Graphics]::FromImage($canvas)
    $graphics.Clear([System.Drawing.Color]::White)
    $graphics.DrawString("Before · $page", $font, $ink, 8, 5)
    $graphics.DrawString("After · $page", $font, $ink, ($width + 8), 5)
    $graphics.DrawImage($before, 0, 32, $width, [int]($before.Height * $width / $before.Width))
    $graphics.DrawImage($after, $width, 32, $width, [int]($after.Height * $width / $after.Width))
    $canvas.Save((Join-Path $PSScriptRoot "comparison-$page.png"), [System.Drawing.Imaging.ImageFormat]::Png)
    $graphics.Dispose(); $canvas.Dispose(); $before.Dispose(); $after.Dispose()
}
$sheet = [System.Drawing.Bitmap]::new(1600, 1288)
$graphics = [System.Drawing.Graphics]::FromImage($sheet)
$graphics.Clear([System.Drawing.Color]::White)
for ($i = 0; $i -lt $pages.Count; $i++) {
    $page = $pages[$i]
    $image = [System.Drawing.Image]::FromFile((Join-Path $root "after-$page.png"))
    $x = ($i % 4) * 400
    $y = [Math]::Floor($i / 4) * 322
    $graphics.DrawString($page, $font, $ink, ($x + 5), ($y + 3))
    $source = [System.Drawing.Rectangle]::new(0, 0, $image.Width, [Math]::Min(1000, $image.Height))
    $destination = [System.Drawing.Rectangle]::new($x, ($y + 24), 400, 278)
    $graphics.DrawImage($image, $destination, $source, [System.Drawing.GraphicsUnit]::Pixel)
    $image.Dispose()
}
$sheet.Save((Join-Path $PSScriptRoot 'page-overview.png'), [System.Drawing.Imaging.ImageFormat]::Png)
$graphics.Dispose(); $sheet.Dispose(); $font.Dispose(); $ink.Dispose()

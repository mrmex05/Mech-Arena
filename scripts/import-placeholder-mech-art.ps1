param(
  [string]$SourceRoot = "D:\GarageGamingLive\mech art",
  [string]$DestinationRoot = (Join-Path $PSScriptRoot "..\assets\mechs")
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing.Common

$classes = [ordered]@{
  "Light Skirmisher" = "light"
  "Medium Generalist" = "medium"
  "Heavy Fire Support" = "heavy"
  "Assault Brawler" = "assault"
}
$directions = [ordered]@{
  "north" = "n"
  "north-east" = "ne"
  "east" = "e"
  "south-east" = "se"
  "south" = "s"
  "south-west" = "sw"
  "west" = "w"
  "north-west" = "nw"
}

# Keep every direction at one scale. Recenter only the alpha footprint and place
# its lowest opaque pixel immediately above a common contact line for billboards.
$sourceCanvas = 256
$contentCanvas = 88
$outputCanvas = 96
$baselineY = 91
$scale = $contentCanvas / $sourceCanvas

foreach ($class in $classes.GetEnumerator()) {
  $sourceDirectory = Join-Path $SourceRoot "$($class.Key)\Idle\rotations"
  $destinationDirectory = Join-Path $DestinationRoot $class.Value
  New-Item -ItemType Directory -Force -Path $destinationDirectory | Out-Null

  foreach ($direction in $directions.GetEnumerator()) {
    $sourcePath = Join-Path $sourceDirectory "$($direction.Key).png"
    if (-not (Test-Path -LiteralPath $sourcePath -PathType Leaf)) {
      Write-Warning "Skipping missing direction: $sourcePath"
      continue
    }

    $source = [System.Drawing.Bitmap]::new($sourcePath)
    try {
      if ($source.Width -ne $sourceCanvas -or $source.Height -ne $sourceCanvas) {
        throw "$sourcePath must be ${sourceCanvas}x${sourceCanvas}; got $($source.Width)x$($source.Height)"
      }

      $minX = $source.Width
      $maxX = -1
      $maxY = -1
      for ($y = 0; $y -lt $source.Height; $y++) {
        for ($x = 0; $x -lt $source.Width; $x++) {
          if ($source.GetPixel($x, $y).A -gt 0) {
            if ($x -lt $minX) { $minX = $x }
            if ($x -gt $maxX) { $maxX = $x }
            if ($y -gt $maxY) { $maxY = $y }
          }
        }
      }
      if ($maxX -lt 0) { throw "$sourcePath contains no visible pixels" }

      $alphaCenterX = ($minX + $maxX) / 2
      $destinationX = ($outputCanvas / 2) - ($alphaCenterX * $scale)
      $destinationY = $baselineY - ($maxY * $scale)
      $output = [System.Drawing.Bitmap]::new(
        $outputCanvas,
        $outputCanvas,
        [System.Drawing.Imaging.PixelFormat]::Format32bppArgb
      )
      try {
        $graphics = [System.Drawing.Graphics]::FromImage($output)
        try {
          $graphics.Clear([System.Drawing.Color]::Transparent)
          $graphics.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceCopy
          $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
          $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
          $destination = [System.Drawing.RectangleF]::new($destinationX, $destinationY, $contentCanvas, $contentCanvas)
          $sourceRectangle = [System.Drawing.RectangleF]::new(0, 0, $sourceCanvas, $sourceCanvas)
          $graphics.DrawImage($source, $destination, $sourceRectangle, [System.Drawing.GraphicsUnit]::Pixel)
        } finally {
          $graphics.Dispose()
        }
        $destinationPath = Join-Path $destinationDirectory "$($direction.Value).png"
        $output.Save($destinationPath, [System.Drawing.Imaging.ImageFormat]::Png)
        Write-Output "$($class.Value)/$($direction.Value).png"
      } finally {
        $output.Dispose()
      }
    } finally {
      $source.Dispose()
    }
  }
}

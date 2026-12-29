# Run from the game repository after the matching production build.
$ErrorActionPreference = 'Stop'
$root = 'https://what-looms-below.github.io/what-looms-below/'
$local = Get-Content -Raw -LiteralPath 'dist/index.html'
$paths = foreach ($pattern in 'src="(\./assets/game-[\w-]+\.js)"', 'href="(\./assets/style-[\w-]+\.css)"') {
    $match = [regex]::Match($local, $pattern)
    if (!$match.Success) { throw "Missing expected bundle in dist/index.html ($pattern)" }
    $match.Groups[1].Value
}

function Get-PagesAsset([string]$Path, [string]$MediaType) {
    $url = [uri]::new([uri]$root, $Path)
    $response = Invoke-WebRequest -Uri "${url}?v=$([DateTime]::UtcNow.Ticks)" -UseBasicParsing -TimeoutSec 30
    if ($response.StatusCode -ne 200 -or !$response.RawContentLength -or $response.Headers['Content-Type'] -notmatch $MediaType) {
        throw "Unexpected or empty response from $url"
    }
    Write-Host "Verified $url"
    return $response
}

for ($attempt = 1; $attempt -le 5; $attempt++) {
    $page = Get-PagesAsset './' 'text/html'
    $missing = @($paths | Where-Object { !$page.Content.Contains($_) })
    if (!$missing.Count) { break }
    if ($attempt -eq 5) { throw "Live page missing $missing" }
    Start-Sleep -Seconds 10
}
$null = Get-PagesAsset $paths[0] 'javascript'
$null = Get-PagesAsset $paths[1] 'text/css'
$null = Get-PagesAsset 'sprite-credits.txt' 'text/plain'
$null = Get-PagesAsset 'lpc-generator/spritesheets/body/bodies/teen/walk.png' 'image/png'

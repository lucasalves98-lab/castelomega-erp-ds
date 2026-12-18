# CastelOmega DS v2 · Kitchen Sink · lanzador portable para Windows
# Sirve la carpeta dist/ en http://localhost:<puerto>/ con HttpListener
# (incluido en Windows) y abre el navegador por defecto. Sin instalaciones.
# Para detenerlo: cierra esta ventana o pulsa Ctrl+C.

$ErrorActionPreference = 'Stop'
$root = Join-Path $PSScriptRoot 'dist'

if (-not (Test-Path (Join-Path $root 'index.html'))) {
  Write-Host "No encuentro dist\index.html junto a este script." -ForegroundColor Red
  Write-Host "Descomprime el ZIP completo y vuelve a abrir abrir-preview.bat."
  exit 1
}

$mime = @{
  '.html'  = 'text/html; charset=utf-8'
  '.js'    = 'text/javascript; charset=utf-8'
  '.mjs'   = 'text/javascript; charset=utf-8'
  '.css'   = 'text/css; charset=utf-8'
  '.json'  = 'application/json; charset=utf-8'
  '.svg'   = 'image/svg+xml'
  '.png'   = 'image/png'
  '.ico'   = 'image/x-icon'
  '.woff'  = 'font/woff'
  '.woff2' = 'font/woff2'
  '.txt'   = 'text/plain; charset=utf-8'
}

# Primer puerto libre a partir de 8173.
$listener = $null
foreach ($port in 8173..8199) {
  $candidate = New-Object System.Net.HttpListener
  $candidate.Prefixes.Add("http://localhost:$port/")
  try {
    $candidate.Start()
    $listener = $candidate
    break
  } catch {
    $candidate.Close()
  }
}
if ($null -eq $listener) {
  Write-Host "No hay ningún puerto libre entre 8173 y 8199." -ForegroundColor Red
  exit 1
}

$url = "http://localhost:$port/"
Write-Host ""
Write-Host "  CastelOmega DS v2 · Kitchen Sink" -ForegroundColor White
Write-Host "  Sirviendo en $url"
Write-Host "  Cierra esta ventana o pulsa Ctrl+C para detenerlo."
Write-Host ""
# Si no hay navegador por defecto asociado, se sigue sirviendo igual.
try { Start-Process $url } catch { Write-Host "  Abre $url en tu navegador." -ForegroundColor Yellow }

$rootFull = [System.IO.Path]::GetFullPath($root)
try {
  while ($listener.IsListening) {
    $pending = $listener.GetContextAsync()
    # Espera en tramos cortos para que Ctrl+C pueda interrumpir.
    while (-not $pending.AsyncWaitHandle.WaitOne(250)) { }
    $ctx = $pending.GetAwaiter().GetResult()
    $res = $ctx.Response
    try {
      $rel = [System.Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/')
      if ([string]::IsNullOrEmpty($rel)) { $rel = 'index.html' }
      $file = [System.IO.Path]::GetFullPath((Join-Path $rootFull $rel))
      # Nada fuera de dist/ (evita rutas con ..).
      if (-not $file.StartsWith($rootFull, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path $file -PathType Leaf)) {
        $res.StatusCode = 404
        $bytes = [System.Text.Encoding]::UTF8.GetBytes('404 · no encontrado')
      } else {
        $ext = [System.IO.Path]::GetExtension($file).ToLowerInvariant()
        $res.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { 'application/octet-stream' }
        $res.Headers.Add('Cache-Control', 'no-cache')
        $bytes = [System.IO.File]::ReadAllBytes($file)
      }
      $res.ContentLength64 = $bytes.Length
      $res.OutputStream.Write($bytes, 0, $bytes.Length)
    } catch {
      $res.StatusCode = 500
    } finally {
      $res.OutputStream.Close()
    }
  }
} finally {
  $listener.Stop()
  $listener.Close()
}

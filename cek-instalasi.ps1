# Jalankan dari DALAM folder proyek Remotion
$ErrorActionPreference = "Continue"
$script:gagal = 0

function Cek($nama, [scriptblock]$perintah) {
    $global:LASTEXITCODE = 0
    try {
        $hasil = & $perintah 2>&1
        $ok = $? -and ($LASTEXITCODE -eq 0)
    } catch {
        $hasil = $_
        $ok = $false
    }
    if ($ok) {
        Write-Host "[OK]    $nama" -ForegroundColor Green
    } else {
        Write-Host "[GAGAL] $nama" -ForegroundColor Red
        $hasil | Select-Object -Last 5 | ForEach-Object { Write-Host "        $_" }
        $script:gagal++
    }
}

$py = if (Get-Command py -ErrorAction SilentlyContinue) { "py" } else { "python" }

Cek "Node.js versi 22 ke atas" {
    $v = node --version
    Write-Output $v
    if ([int]($v.TrimStart('v').Split('.')[0]) -lt 22) { throw "Versi Node terlalu lama: $v" }
}
Cek "npm" { npm.cmd --version }
Cek "Git" { git --version }
Cek "Python" { & $py --version }
Cek "edge-tts terpasang" { & $py -m pip show edge-tts }

Cek "Suara Indonesia (butuh internet)" {
    $mp3 = Join-Path $env:TEMP "tes-suara.mp3"
    if (Test-Path $mp3) { Remove-Item $mp3 }
    & $py -m edge_tts --voice id-ID-ArdiNeural --text "Halo, instalasi berhasil." --write-media $mp3
    if (-not (Test-Path $mp3) -or (Get-Item $mp3).Length -eq 0) { throw "File suara tidak terbentuk" }
}

if (Test-Path "node_modules\remotion") {
    Cek "Remotion bisa membaca proyek" { npx.cmd --no-install remotion compositions }
    Cek "FFmpeg bawaan Remotion" { npx.cmd --no-install remotion ffmpeg -version }
    Cek "sharp (untuk Webtoon)" { node -e "require('sharp')" }
    Cek "Skill Remotion" {
        $skill = Get-ChildItem ".agents", ".agent", ".claude" -Recurse -Filter SKILL.md -ErrorAction SilentlyContinue |
            Where-Object { $_.FullName -match "remotion" }
        if (-not $skill) { throw "Belum ada. Jalankan: npx remotion skills add" }
    }
} else {
    Write-Host "[GAGAL] Remotion tidak ada di folder ini. Masuk dulu ke folder proyek (cd nama-proyek)." -ForegroundColor Red
    $script:gagal++
}

Write-Host ""
if ($script:gagal -eq 0) { Write-Host "Semua sudah terpasang." -ForegroundColor Green }
else { Write-Host "$($script:gagal) pemeriksaan gagal. Salin hasil di atas ke chat." -ForegroundColor Yellow }

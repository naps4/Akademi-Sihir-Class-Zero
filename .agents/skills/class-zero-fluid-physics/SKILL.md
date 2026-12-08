---
name: class-zero-fluid-physics
description: Aturan fisika animasi 2D bergaya Alan Becker (Squash & Stretch, Overlapping Action, Spring Physics, dan Bezier Limb Curves) untuk menghilangkan gerakan kaku pada StickmanRig.
---

# Standar Keluwesan Gerak Stickman (Anti-Robotik)

1. **Wajib Menggunakan `spring()` & Custom Bezier Easing:**
   - **DILARANG** menggunakan `interpolate()` linier untuk menggerakkan sendi tangan, kaki, dan torso.
   - Gunakan `spring({ frame, fps, config: { damping: 12, stiffness: 180, mass: 0.8 } })` dari `remotion` untuk setiap pukulan, lompatan, dan pergantian pose agar ada efek _overshoot_ (kelebihan ayunan) dan _settle_ (pantulan balik alami).

2. **Tulang Belakang & Anggota Gerak Melengkung (Cubic Bezier):**
   - **DILARANG** menggambar torso, lengan, dan kaki sebagai garis lurus kaku (`<line>`).
   - Gambar tulang belakang (`spine`), lengan, dan kaki menggunakan SVG `<path d="M ... Q ...">` (_Quadratic/Cubic Bezier Curve_) yang melengkung mengikuti arah momentum kecepatan (_drag_ & _arc_).

3. **Squash & Stretch Otomatis Berdasarkan Kecepatan:**
   - Hitung kecepatan perpindahan (`velocity = pos[frame] - pos[frame - 1]`).
   - Saat _anticipation_ (3–4 frame sebelum _dash_ atau melompat): tekan skala vertikal torso menjadi `scaleY(0.82)` dan lebarkan `scaleX(1.15)`.
   - Saat melesat (_high velocity dash_): regangkan arah gerak menjadi `1.25x` dan pipihkan sumbu tegak lurusnya menjadi `0.85x`.

4. **Overlapping Action & Secondary Motion (Delay Berantai):**
   - Terapkan jeda frame (_frame offset_) antar sendi dalam satu gerakan:
     - Pinggul/Torso bergerak di `frame`
     - Bahu & Kepala menyusul di `frame - 2`
     - Siku & Lutut menyusul di `frame - 4`
     - Pergelangan Tangan, Ujung Tongkat, & Syal Emas menyusul di `frame - 6`
   - Efek berantai ini otomatis menciptakan lengkungan pukulan (_arc_) dan kibaran kain yang luwes.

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

---

# Standar Motion Craft (Diserap dari `animation-principles`)

5. **Tiga Lapisan Gerak (Primary, Secondary, Ambient):**
   - Gerakan yang meyakinkan selalu menjalankan 3 lapisan bersamaan:
     - **Primary (Hero Move):** Aksi utama yang dikejar mata (ayunan tongkat, dash, tangkisan).
     - **Secondary (Support):** Reaksi pendukung dengan jeda 2–4 frame (pergeseran bayangan lantai, guncangan rambut/syal/jubah, partikel pecahan).
     - **Ambient (Texture):** Kehidupan latar halus yang konsisten tanpa mencuri fokus (siklus napas dada/lutut, kibaran pelan bendera akademi).

6. **Katalog Kurva Cubic-Bezier & Spring Presets (`Easing.bezier` / `spring()`):**
   - Hindari kurva `linear` kecuali untuk putaran konstan (seperti `MagicCircle` berputar). Terapkan kurva sesuai intensi:
     - **Enter / Snap Masuk (Snappy):** `Easing.bezier(0.22, 1, 0.36, 1)` (*easeOutQuint*) atau `Easing.bezier(0.16, 1, 0.3, 1)` (*easeOutExpo*) — cepat di awal, mengerem halus saat mendarat.
     - **Exit / Tarik Cepat:** `Easing.bezier(0.7, 0, 0.84, 0)` (*easeInExpo*).
     - **Move / Reposisi Kamera:** `Easing.bezier(0.65, 0, 0.35, 1)` (*easeInOutCubic*).
     - **Heavy Weight / Overshoot:** `Easing.bezier(0.34, 1.56, 0.64, 1)` (*easeOutBack*) atau `spring({ stiffness: 280..320, damping: 14..28, mass: 0.7..1 })`.

7. **Aturan Staging, Arcs & 1/3 Rule:**
   - **Arcs:** Gerakan tangan, tongkat, atau kaki dilarang lurus mekanis; lintasan harus melengkung halus lewat kurva Bezier atau interpolasi sendi IK bertahap.
   - **The 1/3 Rule (Simultaneity & Distance):** Saat ada 3+ elemen di layar (misalnya Raka, Nadia, Leon, Cut-In), maksimal 1/3 elemen bergerak eksplosif pada satu waktu; sisanya menahan pose (*hold*) atau bergerak ambient agar titik fokus mata pembaca tetap jelas.
   - **Distance-to-Duration Scaling:** Jaga kecepatan persepsi tetap konsisten dengan `duration ≈ base_ms * sqrt(distance_px / base_distance_px)`.
   - **Follow-Through & Solid Drawing:** Pertahankan konsistensi perspektif, kontak sepatu di lantai (`groundY`), dan pendaratan bayangan yang bergeser searah gerak tokoh.

---
name: class-zero-alan-becker-cinema
description: Standar animasi pertarungan gaya Alan Becker, atmosfer latar Akademi Sihir Astra, serta aturan Hybrid Cut-In untuk proyek Akademi Sihir Class Zero.
---

# Standar Visual & Koreografi Pertarungan (Alan Becker + Anime Cut-In)

## 1. Aturan Latar Belakang (`MagicAcademyStage`)

- **DILARANG** membuat latar belakang vektor datar atau terlalu ramai dengan ornamen yang menabrak garis karakter.
- Selalu gunakan komposisi **3-Layer Parallax Depth**:
  1. _Far Background_: Langit senja/malam gelap (`#0B0E17` ke `#242E49`), siluet menara Gotik dengan `blur(3px)`, dan cincin rune raksasa berputar lambat.
  2. _Midground_: Pilar marmer beraksen emas dan jendela tinggi melengkung dengan sorotan cahaya diagonal (_volumetric god-rays_) yang cukup terang di belakang karakter agar siluet stickman hitam Raka selalu kontras dan terbaca jelas.
  3. _Foreground Floor_: Lantai marmer gelap reflektif lengkap dengan pantulan bayangan karakter terbalik (`scaleY(-1)`, `opacity: 0.15`, `blur(2px)`).

## 2. Desain Karakter & Gerakan Stickman (`StickmanRig`)

- **DILARANG** menempelkan potongan `.jpg` mentah berlatar putih (*paper cutout*). Gunakan sprite PNG transparan bersih per segmen tulang di `public/stickman/parts/<karakter>/` (lihat Seksi 5) atau siluet hitam-putih penuh khusus untuk *Impact Frame*:
  - **Raka**: Seragam hitam lis emas lencana `0`, perban putih lengan & kepalan, syal emas berkibar dinamis, **tanpa aura sihir**, hanya percikan angin kinetik putih.
  - **Leon**: Tunik aristokrat lencana `1` dengan jubah bahu pendek, *outline*/petir biru elektrik (`#00D4FF`), dan tongkat kristal biru.
  - **Nadia**: Blazer lencana `42`, rok lipit, kacamata tipis, dan aksen cahaya analisis hijau-toska lembut.

## 3. Koreografi Pertarungan & Efek Aksi (Alan Becker Style)

- **Dash & Kecepatan**: Setiap gerakan _dash_ wajib menyertakan 4–5 bayangan siluet tertinggal (_afterimage trail_), cincin angin putih (_sonic boom ring_) di titik tolakan, dan _smear frame_ (sapuan sabit putih/hitam) saat pukulan atau ayunan terjadi.
- **Sihir Geometris**: Sihir Leon harus merakit rune geometris bercahaya dalam 4–6 frame sebelum menembakkan proyektil berinti putih dengan _glow_ neon biru.
- **Impact & Klimaks**: Saat serangan besar mendarat, terapkan _Hit-Stop_ (bekukan gerakan 3–4 frame), _Impact Frame_ hitam-putih kontras tinggi selama 2 frame, pecahan partikel cahaya, dan _damped camera shake_.

## 4. Aturan Hybrid Cut-In (`public/karakter/*.jpg`)

- Aset ilustrasi karakter manhwa/3D di `public/karakter/` **HANYA** digunakan sebagai _flash cut-in_ dramatis (muncul 0.8–1.5 detik dengan bingkai diagonal tajam, kilatan cahaya, dan _zoom-in_ lambat) saat momen dialog penting, ekspresi kaget/marah, atau tepat sebelum jurus klimaks dilepaskan.
- Gunakan `mix-blend-mode: multiply` agar latar putihnya menyatu otomatis dengan komposisi.

## 5. Aturan Puppet Rigging dari Aset `public/stickman/` & IK Pole Lock

- **Gunakan Potongan Aset Asli (Bukan Gambar Vektor Rambut Manual):**
  - Ekstrak kepala, rambut, torso ber-lencana, perban tangan, dan sepatu dari `public/stickman/` menjadi sprite PNG transparan di `public/stickman/parts/<karakter>/` dengan `transformOrigin` tepat di titik sendi (leher, bahu, siku, pinggul, lutut, pergelangan kaki).
- **Kunci Arah Tekukan Sendi (IK Bend Direction Lock):**
  - Lutut wajib selalu menekuk ke **depan** sesuai arah hadap karakter (`facing`), dan siku wajib selalu menekuk ke **belakang/bawah** secara alami (dilarang membalik tanda `bendDir` di tengah animasi).
  - Batasi panjang regangan tulang maksimum 98% dari `L1 + L2` agar sendi tidak pernah mengunci lurus kaku (_hyperextension snap_) atau bergetar.
- **Sinkronisasi Pose & Aksi:**
  - _Casting (Leon)_: Satu tangan memegang/mengarahkan tongkat tepat ke pusat lingkaran sihir (`MagicCircle`), tangan lainnya menjaga keseimbangan di belakang, badan condong ke depan 12°, kaki terkunci kokoh di lantai marmer.
  - _Evade/Dash (Raka)_: Saat menghindar tembakan, lakukan _sidestep / low-duck dash_ di bawah lintasan peluru—tubuh merendah (_crouch_), lutut depan menekuk tajam, kepala menunduk menghindari jalur peluru, kedua lengan berbalut perban dalam posisi _guard_ melindungi wajah, diikuti _afterimage trail_ bersih.

## 6. Aturan Wide Camera Framing (`AlanBeckerSandbox`)

- **Wide Action Framing Default (`0.62` – `0.72`):** Mulai adegan duel pada skala *Wide Shot* (`0.65`) agar tubuh kedua karakter tampil utuh dari ujung rambut hingga pantulan sepatu di lantai marmer `MagicAcademyStage`, serta memberi ruang gerak manuver *dash* dan proyektil sihir.
- **Kunci Horizon Lantai:** Jadikan garis lantai (`floorY`) sebagai titik jangkar vertikal transformasi zoom kamera sehingga kaki petarung tidak pernah melayang dan selalu bersentuhan presisi dengan refleksinya di setiap tingkat zoom.
- **Climax Zoom-In (`1.05`):** Lakukan *pan* halus mengikuti Raka saat menghindar (`0.65 -> 0.72`), lalu dorong *zoom in* ke skala `1.05` tepat pada momen klimaks benturan tangan Raka menahan peluru sihir Leon.

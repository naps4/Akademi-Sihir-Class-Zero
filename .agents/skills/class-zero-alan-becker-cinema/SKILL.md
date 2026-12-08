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

- **JANGAN** menempelkan potongan gambar `.jpg`/`.png` ke tubuh stickman yang sedang berlari, melompat, atau bertarung (menghindari efek _paper cutout_ yang kaku).
- Gambar tubuh stickman secara prosedural menggunakan kurva halus (_smooth rounded joints_, proporsi atletis ramping) dengan aksesori vektor berfisika:
  - **Raka**: Tubuh hitam solid (`#111111`), syal/ikat pinggang emas berkibar dinamis, **tanpa aura sihir**, hanya percikan angin kinetik putih.
  - **Leon**: Tubuh gelap dengan _outline_ dan percikan petir biru elektrik (`#00D4FF`), jubah bahu pendek, dan tongkat kristal biru.
  - **Nadia**: Proporsi lebih ramping, garis kacamata tipis, dan aksen cahaya analisis hijau-toska lembut.

## 3. Koreografi Pertarungan & Efek Aksi (Alan Becker Style)

- **Dash & Kecepatan**: Setiap gerakan _dash_ wajib menyertakan 4–5 bayangan siluet tertinggal (_afterimage trail_), cincin angin putih (_sonic boom ring_) di titik tolakan, dan _smear frame_ (sapuan sabit putih/hitam) saat pukulan atau ayunan terjadi.
- **Sihir Geometris**: Sihir Leon harus merakit rune geometris bercahaya dalam 4–6 frame sebelum menembakkan proyektil berinti putih dengan _glow_ neon biru.
- **Impact & Klimaks**: Saat serangan besar mendarat, terapkan _Hit-Stop_ (bekukan gerakan 3–4 frame), _Impact Frame_ hitam-putih kontras tinggi selama 2 frame, pecahan partikel cahaya, dan _damped camera shake_.

## 4. Aturan Hybrid Cut-In (`public/karakter/*.jpg`)

- Aset ilustrasi karakter manhwa/3D di `public/karakter/` **HANYA** digunakan sebagai _flash cut-in_ dramatis (muncul 0.8–1.5 detik dengan bingkai diagonal tajam, kilatan cahaya, dan _zoom-in_ lambat) saat momen dialog penting, ekspresi kaget/marah, atau tepat sebelum jurus klimaks dilepaskan.
- Gunakan `mix-blend-mode: multiply` agar latar putihnya menyatu otomatis dengan komposisi.

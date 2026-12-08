---
name: class-zero-hybrid-style
description: Aturan kombinasi visual Hybrid (Stylized Stickman untuk aksi/interaksi & Ilustrasi Manhwa untuk close-up/klimaks) pada proyek Akademi Sihir Class Zero.
---

## Prinsip Utama Visual Hybrid

Proyek ini menggabungkan dua gaya visual secara terencana agar animasi pertarungan mulus 60fps namun momen emosional tetap detail dan dramatis:

1. **Mode Aksi & Interaksi (`StickmanRig` / Stylized Stickman):**
   - **Kapan dipakai:** Semua shot _Wide_, _Medium Shot_, adegan berjalan/berlari, menghindar, merapal lingkaran sihir, benturan fisik, dan interaksi antar karakter di koridor atau arena.
   - **Ciri Karakter:** Gunakan kerangka `StickmanRig` dengan aksesori khas masing-masing (Raka: hitam pekat, rambut runcing hitam, lencana `0` perunggu; Leon: outline/aura biru elektrik, rambut perak, tongkat kristal biru; Nadia: rambut cokelat sebahu, kacamata tipis, rok pendek).

2. **Mode Close-Up & Cut-In Dramatis (`public/karakter/*.jpg`):**
   - **Kapan dipakai:** _Extreme Close-Up_ wajah/mata, _Split-Screen_ ketegangan, _Cut-In_ ekspresi kaget/marah sebelum jurus keluar, dan adegan detail statis (seperti telapak tangan Raka berasap atau tatapan tajam).
   - **Teknik Render:** Gunakan gambar dari `public/karakter/` dengan `mix-blend-mode: multiply` (atau PNG transparan) disertai gerakan kamera halus (_slow zoom-in_, _camera shake_, dan _rim light_ neon).

3. **Transisi Antar Mode:**
   - Perpindahan dari Stickman ke Close-Up Manhwa (dan sebaliknya) wajib menggunakan pemotongan cepat (_hard cut_), _whip pan_, atau _impact frame_ hitam-putih 2–3 frame agar terasa menyatu seperti gaya penyuntingan anime aksi.

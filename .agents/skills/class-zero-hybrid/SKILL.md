---
name: class-zero-hybrid
description: Aturan produksi Hybrid Visual & Cinema untuk Akademi Sihir Class Zero (StickmanRig untuk aksi/gerak & Ilustrasi Manhwa untuk close-up/split-screen).
---

# Aturan Visual Hybrid & Cinema Class Zero

1. **Adegan Gerak, Interaksi Koridor & Pertarungan (StickmanRig):**
   - Scene aksi, jalan, lari, berlutut, menunjuk, merapal sihir, dan benturan fisik (termasuk Scene 2, Scene 4, Scene 5, dan pembuka Scene 7) WAJIB menggunakan kerangka `StickmanRig` IK 2 tulang.
   - Padukan kerangka IK dengan aksesori vektor khas yang mengacu pada lembar desain `public/stickman/` (Raka: rambut runcing hitam, perban tangan putih, seragam hitam-emas, lencana `0` perunggu; Leon: aura biru terang, rambut pirang perak, seragam kerah tinggi berjubah bahu, lencana `1` emas, tongkat kristal biru; Nadia: rambut cokelat sebahu + kuncir samping, kacamata bulat tipis, seragam hitam-emas lencana `42`, rok lipit).

2. **Adegan Close-Up Ekstrem, Ekspresi Emosional & Split-Screen (Manhwa Cutout):**
   - Scene Close-Up ekstrem, tatapan emosional, detail tangan, dan split-screen (Scene 1 lencana/sepatu, Scene 3 close-up Nadia & Leon, Scene 4 tilt-up wajah Raka, Scene 5 slow-mo wajah Nadia, Scene 6 tangan berasap Raka & ekspresi kaget Leon, serta Scene 7 split-screen mata) WAJIB menggunakan aset ilustrasi manhwa dari `public/karakter/` melalui `CharacterCutout` dengan `mix-blend-mode: multiply` agar latar putihnya transparan menyatu dengan background.

3. **Transisi Antar Mode & Sinematografi:**
   - Perpindahan antara mode Stickman dan mode Close-Up Manhwa menggunakan **hard cut** tajam, **whip pan** dengan motion blur, atau **impact frame hitam-putih 3 frame** agar penyuntingan terasa menyatu seperti anime aksi.
   - Semua animasi dihitung dari `useCurrentFrame()` dan `random()` dari Remotion (tanpa CSS animation atau `Math.random()`).

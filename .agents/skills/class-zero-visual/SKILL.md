---
name: class-zero-visual
description: Aturan visual karakter dan kamera Class Zero. Pakai saat membuat atau mengubah adegan, karakter, atau efek.
---

## Karakter

- Raka: stickman hitam pekat, garis tebal, tanpa aura, lencana "0" di dada. Gerakan cepat dengan motion blur / speed lines.
- Leon: stickman beraura biru terang, memunculkan lingkaran sihir bercahaya sebelum menyerang.

## Kamera

- Setiap pukulan Raka mengenai sihir: hit-stop 3 frame, screen shake, pecahan partikel biru.

## Teknis

- Video 60fps.
- Animasi harus bergantung pada useCurrentFrame(). Jangan pakai CSS animation atau Math.random(); pakai random() dari Remotion.
- Satu komponen rig stickman dipakai semua karakter.

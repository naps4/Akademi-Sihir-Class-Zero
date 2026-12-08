---
name: class-zero-motion
description: Aturan gerak, efek, dan latar Class Zero. Pakai saat membuat atau memperbaiki animasi.
---

## Lari & Foot-Locking

- Fase langkah dihitung dari jarak tempuh (`distance / cycleDistance`), supaya kaki tidak meluncur.
- **Foot-Locking Aljabar**: selama fase menapak (`phi < duty`), offset kaki terhadap pinggul mundur linear tepat secepat majunya pinggul (`d(footWorldX)/dt = 0`), dan posisi kaki dikunci ke `floorY` lewat `enforceFootLock()` sehingga kaki tidak pernah melayang atau menembus lantai marmer.
- Kaki yang mengayun terangkat dan menekuk ke belakang dengan kurva Hermite $C^1$ agar kecepatannya menyambung mulus saat menapak.
- Lutut menekuk ke depan (`bendDirection` searah hadap), siku sekitar 90 derajat, lengan berlawanan dengan kaki.
- Badan condong 10-20 derajat, pinggul naik-turun dua kali per siklus; satu siklus sekitar 36 frame pada 60fps.

## Anticipation & Aksi Tempur

- **Anticipation**: sebelum dash, lompatan, atau pukulan besar, tubuh merendah dulu (`createAnticipationPose`), pinggul turun aman (`hipDrop < 0.28 × panjang kaki`) dengan kuda-kuda melebar agar lutut tidak terlipat ekstrem, kedua kaki terkunci di `floorY`, dan lengan ditarik ke belakang.
- **Urutan Pukulan / Dash**: ancang-ancang (*anticipation*), hantam/melesat cepat (`createDashPose`), tahan/parry (`createParryPose`), *follow-through*, *recoil* (`createRecoilPose`), lalu pulih dengan *squash & stretch* singkat saat mendarat.
- **Secondary Motion**: kepala mengikuti kemiringan badan dengan sedikit jeda (*head lag*), syal/jubah berkibar berlawanan arah gerak.
- Pakai `easing` atau `spring()`, jangan gerak linear kaku.

## Kamera & Camera Tracking

- **Camera Tracking Dinamis** (`computeDynamicCamera`): kamera mengikuti karakter utama dengan *look-ahead* ke arah lari/serangan serta *midpoint blending* saat dua petarung beradu.
- Tambahkan *handheld micro-drift* halus (`sin(frame/23)` & `sin(frame/11)`) agar frame tetap hidup, serta *beat zoom punch* cepat (`6` frame) dan *damped camera shake* berbasis `random()` saat benturan.
- Latar berlapis dengan parallax (seperti `MagicAcademyStage`), garis tanah, dan bayangan/refleksi di kaki.

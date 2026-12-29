# KIRANA CANTIK – CRYSTAL BLAST 3D

**Cocokkan Permata, Pecahkan Tantangan, Jadilah Juara!**
Game puzzle match-3 offline (PWA) untuk Android dan Web — pengembang: **KIRANA CANTIK**.
Portrait, Bahasa Indonesia + English, tanpa server, tanpa iklan, tanpa transaksi uang sungguhan.

## Menjalankan
Game memakai ES modules dan service worker, jadi **harus dibuka lewat http(s)**, bukan dengan klik dua kali `index.html` (`file://`).

```bash
# di folder proyek
python3 -m http.server 8080      # atau: npx serve .
# buka http://localhost:8080
```

## Mengunggah ke GitHub Pages
1. Buat repositori baru di GitHub (mis. `crystal-blast`), publik.
2. Unggah **seluruh isi** folder ini (bukan folder induknya) ke cabang `main`: `index.html`, `manifest.json`, `service-worker.js`, `assets/`, `css/`, `js/`, `data/`.
   - Lewat web: *Add file → Upload files*, seret semua berkas/folder. Atau lewat git: `git add . && git commit -m "Crystal Blast" && git push`.
3. Buka **Settings → Pages → Build and deployment → Source: Deploy from a branch**, pilih `main` dan folder `/ (root)`, lalu **Save**.
4. Tunggu ±1 menit. Alamat game: `https://<username>.github.io/<nama-repo>/`.
5. Buka alamat itu di Chrome Android → menu ⋮ → **Instal aplikasi / Tambahkan ke layar utama**. Setelah dimuat sekali dengan internet, game bisa dimainkan offline.

Semua path di proyek relatif, sehingga berfungsi di subfolder `github.io/<repo>/`. Jika Anda mengubah berkas apa pun, jalankan `node tools/build-sw.mjs` agar daftar cache offline dan versi cache diperbarui (jika tidak, pemain lama dapat tetap melihat versi lama).

## Cara bermain
Tukar dua permata bersebelahan (geser jari/mouse, atau ketuk dua kali, atau panah + Enter) agar 3 atau lebih permata sewarna berjajar.
- 4 sejajar → **Rocket**, 5 sejajar → **Rainbow Crystal**, bentuk T/L → **Magic Bomb**.
- Tukar dua spesial untuk efek kombinasi (silang, 3 baris+3 kolom, ledakan 7x7, seluruh papan, dst.).
- Keyboard: panah + Enter/Spasi (pilih/tukar), **H** petunjuk, **P** atau **Esc** jeda.
- Sisa langkah saat menang berubah menjadi bonus spesial + skor + koin.

## Isi game
- 8x8, 7 permata (Ruby, Sapphire, Emerald, Amethyst, Topaz, Diamond, Crystal Pink), kaskade/combo, auto-shuffle (papan tidak pernah buntu).
- **500 level** di 10 dunia (50 level per dunia) dengan target: permata, es, jelly, kunci, batu, hewan, bintang, skor, boss. Boss di level ke-50 tiap dunia dengan kemampuan khusus (batu, es, penyembuhan, perisai berganti warna, pengacak).
- 6 booster dengan persediaan: Rocket, Magic Bomb, Rainbow, Lightning, Hammer, Shuffle (didapat dari hadiah level, peti, misi, roda, atau dibeli dengan koin/permata virtual).
- Koin, bintang, permata premium virtual (hanya hadiah dalam game), peti, hadiah login harian + bonus 7 hari, misi harian/mingguan, 16 pencapaian, roda keberuntungan (3 putaran per hari, 1 gratis), daily challenge, mode Santai (tanpa batas energi).
- Koleksi: 5 kostum Kirana, 4 pet, 4 tema papan, dengan bonus kecil.
- Tutorial interaktif (level 1–3), hint, jeda, statistik, papan peringkat lokal, Bahasa ID/EN, musik & efek suara dengan volume/mute, getaran.
- Simpan otomatis (IndexedDB + cadangan localStorage), **backup/restore JSON**, hapus progres dan reset dengan konfirmasi.

## Struktur
```
index.html  manifest.json  service-worker.js  README.md
assets/{images,characters,gems,backgrounds,audio,icons,bosses,pets}
css/{style,game,responsive}.css
js/{main,game-engine,board,gem,level-manager,effects,powerups,economy,storage,characters,missions,audio,ui,ui-core,ui-screens,i18n,data,level-gen}.js
data/{levels,worlds,missions,rewards}.json
tools/   pembuat level, aset, audio, service worker (tidak dibutuhkan saat bermain)
tests/   uji otomatis
```

## Pengujian
```bash
node tests/engine.test.mjs        # aturan match-3, booster, menang/kalah, anti papan buntu
node tests/validate-levels.mjs    # validasi 500 level + simulasi bot
node tests/i18n.test.mjs          # kelengkapan teks ID/EN
# uji browser (Chrome + Playwright, server di port 8123):
node tests/e2e.mjs                # buka game, swap, booster, menang/kalah, koin, buka level, simpan, PWA, offline
node tests/e2e-ui.mjs             # hadiah harian, roda, toko, koleksi, pengaturan, backup/restore, reset
```
Membuat ulang data/aset (opsional): `node tools/generate-levels.mjs`, `node tools/build-assets.mjs`, `python3 tools/make-audio.py`, lalu `node tools/build-sw.mjs`.

## Keterbatasan (jujur)
- Render memakai **Canvas 2D** (bukan WebGL); karena itu tidak ada kebutuhan fallback WebGL. Tampilan "3D" dicapai dengan gradasi, bayangan, kilau, dan tombol berlapis, bukan model 3D sungguhan.
- Seluruh grafis adalah SVG buatan sendiri (maskot, permata, boss, latar). Audio disintesis secara programatik (efek dan musik latar sederhana berulang), bukan rekaman profesional.
- Tingkat kesulitan dikalibrasi dengan bot otomatis, **belum diuji pemain manusia**; sebagian level (terutama boss dan dunia akhir) mungkin terasa terlalu mudah/sulit. Beberapa level sangat sulit bagi bot (± 4% tidak pernah dimenangkan bot dalam 3 percobaan) tetapi dapat dibantu booster.
- Permata spesial (Rocket/Bomb) meledak ketika dicocokkan lagi atau digabung dengan spesial lain; menukar satu spesial dengan permata biasa tanpa membentuk match dianggap langkah tidak valid.
- Papan peringkat bersifat lokal (satu perangkat). Tidak ada akun/sinkron awan.
- Pengujian dilakukan di Chrome desktop (emulasi ukuran HP) dan mesin tanpa browser; belum diuji di perangkat Android fisik atau Safari/iOS. Getaran hanya jalan di perangkat/peramban yang mendukung Vibration API.
- Tombol "Instal" muncul hanya jika peramban menyediakan prompt instal (Chrome Android/desktop); di iOS gunakan Bagikan → Tambah ke Layar Utama.

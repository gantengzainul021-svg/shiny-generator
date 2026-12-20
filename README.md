# SHINZY GENERATOR

Generator link kaum miskin. Tempel link, tekan **Buat Link Pendek**, hasil
langsung tampil untuk disalin. Layanan: Otomatis, is.gd, clck.ru, spoo.me,
TinyURL — semua gratis, tanpa akun/API key, redirect langsung ke tujuan.
Saklar **Hasil selalu beda** aktif dari awal, jadi link yang sama dipendekkan
berkali-kali hasilnya beda terus. Kalau tab Content diisi gambar, generator
juga bisa membuat **halaman preview** di situs ini sendiri, jadi gambar dan
judulnya tampil sebagai kartu waktu link-nya diposting ke Facebook.

## Isi paket

```
index.html                  halaman generator (UI biru, tab Basic/Content)
favicon.svg
netlify.toml                konfigurasi Netlify + rute /api/shorten dan /p
netlify/functions/shorten.js
                            Function server-side: validasi URL lengkap,
                            memanggil shortener dari server, fallback otomatis
netlify/functions/preview.js
                            Halaman preview /p: tag Open Graph buat Facebook,
                            domain tujuan tampil jelas, tombol Continue
.gitignore
README.md
```

Nggak ada build step, dependency, token, atau API key di paket ini. Riwayat
link disimpan di browser masing-masing (localStorage), bukan di server.

## Deploy cara 1 — Netlify Drop (paling gampang)

1. Ekstrak ZIP-nya. Folder hasilnya harus langsung berisi `index.html` dan
   `netlify.toml` di dalamnya.
2. Login dulu di https://app.netlify.com — kalau login, Netlify Drop
   memproses proyeknya (termasuk Function), bukan cuma menerbitkan file
   apa adanya.
3. Buka https://app.netlify.com/drop , seret **foldernya** ke zona deploy.
4. Tunggu sampai selesai, buka alamat `*.netlify.app` yang dikasih, lalu
   coba buat satu link pendek untuk memastikan Function-nya jalan.
5. Mau ganti nama? **Project configuration → General → Project name**.

Update berikutnya: seret folder versi baru ke zona drop di halaman
**Deploys** proyek yang sama.

## Deploy cara 2 — Git (enak kalau sering diutak-atik)

1. Buat repository baru di GitHub, lalu unggah isi folder ini ke akarnya
   (`index.html` dan `netlify.toml` di root repo).
2. Di Netlify: **Add new project → Import an existing project**, pilih repo
   itu.
3. Pengaturan build biarkan seperti yang terbaca dari `netlify.toml`:
   build command kosong, publish directory `.`, functions
   `netlify/functions`. Tekan **Deploy**.
4. Sesudahnya tiap push ke branch utama otomatis jadi deploy baru.

Alternatif terminal: `npx netlify-cli deploy --prod` dari dalam folder ini
setelah `npx netlify-cli login`.

## Soal token Netlify

Paket ini **nggak butuh token sama sekali** — deploy lewat Drop/Git/CLI
cukup pakai login akunmu, dan shortener-nya nggak pakai key.

Token baru diperlukan kalau nanti generatornya mau dibuat bisa men-deploy
halaman lain sendiri dari dalam aplikasi. Kalau sampai situ:

1. Netlify → **User settings → Applications → Personal access tokens →
   New access token**, beri nama `SHINZY GENERATOR`, atur masa berlaku.
2. Token cuma tampil sekali dan memberi akses ke akunmu. Simpan sebagai
   environment variable di Netlify (**Project configuration → Environment
   variables**), jangan pernah ditulis ke `netlify.toml`, kode, repo, atau
   chat. `.gitignore` di paket ini sudah menutup `.env` dan `.netlify`.

## Preview gambar buat Facebook

1. Tempel link tujuan seperti biasa.
2. Di tab **Content**, isi judul, deskripsi, dan **link gambar langsung**
   (mis. `i.imgur.com/xxxx.jpg`, bukan halaman Imgur-nya). Saklar **Preview
   gambar buat Facebook** sudah aktif dari awal.
3. Tekan **Buat Link Pendek**. Generator membuat halaman preview di situs ini
   (`/p?...`), lalu alamat itulah yang dipendekkan.
4. Posting short link-nya. Facebook mengikuti redirect pemendek, membaca tag
   Open Graph di halaman preview, dan menampilkan gambar + judulnya.

Yang mengeklik **nggak dilempar diam-diam**: dia melihat halaman preview dulu
— kartu bergambar besar di atas gradien biru, dengan judul, deskripsi, dan
domain tujuan yang tertulis jelas (domainnya juga muncul di depan deskripsi
kartu Facebook) — lalu menekan tombol **Continue to …** sendiri. Isi halaman
ini sama persis buat crawler dan manusia, nggak ada redirect otomatis,
deteksi bot, atau tombol play palsu yang bikin dia kelihatan seperti
pemutar video. Itu disengaja: halaman yang menipu crawler gampang kena flag
spam, dan orang berhak tahu mau ke mana.

Catatan praktis:

- **Ukuran gambar** paling enak 1200×630, JPG/PNG, di bawah 8 MB, bisa dibuka
  publik tanpa login. Gambar yang butuh login atau kena proteksi hotlink
  nggak akan kebaca Facebook.
- **Facebook nolak layanan pemendeknya?** Sebagian shortener gratis memang
  sering dicurigai Facebook. Tombol **Salin link preview** di hasil memberi
  alamat `/p` langsung dari domain Netlify-mu — posting itu saja, kartunya
  tetap sama.
- **Kartunya belum berubah padahal gambarnya sudah diganti?** Facebook
  menyimpan cache per alamat. Buka
  https://developers.facebook.com/tools/debug/ , tempel link preview-nya,
  tekan **Scrape Again**.
- Saklar preview dimatikan (atau gambar dan video sama-sama dikosongkan) = perilaku lama: short
  link redirect langsung ke tujuan, dan Facebook membaca preview dari
  halaman tujuan itu sendiri.
- Halaman preview nggak menyimpan apa pun di server — judul, deskripsi,
  gambar, dan tujuannya ikut di alamatnya sendiri. Jadi nggak perlu database
  atau token, tapi alamat preview yang sangat panjang (deskripsi 500 huruf +
  link tujuan raksasa) akan ditolak dengan pesan jelas, bukan jadi link rusak.

### Background video (opsional)

Di tab Content ada kolom **Link video background**. Isi dengan **file
MP4/WebM langsung yang publik**, mis. `https://…/latar.mp4`, dan halaman
preview-nya memakai video itu sebagai latar: diputar otomatis tanpa suara,
berulang, dan ditimpa lapisan gelap supaya kartunya tetap kebaca jelas.
Kolomnya dikosongkan, tampilannya balik ke gradien biru seperti biasa.

- **Harus file langsung.** Link halaman YouTube, TikTok, atau Google Drive
  ditolak, karena browser nggak bisa memutar halaman sebagai latar. Generator
  dan server sama-sama cuma menerima alamat http/https yang path-nya berakhir
  `.mp4` atau `.webm` (query di belakangnya boleh).
- **Kartu Facebook tetap gambar.** Open Graph nggak berubah: gambar preview
  tetap yang tampil di Facebook, dan gambar yang sama jadi latar cadangan
  kalau videonya gagal dimuat atau pengunjung mematikan gerakan di sistemnya.
- **Videonya murni dekorasi.** Nggak ada kontrol, tombol play, atau suara, dan
  dia nggak bisa diklik. Label preview, domain tujuan, dan tombol
  **Continue** tetap di tempat yang sama, dan nggak ada redirect otomatis.
- **Jaga ukurannya kecil.** Klip pendek 5–15 detik, 720p, di bawah sekitar
  5 MB sudah cukup — latar yang berat cuma bikin halaman lambat dan boros
  kuota orang. Pastikan filenya bisa dibuka tanpa login dan nggak kena
  proteksi hotlink, sama seperti gambar.

## Memperbarui situs yang sudah jalan

Sudah deploy dari GitHub? Ekstrak ZIP versi baru, buka repo-nya, **Add file →
Upload files**, seret **isi foldernya** (termasuk folder `netlify`, karena
`preview.js` ada di dalamnya), lalu **Commit changes**. File lama yang
namanya sama akan ditimpa, dan Netlify deploy sendiri begitu commit masuk.
Sesudah deploy selesai, buat satu link bergambar dan tekan **Lihat preview**
buat memastikan halaman `/p`-nya kebuka.

## Kalau ada yang nggak jalan

- **Halaman kebuka tapi tombolnya gagal terus** — cek **Logs → Functions**
  di Netlify. Kalau `shorten` nggak ada di daftar, deploy ulang dalam
  keadaan login (Drop) atau pastikan folder `netlify/functions` ikut
  terunggah.
- **Satu layanan menolak** — mode Otomatis lanjut sendiri ke layanan
  berikutnya; nggak perlu ganti-ganti manual.
- **Gambar nggak muncul di Facebook** — cek dulu tombol **Lihat preview**:
  kalau di sana gambarnya tampil, masalahnya di sisi Facebook (cache atau
  shortener-nya dicurigai). Coba **Salin link preview**, lalu Scrape Again
  di Sharing Debugger seperti di atas.
- **Background videonya nggak jalan** — cek preview kecil di bawah kolomnya
  waktu kamu menempel link-nya. Kalau di sana nggak bergerak, biasanya
  filenya bukan MP4/WebM langsung, butuh login, atau kena proteksi hotlink.
  Halamannya sendiri tetap aman: latarnya jatuh balik ke gambar preview.
- **Halaman `/p` 404** — folder `netlify/functions` atau `netlify.toml`
  versi baru belum ikut terunggah. Unggah ulang isi foldernya utuh.
- **Link ditolak sebagai belum lengkap** — memang disengaja: alamat seperti
  `www.ww` atau link yang kepotong nggak akan jadi short link rusak.

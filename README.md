# SHINZY GENERATOR

Generator link kaum miskin. Tempel link, tekan **Buat Link Pendek**, hasil
langsung tampil untuk disalin. Layanan: Otomatis, is.gd, clck.ru, spoo.me,
TinyURL — semua gratis, tanpa akun/API key, redirect langsung ke tujuan.
Saklar **Hasil selalu beda** aktif dari awal, jadi link yang sama dipendekkan
berkali-kali hasilnya beda terus.

## Isi paket

```
index.html                  halaman generator (UI biru, tab Basic/Content)
favicon.svg
netlify.toml                konfigurasi Netlify + rute /api/shorten
netlify/functions/shorten.js
                            Function server-side: validasi URL lengkap,
                            memanggil shortener dari server, fallback otomatis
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

## Catatan gambar di tab Content

Judul, deskripsi, dan link gambar (mis. Imgur) tampil sebagai preview di
generator dan ikut tombol **Salin caption**. Short link-nya sendiri redirect
langsung, jadi Facebook membaca preview dari halaman tujuan, bukan dari
gambar custom itu. Biar gambarnya pasti tampil di Facebook, posting fotonya
langsung lalu taruh short link di caption.

## Kalau ada yang nggak jalan

- **Halaman kebuka tapi tombolnya gagal terus** — cek **Logs → Functions**
  di Netlify. Kalau `shorten` nggak ada di daftar, deploy ulang dalam
  keadaan login (Drop) atau pastikan folder `netlify/functions` ikut
  terunggah.
- **Satu layanan menolak** — mode Otomatis lanjut sendiri ke layanan
  berikutnya; nggak perlu ganti-ganti manual.
- **Link ditolak sebagai belum lengkap** — memang disengaja: alamat seperti
  `www.ww` atau link yang kepotong nggak akan jadi short link rusak.

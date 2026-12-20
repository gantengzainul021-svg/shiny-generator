// SHINZY GENERATOR — halaman preview (/p).
//
// Facebook (dan WhatsApp/X/Telegram) membaca tag Open Graph di halaman
// ini, jadi gambar + judul dari tab Content tampil sebagai kartu preview
// waktu link-nya diposting. Isinya sama persis buat crawler dan manusia:
// nggak ada deteksi bot, nggak ada redirect otomatis, dan domain tujuan
// tampil jelas di kartu maupun di halaman. Pengunjung menekan tombol
// "Continue" sendiri kalau memang mau ke sana.
//
// Tampilannya dibikin cakep — kartu share modern di atas gradien biru,
// gambar besar, tipografi rapi — tapi tetap jujur: nggak ada tombol play
// palsu, durasi video, atau elemen lain yang bikin halaman ini kelihatan
// seperti pemutar video/konten aslinya. Ini halaman preview, dan dia
// ngaku halaman preview. Branding generator nggak lagi nongol besar di
// atas; tinggal satu baris kecil di footer, karena yang penting dibaca
// pengunjung itu label preview, domain tujuan, dan tombol Continue.
//
// Halaman ini stateless — judul/deskripsi/gambar/video/tujuan ikut di
// alamatnya sendiri (?u=&t=&d=&i=&v=), jadi nggak perlu database, token,
// atau storage. Server nggak pernah mengambil URL tujuan/gambar/video;
// dia cuma menulis HTML. Parameter v opsional: file MP4/WebM publik yang
// jadi latar halaman (tanpa suara, berulang, tanpa kontrol), di bawah overlay
// gelap. Dia murni dekorasi latar — kartu, label preview, domain tujuan,
// dan tombol Continue nggak berubah, dan gambar tetap jadi kartu Facebook
// sekaligus latar cadangan kalau videonya gagal dimuat.

const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/**
 * URL http/https yang layak ditampilkan. Menolak skema lain (javascript:
 * dll.), alamat tanpa domain lengkap, dan URL berkredensial seperti
 * https://google.com@jahat.com yang menyamarkan host aslinya.
 */
function validUrl(raw) {
  let u;
  try { u = new URL(String(raw || "")); } catch { return null; }
  if (u.protocol !== "http:" && u.protocol !== "https:") return null;
  if (u.username || u.password) return null;
  const labels = u.hostname.split(".");
  if (labels.length < 2 || labels.some((l) => !/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(l))) {
    return null;
  }
  return u;
}

/** Video latar yang layak: URL publik lolos validUrl + file .mp4/.webm langsung. */
function validVideo(raw) {
  const u = validUrl(raw);
  if (!u || !/\.(mp4|webm)$/i.test(u.pathname)) return null;
  return u;
}

function originOf(event) {
  const h = event.headers || {};
  const host = String(h.host || "").toLowerCase();
  if (/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?(:\d{1,5})?$/.test(host)) {
    const proto = String(h["x-forwarded-proto"] || "").split(",")[0].trim();
    return `${proto === "http" ? "http" : "https"}://${host}`;
  }
  return String(process.env.URL || "").replace(/\/$/, "");
}

const HEADERS = {
  "Content-Type": "text/html; charset=utf-8",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  // Halaman ini nggak butuh JavaScript sama sekali.
  "Content-Security-Policy":
    "default-src 'none'; img-src https: http:; media-src https: http:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'",
};

// Gaya bersama halaman preview + halaman error: gradien biru SHINZY,
// cahaya lembut di pojok, font sistem (CSP nggak mengizinkan font luar).
const CSS = `
  :root{--accent:#1450e6;--accent-deep:#0b35a8;--yellow:#ffd21f;
    --surface:#fff;--field:#f2f6ff;--border:#d6e2fd;--text:#0b1b3a;--dim:#5a6d94}
  *{box-sizing:border-box}
  html{min-height:100%}
  body{margin:0;min-height:100svh;display:flex;flex-direction:column;
    font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--text);
    background:
      radial-gradient(560px 380px at 88% -6%,rgba(255,210,31,.28),rgba(255,210,31,0) 62%),
      radial-gradient(720px 520px at -12% 108%,rgba(80,140,255,.5),rgba(80,140,255,0) 60%),
      linear-gradient(165deg,#1a5bf0 0%,var(--accent-deep) 58%,#071d63 100%);
    background-attachment:fixed}
  header{padding:26px 16px 6px;text-align:center}
  header a{color:#fff;text-decoration:none;font-size:24px;font-weight:900;letter-spacing:-.02em}
  header a .dot{color:var(--yellow);font-style:normal}
  header span{display:block;margin-top:3px;font-size:11px;font-weight:800;
    letter-spacing:.38em;text-indent:.38em;color:rgba(255,255,255,.85)}
  main{flex:1;width:100%;max-width:620px;margin:0 auto;padding:30px 14px 18px}
  /* Latar video opsional: tetap di belakang semuanya, nggak bisa diklik,
     dan ditimpa overlay gelap supaya kartu putih tetap kebaca jelas. */
  .bg{position:fixed;inset:0;z-index:0;overflow:hidden;pointer-events:none}
  .bg img,.bg video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
  .bg .teduh{position:absolute;inset:0;
    background:linear-gradient(180deg,rgba(4,12,40,.62),rgba(4,12,40,.78))}
  body.ada-video main,body.ada-video footer{position:relative;z-index:1}
  body.ada-video footer{color:rgba(255,255,255,.82)}
  body.ada-video footer a{color:#fff}
  .card{background:var(--surface);border-radius:24px;overflow:hidden;
    box-shadow:0 24px 60px rgba(3,14,56,.45),0 4px 14px rgba(3,14,56,.25)}
  .hero-wrap{position:relative;background:var(--field)}
  .hero{display:block;width:100%;aspect-ratio:1200/630;object-fit:cover}
  .hero-wrap::after{content:"";position:absolute;inset:auto 0 0;height:44px;
    background:linear-gradient(to top,rgba(7,29,99,.22),rgba(7,29,99,0))}
  .isi{padding:22px 22px 24px}
  .label{display:inline-flex;align-items:center;gap:6px;margin:0 0 12px;padding:5px 11px;
    border-radius:999px;background:#e8efff;color:var(--accent-deep);
    font-size:11px;font-weight:800;letter-spacing:.09em;text-transform:uppercase}
  .label::before{content:"";width:7px;height:7px;border-radius:50%;background:var(--yellow);
    box-shadow:0 0 0 2px rgba(255,210,31,.35)}
  h1{margin:0;font-size:clamp(22px,5.4vw,29px);line-height:1.18;font-weight:900;
    letter-spacing:-.015em;text-wrap:balance;overflow-wrap:anywhere}
  .dsc{margin:10px 0 0;font-size:15.5px;line-height:1.6;color:var(--dim);overflow-wrap:anywhere}
  .tujuan{margin-top:20px;background:var(--field);border:1.5px solid var(--border);
    border-radius:16px;padding:14px 16px}
  .tujuan p{margin:0;font-size:11px;font-weight:800;letter-spacing:.1em;
    text-transform:uppercase;color:var(--dim)}
  .tujuan .host{margin-top:4px;font-size:18px;font-weight:800;letter-spacing:-.01em;
    text-transform:none;color:var(--text);overflow-wrap:anywhere}
  .tujuan .full{margin-top:3px;font-family:ui-monospace,Menlo,Consolas,monospace;
    font-size:12px;font-weight:500;color:var(--dim);word-break:break-all;
    text-transform:none;letter-spacing:0}
  .go{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:16px;
    min-height:60px;padding:12px 20px;border-radius:16px;text-align:center;
    background:linear-gradient(135deg,#1a5bf0,var(--accent-deep));color:#fff;
    font-size:17px;font-weight:900;letter-spacing:-.01em;text-decoration:none;
    box-shadow:0 12px 26px rgba(20,80,230,.38),inset 0 1px 0 rgba(255,255,255,.25);
    transition:transform .15s ease,box-shadow .15s ease}
  .go:hover{transform:translateY(-1px);
    box-shadow:0 16px 32px rgba(20,80,230,.45),inset 0 1px 0 rgba(255,255,255,.25)}
  .go:active{transform:translateY(0)}
  .go .panah{flex:none;display:grid;place-items:center;width:28px;height:28px;border-radius:50%;
    background:var(--yellow);color:#071d63;font-size:15px;line-height:1}
  .catatan{margin:12px 2px 0;text-align:center;font-size:12.5px;color:var(--dim)}
  footer{max-width:620px;margin:0 auto;padding:0 16px 24px;text-align:center;
    font-size:11px;line-height:1.55;color:rgba(255,255,255,.6)}
  footer a{color:rgba(255,255,255,.8);font-weight:600;text-decoration:none}
  footer a:hover{text-decoration:underline}
  @media (max-width:480px){.isi{padding:18px 18px 20px}header{padding-top:20px}}
  @media (prefers-reduced-motion:reduce){.go{transition:none}.go:hover{transform:none}
    .bg video{display:none}}
`;

function errorPage(statusCode, pesan) {
  return {
    statusCode,
    headers: { ...HEADERS, "Cache-Control": "no-store" },
    body: `<!doctype html><html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SHINZY GENERATOR</title><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>${CSS}</style></head>
<body>
<header><a href="/">SHINZY<i class="dot">.</i><span>GENERATOR</span></a></header>
<main><div class="card"><div class="isi">
<p class="label">Link preview</p>
<h1>Link preview-nya nggak lengkap</h1>
<p class="dsc">${esc(pesan)}</p>
<a class="go" href="/">Buka SHINZY GENERATOR<span class="panah">&#8599;</span></a>
</div></div></main>
</body></html>`,
  };
}

exports.handler = async (event) => {
  if (event.httpMethod !== "GET" && event.httpMethod !== "HEAD") {
    return errorPage(405, "Halaman preview cuma bisa dibuka, nggak bisa dikirimi data.");
  }
  const q = event.queryStringParameters || {};
  const tujuan = validUrl(str(q.u, 2000));
  if (!tujuan) {
    return errorPage(400, "Alamat tujuannya hilang atau bukan link http/https yang lengkap. Buat ulang link-nya dari generator ya.");
  }
  const gambar = q.i ? validUrl(str(q.i, 2000)) : null;
  // Video latar opsional; yang nggak lolos validasi cukup diabaikan,
  // halaman jatuh balik ke gradien/gambar seperti biasa.
  const video = q.v ? validVideo(str(q.v, 2000)) : null;
  const host = tujuan.hostname;
  const judul = str(q.t, 160) || host;
  const deskripsi = str(q.d, 500);
  // Domain tujuan ditaruh di depan deskripsi kartu: Facebook memotong
  // deskripsi panjang, dan yang membaca kartu berhak tahu mau ke mana.
  const deskripsiKartu = deskripsi ? `Tujuan: ${host} — ${deskripsi}` : `Lanjut ke ${host}`;

  // Alamat kanonik cuma memuat parameter preview, jadi parameter
  // unik dari shortener (_s=...) nggak ikut mengotori og:url.
  const kanonikParams = new URLSearchParams({ u: tujuan.toString() });
  if (str(q.t, 160)) kanonikParams.set("t", str(q.t, 160));
  if (deskripsi) kanonikParams.set("d", deskripsi);
  if (gambar) kanonikParams.set("i", gambar.toString());
  if (video) kanonikParams.set("v", video.toString());
  const asal = originOf(event);
  const kanonik = asal ? `${asal}/p?${kanonikParams}` : "";

  const tagGambar = gambar
    ? `<meta property="og:image" content="${esc(gambar.toString())}">
<meta property="og:image:alt" content="${esc(judul)}">
<meta name="twitter:image" content="${esc(gambar.toString())}">`
    : "";
  // Gambarnya tampil apa adanya — nggak ditimpa tombol play atau ornamen
  // pemutar video lain, karena halaman ini memang bukan video.
  const img = gambar
    ? `<div class="hero-wrap"><img class="hero" src="${esc(gambar.toString())}" alt="${esc(judul)}" referrerpolicy="no-referrer"></div>`
    : "";
  const para = deskripsi ? `<p class="dsc">${esc(deskripsi)}</p>` : "";
  // Latar: gambar di paling bawah (cadangan kalau video gagal), video di
  // atasnya, overlay gelap paling atas. Tanpa kontrol/tombol play apa pun —
  // ini latar dekoratif, bukan pemutar video, jadi nggak ada yang bisa
  // disangka konten yang harus diputar.
  const tipeVideo = video && /\.webm$/i.test(video.pathname) ? "video/webm" : "video/mp4";
  const latar = video
    ? `<div class="bg" aria-hidden="true">` +
      (gambar ? `<img src="${esc(gambar.toString())}" alt="" referrerpolicy="no-referrer">` : "") +
      `<video autoplay muted loop playsinline preload="auto" tabindex="-1" disablepictureinpicture` +
      (gambar ? ` poster="${esc(gambar.toString())}"` : "") +
      `><source src="${esc(video.toString())}" type="${tipeVideo}"></video>` +
      `<div class="teduh"></div></div>`
    : "";

  const body = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(judul)}</title>
<meta name="description" content="${esc(deskripsiKartu)}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
${kanonik ? `<link rel="canonical" href="${esc(kanonik)}">` : ""}
<meta property="og:type" content="website">
<meta property="og:site_name" content="SHINZY GENERATOR">
<meta property="og:title" content="${esc(judul)}">
<meta property="og:description" content="${esc(deskripsiKartu)}">
${kanonik ? `<meta property="og:url" content="${esc(kanonik)}">` : ""}
${tagGambar}
<meta name="twitter:card" content="${gambar ? "summary_large_image" : "summary"}">
<meta name="twitter:title" content="${esc(judul)}">
<meta name="twitter:description" content="${esc(deskripsiKartu)}">
<style>${CSS}</style>
</head>
<body${video ? ' class="ada-video"' : ""}>
${latar}
<main>
  <article class="card">
    ${img}
    <div class="isi">
      <p class="label">Link preview</p>
      <h1>${esc(judul)}</h1>
      ${para}
      <div class="tujuan">
        <p>This link leads to</p>
        <p class="host">${esc(host)}</p>
        <p class="full">${esc(tujuan.toString())}</p>
      </div>
      <p class="catatan">Nothing opens on its own — you choose when to continue.</p>
      <a class="go" href="${esc(tujuan.toString())}" rel="noopener noreferrer nofollow">Continue to ${esc(host)}<span class="panah">&#8599;</span></a>
    </div>
  </article>
</main>
<footer>Preview page by <a href="/">SHINZY GENERATOR</a> · The destination site is responsible for its own content.</footer>
</body>
</html>`;

  return {
    statusCode: 200,
    headers: { ...HEADERS, "Cache-Control": "public, max-age=3600" },
    body: event.httpMethod === "HEAD" ? "" : body,
  };
};

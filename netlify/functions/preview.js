// SHINZY GENERATOR — halaman preview (/p).
//
// Facebook (dan WhatsApp/X/Telegram) membaca tag Open Graph di halaman
// ini, jadi gambar + judul dari tab Content tampil sebagai kartu preview
// waktu link-nya diposting. Isinya sama persis buat crawler dan manusia:
// nggak ada deteksi bot, nggak ada redirect otomatis, dan domain tujuan
// tampil jelas di kartu maupun di halaman. Pengunjung menekan tombol
// "Lanjut" sendiri kalau memang mau ke sana.
//
// Halaman ini stateless — judul/deskripsi/gambar/tujuan ikut di alamatnya
// sendiri (?u=&t=&d=&i=), jadi nggak perlu database, token, atau storage.
// Server nggak pernah mengambil URL tujuan/gambar; dia cuma menulis HTML.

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
    "default-src 'none'; img-src https: http:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'",
};

function errorPage(statusCode, pesan) {
  return {
    statusCode,
    headers: { ...HEADERS, "Cache-Control": "no-store" },
    body: `<!doctype html><html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SHINZY GENERATOR</title></head>
<body style="margin:0;font-family:system-ui,sans-serif;background:#eaf0ff;color:#0b1b3a">
<main style="max-width:480px;margin:48px auto;padding:0 16px">
<div style="background:#fff;border-radius:16px;padding:24px">
<h1 style="margin:0 0 8px;font-size:20px">Link preview-nya nggak lengkap</h1>
<p style="margin:0 0 16px;color:#5a6d94">${esc(pesan)}</p>
<a href="/" style="color:#1450e6;font-weight:800">Buka SHINZY GENERATOR</a>
</div></main></body></html>`,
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
  const host = tujuan.hostname;
  const judul = str(q.t, 160) || host;
  const deskripsi = str(q.d, 500);
  // Domain tujuan ditaruh di depan deskripsi kartu: Facebook memotong
  // deskripsi panjang, dan yang membaca kartu berhak tahu mau ke mana.
  const deskripsiKartu = deskripsi ? `Tujuan: ${host} — ${deskripsi}` : `Lanjut ke ${host}`;

  // Alamat kanonik cuma memuat empat parameter preview, jadi parameter
  // unik dari shortener (_s=...) nggak ikut mengotori og:url.
  const kanonikParams = new URLSearchParams({ u: tujuan.toString() });
  if (str(q.t, 160)) kanonikParams.set("t", str(q.t, 160));
  if (deskripsi) kanonikParams.set("d", deskripsi);
  if (gambar) kanonikParams.set("i", gambar.toString());
  const asal = originOf(event);
  const kanonik = asal ? `${asal}/p?${kanonikParams}` : "";

  const tagGambar = gambar
    ? `<meta property="og:image" content="${esc(gambar.toString())}">
<meta property="og:image:alt" content="${esc(judul)}">
<meta name="twitter:image" content="${esc(gambar.toString())}">`
    : "";
  const img = gambar
    ? `<img class="hero" src="${esc(gambar.toString())}" alt="${esc(judul)}" referrerpolicy="no-referrer">`
    : "";
  const para = deskripsi ? `<p class="dsc">${esc(deskripsi)}</p>` : "";

  const body = `<!doctype html>
<html lang="id">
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
<style>
  :root{--accent:#1450e6;--accent-deep:#0b35a8;--yellow:#ffd21f;--bg:#eaf0ff;
    --surface:#fff;--field:#f2f6ff;--border:#c9d8fb;--text:#0b1b3a;--dim:#5a6d94}
  *{box-sizing:border-box}
  body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
    background:var(--bg);color:var(--text)}
  header{background:linear-gradient(160deg,var(--accent),var(--accent-deep));
    padding:20px 16px 28px;text-align:center}
  header a{color:#fff;text-decoration:none;font-size:22px;font-weight:900;letter-spacing:-.02em}
  header a .dot{color:var(--yellow)}
  header span{display:block;margin-top:2px;font-size:11px;font-weight:800;
    letter-spacing:.32em;color:rgba(255,255,255,.92)}
  main{max-width:576px;margin:0 auto;padding:0 12px 40px}
  .card{background:var(--surface);border-radius:16px;overflow:hidden;margin-top:-12px;
    box-shadow:0 10px 25px rgba(11,53,168,.15)}
  .hero{display:block;width:100%;aspect-ratio:1200/630;object-fit:cover;background:var(--field)}
  .isi{padding:16px}
  h1{margin:0;font-size:22px;line-height:1.25;font-weight:900}
  .dsc{margin:8px 0 0;font-size:15px;line-height:1.5;color:var(--dim)}
  .tujuan{margin-top:16px;background:var(--field);border:2px solid var(--border);
    border-radius:12px;padding:10px 14px}
  .tujuan p{margin:0;font-size:12px;font-weight:700;letter-spacing:.05em;
    text-transform:uppercase;color:var(--dim)}
  .tujuan .host{margin-top:2px;font-size:16px;font-weight:800}
  .tujuan .full{margin-top:2px;font-family:ui-monospace,Menlo,Consolas,monospace;
    font-size:12px;color:var(--dim);word-break:break-all;text-transform:none;letter-spacing:0}
  .go{display:flex;align-items:center;justify-content:center;margin-top:16px;min-height:56px;
    border-radius:16px;background:var(--accent);color:#fff;font-size:17px;font-weight:900;
    text-decoration:none;box-shadow:0 6px 14px rgba(20,80,230,.35);padding:0 16px;text-align:center}
  footer{max-width:576px;margin:16px auto 0;padding:0 16px;text-align:center;
    font-size:12px;color:var(--dim)}
  footer a{color:var(--accent);font-weight:700}
</style>
</head>
<body>
<header><a href="/">SHINZY<i class="dot" style="font-style:normal">.</i><span>GENERATOR</span></a></header>
<main>
  <article class="card">
    ${img}
    <div class="isi">
      <h1>${esc(judul)}</h1>
      ${para}
      <div class="tujuan">
        <p>Tujuan link ini</p>
        <p class="host">${esc(host)}</p>
        <p class="full">${esc(tujuan.toString())}</p>
      </div>
      <a class="go" href="${esc(tujuan.toString())}" rel="noopener noreferrer nofollow">Lanjut ke ${esc(host)} &#8599;</a>
    </div>
  </article>
  <footer>Halaman preview dibuat dengan <a href="/">SHINZY GENERATOR</a>.
  Isi halaman tujuan tanggung jawab pemilik situsnya.</footer>
</main>
</body>
</html>`;

  return {
    statusCode: 200,
    headers: { ...HEADERS, "Cache-Control": "public, max-age=3600" },
    body: event.httpMethod === "HEAD" ? "" : body,
  };
};

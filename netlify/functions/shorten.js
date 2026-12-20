// SHINZY GENERATOR — Netlify Function (server-side).
//
// Browser pengguna sering diblokir waktu menghubungi situs shortener
// langsung, jadi function ini yang menelepon is.gd / clck.ru / spoo.me /
// TinyURL dari server Netlify lalu mengembalikan hasil jadinya. Semua
// layanannya gratis, tanpa akun dan tanpa API key, dan redirect-nya
// langsung ke tujuan (nggak ada halaman peringatan/perantara).
//
// Mode "hasil selalu beda" (default aktif): is.gd/spoo.me dikasih alias
// acak baru tiap klik, clck.ru/TinyURL dikasih parameter unik di URL
// tujuan (mereka nggak punya alias). Kalau hasil ternyata sama dengan
// yang sudah pernah dibuat browser ini, server coba lagi token baru.
//
// Mode preview gambar: kalau saklarnya aktif dan link gambar diisi, yang
// dipendekkan bukan tujuan langsung, melainkan halaman /p di situs ini
// sendiri (lihat preview.js). Halaman itu membawa tag Open Graph, jadi
// Facebook menampilkan gambarnya; pengunjung melihat domain tujuan
// dengan jelas lalu menekan tombol Lanjut sendiri.

const SERVICE_LABEL = {
  isgd: "is.gd",
  clck: "clck.ru",
  spoo: "spoo.me",
  tinyurl: "TinyURL",
};

// TLD beneran (negara + umum). Ini yang menolak "www.ww" — "ww" bukan TLD.
const TLDS = new Set(
  (
    "com net org info biz name pro xyz top site online store shop app dev io ai co me tv cc " +
    "link click live world today news blog page website space fun life club vip guru tech " +
    "digital network solutions company business media design studio agency group team systems " +
    "ac ad ae af ag ai al am ao aq ar as at au aw ax az ba bb bd be bf bg bh bi bj bm bn bo bq " +
    "br bs bt bw by bz ca cc cd cf cg ch ci ck cl cm cn co cr cu cv cw cx cy cz de dj dk dm do " +
    "dz ec ee eg er es et eu fi fj fk fm fo fr ga gd ge gf gg gh gi gl gm gn gp gq gr gs gt gu " +
    "gw gy hk hm hn hr ht hu id ie il im in io iq ir is it je jm jo jp ke kg kh ki km kn kp kr " +
    "kw ky kz la lb lc li lk lr ls lt lu lv ly ma mc md me mf mg mh mk ml mm mn mo mp mq mr ms " +
    "mt mu mv mw mx my mz na nc ne nf ng ni nl no np nr nu nz om pa pe pf pg ph pk pl pm pn pr " +
    "ps pt pw py qa re ro rs ru rw sa sb sc sd se sg sh si sj sk sl sm sn so sr ss st su sv sx " +
    "sy sz tc td tf tg th tj tk tl tm tn to tr tt tv tw tz ua ug uk um us uy uz va vc ve vg vi " +
    "vn vu wf ws ye yt za zm zw gov edu mil int"
  ).split(/\s+/),
);

/** Normalisasi + validasi URL lengkap. Mengembalikan { url } atau { error }. */
function parseUrl(raw) {
  let text = String(raw || "").trim();
  if (!text) return { error: "Tempel dulu link-nya, beb." };
  if (/\s/.test(text)) {
    return { error: "Link-nya ada spasinya — kayaknya kepotong. Tempel ulang yang lengkap ya." };
  }
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) text = `https://${text}`;
  let u;
  try {
    u = new URL(text);
  } catch {
    return { error: "Itu belum kelihatan kayak link, beb. Tempel alamat lengkapnya ya." };
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") {
    return { error: "Cuma link http/https yang bisa dipendekkan." };
  }
  const host = u.hostname.toLowerCase();
  const labels = host.split(".");
  const tld = labels[labels.length - 1] || "";
  if (
    labels.length < 2 ||
    labels.some((l) => !/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(l)) ||
    !TLDS.has(tld)
  ) {
    return { error: `"${host}" belum alamat lengkap, beb — link-nya kepotong tuh. Tempel yang utuh ya.` };
  }
  return { url: u.toString() };
}

const UA =
  "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36";
const TOKEN_CHARS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

/** Token acak buat alias / parameter unik, baru tiap percobaan. */
function randomToken(length) {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  let out = "";
  for (const b of bytes) out += TOKEN_CHARS.charAt(b % TOKEN_CHARS.length);
  return out;
}

/**
 * URL tujuan + parameter unik, buat layanan tanpa alias (clck.ru/TinyURL).
 * Shortener-nya melihat alamat yang beda, jadi hasil pendeknya beda juga,
 * tapi halaman yang kebuka tetap sama. Fragment (#...) tetap utuh.
 */
function withUniqueParam(url, token) {
  const u = new URL(url);
  u.searchParams.set("_s", token);
  return u.toString();
}

/** Satu panggilan ke satu layanan. { shortUrl } atau { error, fatal? }. */
async function callService(service, url, alias) {
  const enc = encodeURIComponent(url);
  const opts = { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(12000) };
  try {
    if (service === "isgd") {
      const q = `https://is.gd/create.php?format=simple&url=${enc}${
        alias ? `&shorturl=${encodeURIComponent(alias)}` : ""
      }`;
      const r = await fetch(q, opts);
      const body = (await r.text()).trim();
      if (/^https:\/\/is\.gd\/\S+$/.test(body)) return { shortUrl: body };
      if (alias && /already|taken|in use|exists/i.test(body)) {
        return { error: `Nama "${alias}" udah dipakai orang di is.gd. Coba nama lain ya.`, fatal: true };
      }
      return { error: body.startsWith("Error") ? body : `is.gd jawab ${r.status}` };
    }
    if (service === "clck") {
      const r = await fetch(`https://clck.ru/--?url=${enc}`, opts);
      const body = (await r.text()).trim();
      if (/^https:\/\/clck\.ru\/\S+$/.test(body)) return { shortUrl: body };
      return { error: `clck.ru jawab ${r.status}` };
    }
    if (service === "spoo") {
      const form = new URLSearchParams({ url });
      if (alias) form.set("alias", alias);
      const r = await fetch("https://spoo.me/", {
        method: "POST",
        headers: {
          "User-Agent": UA,
          Accept: "application/json",
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: form.toString(),
        signal: AbortSignal.timeout(12000),
      });
      const body = await r.text();
      let parsed = {};
      try { parsed = JSON.parse(body); } catch { /* bukan JSON */ }
      if (parsed.short_url) return { shortUrl: parsed.short_url.replace(/^http:/, "https:") };
      if (alias && (parsed.AliasError || /alias/i.test(parsed.error || ""))) {
        return { error: `Nama "${alias}" udah dipakai atau ditolak spoo.me. Coba nama lain ya.`, fatal: true };
      }
      return { error: parsed.error || `spoo.me jawab ${r.status}` };
    }
    // tinyurl
    const r = await fetch(`https://tinyurl.com/api-create.php?url=${enc}`, opts);
    const body = (await r.text()).trim();
    if (/^https:\/\/tinyurl\.com\/\S+$/.test(body)) return { shortUrl: body };
    return { error: `TinyURL jawab ${r.status}` };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "nggak nyambung" };
  }
}

function reply(statusCode, data) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
    body: JSON.stringify(data),
  };
}
const fail = (error, tried = []) => reply(200, { ok: false, link: null, error, tried });
const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Asal situs ini sendiri, dari request-nya (bukan alamat yang diketik mati). */
function originOf(event) {
  const h = event.headers || {};
  const host = String(h.host || "").toLowerCase();
  if (/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?(:\d{1,5})?$/.test(host)) {
    const proto = String(h["x-forwarded-proto"] || "").split(",")[0].trim();
    return `${proto === "http" ? "http" : "https"}://${host}`;
  }
  return String(process.env.URL || "").replace(/\/$/, "");
}

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return reply(405, { ok: false, error: "POST saja." });
  let args;
  try { args = JSON.parse(event.body || "{}"); }
  catch { return fail("Permintaannya nggak kebaca, beb. Coba lagi ya."); }

  const parsed = parseUrl(str(args.url, 2000));
  if (parsed.error) return fail(parsed.error);
  const url = parsed.url;

  const customAlias = str(args.alias, 40);
  if (customAlias && !/^[A-Za-z0-9_-]+$/.test(customAlias)) {
    return fail("Nama pendek cuma boleh huruf, angka, - dan _ ya, beb.");
  }
  const unique = args.unique !== false; // default aktif
  const wanted = ["auto", "isgd", "clck", "spoo", "tinyurl"].includes(args.service)
    ? args.service
    : "auto";
  const seen = new Set(Array.isArray(args.seen) ? args.seen.filter((s) => typeof s === "string") : []);

  const title = str(args.title, 160);
  const description = str(args.description, 500);
  let imageUrl = "";
  if (str(args.imageUrl, 2000)) {
    const parsedImage = parseUrl(str(args.imageUrl, 2000));
    if (parsedImage.error) {
      return fail("Link gambarnya belum bener, beb. Tempel alamat gambarnya langsung ya, mis. i.imgur.com/xxxx.jpg.");
    }
    imageUrl = parsedImage.url;
  }
  // Video latar opsional: cuma file MP4/WebM langsung yang diterima.
  // Link halaman YouTube/TikTok/Drive bukan file video, jadi browser
  // nggak bisa memutarnya sebagai latar — tolak di sini dengan jelas.
  let videoUrl = "";
  if (str(args.videoUrl, 2000)) {
    const parsedVideo = parseUrl(str(args.videoUrl, 2000));
    if (parsedVideo.error || !/\.(mp4|webm)$/i.test(new URL(parsedVideo.url || "https://x.co/").pathname)) {
      return fail("Link video background-nya harus file MP4/WebM langsung yang publik, beb, mis. https://…/latar.mp4 — bukan link halaman YouTube/TikTok/Drive.");
    }
    videoUrl = parsedVideo.url;
  }

  // Preview: bangun alamat halaman /p di situs ini, lalu alamat itulah
  // yang dipendekkan. Jalan kalau gambar dan/atau video latar diisi;
  // tanpa dua-duanya saklarnya nggak berpengaruh dan short link tetap
  // redirect langsung seperti sebelumnya.
  let previewUrl = "";
  if (args.preview === true && (imageUrl || videoUrl)) {
    const berkredensial = (x) => { const v = new URL(x); return v.username || v.password; };
    if (berkredensial(url) || (imageUrl && berkredensial(imageUrl)) || (videoUrl && berkredensial(videoUrl))) {
      return fail("Link-nya ada nama pengguna di depannya (sebelum tanda @), beb — itu menyamarkan alamat aslinya, jadi nggak bisa dibikinkan preview. Tempel alamat polosnya ya.");
    }
    const origin = originOf(event);
    if (!origin) {
      return fail("Servernya nggak tahu alamatnya sendiri, beb, jadi halaman preview nggak bisa dibuat. Matikan saklar preview-nya dulu ya.");
    }
    const params = new URLSearchParams({ u: url });
    if (title) params.set("t", title);
    if (description) params.set("d", description);
    if (imageUrl) params.set("i", imageUrl);
    if (videoUrl) params.set("v", videoUrl);
    previewUrl = `${origin}/p?${params}`;
    if (previewUrl.length > 2000) {
      return fail("Alamat preview-nya kepanjangan buat dipendekkan, beb. Pendekkan deskripsinya, atau pakai link tujuan/gambar/video yang lebih ringkas ya.");
    }
  }
  const shortenTarget = previewUrl || url;

  // Alias custom cuma didukung is.gd & spoo.me. Layanan pilihan dicoba
  // duluan; kalau nggak nyambung, sisanya jadi cadangan otomatis.
  let order;
  if (customAlias) {
    order = wanted === "spoo" ? ["spoo", "isgd"] : ["isgd", "spoo"];
  } else if (wanted === "auto") {
    order = ["isgd", "clck", "spoo", "tinyurl"];
  } else {
    order = [wanted, ...["isgd", "clck", "spoo", "tinyurl"].filter((s) => s !== wanted)];
  }

  const tried = [];
  let lastError = "";
  for (const service of order) {
    tried.push(SERVICE_LABEL[service]);
    const supportsAlias = service === "isgd" || service === "spoo";
    // Mode beda boleh ngulang: alias acak bisa bentrok, atau hasilnya
    // kebetulan sama dengan yang lama — tinggal ganti token.
    const maxAttempts = unique ? 3 : 1;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      let targetUrl = shortenTarget;
      let alias = supportsAlias ? customAlias : "";
      if (unique) {
        if (supportsAlias) {
          // Nama sendiri tetap kebaca, cuma dikasih ekor acak pendek.
          alias = customAlias ? `${customAlias.slice(0, 28)}-${randomToken(5)}` : randomToken(8);
        } else {
          targetUrl = withUniqueParam(shortenTarget, randomToken(8));
        }
      }
      const result = await callService(service, targetUrl, alias);
      if (result.shortUrl) {
        if (unique && seen.has(result.shortUrl)) {
          lastError = "hasilnya sama dengan yang lama";
          continue;
        }
        return reply(200, {
          ok: true,
          tried,
          error: null,
          link: {
            originalUrl: url,
            shortUrl: result.shortUrl,
            service: SERVICE_LABEL[service],
            title,
            description,
            imageUrl,
            videoUrl,
            previewUrl,
            createdAt: new Date().toISOString(),
          },
        });
      }
      lastError = result.error;
      if (result.fatal) {
        // Alias ditolak: token acak tinggal diganti; nama persis pilihan
        // pengguna dikabarin apa adanya.
        if (unique) { lastError = "nama acaknya bentrok terus"; continue; }
        return fail(result.error, tried);
      }
      break; // layanannya lagi nggak nyambung — lanjut ke cadangan
    }
  }
  return fail(
    `Semua layanan lagi nggak bisa dihubungi dari server (${tried.join(", ")}). ` +
      `Tunggu sebentar terus pencet lagi ya, beb. Terakhir: ${lastError}`,
    tried,
  );
};

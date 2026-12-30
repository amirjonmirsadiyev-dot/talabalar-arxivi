/* Kinoteatr kassasi. Hamma ma'lumot brauzer ichidagi PostgreSQL'da (PGlite), sahifa yangilansa baza boshidan yaraladi. */
(() => {
  const $ = (s, e = document) => e.querySelector(s), oyna = $("#oyna");
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const M = Object.fromEntries(MAVZULAR.map((m) => [m.id, m]));
  const pul = (x) => Math.round(x).toLocaleString("ru-RU").replace(/\u00a0/g, " ") + " so'm";
  const soat = (t) => t.slice(11, 16), kunNomi = (t) => t.slice(8, 10) + "." + t.slice(5, 7);
  const SOZ = /\b(SELECT|FROM|WHERE|JOIN|LEFT|ON|GROUP BY|ORDER BY|HAVING|LIMIT|AS|AND|OR|NOT|IN|IS|NULL|INSERT INTO|VALUES|UPDATE|SET LOCAL ROLE|SET|DELETE|CREATE|TABLE|ALTER|ADD COLUMN|DROP|BEGIN|COMMIT|ROLLBACK|UNION ALL|UNION|EXCEPT|INTERSECT|CASE|WHEN|THEN|ELSE|END|DESC|BETWEEN|CHECK|PRIMARY KEY|DISTINCT|COUNT|SUM|ROUND|MIN|MAX|AVG)\b/g;
  const boya = (s) => s.split(/(--.*|'(?:[^']|'')*')/).map((b, i) => i % 2 ? (b[0] === "-" ? `<em>${esc(b)}</em>` : `<i>${esc(b)}</i>`) : esc(b).replace(SOZ, "<b>$1</b>")).join("");
  let baza, tanlangan = { seans: null, orin: null };

  /* ---------- baza ---------- */
  const skript = (src) => new Promise((ok, yoq) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => yoq(Error(src + " ochilmadi")); document.head.append(s); });
  const och = async (b64) => {
    const b = Uint8Array.fromBase64 ? Uint8Array.fromBase64(b64) : Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  };
  let qismlar;
  async function yangiBaza() {
    qismlar ??= (async () => {
      await Promise.all(["pg", "pg-wasm", "pg-data", "pg-initdb"].map((f) => skript(`pg/${f}.js`)));
      const [w, d, i] = await Promise.all([och(PGF.wasm), och(PGF.data), och(PGF.initdb)]);
      window.PGF = null;
      return { pgliteWasmModule: await WebAssembly.compile(w), fsBundle: new Blob([d]), initdbWasmModule: await WebAssembly.compile(i) };
    })();
    const q = await qismlar, b = await PG.PGlite.create({ ...q, parsers: { 1114: (v) => v, 1082: (v) => v } });
    const d = -new Date().getTimezoneOffset(), z = (n) => String(n).padStart(2, "0"), a = Math.abs(d);
    await b.exec(`SET TIME ZONE INTERVAL '${d < 0 ? "-" : "+"}${z(Math.floor(a / 60))}:${z(a % 60)}' HOUR TO MINUTE`);
    for (const q of KINO_SQL) await b.exec(q.matn);
    return b;
  }

  /* ---------- so'rov yuborish va yon oynada ko'rsatish ---------- */
  function yon(sql, idlar, holat, xato) {
    $("#ySql").innerHTML = boya(sql);
    $("#yMavzu").innerHTML = idlar.map((i) => `<a href="#mavzular/${i}">${esc(M[i].nom)}<small>${i[0] === "M" ? "Ma'ruza" : "Amaliy"} mavzusi</small></a>`).join("");
    const h = $("#yHolat"); h.textContent = holat; h.className = xato ? "xato" : "";
  }
  const toza = (e) => e.message.replace(/^error: /i, "");
  async function sor(sql, idlar, qiymat = [], jim) {
    const korin = sql.replace(/\$(\d+)/g, (_, n) => { const v = qiymat[n - 1]; return typeof v === "number" ? v : `'${v}'`; });
    const t = performance.now();
    try {
      const r = await baza.query(sql, qiymat);
      if (!jim) yon(korin, idlar, `${r.rows.length} qator, ${Math.max(1, Math.round(performance.now() - t))} ms`);
      return r.rows;
    } catch (e) { if (!jim) yon(korin, idlar, "Baza rad etdi: " + toza(e), true); throw e; }
  }
  async function erkin(sql) { // bir nechta buyruq: oxirgi natija qaytadi, xatodan keyin tranzaksiya yopiladi
    try { return { r: (await baza.exec(sql)).filter((x) => x.fields.length).at(-1) }; }
    catch (e) { return { xato: toza(e) }; }
    finally { await baza.exec("ROLLBACK").catch(() => {}); }
  }
  const qiymat = (v) => v === null ? "NULL" : typeof v === "object" ? JSON.stringify(v) : /^\d{4}-\d\d-\d\d \d\d:\d\d/.test(v) ? String(v).slice(0, 16) : v;
  const jadval = (r) => !r ? `<p>Buyruq bajarildi, chiqadigan qator yo'q.</p>` : `<div class="jad" tabindex="0"><table><thead><tr>${r.fields.map((f) => `<th>${esc(f.name)}</th>`).join("")}</tr></thead><tbody>${r.rows.slice(0, 200).map((q) => `<tr>${r.fields.map((f) => `<td class="r">${esc(qiymat(q[f.name]))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>${r.rows.length ? "" : "<p>Shartga mos qator topilmadi.</p>"}`;
  const natija = ({ r, xato }) => xato ? `<p class="xabar xato">Baza rad etdi: ${esc(xato)}</p>` : jadval(r);

  /* ---------- kassa ---------- */
  const S_SEANS = `SELECT id, film, yosh, zal, boshlanish, narx, bosh
FROM v_seans
WHERE boshlanish > LOCALTIMESTAMP
ORDER BY boshlanish`;
  async function kassa() {
    const sn = await sor(S_SEANS, ["A5", "M2"]);
    if (!sn.some((s) => s.id === tanlangan.seans)) tanlangan = { seans: null, orin: null };
    let kun = "";
    oyna.innerHTML = `<h1>Kassa</h1><p class="izoh">Seansni tanla, keyin bo'sh o'rindiqni bos. Yon oynada bazaga ketgan so'rov va u qaysi mavzudan ekani chiqadi.</p>
      <div class="kassa"><div>${sn.map((s) => `${kun !== kunNomi(s.boshlanish) ? `<p class="kun">${kun = kunNomi(s.boshlanish)}</p>` : ""}<button class="seans" data-seans="${s.id}" aria-pressed="${s.id === tanlangan.seans}">
        <b>${soat(s.boshlanish)}</b><span>${esc(s.film)}${s.yosh ? ` ${s.yosh}+` : ""}<small>${esc(s.zal)}, ${pul(s.narx)}</small></span><small data-bosh="${s.id}">${s.bosh} bo'sh</small></button>`).join("") || "<p>Kelgusi seans yo'q.</p>"}</div>
      <div id="zal">${tanlangan.seans ? "" : `<p class="yuk">Chapdan seansni tanla.</p>`}</div></div>`;
    if (tanlangan.seans) await zal(true);
  }
  async function zal(jim) {
    const q = await sor(`SELECT o.qator, o.raqam, o.turi, c.id AS chipta
FROM seans s
JOIN orindiq o ON o.zal_id = s.zal_id
LEFT JOIN chipta c
  ON c.seans_id = s.id AND c.orindiq_id = o.id
  AND c.holat = 'sotilgan'
WHERE s.id = $1
ORDER BY o.qator, o.raqam`, ["A1", "M4"], [tanlangan.seans], jim);
    const [s] = await sor("SELECT * FROM v_seans WHERE id = $1", [], [tanlangan.seans], true);
    const qat = Object.groupBy ? Object.groupBy(q, (o) => o.qator) : q.reduce((a, o) => ((a[o.qator] ??= []).push(o), a), {});
    const n = Math.max(...Object.values(qat).map((x) => x.length));
    $("#zal").innerHTML = `<h2>${esc(s.film)}</h2><p class="yuk">${esc(s.zal)}, ${kunNomi(s.boshlanish)} soat ${soat(s.boshlanish)}, ${pul(s.narx)}</p>
      <div class="ekran"><i></i><small>Ekran</small></div>
      <div class="zal" style="--n:${n}">${Object.entries(qat).map(([h, os]) => `<div class="qat"><span>${h}</span>${os.map((o) => `<button class="orin${o.chipta ? " band" : ""}" data-orin="${h}${o.raqam}" ${o.chipta ? `data-chipta="${o.chipta}"` : ""} aria-pressed="${tanlangan.orin === h + o.raqam}" aria-label="${h}${o.raqam}, ${o.chipta ? "band" : "bo'sh"}">${o.raqam}</button>`).join("")}</div>`).join("")}</div>
      <p class="belgi"><span><i></i>Bo'sh</span><span><i class="b"></i>Band</span><span><i class="t"></i>Tanlangan</span></p><div id="amal" aria-live="polite"></div>`;
    document.querySelectorAll(".seans").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.seans === tanlangan.seans));
    const k = $(`[data-bosh="${s.id}"]`); if (k) k.textContent = s.bosh + " bo'sh";
  }
  async function sotuv() {
    const mj = await sor("SELECT id, ism, EXTRACT(YEAR FROM AGE(tugilgan))::int AS yosh FROM mijoz ORDER BY id", [], [], true);
    const ks = await sor("SELECT id, ism FROM xodim WHERE lavozim = 'Kassir' ORDER BY id", [], [], true);
    $("#amal").innerHTML = `<form class="sotuv" id="sotForm"><label>Mijoz<select name="mijoz">${mj.map((m) => `<option value="${m.id}">${esc(m.ism)}, ${m.yosh} yosh</option>`).join("")}</select></label>
      <label>Kassir<select name="kassir">${ks.map((k) => `<option value="${k.id}">${esc(k.ism)}</option>`).join("")}</select></label>
      <label>To'lov<select name="tolov"><option>karta</option><option>naqd</option><option>onlayn</option></select></label>
      <button class="tugma asos">${tanlangan.orin} joyini sotish</button></form><div id="xabar"></div>`;
  }
  async function bandOrin(id) {
    const [c] = await sor("SELECT * FROM v_chek WHERE id = $1", ["M2", "M5"], [id]);
    $("#amal").innerHTML = `<div class="sotuv"><p>${esc(c.orin)} band: ${esc(c.mijoz)}, ${pul(c.narx)}, ${esc(c.tolov)}.</p>
      <button class="tugma" data-qayta="${c.orin}">Qayta sotib ko'rish</button><button class="tugma" data-bekor="${c.id}">Chiptani bekor qilish</button></div><div id="xabar"></div>`;
  }
  const S_SOT = "SELECT chipta_sot($1, $2, $3, $4, $5, $6) AS raqam";
  async function sot(mijoz, kassir, tolov) {
    const [, q, r] = tanlangan.orin.match(/^(\D+)(\d+)$/);
    try {
      const [{ raqam }] = await sor(S_SOT, ["M11", "M14"], [tanlangan.seans, q, +r, mijoz, kassir, tolov]);
      const [c] = await sor("SELECT * FROM v_chek WHERE id = $1", [], [raqam], true);
      tanlangan.orin = null; await zal(true);
      $("#amal").innerHTML = `<div class="chek"><div><b>${esc(c.film)}</b><br>${esc(c.zal)}, ${kunNomi(c.boshlanish)} soat ${soat(c.boshlanish)}<br>${esc(c.mijoz)}<br>${pul(c.narx)}, ${esc(c.tolov)}</div><div><strong>${esc(c.orin)}</strong>№ ${c.id}</div></div>`;
    } catch (e) { $("#xabar").innerHTML = `<p class="xabar xato">Baza rad etdi: ${esc(toza(e))}</p>`; }
  }

  /* ---------- hisobot ---------- */
  const HISOBOT = [
    { nom: "Filmlar bo'yicha tushum", m: ["A7"], f: pul, sql: `SELECT f.nom, SUM(c.narx) AS qiymat
FROM chipta c
JOIN seans s ON s.id = c.seans_id
JOIN film f  ON f.id = s.film_id
WHERE c.holat = 'sotilgan'
GROUP BY f.nom
ORDER BY qiymat DESC
LIMIT 8` },
    { nom: "Zallar necha foiz band", m: ["A7", "A8"], f: (x) => x + "%", max: 100, sql: `SELECT zal AS nom,
       ROUND(100.0 * SUM(sotilgan) / SUM(sotilgan + bosh), 1) AS qiymat
FROM v_seans
GROUP BY zal
ORDER BY qiymat DESC` },
    { nom: "To'lov turi bo'yicha chiptalar", m: ["A7"], f: (x) => x + " ta", sql: `SELECT tolov AS nom, COUNT(*) AS qiymat
FROM chipta
WHERE holat = 'sotilgan'
GROUP BY tolov
ORDER BY qiymat DESC` },
    { nom: "Eng ko'p chipta olgan mijozlar", m: ["A7"], f: (x) => x + " ta", sql: `SELECT m.ism AS nom, COUNT(*) AS qiymat
FROM chipta c
JOIN mijoz m ON m.id = c.mijoz_id
WHERE c.holat = 'sotilgan'
GROUP BY m.id, m.ism
ORDER BY qiymat DESC, m.ism
LIMIT 5` }];
  async function hisobot() {
    const [k] = await sor(`SELECT
  SUM(narx) FILTER (WHERE holat = 'sotilgan') AS tushum,
  COUNT(*) FILTER (WHERE holat = 'sotilgan') AS sotilgan,
  COUNT(*) FILTER (WHERE holat = 'bekor') AS bekor,
  ROUND(AVG(narx), 0) AS ortacha
FROM chipta`, ["A8", "A7"]);
    const g = await Promise.all(HISOBOT.map((h) => sor(h.sql, [], [], true)));
    oyna.innerHTML = `<h1>Hisobot</h1><p class="izoh">Sonlar shu ondagi bazadan olinadi. Kassada chipta sotib qaytsang, ular o'zgaradi.</p>
      <div class="kpi"><div><b>${pul(k.tushum)}</b><span>umumiy tushum</span></div><div><b>${k.sotilgan}</b><span>sotilgan chipta</span></div><div><b>${k.bekor}</b><span>bekor qilingan</span></div><div><b>${pul(k.ortacha)}</b><span>o'rtacha narx</span></div></div>
      <div class="chartlar">${HISOBOT.map((h, i) => { const mx = h.max || Math.max(...g[i].map((x) => +x.qiymat));
        return `<section><div class="chart-bosh"><h3>${esc(h.nom)}</h3><button class="tugma kichik" data-hsql="${i}">SQL</button></div>${g[i].map((x) => `<div class="ust" title="${esc(x.nom)}: ${h.f(x.qiymat)}"><span>${esc(x.nom)}</span><div><i style="width:calc((100% - 112px) * ${x.qiymat / mx})"></i><em>${h.f(x.qiymat)}</em></div></div>`).join("")}</section>`; }).join("")}</div>`;
  }

  /* ---------- mavzular ---------- */
  function mavzular(id) {
    const qator = (m) => `<details class="mvz" id="m-${m.id}"${m.id === id ? " open" : ""}><summary><b>${m.id}</b><span>${esc(m.nom)}<small>${esc(m.qayer)}</small></span></summary>
      <div class="ich"><p>${esc(m.matn)}</p>${m.sql || m.kod ? `<pre class="kod" tabindex="0"><code>${m.sql ? boya(m.sql) : esc(m.kod)}</code></pre>` : ""}${m.jadval ? jadval({ fields: m.jadval[0].map((name) => ({ name })), rows: m.jadval.slice(1).map((r) => Object.fromEntries(r.map((c, i) => [m.jadval[0][i], c]))) }) : ""}
      ${m.sql ? `<div class="qator"><button class="tugma asos" data-yur="${m.id}">Ishga tushir</button><button class="tugma" data-tahrir="${m.id}">O'zgartirib ko'rish</button></div>` : ""}${m.filial ? `<div class="qator"><button class="tugma asos" data-filial="${m.id}">Ikkala filialdan so'ra</button></div>` : ""}<div class="chiq" aria-live="polite"></div></div></details>`;
    const n = MAVZULAR.filter((m) => !m.nazariya).length;
    oyna.innerHTML = `<h1>Qaysi qismi qaysi mavzudan</h1><p class="izoh">Mavzu nomlari HEMIS'dagi Ma'lumotlar bazasi fanidan olingan. ${MAVZULAR.length} ta mavzudan ${n} tasi loyihada ishlatilgan, qolgan ${MAVZULAR.length - n} tasi faqat tushuntirilgan.</p>
      <h2>Ma'ruza mavzulari</h2><div style="margin:10px 0 34px">${MAVZULAR.filter((m) => m.id[0] === "M").map(qator).join("")}</div><h2>Amaliy mavzular</h2><div style="margin-top:10px">${MAVZULAR.filter((m) => m.id[0] === "A").map(qator).join("")}</div>
      <p class="pas">Mavzularni loyihaga moslash va M, A raqamlari shu sahifa uchun qilingan, HEMIS'da raqam yo'q. HEMIS'da ikki marta turgan mavzular bittadan olindi, imlo xatolari tuzatildi.</p>`;
    if (id) $(`#m-${id}`)?.scrollIntoView({ block: "start" }), scrollBy(0, -80);
  }
  let filialB;
  async function filial(chiq) {
    chiq.innerHTML = `<p class="yuk">Ikkinchi baza ishga tushmoqda.</p>`;
    filialB ??= yangiBaza().then(async (b) => (await b.exec("UPDATE chipta SET holat = 'bekor' WHERE id % 3 = 0"), b)); // sonlari farq qilsin
    const b2 = await filialB, s = "SELECT COUNT(*) AS chipta, SUM(narx) AS tushum FROM chipta WHERE holat = 'sotilgan'";
    const j = (await Promise.all([baza, b2].map((b) => b.query(s)))).map((r) => r.rows[0]);
    yon(s, ["M15"], "Ikkita alohida bazaga yuborildi");
    chiq.innerHTML = jadval({ fields: ["filial", "chipta", "tushum"].map((name) => ({ name })), rows: [...j.map((x, i) => ({ filial: `${i + 1}-filial`, chipta: x.chipta, tushum: pul(x.tushum) })), { filial: "Jami", chipta: +j[0].chipta + +j[1].chipta, tushum: pul(+j[0].tushum + +j[1].tushum) }] });
  }

  /* ---------- SQL yozish ---------- */
  function sqlOyna(id) {
    const m = M[id]?.sql ? M[id] : M.M8;
    oyna.innerHTML = `<h1>SQL yozib ko'r</h1><p class="izoh">Xohlagan so'rovni yoz. Buzib qo'yishdan qo'rqma: baza faqat shu oynada, bitta tugma bilan boshidan tiklanadi.</p>
      <div class="sqlo"><label>Tayyor misol<select id="misol">${MAVZULAR.filter((x) => x.sql).map((x) => `<option value="${x.id}"${x === m ? " selected" : ""}>${x.id}. ${esc(x.nom)}</option>`).join("")}</select></label>
      <label>So'rov<textarea id="matn" spellcheck="false">${esc(m.sql)}</textarea></label><div class="qator"><button class="tugma asos" id="yur">Ishga tushir</button><button class="tugma" id="tikla">Bazani boshidan yarat</button></div><div class="chiq" id="chiq" aria-live="polite"></div></div>`;
  }

  /* ---------- sxema ---------- */
  const JOY = { janr: [10, 20], film_janr: [10, 160], film: [290, 20], mijoz: [290, 270], xodim: [290, 410], seans: [570, 40], chipta: [570, 260], narx_tarixi: [850, 10], zal: [850, 175], orindiq: [850, 325] };
  async function sxema() {
    const u = await sor(`SELECT table_name AS jadval, column_name AS ustun
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name NOT LIKE 'v\\_%'
ORDER BY table_name, ordinal_position`, ["A2", "M3", "M9"]);
    const f = await sor(`SELECT conrelid::regclass::text AS dan, confrelid::regclass::text AS ga, a.attname AS ustun FROM pg_constraint c JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1] WHERE contype = 'f'`, [], [], true);
    const T = {}; for (const x of u) if (JOY[x.jadval]) (T[x.jadval] ??= []).push(x.ustun);
    const W = 210, H = (j) => 38 + T[j].length * 20, B = (j) => ({ x: JOY[j][0], y: JOY[j][1], h: H(j) });
    const chiziq = f.map(({ dan, ga }) => { const a = B(dan), b = B(ga);
      if (a.x === b.x) { const p = a.y > b.y, x = a.x + W / 2, y1 = p ? a.y : a.y + a.h, y2 = p ? b.y + b.h : b.y; return `<path d="M${x} ${y1}V${y2}"/><text class="c" x="${x + 6}" y="${y1 + (p ? -5 : 15)}">∞</text><text class="c" x="${x + 6}" y="${y2 + (p ? 15 : -5)}">1</text>`; }
      const o = b.x > a.x, x1 = o ? a.x + W : a.x, x2 = o ? b.x : b.x + W, mx = (x1 + x2) / 2;
      const ust = Math.max(a.y, b.y), past = Math.min(a.y + a.h, b.y + b.h), y = past - ust > 30 ? (ust + past) / 2 : null, y1 = y ?? a.y + a.h / 2, y2 = y ?? b.y + b.h / 2;
      return `<path d="M${x1} ${y1}H${mx}V${y2}H${x2}"/><text class="c" x="${o ? x1 + 5 : x1 - 16}" y="${y1 - 5}">∞</text><text class="c" x="${o ? x2 - 12 : x2 + 5}" y="${y2 - 5}">1</text>`; }).join("");
    const fk = new Set(f.map((x) => x.dan + x.ustun));
    oyna.innerHTML = `<h1>Baza sxemasi</h1><p class="izoh">${Object.keys(T).length} ta jadval. Jadvalni bossang, ichidagi birinchi qatorlar chiqadi. Chiziqdagi 1 va ∞ belgisi "bittaga ko'p" bog'lanishni bildiradi.</p>
      <div class="er" tabindex="0"><svg viewBox="0 0 1070 560" role="img" aria-label="Jadvallar va ular orasidagi bog'lanishlar">${chiziq}${Object.keys(T).map((j) => { const { x, y, h } = B(j);
        return `<g data-jadval="${j}" tabindex="0" role="button" aria-label="${j} jadvalini ko'rish"><rect x="${x}" y="${y}" width="${W}" height="${h}" rx="8"/><path d="M${x} ${y + 28}h${W}"/><rect class="bosh" x="${x}" y="${y}" width="${W}" height="28" rx="8"/><text class="nom" x="${x + 12}" y="${y + 19}">${j}</text>${T[j].map((c, i) => `<text class="${c === "id" || fk.has(j + c) ? "k" : ""}" x="${x + 12}" y="${y + 47 + i * 20}">${c}${c === "id" ? "  PK" : fk.has(j + c) ? "  FK" : ""}</text>`).join("")}</g>`; }).join("")}</svg></div>
      <div id="jNatija" aria-live="polite"></div>
      <h2>Uch bosqichli arxitektura</h2><div class="uch"><div><b>Tashqi</b><span>v_seans, v_chek: kassir va mijoz ko'radigan ko'rinish</span></div><div><b>Konseptual</b><span>${Object.keys(T).length} ta jadval va ular orasidagi bog'lanishlar</span></div><div><b>Ichki</b><span>Indekslar: bitta_orin, seans_vaqti, chipta_mijoz</span></div></div>
      <p class="pas">Loyiha g'oyasi Amirjonning "Kinoteatr chiptalarini sotish tizimi" individual ishidan (SATT 0125). Bu yangi variantni Claude (sun'iy intellekt) qurgan. Mijoz va xodimlar o'ylab topilgan. Baza dasturi: PGlite 0.6.4 (Apache 2.0) va PostgreSQL.</p>`;
  }

  /* ---------- boshqaruv ---------- */
  const OYNA = { kassa, hisobot, mavzular, sql: sqlOyna, baza: sxema };
  async function yol() {
    const [t, id] = location.hash.slice(1).split("/"), n = OYNA[t] ? t : "kassa";
    document.querySelectorAll("#tablar a").forEach((a) => a.hash === "#" + n ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    scrollTo(0, 0); await OYNA[n](id);
  }
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-seans],[data-orin],[data-bekor],[data-qayta],[data-hsql],[data-yur],[data-tahrir],[data-filial],[data-jadval],#yur,#tikla"); if (!b || !baza) return;
    const d = b.dataset;
    if (d.seans) { tanlangan = { seans: +d.seans, orin: null }; await zal(); if (innerWidth < 721) $("#zal").scrollIntoView({ block: "start" }); }
    else if (d.orin) { tanlangan.orin = d.orin; document.querySelectorAll(".orin").forEach((o) => o.setAttribute("aria-pressed", o === b)); d.chipta ? await bandOrin(+d.chipta) : await sotuv(); }
    else if (d.qayta) await sot(1, 2, "karta");
    else if (d.bekor) { await sor("UPDATE chipta SET holat = 'bekor' WHERE id = $1 RETURNING id, holat", ["M10"], [+d.bekor]); tanlangan.orin = null; await zal(true); $("#amal").innerHTML = `<p class="xabar yaxshi">Chipta bekor qilindi, o'rindiq yana bo'sh.</p>`; }
    else if (d.hsql) { const h = HISOBOT[d.hsql]; await sor(h.sql, h.m); }
    else if (d.yur) { const m = M[d.yur], chiq = $(".chiq", b.closest(".ich")), n = await erkin(m.sql); yon(m.sql, [m.id], n.xato ? "Baza rad etdi: " + n.xato : "Bajarildi", n.xato); chiq.innerHTML = natija(n); }
    else if (d.tahrir) location.hash = "sql/" + d.tahrir;
    else if (d.filial) { b.disabled = true; await filial($(".chiq", b.closest(".ich"))); b.disabled = false; }
    else if (d.jadval) { const r = await erkin(`SELECT * FROM ${d.jadval} LIMIT 5`); yon(`SELECT * FROM ${d.jadval} LIMIT 5`, ["M8"], "Bajarildi"); $("#jNatija").innerHTML = `<h3>${d.jadval}: birinchi 5 qator</h3>${natija(r)}<br>`; }
    else if (b.id === "yur") { const s = $("#matn").value, n = await erkin(s); yon(s, [$("#misol").value], n.xato ? "Baza rad etdi: " + n.xato : "Bajarildi", n.xato); $("#chiq").innerHTML = natija(n); }
    else if (b.id === "tikla") { b.disabled = true; const eski = baza; baza = await yangiBaza(); eski.close(); b.disabled = false; $("#chiq").innerHTML = `<p class="xabar yaxshi">Baza boshidan yaratildi.</p>`; }
  });
  document.addEventListener("keydown", (e) => { const g = e.target.closest?.("[data-jadval]"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); g.dispatchEvent(new MouseEvent("click", { bubbles: true })); } });
  document.addEventListener("submit", (e) => { e.preventDefault(); const f = new FormData(e.target); sot(+f.get("mijoz"), +f.get("kassir"), f.get("tolov")); });
  document.addEventListener("change", (e) => { if (e.target.id === "misol") $("#matn").value = M[e.target.value].sql; });
  addEventListener("hashchange", () => baza && yol());
  yangiBaza().then((b) => { baza = b; window.tayyor = true; return yol(); }).catch((e) => { oyna.innerHTML = `<p class="xabar xato">Baza ishga tushmadi: ${esc(e.message)}. Brauzerni yangilab, qaytadan och.</p>`; console.error(e); });
})();

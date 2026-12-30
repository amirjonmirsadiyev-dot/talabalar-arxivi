"use strict";
{
  const $ = (id) => document.getElementById(id);
  const app = $("app"), q = $("q");
  const FANLAR = window.ARXIV.fanlar;
  const TUR = { maruza: "Ma'ruza", amaliy: "Amaliy", loyiha: "Loyiha", guruh: "Guruh loyihalari", mashq: "Mashq" };
  const turlar = (f) => Object.keys(TUR).filter((t) => [...(f.darslar || []), ...(f.ishlar || [])].some((d) => d.tur === t));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const rasm = (d, n, kichik) => `rasm/${d.slug}/${n}${kichik ? "k" : ""}.jpg`;
  const darsNomi = (d) => `${d.num}-${TUR[d.tur].toLowerCase()}${d.qism ? `, ${d.qism}-qism` : ""}`;
  const havola = (f, d) => `#/${f.id}/${d.tur}/${d.id}`;
  // Qidiruvda o' / o` / oʻ farq qilmasin, x va h almashsa, wifi / wi-fi yozilsa ham topilsin.
  const oddiy = (s) => s.toLowerCase().replace(/['`‘’ʻʼ-]/g, "").replace(/x/g, "h");

  const qator = (f, d, fanBilan) => `<li><a class="qator" href="${havola(f, d)}">
    <span class="raqam">${d.num}</span>
    <span><b>${esc(d.nom)}</b><small>${fanBilan ? esc(f.nom) + ", " : ""}${[darsNomi(d), esc(d.sana), `${d.r.length} ta rasm`].filter(Boolean).join(", ")}</small></span>
    <img src="${rasm(d, 1, true)}" alt="" loading="lazy" width="74" height="56"></a></li>`;
  const ishNomi = (h) => (h.tur === "loyiha" ? "Loyiha" : h.tur === "guruh" ? `${h.id.slice(1)}-jamoa` : `${h.id}-${TUR[h.tur].toLowerCase()}`);
  const ishTarkibi = (h) => [h.bloklar?.some((b) => b.kod) && "buyruqlar", h.tur === "guruh" && `${h.jadval.length - 1} talaba`, h.video && "video", h.rasmlar && `${h.rasmlar.length} ta rasm`, h.savol && "topshiriq va yechimi", h.fayllar && (h.tur === "guruh" ? "havolalar" : "fayllar")].filter(Boolean).join(", ");
  const ishQator = (f, h, fanBilan) => `<li><a class="qator" href="#/${f.id}/${h.id}">
    <span class="raqam">${h.tur === "loyiha" ? "★" : esc(h.id.replace(/^g/, ""))}</span><span><b>${esc(h.nom)}</b><small>${fanBilan ? esc(f.nom) + ", " : ""}${ishNomi(h)}: ${ishTarkibi(h)}</small></span>
    ${h.rasmlar ? `<img src="${esc(h.rasmlar[0].src)}" alt="" loading="lazy" width="74" height="56">` : "<span></span>"}</a></li>`;

  // Bosh sahifadagi daftar varag'i: har bir chizma o'z darsini ochadi. k = ko'k, q = qizil, y = yashil ruchka.
  const CHIZMA = [
    ["algebra/maruza/1", "To'plamlar", `<path class="bo" d="M60 21a26 26 0 0 1 0 42a26 26 0 0 1 0-42z"/><circle class="k" cx="45" cy="42" r="26"/><circle class="q" cx="75" cy="42" r="26"/>`],
    ["algebra/maruza/7", "Matritsalar", `<path class="k" d="M34 14H24v56h10M86 14h10v56H86"/><g class="son"><text x="45" y="37">1</text><text x="75" y="37">3</text><text x="45" y="64">0</text><text x="75" y="64">2</text></g>`],
    ["algebra/maruza/13", "Vektorlar", `<path class="och" d="M22 8v66h84"/><path class="k" d="M22 74L88 24M76 25l12-1-4 11"/><path class="q" d="M22 74l40 0M53 69l9 5-9 5"/><path class="y" d="M62 74L88 24" stroke-dasharray="5 5"/>`],
    ["diskret/amaliy/16", "Graf va daraxt", `<path class="k" d="M60 14L34 42M60 14l26 28M34 42L20 70M34 42l14 28M86 42v28"/><g class="tug"><circle cx="60" cy="14" r="6"/><circle cx="34" cy="42" r="6"/><circle cx="86" cy="42" r="6"/><circle cx="20" cy="70" r="6"/><circle cx="48" cy="70" r="6"/><circle cx="86" cy="70" r="6"/></g>`],
    ["diskret/maruza/8", "Funksiya limiti", `<path class="och" d="M18 8v66h90"/><path class="q" d="M18 24h90" stroke-dasharray="5 5"/><path class="k" d="M22 72C32 34 54 29 106 27"/>`],
    ["diskret/maruza/12", "Integral", `<path class="bo" d="M40 74V41C54 22 70 25 88 38V74z"/><path class="och" d="M18 8v66h90"/><path class="k" d="M24 62C44 18 64 20 82 34S100 42 106 32"/><path class="y" d="M40 74V40M88 74V38"/>`],
  ];

  function bosh() {
    const jami = FANLAR.reduce((n, f) => n + (f.darslar || []).reduce((m, d) => m + d.r.length, 0), 0);
    const holat = (f) => turlar(f).map((t) => {
      const son = new Set([...(f.darslar || []), ...(f.ishlar || [])].filter((d) => d.tur === t).map((d) => d.num || d.id)).size;
      return `${son} ta ${TUR[t].toLowerCase().replace("loyihalari", "loyihasi")}`;
    }).join(", ") || "Hali qo'shilmagan";
    return `<section class="hero"><div class="wrap"><div class="matn">
        <h1>3-semestr konspektlari bir joyda</h1>
        <p>Darsni o'tkazib yubordingmi yoki daftaring to'liq emasmi? Fanni tanla, dars raqamini top va varaqla. Hozircha ${jami} ta rasm bor.</p>
      </div><nav class="varaq" aria-label="Mashhur mavzular">${CHIZMA.map(([yol, nom, svg]) =>
        `<a href="#/${yol}"><svg viewBox="0 0 120 84" aria-hidden="true">${svg}</svg>${nom}</a>`).join("")}</nav></div></section>
      <section class="wrap"><h2>Fanlar</h2><ul class="royxat">${FANLAR.map((f) => {
        const ich = `<span><b>${esc(f.nom)}</b><small>${holat(f)}</small></span>`;
        return f.darslar || f.ishlar
          ? `<li><a class="qator fan" href="#/${f.id}">${ich}<span class="otish">Ochish</span></a></li>`
          : `<li><div class="qator fan yoq">${ich}</div></li>`;
      }).join("")}</ul></section>`;
  }

  function fanBeti(f, tur) {
    const yol = `<nav class="yol"><a href="#/">Fanlar</a></nav><h1>${esc(f.nom)}</h1>`;
    const tab = `<nav class="tab" aria-label="Dars turi">${turlar(f).map((t) =>
      `<a href="#/${f.id}/${t}"${t === tur ? ' aria-current="page"' : ""}>${TUR[t]}</a>`).join("")}</nav>`;
    const izoh = f.izoh?.[tur] ? `<p class="izoh">${esc(f.izoh[tur])}</p>` : "";
    const I = (f.ishlar || []).filter((h) => h.tur === tur);
    if (I.length) return `<section class="wrap">${yol}${tab}${izoh}${(f.video?.[tur] || []).map(video).join("")}<ul class="royxat">${I.map((h) => ishQator(f, h)).join("")}</ul></section>`;
    const D = f.darslar.filter((d) => d.tur === tur), qatorlar = [];
    for (let n = 1; n <= Math.max(...D.map((d) => d.num)); n++) {
      const shu = D.filter((d) => d.num === n);
      qatorlar.push(shu.length ? shu.map((d) => qator(f, d)).join("")
        : `<li><div class="qator yoq"><span class="raqam">${n}</span><span><b>Rasmi hali qo'shilmagan</b><small>${n}-${TUR[tur].toLowerCase()}</small></span></div></li>`);
    }
    return `<section class="wrap">${yol}${tab}${izoh}
      <ul class="royxat">${qatorlar.join("")}</ul></section>`;
  }

  function darsBeti(f, d) {
    const D = f.darslar.filter((x) => x.tur === d.tur), i = D.indexOf(d);
    const yon = (x, m) => (x ? `<a class="tugma" href="${havola(f, x)}">${m(darsNomi(x))}</a>` : "<span></span>");
    return `<section class="wrap"><nav class="yol"><a href="#/">Fanlar</a> / <a href="#/${f.id}/${d.tur}">${esc(f.nom)}, ${TUR[d.tur].toLowerCase()}</a></nav>
      <div class="dars-bosh"><div><h1>${esc(d.nom)}</h1><p>${[darsNomi(d), esc(d.sana)].filter(Boolean).join(", ")}</p></div>
      <button class="tugma" type="button" id="chop">Chop etish yoki PDF</button></div>
      <div class="betlar">${d.r.map(([w, h], n) => `<figure class="${w > h * 1.2 ? "keng" : ""}">
        <button type="button" data-n="${n}" aria-label="${n + 1}-rasmni kattalashtirish"><img src="${rasm(d, n + 1)}" width="${w}" height="${h}" alt="${esc(d.nom)}, ${n + 1}-rasm" ${n > 1 ? 'loading="lazy"' : ""}></button>
        <figcaption>${n + 1} / ${d.r.length}</figcaption></figure>`).join("")}</div>
      <nav class="navbat" aria-label="Boshqa darslar">${yon(D[i - 1], (x) => "‹ " + x)}${yon(D[i + 1], (x) => x + " ›")}</nav></section>`;
  }

  const jadval = ([bosh1, ...qolgan]) => `<div class="jadval" tabindex="0"><table><thead><tr>${bosh1.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead>
        <tbody>${qolgan.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const video = (v) => `<div class="blok"><h3>${esc(v.nom)}</h3><video controls preload="none" playsinline src="${esc(v.src)}"${v.poster ? ` poster="${esc(v.poster)}"` : ""}></video></div>`;
  const blok = (b) => `<div class="blok"><div class="blok-bosh"><h3>${esc(b.nom)}</h3>${
        b.kod ? '<button class="nusxa" type="button">Nusxalash</button>' : ""}</div>${b.kod ? `<pre tabindex="0"><code>${esc(b.kod)}</code></pre>` : `<p class="matnli">${esc(b.matn)}</p>`}${
        b.jadval ? `<p class="chiqadi">Natijasi:</p>${jadval(b.jadval)}` : ""}</div>`;

  function ishBeti(f, h) {
    const i = f.ishlar.indexOf(h);
    const yon = (x, m) => (x ? `<a class="tugma" href="#/${f.id}/${x.id}">${m(x.tur === "loyiha" ? x.nom.split(":")[0] : ishNomi(x))}</a>` : "<span></span>");
    const tashqi = (u) => (u[0] === "#" ? "" : /^http|\.html$/.test(u) ? ' target="_blank" rel="noopener"' : " download");
    return `<section class="wrap ish"><nav class="yol"><a href="#/">Fanlar</a> / <a href="#/${f.id}/${h.tur}">${esc(f.nom)}, ${TUR[h.tur].toLowerCase()}</a></nav>
      <h1>${esc(h.nom)}</h1><p class="izoh">${esc(h.qisqa || "Bu ishning tayyor Packet Tracer fayli bor, qadamlari hali yozilmagan. Faylni Packet Tracer 9.0.1 da och.")}</p>
      ${h.eslatma ? `<p class="chiqadi">${esc(h.eslatma)}</p>` : ""}<div class="fayllar">${(h.fayllar || []).map((x) => `<a class="tugma" href="${esc(x.url)}"${tashqi(x.url)}>${esc(x.nom)}</a>`).join("")}${
        h.repo ? `<a class="tugma" href="${esc(h.repo)}" target="_blank" rel="noopener">GitHub sahifasi</a>` : ""}</div>
      ${h.video && h.jadval?.length > 12 ? `<h2>Video</h2>${h.video.map(video).join("")}` : ""}
      ${h.jadval ? `<h2>${esc(h.jadvalNom || (h.tur === "amaliy" ? "Manzillar jadvali" : "Asosiy ko'rsatkichlar"))}</h2>${jadval(h.jadval)}` : ""}
      ${h.video && !(h.jadval?.length > 12) ? `<h2>Video</h2>${h.video.map(video).join("")}` : ""}
      ${h.bloklar ? `<h2>${esc(h.bloklarNom || (h.tur === "mashq" ? "Misollar" : "Bajarish tartibi"))}</h2>${h.bloklar.map(blok).join("")}` : ""}
      ${h.savol ? `<h2>O'zing yozib ko'r</h2><p class="matnli">${esc(h.savol)}</p><details><summary>Yechimni ko'rish</summary>${blok({ nom: "Yechim", ...h.yechim })}</details>
        <p class="chiqadi">Mashqni Claude tuzgan, so'rovlar SQLite'da tekshirilgan.</p>` : ""}
      ${h.natija ? `<h2>Natija</h2><ul class="natija">${h.natija.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
      ${h.rasmlar ? `<h2>Rasmlar</h2><div class="betlar">${h.rasmlar.map((r, n) => `<figure>
        <button type="button" data-n="${n}" aria-label="${esc(r.izoh)}, kattalashtirish"><img src="${esc(r.src)}" width="${r.w}" height="${r.h}" alt="${esc(r.izoh)}" loading="lazy"></button>
        <figcaption>${esc(r.izoh)}</figcaption></figure>`).join("")}</div>` : ""}
      <nav class="navbat" aria-label="Boshqa ishlar">${yon(f.ishlar[i - 1], (x) => "‹ " + esc(x))}${yon(f.ishlar[i + 1], (x) => esc(x) + " ›")}</nav></section>`;
  }

  function natija(soz) {
    const s = oddiy(soz).split(/\s+/).filter(Boolean), chiq = [];
    const mos = (matn) => s.every((w) => oddiy(matn).includes(w));
    for (const f of FANLAR) {
      for (const d of f.darslar || []) if (mos(`${f.nom} ${d.nom} ${darsNomi(d)} ${d.sana}`)) chiq.push(qator(f, d, true));
      for (const h of f.ishlar || []) if (mos(`${f.nom} ${h.nom} ${ishNomi(h)} ${h.qisqa || ""} ${h.tur === "guruh" ? h.jadval.flat().join(" ") : ""} ${{ amaliy: "cisco packet tracer", mashq: "sql mysql" }[h.tur] || ""}`)) chiq.push(ishQator(f, h, true));
    }
    return `<section class="wrap"><h1>${chiq.length ? `${chiq.length} ta natija` : "Hech narsa topilmadi"}</h1>
      ${chiq.length ? `<ul class="royxat">${chiq.join("")}</ul>` : `<p class="yoq" style="margin-top:12px">Boshqa so'z bilan yoki qisqaroq yozib ko'r, masalan: limit, vektor, graf.</p>`}</section>`;
  }

  let ochiq = null; // kattalashtirib ko'riladigan rasmlar: { nom, r: [[eni, bo'yi]], src(n), izoh(n) }
  function chiz() {
    if (kor.open) kor.close();
    const [fid, tur, did] = location.hash.replace(/^#\/?/, "").split("/");
    const f = FANLAR.find((x) => x.id === fid && (x.darslar || x.ishlar));
    const t = f && (turlar(f).includes(tur) ? tur : turlar(f)[0]);
    const d = f?.darslar && did ? f.darslar.find((x) => x.tur === t && x.id === did) : null;
    const h = f?.ishlar?.find((x) => x.id === tur);
    ochiq = d ? { nom: d.nom, r: d.r, src: (i) => rasm(d, i + 1), izoh: () => d.nom }
      : h?.rasmlar ? { nom: h.nom, r: h.rasmlar.map((x) => [x.w, x.h]), src: (i) => h.rasmlar[i].src, izoh: (i) => h.rasmlar[i].izoh } : null;
    app.innerHTML = d ? darsBeti(f, d) : h ? ishBeti(f, h) : f ? fanBeti(f, t) : bosh();
    document.title = (d || h ? `${(d || h).nom} | ` : f ? `${f.nom} | ` : "") + "Talabalar arxivi";
    scrollTo(0, 0);
  }

  /* Kattalashtirib ko'rish */
  const kor = $("korish"), kr = $("kRasm"), sahna = $("sahna");
  let n = 0, zum = 1, bur = 0;
  function joyla() {
    const [w, h] = ochiq.r[n], yon = bur % 180 !== 0, W = yon ? h : w, H = yon ? w : h;
    const k = Math.min(sahna.clientWidth / W, sahna.clientHeight / H) * zum;
    const x = sahna.scrollWidth > sahna.clientWidth ? (sahna.scrollLeft + sahna.clientWidth / 2) / sahna.scrollWidth : .5;
    const y = sahna.scrollHeight > sahna.clientHeight ? (sahna.scrollTop + sahna.clientHeight / 2) / sahna.scrollHeight : .5;
    kr.style.width = w * k + "px"; kr.style.height = h * k + "px";
    kr.style.margin = yon ? `${(w - h) * k / 2}px ${(h - w) * k / 2}px` : "0";
    kr.style.transform = `rotate(${bur}deg)`;
    sahna.scrollLeft = x * sahna.scrollWidth - sahna.clientWidth / 2;
    sahna.scrollTop = y * sahna.scrollHeight - sahna.clientHeight / 2;
  }
  function korsat(i) {
    n = i; zum = 1; bur = 0;
    kr.src = ochiq.src(n); kr.alt = `${ochiq.izoh(n)}, ${n + 1}-rasm`;
    $("kNom").textContent = `${n + 1} / ${ochiq.r.length}  ${ochiq.izoh(n)}`;
    $("kOldin").hidden = n === 0; $("kKeyin").hidden = n === ochiq.r.length - 1;
    joyla();
  }
  const siljit = (d) => { const i = n + d; if (i >= 0 && i < ochiq.r.length) korsat(i); };
  const kattalash = (d) => { zum = Math.min(6, Math.max(1, zum * d)); joyla(); };
  $("kKatta").onclick = () => kattalash(1.5);
  $("kKichik").onclick = () => kattalash(1 / 1.5);
  $("kBur").onclick = () => { bur = (bur + 90) % 360; joyla(); };
  $("kYop").onclick = () => history.back();
  $("kOldin").onclick = () => siljit(-1);
  $("kKeyin").onclick = () => siljit(1);
  kr.ondblclick = () => { zum = zum > 1 ? 1 : 2.5; joyla(); };
  // Telefonda "orqaga" tugmasi rasmni yopsin, saytdan chiqarib yubormasin.
  kor.addEventListener("cancel", (e) => { e.preventDefault(); history.back(); });
  addEventListener("popstate", () => { if (kor.open) kor.close(); });
  addEventListener("resize", () => { if (kor.open) joyla(); });
  kor.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" && zum === 1) siljit(1);
    if (e.key === "ArrowLeft" && zum === 1) siljit(-1);
    if (e.key === "+" || e.key === "=") kattalash(1.5);
    if (e.key === "-") kattalash(1 / 1.5);
  });

  app.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-n]");
    if (b) { history.pushState({ rasm: 1 }, ""); kor.showModal(); korsat(+b.dataset.n); return; }
    const nus = e.target.closest(".nusxa");
    if (nus) {
      const kod = nus.closest(".blok").querySelector("code");
      let ok = true;
      try { await navigator.clipboard.writeText(kod.textContent + "\n"); } catch {
        getSelection().selectAllChildren(kod); ok = document.execCommand("copy"); // eski brauzer uchun
      }
      nus.textContent = ok ? "Nusxalandi" : "Belgilab nusxala";
      setTimeout(() => { nus.textContent = "Nusxalash"; }, 1800);
      return;
    }
    if (e.target.closest("#chop")) {
      const R = [...app.querySelectorAll(".betlar img")];
      R.forEach((i) => { i.loading = "eager"; });
      await Promise.all(R.map((i) => i.decode().catch(() => {})));
      print();
    }
  });
  q.addEventListener("input", () => { if (q.value.trim()) { app.innerHTML = natija(q.value); scrollTo(0, 0); } else chiz(); });
  $("qidiruv").addEventListener("submit", (e) => { e.preventDefault(); q.blur(); });
  addEventListener("hashchange", () => { q.value = ""; chiz(); });
  // Qidiruvdan turgan sahifaning o'ziga qaytilsa, hashchange bo'lmaydi.
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#/"]');
    if (a && a.getAttribute("href") === (location.hash || "#/")) { q.value = ""; chiz(); }
  });
  chiz();
}

// v435 (audit V433, gardé) : parcours de la galerie ?demo — données fictives, aucune lecture ni écriture en base.
// Ouvre chaque page, clique chaque onglet et sous-onglet, mesure chaque état (contraste, tailles, cibles, débordements, titres, erreurs)
// et le capture. Lancé par scripts/audit/run.js (npm run check:audit) ; il faut le site en marche (npm start) et Google Chrome.
// Usage direct : node scripts/audit/crawl.js <pages séparées par des virgules> [dl,dd,tl,pl,pd]
const { spawn } = require("child_process"), fs = require("fs"), path = require("path");
const OUT = path.join(process.cwd(), "audit-out"), SHOTS = path.join(OUT, "captures"); fs.mkdirSync(SHOTS, { recursive: true });
const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PAGES = process.argv[2].split(","), ONLY = process.argv[3] ? process.argv[3].split(",") : null;
const CFG = { dl: { w: 1440, h: 900, q: "", dark: 0 }, dd: { w: 1440, h: 900, q: "", dark: 1 }, tl: { w: 768, h: 1024, q: "&w=tablet", dark: 0, touch: 1 }, pl: { w: 390, h: 844, q: "&w=phone", dark: 0, touch: 1 }, pd: { w: 390, h: 844, q: "&w=phone", dark: 1, touch: 1 }, ll: { w: 812, h: 375, q: "&w=desktop", dark: 0, touch: 1 } }; // v857 : ll = téléphone couché
const sleep = ms => new Promise(r => setTimeout(r, ms));

// v867 : ROOT_PAGE = la page ; ROOT_POP = la dernière fenêtre ou le dernier menu ouvert (portail compris), mesuré à part avec sa boîte
const ROOT_PAGE = "document.querySelector('[data-demo-page]')";
const ROOT_POP = "[...document.querySelectorAll('[role=menu],[role=dialog],[aria-modal=true],[role=listbox]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && !e.closest('[data-demo-page] [role=toolbar]'); }).pop()";
const measure = (ROOT) => `(() => {
  const root = ${ROOT}; if (!root) return { none: true };
  const tb = root.querySelector('[role=toolbar]'); const inTb = el => tb && tb.contains(el);
  const vis = el => { const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const s = getComputedStyle(el); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
  const rgb = c => { /* v868 : couleur de color-mix() = color(srgb r g b / a), valeurs de 0 à 1 */ const k = c.match(/color\\(srgb ([^)]+)\\)/); if (k) { const p = k[1].split(/[ /]+/).filter(Boolean).map(Number); return { r: p[0] * 255, g: p[1] * 255, b: p[2] * 255, a: p[3] === undefined || isNaN(p[3]) ? 1 : p[3] }; } const m = c.match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(/[, /]+/).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] === undefined || isNaN(p[3]) ? 1 : p[3] }; };
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); };
  const over = (a, b) => ({ r: a.r * a.a + b.r * (1 - a.a), g: a.g * a.a + b.g * (1 - a.a), b: a.b * a.a + b.b * (1 - a.a), a: 1 });
  const bgOf = el => { const st = []; let e = el, grad = false; while (e && e.nodeType === 1) { const s = getComputedStyle(e); if (s.backgroundImage && s.backgroundImage !== 'none' && /gradient|url/.test(s.backgroundImage)) grad = true; const c = rgb(s.backgroundColor); if (c && c.a > 0) { st.push(c); if (c.a >= 1) break; } e = e.parentElement; }
    let base = { r: 255, g: 255, b: 255, a: 1 }; for (let i = st.length - 1; i >= 0; i--) base = over(st[i], base); return { c: base, grad }; };
  const txt = el => (el.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 50);
  const out = { small: 0, smallS: [], low: 0, lowS: [], tgt: 0, tgtS: [], clip: 0, clipS: [], noname: 0, nonameS: [], ovf: 0, ovfS: [], heads: [], h1: 0, fonts: {}, weights: {}, pri: 0 };
  const coarse = matchMedia('(pointer: coarse)').matches; out.coarse = coarse;
  const seen = new Set();
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const n = w.currentNode, el = n.parentElement; if (!el || inTb(el) || !n.nodeValue.trim() || seen.has(el)) continue; seen.add(el); if (!vis(el) || el.closest('.enogia-sr,[aria-hidden=true]')) continue;
    const s = getComputedStyle(el), fz = parseFloat(s.fontSize); out.fonts[fz] = (out.fonts[fz] || 0) + 1; out.weights[s.fontWeight] = (out.weights[s.fontWeight] || 0) + 1;
    if (fz < 12) { out.small++; if (out.smallS.length < 6) out.smallS.push(fz + 'px « ' + txt(el) + ' »'); }
    if (el.closest(':disabled,[aria-disabled=true]')) continue;
    const fg = rgb(s.color); if (!fg || fg.a < 0.05) continue; /* v868 : un texte transparent (coche d'une case vide) ne se lit pas */ const bg = bgOf(el); if (bg.grad) continue; const f2 = over(fg, bg.c); const L1 = lum(f2), L2 = lum(bg.c); const ratio = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05);
    const big = fz >= 24 || (fz >= 18.66 && +s.fontWeight >= 600); if (ratio < (big ? 3 : 4.5) - 0.05) { out.low++; if (out.lowS.length < 8) out.lowS.push(ratio.toFixed(1) + ':1 ' + fz + 'px « ' + txt(el) + ' »'); } }
  const min = coarse ? 40 : 24;
  root.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,[role=button],[role=tab],[role=checkbox],[role=switch]').forEach(el => { if (inTb(el) || !vis(el)) return;
    const r = el.getBoundingClientRect(); let wd = r.width, ht = r.height; if (el.hasAttribute('data-hit')) { const s = getComputedStyle(el); wd += 2 * (parseFloat(s.getPropertyValue('--hx')) || 0); ht += 2 * (parseFloat(s.getPropertyValue('--hy')) || 0); }
    if ((wd < min - .5 || ht < min - .5) && !(el.matches('input[type=checkbox],input[type=radio]') && el.closest('label'))) { out.tgt++; if (out.tgtS.length < 6) out.tgtS.push(Math.round(wd) + '×' + Math.round(ht) + ' ' + el.tagName.toLowerCase() + ' « ' + (txt(el) || el.getAttribute('aria-label') || '') + ' »'); }
    if (el.matches('button,a[href],[role=button]') && !txt(el) && !el.getAttribute('aria-label') && !el.getAttribute('title') && !el.getAttribute('aria-labelledby')) { out.noname++; if (out.nonameS.length < 4) out.nonameS.push(el.outerHTML.slice(0, 90)); }
    if (el.classList.contains('e-btn-pri')) out.pri++; });
  root.querySelectorAll('*').forEach(el => { if (inTb(el)) return; const s = getComputedStyle(el);
    if ((s.overflowX === 'hidden' || s.textOverflow === 'ellipsis') && el.scrollWidth > el.clientWidth + 2 && el.children.length === 0 && txt(el) && !el.title && !el.closest('[title]')) { if (vis(el)) { out.clip++; if (out.clipS.length < 5) out.clipS.push('« ' + txt(el) + ' »'); } } });
  const vw = document.documentElement.clientWidth; out.docW = document.documentElement.scrollWidth; out.vw = vw;
  if (out.docW > vw + 1) root.querySelectorAll('*').forEach(el => { if (inTb(el) || !vis(el)) return; const r = el.getBoundingClientRect(); if (r.right > vw + 2 && r.width < vw * 3) { let p = el.parentElement, sc = false; while (p && p !== root) { const ox = getComputedStyle(p).overflowX; if (ox === 'auto' || ox === 'scroll' || ox === 'hidden' || ox === 'clip') { sc = true; break; } p = p.parentElement; } if (!sc) { out.ovf++; if (out.ovfS.length < 4) out.ovfS.push(Math.round(r.right - vw) + 'px ' + el.tagName.toLowerCase() + '.' + String(el.className).slice(0, 30) + ' « ' + txt(el).slice(0, 30) + ' »'); } } });
  let last = 0; root.querySelectorAll('h1,h2,h3,h4,h5').forEach(h => { if (inTb(h) || (!vis(h) && !h.classList.contains('enogia-sr'))) return; /* v703 : un titre réservé aux lecteurs d'écran compte */ const l = +h.tagName[1]; if (l === 1) out.h1++; if (last && l > last + 1) out.heads.push('h' + last + '→h' + l + ' « ' + txt(h) + ' »'); last = l; });
  /* v857 : hauteur — éléments fixes ou collants qui prennent plus d’un tiers de l’écran, fenêtres plus hautes que l’écran */
  const vh = innerHeight; out.tall = []; root.querySelectorAll("*").forEach(el => { if (inTb(el) || !vis(el)) return; const s = getComputedStyle(el); const r = el.getBoundingClientRect(); if (s.position === "fixed" && r.top <= 1 && r.height >= vh - 1 && r.width >= innerWidth - 1) return; if (s.position === "sticky" && s.top === "auto" && s.bottom === "auto") return; /* v859 : fond de fenêtre, collant de côté seulement */ if ((s.position === "fixed" || s.position === "sticky") && r.height > vh / 3 && r.height < vh * 4 && !el.closest("[aria-modal=true]")) out.tall.push(s.position + " " + Math.round(r.height) + "px " + (el.className && el.className.baseVal === undefined ? String(el.className).slice(0, 40) : el.tagName)); }); document.querySelectorAll("[aria-modal=true],[role=dialog]").forEach(d => { const r = d.getBoundingClientRect(); if (r.height > vh + 1 || r.top < -1) out.tall.push("fenêtre " + Math.round(r.height) + "px haut " + Math.round(r.top)); }); out.tall = out.tall.slice(0, 6);
  out.h = document.documentElement.scrollHeight; out.dlg = document.querySelectorAll('[aria-modal=true]').length;
  out.words = (root.innerText || '').length;
  if (root.matches('[role=menu],[role=dialog],[aria-modal=true],[role=listbox]')) { const b = root.getBoundingClientRect(); const vw2 = document.documentElement.clientWidth; out.box = { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height), vw: vw2, vh: innerHeight, out: b.left < -1 || b.right > vw2 + 1 || b.top < -1 || b.bottom > innerHeight + 1, hscroll: root.scrollWidth > root.clientWidth + 2 }; }
  return out; })()`;
const MEASURE = measure(ROOT_PAGE), MEASURE_POP = measure(ROOT_POP);

// v867 : boutons de la page qui ouvrent un menu ou une fenêtre (aria-haspopup), hors barre de la galerie
const POPS = `(() => { const root = document.querySelector('[data-demo-page]'); if (!root) return []; const tb = root.querySelector('[role=toolbar]'); return [...root.querySelectorAll('[aria-haspopup]:not([aria-haspopup=false]),button[aria-expanded=false]')].filter(b => !(tb && tb.contains(b)) && b.getBoundingClientRect().width > 0).map(b => (b.getAttribute('aria-label') || b.textContent || '').trim().slice(0, 40)); })()`;
const clickPop = i => `(() => { const root = document.querySelector('[data-demo-page]'); const tb = root.querySelector('[role=toolbar]'); const l = [...root.querySelectorAll('[aria-haspopup]:not([aria-haspopup=false]),button[aria-expanded=false]')].filter(b => !(tb && tb.contains(b)) && b.getBoundingClientRect().width > 0); const b = l[${i}]; if (!b) return false; b.scrollIntoView({ block: 'center' }); b.click(); return true; })()`;
// v868 : lignes qui ouvrent une fenêtre — 1re ligne de tableau cliquable, 1er « Ouvrir… », 1re carte cliquable (e-hov au pointeur)
const ROWS = `(() => { const root = document.querySelector('[data-demo-page]'); if (!root) return []; const tb = root.querySelector('[role=toolbar]'); const ok = e => e && !(tb && tb.contains(e)) && e.getBoundingClientRect().width > 0 && !e.closest('[role=tablist]');
  const c = [[...root.querySelectorAll('tbody tr')].find(e => ok(e) && getComputedStyle(e).cursor === 'pointer'), [...root.querySelectorAll('button[aria-label^=Ouvrir],[role=button][aria-label^=Ouvrir]')].find(ok), [...root.querySelectorAll('.e-hov')].find(e => ok(e) && getComputedStyle(e).cursor === 'pointer' && !e.matches('[aria-haspopup],[aria-expanded]'))];
  window.__auditRows = c.filter(Boolean); return window.__auditRows.map(e => (e.getAttribute('aria-label') || e.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 40)); })()`;
const clickRow = i => `(() => { const e = (window.__auditRows || [])[${i}]; if (!e) return false; window.__auditModals = document.querySelectorAll('[aria-modal=true]').length; e.scrollIntoView({ block: 'center' }); e.click(); return true; })()`;
const TABS = `(() => { const root = document.querySelector('[data-demo-page]'); if (!root) return []; const tb = root.querySelector('[role=toolbar]'); return [...root.querySelectorAll('[role=tab]')].filter(b => !(tb && tb.contains(b)) && b.getBoundingClientRect().width > 0 && !b.disabled).map(b => (b.textContent || b.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim()); })()`;
const clickTab = l => `(() => { const root = document.querySelector('[data-demo-page]'); const tb = root.querySelector('[role=toolbar]'); const b = [...root.querySelectorAll('[role=tab]')].find(b => !(tb && tb.contains(b)) && (b.textContent || b.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim() === ${JSON.stringify(l)}); if (!b) return false; b.click(); return true; })()`;

(async () => {
  const port = 9300 + Math.floor(Math.random() * 500);
  const ch = spawn(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--remote-debugging-port=" + port, "--user-data-dir=" + path.join(OUT, "profil-" + port), "about:blank"], { stdio: "ignore" });
  let tg; for (let i = 0; i < 40; i++) { await sleep(500); try { const l = await (await fetch("http://127.0.0.1:" + port + "/json")).json(); tg = l.find(t => t.type === "page"); if (tg) break; } catch (e) { /* attente */ } }
  const ws = new WebSocket(tg.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}, errs = [];
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pend[m.id]) { pend[m.id](m); delete pend[m.id]; } else if (m.method === "Runtime.exceptionThrown") errs.push(String((m.params.exceptionDetails.exception || {}).description || m.params.exceptionDetails.text).slice(0, 200)); else if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errs.push("console: " + m.params.args.map(a => a.value || a.description || "").join(" ").slice(0, 200)); };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async e => { const r = await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true }); return r.result && r.result.result ? r.result.result.value : undefined; };
  await send("Page.enable"); await send("Runtime.enable");
  const res = [];
  const shot = async name => { const h = Math.min(await ev("document.documentElement.scrollHeight"), 3200), w = await ev("document.documentElement.clientWidth"); const r = await send("Page.captureScreenshot", { format: "jpeg", quality: 60, captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: h, scale: w > 1000 ? 0.7 : 1 } }); if (r.result) fs.writeFileSync(path.join(SHOTS, name + ".jpg"), Buffer.from(r.result.data, "base64")); };
  const state = async (cfg, page, tab, n) => { await sleep(650); const m = await ev(MEASURE); const name = cfg + "__" + page + "__" + n; await shot(name); res.push({ cfg, page, tab, shot: name, m, errs: errs.splice(0) }); };
  for (const [cfg, c] of Object.entries(CFG)) { if (ONLY && !ONLY.includes(cfg)) continue;
    await send("Emulation.setDeviceMetricsOverride", { width: c.w, height: c.h, deviceScaleFactor: 1, mobile: !!c.touch });
    await send("Emulation.setTouchEmulationEnabled", { enabled: !!c.touch });
    for (const page of PAGES) { try {
      await send("Page.navigate", { url: "http://localhost:3000/?demo&page=" + page + c.q + (c.dark ? "&dark=1" : "") });
      for (let i = 0; i < 60; i++) { await sleep(250); const ok = await ev("!!document.querySelector('[data-demo-page]') && !/^Chargement…$/.test((document.querySelector('[data-demo-page]').lastElementChild||{}).innerText||'')"); if (ok) break; }
      await ev("(() => { const t = document.querySelector('[data-demo-page] [role=toolbar]'); if (t) t.style.display = 'none'; })()");
      await sleep(500); const tabs0 = (await ev(TABS)) || [];
      await state(cfg, page, "", 0); let n = 1; const done = new Set(tabs0);
      for (const t of tabs0.slice(0, 9)) { if (!(await ev(clickTab(t)))) continue; await state(cfg, page, t, n++);
        if (cfg === "dl" || cfg === "pl") { const t2 = ((await ev(TABS)) || []).filter(x => !done.has(x)); for (const u of t2.slice(0, 8)) { done.add(u); if (await ev(clickTab(u))) await state(cfg, page, t + " › " + u, n++); } }
        if (n > 26) break; }
      if (process.env.AUDIT_POPUPS === "1") { const url = "http://localhost:3000/?demo&page=" + page + c.q + (c.dark ? "&dark=1" : "");
        await send("Page.navigate", { url }); await sleep(1500); await ev("(() => { const t = document.querySelector('[data-demo-page] [role=toolbar]'); if (t) t.style.display = 'none'; })()");
        const pops = (await ev(POPS)) || [];
        for (let i = 0; i < Math.min(pops.length, 8); i++) { if (i) { await send("Page.navigate", { url }); await sleep(1500); await ev("(() => { const t = document.querySelector('[data-demo-page] [role=toolbar]'); if (t) t.style.display = 'none'; })()"); }
          if (!(await ev(clickPop(i)))) continue; await sleep(500); const m = await ev(MEASURE_POP); if (!m || m.none) continue;
          const name = cfg + "__" + page + "__pop" + i; await shot(name); res.push({ cfg, page, tab: "⋯ " + pops[i], pop: 1, shot: name, m, errs: errs.splice(0) }); n++; } }
      if (process.env.AUDIT_POPUPS === "1") { const url = "http://localhost:3000/?demo&page=" + page + c.q + (c.dark ? "&dark=1" : ""), hide = "(() => { const t = document.querySelector('[data-demo-page] [role=toolbar]'); if (t) t.style.display = 'none'; })()";
        for (let i = 0; i < 3; i++) { await send("Page.navigate", { url }); await sleep(1500); await ev(hide); const rows = (await ev(ROWS)) || []; if (!rows[i]) continue;
          if (!(await ev(clickRow(i)))) continue; await sleep(600); if (!(await ev("document.querySelectorAll('[aria-modal=true]').length > (window.__auditModals || 0)"))) continue;
          const m = await ev(MEASURE_POP); if (!m || m.none) continue; const name = cfg + "__" + page + "__row" + i; await shot(name); res.push({ cfg, page, tab: "▢ " + rows[i], pop: 1, shot: name, m, errs: errs.splice(0) }); n++; } }
      process.stdout.write(cfg + " " + page + " " + n + "\n");
    } catch (e) { res.push({ cfg, page, err: String(e) }); } }
  }
  fs.writeFileSync(path.join(OUT, "mesures-" + (ONLY || ["tout"]).join("-") + ".json"), JSON.stringify(res));
  ws.close(); ch.kill(); process.exit(0);
})();

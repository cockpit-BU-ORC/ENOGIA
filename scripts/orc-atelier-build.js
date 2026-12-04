// v584 — fabrique public/orc-atelier.html (atelier 3D de Production ORC) à partir de la page « atelier.html » de l'app d'origine.
// Usage (une fois, ou après une nouvelle version de la page d'origine) : node scripts/orc-atelier-build.js "<chemin>/atelier.html"
// Le dépôt est public : on retire les prénoms des techniciens, les n° de PJ réels, les consignes de montage détaillées des textes
// d'exemple ; les noms des étapes arrivent de la page (état en direct). Corrigé aussi : messages limités à la même origine, valeurs
// reçues échappées avant d'être écrites dans le HTML, boutons du panneau (Ouvrir la checklist, Photos) qui ne marchaient pas (fonctions
// hors de portée), animation en pause si « réduire les animations ».
const fs = require("fs"), path = require("path");
const src = process.argv[2]; if (!src || !fs.existsSync(src)) { console.error("Indiquez le chemin de atelier.html"); process.exit(1); }
let s = fs.readFileSync(src, "utf8");
const rep = (a, b) => { if (typeof a === "string" ? !s.includes(a) : !a.test(s)) throw new Error("Motif absent : " + String(a).slice(0, 80)); s = s.replace(a, b); };
rep("<title>ENOGIA — Atelier idéal en U</title>", "<title>Atelier ORC en 3D</title>");
rep(/const STEPS=\[[\s\S]*?\];/, "let STEPS=['Étape 1','Étape 2','Étape 3','Étape 4','Étape 5','Étape 6','Étape 7','Étape 8','Étape 9','Étape 10']; // noms réels reçus de la page (state.steps)");
[["PJ438", "PJ908"], ["PJ437", "PJ907"], ["PJ436", "PJ906"], ["PJ435", "PJ905"], ["PJ434", "PJ904"], ["PJ433", "PJ903"], ["PJ432", "PJ902"], ["PJ431", "PJ901"], ["PJ440", "PJ909"]].forEach(([a, b]) => { s = s.split(a).join(b); });
s = s.replace(/'PJ'\+\(437\+Math\.floor\(Math\.random\(\)\*20\)\)/, "'PJ'+(910+Math.floor(Math.random()*20))");
rep(/const TASKS=\{[\s\S]*?\n\};/, `const TASKS={
  turb:['Turbine A — pose des injecteurs','Turbine B — assemblage dans la volute','Support turbine — pose des oreilles','Capteur de vibration — montage','Capteurs de température — mesures'],
  z1:['Cycle ORC — serrage des brides','Cycle ORC — évaporateur et condenseurs','Instrumentation — sondes de température','Instrumentation — capteur de pression','Cycle Lub — flexibles','Cycle Lub — serrage de la bride'],
  z2:['Cooling — préparation','Cooling — ventilateur et réservoir','Cooling — vase et flow switch','Assemblage électrique — armoires','Assemblage électrique — résistances','Boucle chaude — évaporateur','Boucle chaude — vanne bypass','Boucle froide — raccordements'],
  z3:['Essai d’étanchéité','Remplissage boucle chaude','Démarrage pompe ORC','Relevé des températures en charge','Essai de production électrique'],
  z4:['Mise sous film de protection','Pose des documents','Sanglage sur palette','Chargement camion','Photo de chargement'],
  chef:['Valide en VE la sous-étape en cours','Vérifie les couples de serrage','Contrôle les relevés ohmiques','Répartit les techniciens sur les zones'],
  prod:['Suit l’avancement des machines','Analyse les temps par sous-étape','Traite une requête qualité NC','Prépare le planning de la semaine']
};`);
["Alexandre", "Corentin", "David", "Thibault", "Adrien", "Kesil"].forEach((n, i) => rep("{name:'" + n + "'", "{name:'Technicien " + (i + 1) + "'"));
rep(/const EXTRA=\[[\s\S]*?\]\];/, "const EXTRA=[['Z1 · Turbines A et B prêtes pour le montage sur skid',''],['Magasin · Kit cycle Lub complet',''],['Z2 · Requête qualité sur l’armoire','nc'],['Z1 · Manque pièce : flexible','stock'],['Z3 · Essai d’étanchéité : aucune fuite',''],['Z4 · Machine filmée, prête au chargement','']];");
rep(/logFeed\('Z1 · Corentin[^\n]*\n/, "logFeed('Z1 · Démarrage : cycle ORC — serrage des brides'); logFeed('Z3 · Lancement de l’essai en charge'); logFeed('VE · Le chef d’équipe valide l’instrumentation');\n");
// boutons du panneau : attributs data-* lus par un écouteur (plus de onclick avec des valeurs insérées)
rep(/<button class="tag ph" style="float:right;cursor:pointer" onclick='openPhotos\(\$\{JSON\.stringify\(z\.machines\.filter\(m=>m\.live\)\.map\(m=>m\.id\)\)\},\$\{JSON\.stringify\("Photos — "\+z\.name\)\}\)'>/, "<button class=\"tag ph\" style=\"float:right;cursor:pointer\" data-phz=\"1\">");
rep(/<button class="tag" onclick="openInApp\(\$\{JSON\.stringify\(m\.id\)\}\)">Ouvrir la checklist<\/button><button class="tag ph" onclick="openPhotos\(\[\$\{JSON\.stringify\(m\.id\)\}\],\$\{JSON\.stringify\(m\.sn\+' · '\+m\.model\)\}\)">/,
  "<button class=\"tag\" data-open=\"${m.id}\">Ouvrir la checklist</button><button class=\"tag ph\" data-ph=\"${m.id}\" data-t=\"${m.sn} · ${m.model}\">");
rep("detail.classList.add('open'); document.getElementById('dClose').onclick=()=>selectZone(-1);",
  "detail.classList.add('open'); document.getElementById('dClose').onclick=()=>selectZone(-1);\n  detail.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openInApp(b.dataset.open)); detail.querySelectorAll('[data-ph]').forEach(b=>b.onclick=()=>openPhotos([b.dataset.ph],b.dataset.t));\n  detail.querySelectorAll('[data-phz]').forEach(b=>b.onclick=()=>openPhotos(z.machines.filter(m=>m.live).map(m=>m.id),'Photos — '+z.name));");
// état en direct : même origine seulement, valeurs échappées, noms d'étapes reçus
rep("function applyState(d){", "const ESC=v=>typeof v==='string'?v.replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',\"'\":'&#39;'}[c])):Array.isArray(v)?v.map(ESC):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,ESC(x)])):v;\nfunction applyState(d){ d=ESC(d); if(Array.isArray(d.steps)&&d.steps.length) STEPS=d.steps.slice(0,10);");
rep("window.addEventListener('message',e=>{ if(e.data&&e.data.type==='enogia-state') applyState(e.data); });", "window.addEventListener('message',e=>{ if(e.origin!==location.origin||e.source!==window.parent) return; if(e.data&&e.data.type==='enogia-state') applyState(e.data); });");
s = s.split("postMessage({type:'enogia-ready'},'*')").join("postMessage({type:'enogia-ready'},location.origin)");
rep("function openInApp(id){ window.parent.postMessage({type:'enogia-open',id},'*'); }", "function openInApp(id){ window.parent.postMessage({type:'enogia-open',id:String(id)},location.origin); }");
rep("window.parent.postMessage({type:'enogia-photos',ids,title},'*');", "window.parent.postMessage({type:'enogia-photos',ids:ids.map(String),title:String(title)},location.origin);");
// v691 : three.js et OrbitControls servis par le site (public/vendor), plus par cdnjs / jsDelivr
rep('<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js"></script>', "<script src=\"vendor/three-0.128.0.min.js\"></script>\n<script src=\"vendor/three-0.128.0-OrbitControls.js\"></script>");
rep("let paused=false;", "let paused=reduceMotion; // « réduire les animations » : scène immobile (Reprendre pour l'animer)");
rep("bPause.onclick=", "if(paused){ bPause.setAttribute('aria-pressed',true); bPause.textContent='Reprendre'; } bPause.onclick=");
const left = ["Alexandre", "Corentin", "Thibault", "Adrien", "Kesil", "PJ43"].filter(n => s.includes(n));
if (left.length) throw new Error("Reste dans la page : " + left.join(", "));
const out = path.join(__dirname, "..", "public", "orc-atelier.html");
fs.writeFileSync(out, "<!-- v584 : fabriqué par scripts/orc-atelier-build.js à partir de la page atelier de l'app Checklist Montage — ne pas modifier à la main -->\n" + s);
console.log("✓ " + out + " (" + Math.round(s.length / 1024) + " Ko)");

// RéviDS : l'appli (sortie de index.html, version 5). Chargée après config.js, commun/jeu.js et, en version perso, stockage/pocketbase.js.
(() => {
"use strict";
const app = document.getElementById("app");
const S = { quiz: [], questions: [], scores: [], fiches: [], evenements: [], cours: [], notes: [] };
const COLS = ["quiz", "questions", "scores", "fiches", "evenements"];
let tab = "quiz";
let view = { name: "home" };
const after = {};
let store = null;
let loaded = false;

/* ---------- utilitaires ---------- */
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// Version : "perso" (serveur PocketBase perso, synchro entre appareils) ou "public" (tout sur l'appareil). Voir config.js.
const PERSO = !!(window.REVIDS && window.REVIDS.mode === "perso");
// Thèmes (boutique) : « Sobre » est le thème de base ; les autres s'achètent avec les pièces (app.css, data-rev)
const THEMES = {
  sobre: { nom: "Sobre", couleurs: ["#F6F7F9", "#24292F", "#E3E7EC"], meta: "#F6F7F9" },
  surligneur: { nom: "Surligneur", couleurs: ["#F3F5FA", "#2944C7", "#FFE14D"], meta: "#FFE14D" },
  papier: { nom: "Cahier à carreaux", couleurs: ["#FCFCF7", "#1F4FBF", "#F2A7A0"], meta: "#FCFCF7" },
  craie: { nom: "Tableau noir", couleurs: ["#22382F", "#F4F1E8", "#EFE59A"], meta: "#22382F" },
  nuit: { nom: "Nuit d'encre", couleurs: ["#070B1A", "#1DD3E6", "#0F1630"], meta: "#070B1A" },
  neon: { nom: "Néon", couleurs: ["#0A0A0C", "#FF3EA5", "#39FF88"], meta: "#0A0A0C" },
  jojo: { nom: "Verre rose", couleurs: ["#160B22", "#FF4FA3", "#8A4DFF"], meta: "#160B22" },
  sable: { nom: "Sable chaud", couleurs: ["#F7F1E6", "#C0672F", "#F4C99B"], meta: "#F7F1E6" },
  menthe: { nom: "Menthe à l'eau", couleurs: ["#EEF8F4", "#1F9E7A", "#A8E6CF"], meta: "#EEF8F4" },
  ocean: { nom: "Océan", couleurs: ["#0B1F33", "#29B6F6", "#163752"], meta: "#0B1F33" },
  foret: { nom: "Forêt", couleurs: ["#13201A", "#7FB35A", "#A3D977"], meta: "#13201A" },
  corail: { nom: "Corail", couleurs: ["#FFF4EF", "#FF6F59", "#FFC2A8"], meta: "#FFF4EF" },
  lavande: { nom: "Lavande", couleurs: ["#F6F3FC", "#7B5CC4", "#D7C8F7"], meta: "#F6F3FC" },
  cafe: { nom: "Café crème", couleurs: ["#1E1612", "#D9A46C", "#35271F"], meta: "#1E1612" },
  sakura: { nom: "Cerisier", couleurs: ["#FFF5F7", "#D9467A", "#FFC9D6"], meta: "#FFF5F7" },
  automne: { nom: "Automne", couleurs: ["#F4EEE6", "#C25B1E", "#F2A65A"], meta: "#F4EEE6" },
  glace: { nom: "Glacier", couleurs: ["#EEF6FB", "#2E8BC9", "#BDE6FB"], meta: "#EEF6FB" },
  parchemin: { nom: "Parchemin", couleurs: ["#F1E6CC", "#7A4A1E", "#E6C67A"], meta: "#F1E6CC" },
  terminal: { nom: "Terminal", couleurs: ["#050A05", "#33FF33", "#1F5F1F"], meta: "#050A05" },
  manga: { nom: "Planche de manga", couleurs: ["#FFFFFF", "#000000", "#BBBBBB"], meta: "#FFFFFF" },
  synthwave: { nom: "Synthwave", couleurs: ["#1A0B2E", "#FF2E97", "#2EF2D0"], meta: "#1A0B2E" },
};
// Tous les cosmétiques équipés : thème, couleur, fond (sur <html>) ; cadre et titre (bandeau) ; effet et son (bonnes réponses)
let COSM = {};
try { COSM = JSON.parse(localStorage.getItem("revids-cosm") || "{}") || {}; } catch (e) {}
const valeurCosm = cat => (COSM[cat] && COSM[cat].valeur) || {};
const contraste = hex => { const n = parseInt(String(hex).slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 150 ? "#111111" : "#FFFFFF"; };
function appliquerCosmetiques(equipes) {
  COSM = equipes || {};
  try { localStorage.setItem("revids-cosm", JSON.stringify(COSM)); } catch (e) {}
  appliquerTheme(valeurCosm("theme").theme || "sobre");
  const r = document.documentElement, c = valeurCosm("accent").couleurs;
  if (c && c[0]) { r.style.setProperty("--accent", c[0]); r.style.setProperty("--accent-ink", contraste(c[0])); }
  else { r.style.removeProperty("--accent"); r.style.removeProperty("--accent-ink"); }
  if (valeurCosm("fond").classe) r.dataset.fond = valeurCosm("fond").classe; else delete r.dataset.fond;
  // Version perso dans le tableau de bord : le menu du compte affiche aussi cadre et titre
  if (PERSO) try { localStorage.setItem("rev_cosm", JSON.stringify(COSM)); if (window.parent !== window && window.parent.appliquerCosmetiques) window.parent.appliquerCosmetiques(COSM); } catch (e) {}
}
// Effets de bonne réponse : particules en DOM, retirées après l'animation
function jouerEffet(code, el) {
  if (!code || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let calque = document.querySelector(".effets");
  if (!calque) { calque = document.createElement("div"); calque.className = "effets"; document.body.appendChild(calque); }
  const b = (el || document.querySelector(".question") || document.body).getBoundingClientRect();
  const x = b.left + b.width / 2, y = b.top + Math.min(b.height, 120) / 2;
  const ajout = (cls, style, txt) => { const d = document.createElement("div"); d.className = "particule " + cls; d.style.cssText = `--x:${x}px;--y:${y}px;` + (style || ""); if (txt) d.textContent = txt; calque.appendChild(d); setTimeout(() => d.remove(), 1800); };
  const hasard = (a, b) => a + Math.random() * (b - a);
  const COUL = ["#ff4d4d", "#ffb84d", "#ffe14d", "#4dff88", "#4dc3ff", "#9b4dff", "#ff4fa3"];
  const vole = (cls, n, txt, opts) => { for (let i = 0; i < n; i++) { const a = hasard(0, Math.PI * 2), d = hasard(60, 160);
    ajout(cls, `--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - (opts && opts.monte ? 80 : 0)}px;--r:${hasard(-180, 180)}deg;--c:${COUL[i % COUL.length]};--t:${hasard(.9, 1.6)}rem;--s:${hasard(8, 18)}px`, txt && txt[i % txt.length]); } };
  const tombe = (txt, n) => { for (let i = 0; i < n; i++) ajout("p-tombe", `--x:${hasard(0, innerWidth)}px;--y:0px;--dx:${hasard(-40, 40)}px;--dy:${hasard(innerHeight * .6, innerHeight)}px;--r:${hasard(-200, 200)}deg;--t:${hasard(.8, 1.4)}rem;--duree:${hasard(1.2, 1.7)}s`, txt[i % txt.length]); };
  switch (code) {
    case "eclats": for (let i = 0; i < 14; i++) ajout("p-eclat", `--a:${i * 360 / 14}deg;--d:${hasard(60, 120)}px`); break;
    case "onde": ajout("p-onde"); break;
    case "bulles": vole("p-bulle", 10, null, { monte: true }); break;
    case "coeurs": vole("p-vole", 12, ["❤", "💖", "💗"]); break;
    case "etoiles": vole("p-vole", 12, ["★", "✦", "✧"]); break;
    case "flocons": tombe(["❄", "❅", "❆"], 18); break;
    case "pixels": vole("p-pixel", 22); break;
    case "confettis": vole("p-confetti", 24); break;
    case "pieces": tombe(["🪙"], 16); break;
    case "arc": ajout("p-arc"); break;
    case "feux": [[-80, -30], [70, -50], [0, -90]].forEach(([dx, dy], k) => setTimeout(() => { for (let i = 0; i < 14; i++) { const a = i * Math.PI * 2 / 14;
      ajout("p-vole", `--x:${x + dx}px;--y:${y + dy}px;--dx:${Math.cos(a) * 70}px;--dy:${Math.sin(a) * 70}px;--r:0deg;--t:.8rem;color:${COUL[(i + k) % COUL.length]}`, "●"); } }, k * 220)); break;
    case "gogogo": for (let i = 0; i < 6; i++) ajout("p-go", `--x:${x + hasard(-120, 120)}px;--dx:${hasard(-30, 30)}px;--t:${hasard(1.4, 2.6)}rem;animation-delay:${i * 90}ms`, "ゴ"); break;
    case "eclair": { const d = document.createElement("div"); d.className = "p-eclair"; calque.appendChild(d); setTimeout(() => d.remove(), 600); ajout("p-zigzag"); break; }
    case "impact": ajout("p-rayons"); ajout("p-impact", "", "ドン"); break;
  }
}
// Sons de bonne réponse, synthétisés (Web Audio) : aucun fichier son
let audio = null;
function jouerSon(code) {
  if (!code) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === "suspended") audio.resume();
    const t0 = audio.currentTime;
    const note = (freq, debut, duree, type, vol, glisse) => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = type || "sine"; o.frequency.setValueAtTime(freq, t0 + debut);
      if (glisse) o.frequency.exponentialRampToValueAtTime(glisse, t0 + debut + duree);
      g.gain.setValueAtTime(0.0001, t0 + debut); g.gain.exponentialRampToValueAtTime(vol || .18, t0 + debut + .01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + debut + duree);
      o.connect(g).connect(audio.destination); o.start(t0 + debut); o.stop(t0 + debut + duree + .02);
    };
    const S = {
      pop: () => note(600, 0, .08, "sine", .25, 1200),
      bulle: () => note(300, 0, .18, "sine", .22, 900),
      clic: () => { note(1800, 0, .03, "square", .08); note(1200, .04, .03, "square", .06); },
      xylo: () => [784, 988, 1319].forEach((f, i) => note(f, i * .07, .25, "triangle", .2)),
      arcade: () => [523, 659, 784, 1047].forEach((f, i) => note(f, i * .06, .09, "square", .08)),
      piano: () => [523, 659, 784].forEach(f => note(f, 0, .6, "triangle", .12)),
      laser: () => note(1600, 0, .22, "sawtooth", .07, 200),
      carillon: () => [1047, 1319, 1568, 2093].forEach((f, i) => note(f, i * .09, .7, "sine", .1)),
      harpe: () => [392, 494, 587, 784, 988].forEach((f, i) => note(f, i * .05, .5, "triangle", .1)),
      victoire: () => [[523, 0, .12], [523, .12, .12], [523, .24, .12], [659, .36, .4], [587, .5, .12], [659, .62, .12], [784, .74, .5]].forEach(([f, d, l]) => note(f, d, l, "square", .07)),
    };
    (S[code] || (() => {}))();
  } catch (e) {}
}
function appliquerTheme(code) {
  const t = THEMES[code] ? code : "sobre", r = document.documentElement;
  if (t === "sobre") delete r.dataset.rev; else r.dataset.rev = t;
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = THEMES[t].meta;
  try { localStorage.setItem("revids-theme", t); } catch (e) {}
}
try { appliquerTheme(localStorage.getItem("revids-theme") || "sobre"); } catch (e) {}
const themeDuProfil = p => { const e = p && p.equipes && p.equipes.theme; return e && e.valeur && e.valeur.theme || "sobre"; };
appliquerCosmetiques(COSM);

// Identifiants compatibles PocketBase (15 caractères a-z 0-9), créés même hors ligne
const uid = () => RevJeu.nouvelId();
const norm = s => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9,.\-+/ ]/g, " ").replace(/\s+/g, " ").trim();
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const today = () => { const d = new Date(); d.setHours(0,0,0,0); return d; };
function daysLeft(date) {
  if (!date) return null;
  const d = new Date(date + "T00:00:00"); if (isNaN(d)) return null;
  return Math.round((d - today()) / 86400000);
}
const fmtDate = date => { if (!date) return "Date à définir"; const d = new Date(date + "T00:00:00"); return isNaN(d) ? date : d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "long" }); };
const fmtHeure = h => { const m = /^(\d{1,2}):(\d{2})/.exec(h || ""); return m ? `${+m[1]}h${m[2]}` : ""; };
// « 8 h », « 8 h 30 » ; « 15/12 »
const fmtH = h => { const m = /^(\d{1,2}):(\d{2})/.exec(h || ""); return m ? `${+m[1]} h${m[2] !== "00" ? " " + m[2] : ""}` : ""; };
const fmtJM = date => { const d = new Date(date + "T00:00:00"); return isNaN(d) ? String(date || "") : `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`; };
const quand = d => fmtDate(d.date) + (d.heure ? ` à ${fmtHeure(d.heure)}` : "");
const note20 =(ok, total) => total ? Math.round(ok / total * 40) / 2 : 0;
const fmtNote = n => String(n).replace(".", ",");
const TYPES = { qcm: "QCM", vf: "Vrai / Faux", courte: "Réponse courte", carte: "Carte" };
const qOf = quizId => S.questions.filter(q => q.quizId === quizId).sort((a, b) => (a.createdAt || "").localeCompare(b.createdAt || ""));
const scoresOf = quizId => S.scores.filter(s => s.quizId === quizId).sort((a, b) => (a.date || "").localeCompare(b.date || ""));
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = n => { const d = today(); d.setDate(d.getDate() + n); return ymd(d); };
// Répétition espacée (boîtes de Leitner) : boîte 1 → J+1, 2 → J+3, 3 → J+7, 4 → J+14, 5 → J+30
const INTERVALLES = [0, 1, 3, 7, 14, 30];
const aRevoir = q => !q.prochaine || q.prochaine <= ymd(today());
function resultat(q, ok) {
  const boite = ok ? Math.min(5, (q.boite || 0) + 1) : 1;
  return { vu: (q.vu || 0) + 1, ok: (q.ok || 0) + (ok ? 1 : 0), dernier: ok, boite, prochaine: addDays(ok ? INTERVALLES[boite] : 1) };
}
// Fiche et quiz liés : même matière et même chapitre (sans accents ni casse)
const lies = (a, b) => !!(norm(a.chapitre) && norm(a.chapitre) === norm(b.chapitre) && norm(a.matiere) === norm(b.matiere));
const quizOf = id => S.quiz.find(x => x.id === id);
const mastery = qs => { if (!qs.length) return 0; return Math.round(qs.filter(q => q.dernier === true).length / qs.length * 100); };

/* ---------- calendrier : les vrais DS (collection « evenements ») et leurs liens vers quiz et fiches ---------- */
const evOf = id => S.evenements.find(x => x.id === id);
const evMoment = e => new Date(`${e.date}T${/^\d{2}:\d{2}$/.test(e.heure || "") ? e.heure : "23:59"}:00`);
// Passé quand sa date + heure est dépassée (sans heure : à la fin de la journée)
const evPasse = e => { const t = evMoment(e); return !isNaN(t) && t < new Date(); };
const evCle = e => (e.date || "9999-99-99") + "T" + (e.heure || "99");
const evTries = () => S.evenements.slice().sort((a, b) => evCle(a).localeCompare(evCle(b)) || (a.createdAt || "").localeCompare(b.createdAt || ""));
// Lien automatique : même matière + même chapitre ; un DS sans chapitre prend tout ce qui a la même matière
const lienAuto = (e, x) => !!norm(e.matiere) && norm(e.matiere) === norm(x.matiere) && (!norm(e.chapitre) || norm(e.chapitre) === norm(x.chapitre));
const LCLE = { quiz: "liensQuiz", fiches: "liensFiches" };
// Origine du lien entre un DS et un quiz / une fiche : "manuel", "auto" ou null. Un lien manuel l'emporte toujours sur exclus.
function origine(e, kind, x) {
  if ((e[LCLE[kind]] || []).includes(x.id)) return "manuel";
  if ((e.exclus || []).includes(x.id)) return null;
  return lienAuto(e, x) ? "auto" : null;
}
const reliesA = (e, kind) => S[kind].map(x => ({ x, o: origine(e, kind, x) })).filter(r => r.o).sort((a, b) => (a.x.titre || "").localeCompare(b.x.titre || "", "fr"));
const evsDe = (kind, x) => evTries().filter(e => origine(e, kind, x));
const prochainEv = (kind, x) => evsDe(kind, x).find(e => !evPasse(e));
async function relier(evId, kind, ids) {
  const e = evOf(evId); if (!e || !ids.length) return;
  const k = LCLE[kind], set = new Set(ids);
  await write(() => store.update("evenements", evId, { [k]: [...new Set([...(e[k] || []), ...ids])], exclus: (e.exclus || []).filter(x => !set.has(x)) }));
}
// Retirer un lien manuel l'enlève de liensQuiz / liensFiches ; retirer un lien auto met l'id dans exclus.
// Un lien manuel qui serait aussi automatique est exclu en plus, sinon il reviendrait aussitôt en « auto ».
async function retirerLien(evId, kind, id) {
  const e = evOf(evId); if (!e) return;
  const k = LCLE[kind], x = S[kind].find(y => y.id === id);
  const patch = { [k]: (e[k] || []).filter(y => y !== id) };
  if (x && lienAuto(e, x)) patch.exclus = [...new Set([...(e.exclus || []), id])];
  await write(() => store.update("evenements", evId, patch));
}
// Un quiz ou une fiche supprimé disparaît de tous les liensQuiz / liensFiches / exclus
function patchesPurge(ids) {
  const set = new Set(ids), patches = [];
  for (const e of S.evenements) {
    const p = {}; let ch = false;
    for (const k of ["liensQuiz", "liensFiches", "exclus"]) { const l = e[k] || []; if (l.some(i => set.has(i))) { p[k] = l.filter(i => !set.has(i)); ch = true; } }
    if (ch) patches.push([e.id, p]);
  }
  return patches;
}
async function purgerLiens(ids) { const p = patchesPurge(ids); if (p.length) await write(() => store.updateMany("evenements", p)); }
// Statut d'un quiz dans les filtres : « fait » quand tous ses DS reliés sont passés ;
// sans DS relié : « à faire » tant qu'il n'a jamais été lancé, ensuite « fait ».
const quizFait = d => { const evs = evsDe("quiz", d); return evs.length ? evs.every(evPasse) : scoresOf(d.id).length > 0; };
// Matières et chapitres déjà utilisés (propositions des formulaires)
// Une seule orthographe par matière (la plus fréquente) : « cejm » et « CEJM » ne font qu'une
function toutesMatieres() {
  const c = new Map();
  for (const x of [...S.quiz, ...S.fiches, ...S.evenements]) {
    const m = (x.matiere || "").trim(), k = norm(m); if (!k) continue;
    const e = c.get(k) || new Map(); e.set(m, (e.get(m) || 0) + 1); c.set(k, e);
  }
  return [...c.values()].map(e => [...e.entries()].sort((a, b) => b[1] - a[1])[0][0]).sort((a, b) => a.localeCompare(b, "fr"));
}
function chapitresDe(matiere) {
  const m = norm(matiere), vus = new Map();
  for (const x of [...S.quiz, ...S.fiches, ...S.evenements]) {
    const c = (x.chapitre || "").trim();
    if (c && norm(x.matiere) === m && !vus.has(norm(c))) vus.set(norm(c), c);
  }
  return [...vus.values()].sort((a, b) => a.localeCompare(b, "fr"));
}

/* ---------- stockage : localStorage du téléphone ---------- */
// Ancien schéma (jusqu'à la version 3) : ds = les ensembles de questions, quiz = les questions (dsId).
// Nouveau : quiz = les ensembles, questions = les questions (quizId), evenements = les vrais DS du calendrier.
// Chaque ancien DS daté devient aussi un événement relié manuellement à son quiz (id stable « ev_<id du quiz> »).
const evDepuisQuiz = (d, quizId) => ({ titre: d.titre || "DS", matiere: d.matiere || "", chapitre: d.chapitre || "", date: d.date, heure: d.heure || "",
  type: "DS", note: "", liensQuiz: [quizId], liensFiches: [], exclus: [], createdAt: d.createdAt || new Date().toISOString() });
function depuisV1(o) {
  const map = (obj, f) => Object.fromEntries(Object.entries(obj || {}).map(([id, v]) => [id, f(v || {})]));
  const ren = v => { if (v.dsId === undefined) return { ...v }; const { dsId, ...r } = v; return { ...r, quizId: dsId }; };
  const quiz = map(o.ds, v => ({ ...v })), evenements = { ...(o.evenements || {}) };
  for (const [id, d] of Object.entries(quiz)) if (d.date && !evenements["ev_" + id]) evenements["ev_" + id] = evDepuisQuiz(d, id);
  return { quiz, questions: map(o.quiz, ren), scores: map(o.scores, ren), fiches: { ...(o.fiches || {}) }, evenements };
}
function localStore() {
  const KEY = "revisions-ds-v1"; // nom historique de la clé, gardé tel quel
  let data = null;
  try { const raw = localStorage.getItem(KEY); if (raw) data = JSON.parse(raw); } catch (e) {}
  if (data && data.schema !== 2) {
    // Migration silencieuse ; l'ancienne version reste copiée à côté, au cas où
    try { localStorage.setItem(KEY + "-avant-quiz", JSON.stringify(data)); } catch (e) {}
    data = { schema: 2, ...depuisV1(data) };
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
  }
  data = Object.assign({ schema: 2 }, Object.fromEntries(COLS.map(c => [c, {}])), data || {});
  const subs = {};
  const save = () => { localStorage.setItem(KEY, JSON.stringify(data)); };
  const emit = col => (subs[col] || []).forEach(cb => cb(Object.entries(data[col]).map(([id, v]) => ({ id, ...v }))));
  // En cas d'échec d'écriture (stockage plein), la donnée en mémoire est remise comme avant et l'erreur remonte
  const tx = (col, fn) => { const avant = JSON.stringify(data[col]); fn(); try { save(); } catch (e) { data[col] = JSON.parse(avant); emit(col); throw Object.assign(new Error("quota"), { code: "quota_exceeded" }); } emit(col); };
  return {
    kind: "local",
    subscribe(col, cb) { (subs[col] = subs[col] || []).push(cb); setTimeout(() => emit(col), 0); },
    async set(col, id, v) { tx(col, () => { data[col][id] = v; }); },
    async update(col, id, v) { tx(col, () => { data[col][id] = Object.assign({}, data[col][id], v); }); },
    async del(col, id) { tx(col, () => { delete data[col][id]; }); },
    async updateMany(col, patches) { tx(col, () => { for (const [id, v] of patches) if (data[col][id]) data[col][id] = Object.assign({}, data[col][id], v); }); },
    // Suppression multiple et restauration (« Annuler ») : une seule écriture par collection
    async delMany(col, ids) { tx(col, () => { for (const id of ids) delete data[col][id]; }); },
    async setMany(col, entries) { tx(col, () => { for (const [id, v] of entries) data[col][id] = v; }); }
  };
}
async function write(fn) {
  try { await fn(); }
  catch (e) {
    toast(e && e.code === "quota_exceeded" ? "Stockage plein : supprime d'anciens quiz ou des images de fiches." : "Enregistrement impossible.");
  }
}

/* ---------- démarrage (tout est stocké sur l'appareil) ---------- */
const SEEDED = "revids-seeded";
const VUES_VIVANTES = ["home", "quizPage", "fiches", "fiche", "cal", "ev"];   // + "note" : rendue une fois (son contenu se charge à part)
async function start() {
  if (PERSO) return startPerso();
  store = localStore();
  let firstRun = false;
  try { firstRun = !localStorage.getItem(SEEDED); } catch (e) {}
  if (firstRun) {
    try { const r = await fetch("seed.json"); if (r.ok) await importPayload(await r.json()); } catch (e) {}
    try { localStorage.setItem(SEEDED, "1"); } catch (e) {}
  }
  abonner();
  setupBackButton();
  setupWeb();
  setupSync();
}
let abonne = false;
function abonner() {
  if (abonne) return; abonne = true;
  const cols = PERSO ? COLS.concat(["cours", "notes"]) : COLS;
  let pending = cols.length;
  cols.forEach(col => {
    let first = true;
    store.subscribe(col, docs => {
      S[col] = docs;
      if (col === "questions" && !PERSO && docs.some(q => q.boite === undefined)) { migrerLeitner(docs); return; }
      if (first) { first = false; pending--; if (pending === 0) { loaded = true; if (view.name === "login" || view.name === "attente") { view = { name: "home" }; render(); } lienDirect(); } }
      if (loaded && VUES_VIVANTES.includes(view.name)) render();
    });
  });
}

// Lien direct « #express » (tableau de bord : carte d'accueil, Ctrl+K) : « Réviser 5 min », 10 questions, les dues d'abord
// Appareil neuf : le cache est vide tant que la première synchro n'est pas arrivée → on attend les questions (15 s au plus)
function lienDirect(essai) {
  if (location.hash !== "#express") return;
  essai = essai || 0;
  if (!S.questions.length && !S.cours.length && essai < 30) { setTimeout(() => lienDirect(essai + 1), 500); return; }
  history.replaceState(null, "", location.pathname + location.search);
  if (view.name === "quiz") return;
  launch({ jeu: "express", matiere: "" });
}
window.addEventListener("hashchange", () => { if (loaded && abonne) lienDirect(); });

/* ---------- version publique : progression sur l'appareil (XP, niveaux, pièces, série, défi, records, boutique) ----------
   Mêmes règles que le serveur de la version perso (pb_hooks/revisions/progression.js et sync.js), en plus simple :
   pas de succès ni de cosmétiques du tableau de bord, seulement les thèmes et les protections de série. */
const ProgLocale = (() => {
  const CLE = "revids-profil";
  const XP_BONNE = 10, XP_FLASH = 4, XP_VITESSE_MAX = 6, XP_SERIE_MAX = 10, XP_PAIRE = 6, MULT_DS = 1.5, PIECES_NIVEAU = 25, PROTECTIONS_MAX = 2;
  const LIMITES = { qcm: 20, express: 30, survie: 30 };
  // Même catalogue que le serveur (commun/boutique.js) ; sans succès ici, les articles « succès » s'obtiennent au niveau 8
  const ARTICLES = RevBoutique.ITEMS.map(a => a.succes ? Object.assign({}, a, { niveau: Math.max(a.niveau || 0, 8), succes: undefined }) : a);
  const xpPourNiveau = n => 100 + 40 * (n - 1);
  function niveauDe(xp) { let n = 1, reste = xp; while (reste >= xpPourNiveau(n)) { reste -= xpPourNiveau(n); n++; } return { niveau: n, xp_niveau: reste, xp_prochain: xpPourNiveau(n) }; }
  let P = null;
  function charger() {
    if (P) return P;
    try { P = JSON.parse(localStorage.getItem(CLE) || "null"); } catch (e) {}
    P = Object.assign({ xp: 0, pieces: 0, streak: 0, record_streak: 0, derniere: "", protections: 0, possedes: [], equipes: {}, records: {} }, P || {});
    if (P.theme) { P.equipes.theme = "theme_" + P.theme; delete P.theme; }   // ancien format (thèmes seulement)
    return P;
  }
  const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify(P)); } catch (e) {} };
  // Série vue aujourd'hui : perdue si un jour manque (sauf protections)
  function etatSerie(jour) {
    const p = charger();
    if (!p.derniere || !p.streak) return { streak: 0, aujourdhui: false };
    const ecart = RevJeu.ecartJours(p.derniere, jour);
    if (ecart <= 0) return { streak: p.streak, aujourdhui: true };
    if (ecart === 1 || ecart - 1 <= p.protections) return { streak: p.streak, aujourdhui: false, protections_utilisees: ecart - 1 };
    return { streak: 0, aujourdhui: false, perdue: p.streak };
  }
  function equipesDe(p) {
    const out = {};
    for (const cat in p.equipes) { const a = ARTICLES.find(x => x.code === p.equipes[cat]); if (a) out[cat] = { code: a.code, nom: a.nom, valeur: a.valeur }; }
    return out;
  }
  function profil() {
    const p = charger(), n = niveauDe(p.xp), s = etatSerie(ymd(today()));
    return { xp: p.xp, niveau: n.niveau, xp_niveau: n.xp_niveau, xp_prochain: n.xp_prochain, solde: p.pieces, streak: s.streak, streak_aujourdhui: s.aujourdhui,
      protections: p.protections, records: p.records, equipes: equipesDe(p) };
  }
  // Fin de partie : partie = ce que l'appli enverrait au serveur ; resultats = [{ ok }] dans l'ordre du journal
  function finPartie(partie, resultats, bonusDs) {
    const p = charger(), jour = ymd(today()), niveauAvant = niveauDe(p.xp).niveau;
    const sortie = { xp_total: 0, pieces: 0, pieces_detail: [], nouveaux_succes: [], objectifs: [] };
    const pieces = (nom, n) => { if (n > 0) { sortie.pieces += n; sortie.pieces_detail.push({ nom, pieces: n }); } };
    const limite = LIMITES[partie.mode] || 0;
    let serie = 0, bonnes = 0;
    partie.journal.forEach((j, i) => {
      const ok = !!(resultats[i] && resultats[i].ok);
      serie = ok ? serie + 1 : 0;
      if (!ok || j.format === "paire" || (partie.examen && partie.abandon)) return;
      bonnes++;
      let xp = j.format === "flashcard" || j.force || j.format === "vf_def" || (j.format === "vf" && partie.mode === "eclair") ? XP_FLASH : XP_BONNE;
      if (xp === XP_BONNE && limite) xp += Math.round(XP_VITESSE_MAX * Math.max(0, 1 - j.ms / (limite * 1000)));
      xp += Math.min(XP_SERIE_MAX, Math.max(0, serie - 2) * 2);
      if (bonusDs(j.q)) xp = Math.round(xp * MULT_DS);
      sortie.xp_total += xp;
    });
    if (partie.abandon) { p.xp += sortie.xp_total; sauver(); return Object.assign(sortie, profil(), { niveau_avant: niveauAvant }); }
    const total = partie.total, score = total ? Math.round(100 * bonnes / total) : 0, mode = partie.mode;
    if (mode === "association") { sortie.xp_total += bonnes * XP_PAIRE; pieces("Association", 4 + (partie.erreurs_assoc ? 0 : 4)); }
    if (total >= 5 && score >= 80) sortie.xp_total += score === 100 ? 20 : 10;
    if (mode === "survie") pieces("Survie", Math.floor(bonnes / 2));
    else if (mode === "flashcards") pieces("Flashcards", Math.ceil(total / 3));
    else if (mode !== "association" && total >= 3) pieces("Score", Math.round(score / 10));
    if (total >= 5 && score === 100 && !["flashcards", "survie"].includes(mode)) pieces("Sans faute", 5);
    // Modes de la fusion
    if (mode === "defi" && total >= 5) { pieces("Défi du jour", 20); if (score === 100) pieces("Défi sans faute", 10); sortie.defi_reussi = true; }
    if (mode === "boss" && partie.evenement && RevJeu.note20(bonnes, total) >= 14) {
      p.records.boss = p.records.boss || {};
      if (!p.records.boss[partie.evenement]) { p.records.boss[partie.evenement] = jour; pieces("Boss vaincu", 60); sortie.xp_total += 50; sortie.boss_premiere = true; }
      else pieces("Boss vaincu (encore)", 10);
    }
    if (mode === "eclair") { pieces("Éclair", Math.floor(bonnes / 3)); if (bonnes > (p.records.eclair || 0)) { if (p.records.eclair) pieces("Record battu", 10); p.records.eclair = bonnes; } }
    if (mode === "duel" && partie.fantomeGagne) { pieces("Duel gagné", 15); sortie.duel = "gagne"; }
    // Série de jours
    const s = etatSerie(jour);
    if (!s.aujourdhui) {
      if (s.protections_utilisees) p.protections = Math.max(0, p.protections - s.protections_utilisees);
      p.streak = s.streak + 1; sortie.streak_augmente = true;
    }
    p.derniere = jour; p.record_streak = Math.max(p.record_streak || 0, p.streak);
    p.xp += sortie.xp_total;
    const n = niveauDe(p.xp).niveau;
    if (n > niveauAvant) pieces(`Niveau ${n}`, PIECES_NIVEAU * (n - niveauAvant));
    p.pieces += sortie.pieces;
    sauver();
    return Object.assign(sortie, profil(), { niveau_avant: niveauAvant, note20: RevJeu.note20(bonnes, total) });
  }
  function boutique() {
    const p = charger(), niveau = niveauDe(p.xp).niveau;
    return { solde: p.pieces, niveau, protections: p.protections, protections_max: PROTECTIONS_MAX,
      items: ARTICLES.map(a => ({ ...a, possede: a.categorie !== "protection" && (p.possedes.includes(a.code) || (a.prix === 0 && !a.niveau)), equipe: p.equipes[a.categorie] === a.code,
        verrou: a.niveau && niveau < a.niveau ? `Niveau ${a.niveau}` : "" })) };
  }
  function acheter(code) {
    const p = charger(), a = ARTICLES.find(x => x.code === code);
    if (!a) throw new Error("Article inconnu.");
    if (a.niveau && niveauDe(p.xp).niveau < a.niveau) throw new Error(`Pas encore débloqué : niveau ${a.niveau}.`);
    if (p.pieces < a.prix) throw new Error("Pas assez de pièces.");
    if (a.categorie === "protection") { if (p.protections >= PROTECTIONS_MAX) throw new Error("Stock plein."); p.protections++; }
    else { if (p.possedes.includes(code)) throw new Error("Tu l'as déjà."); p.possedes.push(code); p.equipes[a.categorie] = code; }   // équipé directement
    p.pieces -= a.prix; sauver();
    return { solde: p.pieces };
  }
  function equiper(categorie, code) {
    const p = charger();
    if (!code) delete p.equipes[categorie];
    else { const a = ARTICLES.find(x => x.code === code); if (!a || a.categorie !== categorie || !p.possedes.includes(code)) throw new Error("Tu ne possèdes pas cet article."); p.equipes[categorie] = code; }
    sauver(); return profil();
  }
  // Sauvegarde : la progression voyage avec les données (et revient à l'import si elle est plus avancée)
  const exporter = () => charger();
  function importer(x) { if (!x || typeof x !== "object") return; const p = charger(); if ((x.xp || 0) > p.xp) { P = Object.assign({}, p, x); sauver(); } }
  return { profil, finPartie, boutique, acheter, equiper, exporter, importer };
})();

// Profil et boutique : le serveur (perso) ou l'appareil (public)
const profilCourant = () => PERSO ? store.profil : ProgLocale.profil();
const sourceBoutique = () => PERSO ? store : { boutique: async () => ProgLocale.boutique(), acheter: async c => ProgLocale.acheter(c), equiper: async (cat, c) => ProgLocale.equiper(cat, c) };
// Bonus DS de la version publique : question d'un quiz / d'une matière avec un DS dans moins de 7 jours
function bonusDsLocal() {
  const ds = dsProches(), tous = new Map([...S.questions, ...S.cours].map(q => [q.id, q]));
  return id => { const q = tous.get(id); if (!q) return false; const c = communDe(q); return !!(ds.quiz[q.quizId] || ds.notes[q.note] || ds.matieres[norm(c.matiere)]); };
}
if (!PERSO) try { appliquerCosmetiques(ProgLocale.profil().equipes); } catch (e) {}

/* ---------- version perso : compte PocketBase, synchro, profil ---------- */
async function startPerso() {
  store = StockagePB.creer({ url: window.REVIDS.url, jeu: RevJeu });
  store.on("etat", majBandeau);
  store.on("profil", () => { appliquerCosmetiques((store.profil || {}).equipes); if (loaded && VUES_VIVANTES.includes(view.name)) render(); });
  if (store.profil) appliquerCosmetiques((store.profil || {}).equipes);
  store.on("refus", ev => toast(ev.erreur || "Modification refusée par le serveur.", 5000));
  setupBackButton();
  setupWeb();
  loaded = true;
  if (!(await store.demarrer())) { view = { name: "login" }; render(); return; }
  view = { name: "attente" }; render();
  abonner();
}
function vAttente() { return `${header('<span class="hl">RéviDS</span>')}<div class="empty"><p class="muted">Chargement de tes révisions…</p></div>`; }
function vLogin() {
  return `${header('<span class="hl">RéviDS</span>')}
  <form class="stack card" id="login" style="margin-top:16px">
    <h2>Connexion</h2>
    <p class="muted" style="margin:0">Avec ton compte du tableau de bord. Tes révisions sont gardées sur le serveur et sur cet appareil : l'appli marche aussi hors ligne.</p>
    <div><label for="l-id">Pseudo ou e-mail</label><input id="l-id" autocomplete="username" autocapitalize="off" required></div>
    <div><label for="l-mdp">Mot de passe</label><input id="l-mdp" type="password" autocomplete="current-password" required></div>
    <button class="primary block" type="submit">Se connecter</button>
    <p class="muted" id="l-err" role="alert" style="margin:0" hidden></p>
  </form>`;
}
after.login = () => {
  const f = document.getElementById("login");
  f.addEventListener("submit", async e => {
    e.preventDefault();
    const b = f.querySelector("button"), err = document.getElementById("l-err");
    b.disabled = true; b.textContent = "Connexion…"; err.hidden = true;
    try { await store.connexion(document.getElementById("l-id").value.trim(), document.getElementById("l-mdp").value); view = { name: "attente" }; render(); abonner(); }
    catch (x) { err.hidden = false; err.textContent = x.status === 400 ? "Pseudo ou mot de passe incorrect." : "Serveur injoignable : vérifie ta connexion au réseau du serveur."; b.disabled = false; b.textContent = "Se connecter"; }
  });
};
// Bandeau du haut (version perso) : niveau, XP, pièces, série, état de la synchro
function bandeau() {
  const p = profilCourant();
  const nom = PERSO ? ((store.compte || {}).name || "?") : "";
  const titre = valeurCosm("titre").texte;
  const prof = p ? `<div class="profil">
      <button class="avatar ${esc(valeurCosm("cadre").classe || "")}" data-act="boutique" title="Boutique : cadres, titres, thèmes…" style="padding:0;min-height:0">${esc(nom ? nom[0].toUpperCase() : "★")}</button>
      <span class="qui"><span class="niv">Niv. ${p.niveau}</span>${titre ? `<span class="titre-perso ${esc(valeurCosm("titre").classe || "")}">${esc(titre)}</span>` : ""}</span>
      <span class="xpbar" role="progressbar" aria-label="Expérience" aria-valuenow="${p.xp_niveau}" aria-valuemax="${p.xp_prochain}"><i style="width:${Math.round(p.xp_niveau / p.xp_prochain * 100)}%"></i></span>
      <button class="cpt lien-boutique" data-act="boutique" title="Pièces : ouvrir la boutique">🪙 ${p.solde}</button>
      <span class="cpt${p.streak_aujourdhui ? "" : " eteint"}" title="Série de jours">🔥 ${p.streak}</span>
    </div>` : "";
  return `<div class="bandeau">${prof}${PERSO ? `<button class="synchro" data-act="synchro" id="synchro">${etatSynchro()}</button>` : ""}</div>`;
}
function etatSynchro() {
  const e = store.etat, n = e.enAttente;
  if (e.connexionRequise) return "⚠ Reconnexion";
  if (e.synchro) return "↻ Synchro…";
  if (!e.enLigne) return `○ Hors ligne${n ? ` · ${n} en attente` : ""}`;
  return n ? `↻ ${n} en attente` : "● À jour";
}
function majBandeau() { if (!PERSO) return; const b = document.getElementById("synchro"); if (b) { b.textContent = etatSynchro(); b.classList.toggle("off", !store.etat.enLigne); } }

// Anciennes questions : placées selon leur dernier résultat. Réussie → boîte 1, à revoir demain ;
// ratée → boîte 1, à revoir aujourd'hui ; jamais vue → boîte 0, à revoir tout de suite.
function migrerLeitner(docs) {
  const patches = docs.filter(q => q.boite === undefined).map(q => [q.id,
    !q.vu ? { boite: 0 } : q.dernier === true ? { boite: 1, prochaine: addDays(1) } : { boite: 1, prochaine: ymd(today()) }]);
  store.updateMany("questions", patches);
}

/* ---------- images des fiches : IndexedDB (le localStorage est limité à ~5 Mo) ---------- */
const IMG = (() => {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open("revids", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("images");
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const run = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => {
    const t = db.transaction("images", mode), req = fn(t.objectStore("images"));
    t.oncomplete = () => res(req ? req.result : undefined); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
  }); };
  return {
    get: id => run("readonly", st => st.get(id)),
    put: (id, v) => run("readwrite", st => st.put(v, id)),
    del: id => run("readwrite", st => st.delete(id)),
    values: () => run("readonly", st => st.getAll())
  };
})();
const imgCache = new Map();
const IMG_SEUIL = 20 * 1024 * 1024; // au-delà : prévenir (sauvegardes et partages deviennent lourds)
const refsOf = f => (f.blocs || []).filter(b => b.type === "image" && b.ref).map(b => b.ref);
const fmtMo = n => n < 1048576 ? Math.max(1, Math.round(n / 1024)) + " Ko" : (n / 1048576).toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + " Mo";
async function imagesTaille() { try { return (await IMG.values()).reduce((t, v) => t + String(v || "").length, 0); } catch (e) { return 0; } }
async function alerteImages() { const t = await imagesTaille(); if (t > IMG_SEUIL) toast(`Les images des fiches occupent ${fmtMo(t)} : sauvegardes et partages seront lourds.`); }
// Redimensionne (côté long ≤ 1200 px) et recompresse en JPEG qualité 0,8
function preparerImage(src) {
  return new Promise((res, rej) => {
    if (!/^data:image\//i.test(String(src || ""))) { rej(new Error("image")); return; }
    const im = new Image();
    im.onload = () => {
      const k = Math.min(1, 1200 / Math.max(im.naturalWidth || 1, im.naturalHeight || 1));
      const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
      const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      res(c.toDataURL("image/jpeg", 0.8));
    };
    im.onerror = () => rej(new Error("image"));
    im.src = src;
  });
}

/* ---------- version web (PWA) : hors ligne + stockage à garder ---------- */
let majEnAttente = false;
function setupWeb() {
  if (isNative() || !/^https?:$/.test(location.protocol)) return;
  if ("serviceWorker" in navigator) {
    // Nouvelle version installée (sw.js : skipWaiting + clients.claim) : affichée tout de suite par un rechargement,
    // sauf en pleine partie (alors au retour vers une liste). Sans ça, il fallait rouvrir l'appli deux fois.
    const avait = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!avait || majEnAttente) return;
      majEnAttente = true;
      if (["quiz", "assoc", "result"].includes(view.name)) toast("Nouvelle version prête : elle s'affichera à la fin de la partie.");
      else location.reload();
    });
    navigator.serviceWorker.register("sw.js").then(r => r.update()).catch(() => {});
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}

/* ---------- import / export de fichiers ---------- */
const plugin = name => { const C = window.Capacitor; if (!C) return null; return (C.Plugins && C.Plugins[name]) || (C.registerPlugin ? C.registerPlugin(name) : null); };
const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

// Formats acceptés (format "revids/1") :
//   quiz        {type:"quiz", quiz:{titre, matiere, chapitre, date}, questions:[…]}
//   ancien quiz {ds:{titre, matiere, chapitre, date, heure}, questions:[…]} (sans type ; avec une date, crée aussi le DS du calendrier)
//   fiche       {type:"fiche", fiche:{…}, blocs:[…]}
//   calendrier  {type:"calendrier", evenements:[{titre, type, matiere, chapitre, date, heure, note, liensQuiz:[{titre, matiere}], liensFiches:[…]}]}
// une liste de ceux-ci, ou une sauvegarde (format "revids-backup/2", ou l'ancienne "revids-backup/1").
function typeDe(o) {
  if (!o || typeof o !== "object" || Array.isArray(o)) return null;
  const fmt = String(o.format || "");
  if (fmt.startsWith("revids-backup/")) return "backup";
  if (!fmt.startsWith("revids/")) return null;
  if (o.type === "fiche") return Array.isArray(o.blocs) ? "fiche" : null;
  if (o.type === "calendrier") return Array.isArray(o.evenements) ? "calendrier" : null;
  if (((o.type === "quiz" && o.quiz) || (!o.type && o.ds)) && Array.isArray(o.questions)) return "quiz";
  return null;
}
const N0 = () => ({ quiz: 0, q: 0, f: 0, ev: 0, qmaj: 0 });
const addN = (a, b) => { for (const k in a) a[k] += b[k] || 0; return a; };
async function importPayload(obj) {
  if (Array.isArray(obj)) { const n = N0(); for (const o of obj) addN(n, await importPayload(o)); return n; }
  const t = typeDe(obj);
  if (t === "backup") return importBackup(obj);
  if (t === "fiche") return importFiche(obj);
  if (t === "calendrier") return importCalendrier(obj);
  if (t === "quiz") return importQuiz(obj);
  throw new Error("format");
}
async function importBackup(obj) {
  // Version perso : une sauvegarde se fusionne dans le compte par le serveur (écran « migration »)
  if (PERSO) { go({ name: "migration", sauvegarde: obj }); return N0(); }
  ProgLocale.importer(obj.profil);
  const n = N0();
  for (const [ref, data] of Object.entries(obj.images || {})) { try { await IMG.put(ref, String(data)); imgCache.set(ref, String(data)); } catch (e) {} }
  const v1 = String(obj.format) === "revids-backup/1", d = v1 ? depuisV1(obj) : obj;
  const cpt = { quiz: "quiz", questions: "q", fiches: "f", evenements: "ev" };
  for (const col of COLS) {
    // ancienne sauvegarde : un DS déjà présent dans le calendrier (et peut-être modifié) n'est pas écrasé
    const entries = Object.entries(d[col] || {}).filter(([id]) => !(v1 && col === "evenements" && evOf(id)));
    if (!entries.length) continue;
    await store.setMany(col, entries);
    if (cpt[col]) n[cpt[col]] += entries.length;
  }
  if (obj.images) alerteImages();
  return n;
}
async function importQuiz(obj) {
  const ancien = !obj.type, m = ancien ? obj.ds : obj.quiz;
  const titre = String(m.titre || "").trim() || "Quiz importé", date = String(m.date || ""), matiere = String(m.matiere || "").trim();
  const chapitre = String(m.chapitre || "").trim(), heure = /^\d{2}:\d{2}$/.test(String(m.heure || "")) ? String(m.heure) : "";
  // Même titre et même date : on complète le quiz existant au lieu d'en créer un deuxième
  const d = S.quiz.find(x => x.titre === titre && (x.date || "") === date);
  const quizId = d ? d.id : uid(), n = N0();
  if (!d) { await store.set("quiz", quizId, { titre, matiere, chapitre, date, createdAt: new Date().toISOString() }); n.quiz = 1; }
  else if (chapitre && !d.chapitre) await store.update("quiz", quizId, { chapitre });
  const existing = new Set(S.questions.filter(q => q.quizId === quizId).map(q => norm(q.question)));
  const t0 = Date.now(), nouvelles = [];
  for (let i = 0; i < obj.questions.length; i++) {
    const q = obj.questions[i] || {}, type = q.type;
    const question = String(q.question || "").trim();
    if (!question || !TYPES[type] || existing.has(norm(question))) continue;
    const v = { quizId, type, question, explication: String(q.explication || ""), auteur: q.auteur === "moi" ? "moi" : "claude", boite: 0, createdAt: new Date(t0 + i).toISOString() };
    if (type === "qcm") {
      if (!Array.isArray(q.choix) || q.choix.length < 2) continue;
      v.choix = q.choix.map(String); v.bonne = Math.max(0, Math.min(v.choix.length - 1, +q.bonne || 0));
    } else if (type === "vf") {
      const r = q.reponse !== undefined ? q.reponse : q.bonne;
      v.reponse = r === true || /^(v|vrai|true)$/i.test(String(r));
    } else { if (!q.reponse) continue; v.reponse = String(q.reponse); }
    nouvelles.push([uid(), v]); existing.add(norm(question));
  }
  if (nouvelles.length) await store.setMany("questions", nouvelles);
  n.q = nouvelles.length; if (!n.quiz) n.qmaj = n.q;
  // Ancien fichier daté : le DS arrive dans le calendrier, relié à ce quiz
  if (ancien && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const e = S.evenements.find(x => norm(x.titre) === norm(titre) && x.date === date);
    if (e) { if (!(e.liensQuiz || []).includes(quizId)) await relier(e.id, "quiz", [quizId]); }
    else { await store.set("evenements", uid(), evDepuisQuiz({ titre, matiere, chapitre, date, heure }, quizId)); n.ev = 1; }
  }
  return n;
}
// Fichier calendrier : un DS de même titre + date + matière qu'un DS existant le met à jour (liens ajoutés, rien retiré).
// Les liens désignent les quiz / fiches par titre (+ matière) ; ceux qu'on ne trouve pas sont ignorés.
async function importCalendrier(obj) {
  const n = N0();
  const resoudre = (l, kind) => [...new Set((Array.isArray(l) ? l : []).map(r => {
    const t = norm(typeof r === "string" ? r : r && r.titre), m = norm(r && typeof r === "object" ? r.matiere : "");
    const x = t && S[kind].find(y => norm(y.titre) === t && (!m || norm(y.matiere) === m));
    return x ? x.id : null;
  }).filter(Boolean))];
  for (const x of obj.evenements) {
    if (!x || typeof x !== "object") continue;
    const date = String(x.date || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const titre = String(x.titre || "").trim() || "DS", matiere = String(x.matiere || "").trim();
    const v = { titre, matiere, chapitre: String(x.chapitre || "").trim(), date, heure: /^\d{2}:\d{2}$/.test(String(x.heure || "")) ? String(x.heure) : "",
      type: String(x.type || "").trim() || "DS", note: String(x.note || "") };
    const lq = resoudre(x.liensQuiz, "quiz"), lf = resoudre(x.liensFiches, "fiches");
    const old = S.evenements.find(e => norm(e.titre) === norm(titre) && e.date === date && norm(e.matiere) === norm(matiere));
    if (old) {
      const ex = new Set([...lq, ...lf]);
      await store.update("evenements", old.id, { ...v, liensQuiz: [...new Set([...(old.liensQuiz || []), ...lq])], liensFiches: [...new Set([...(old.liensFiches || []), ...lf])], exclus: (old.exclus || []).filter(i => !ex.has(i)) });
    } else { await store.set("evenements", uid(), { ...v, liensQuiz: lq, liensFiches: lf, exclus: [], createdAt: new Date().toISOString() }); n.ev++; }
  }
  return n;
}
// Fiche : même titre et même matière qu'une fiche existante = remplacement (l'état « révisée » est gardé,
// sauf si le fichier précise "revisee"). Même identifiant : les liens avec les DS sont conservés.
const BLOCS = ["titre", "texte", "definition", "liste", "formule", "exemple", "attention", "tableau", "image"];
async function importFiche(obj) {
  const m = obj.fiche && typeof obj.fiche === "object" ? obj.fiche : obj;
  if (!Array.isArray(obj.blocs)) throw new Error("format");
  const titre = String(m.titre || "").trim() || "Fiche importée", matiere = String(m.matiere || "").trim();
  const blocs = [];
  for (const b of obj.blocs) {
    if (!b || typeof b !== "object" || !BLOCS.includes(b.type)) continue;
    if (b.type !== "image") { blocs.push(b); continue; }
    try {
      const data = await preparerImage(b.src), ref = "img_" + uid();
      await putImage(ref, data);
      blocs.push({ type: "image", ref, legende: String(b.legende || "") });
    } catch (e) {} // image illisible ou absente : bloc ignoré
  }
  const old = S.fiches.find(x => (x.titre || "").trim() === titre && (x.matiere || "").trim() === matiere);
  if (old) { const garde = new Set(refsOf({ blocs })); for (const r of refsOf(old)) if (!garde.has(r)) { try { await IMG.del(r); } catch (e) {} imgCache.delete(r); } }
  const v = { titre, matiere, chapitre: String(m.chapitre || "").trim(), date: String(m.date || ""), blocs,
    revisee: typeof m.revisee === "boolean" ? m.revisee : old ? !!old.revisee : false,
    createdAt: old && old.createdAt ? old.createdAt : new Date().toISOString() };
  await store.set("fiches", old ? old.id : uid(), v);
  if (refsOf(v).length) alerteImages();
  return { ...N0(), f: 1 };
}
const lireJSON = text => { try { return JSON.parse(String(text || "").replace(/^﻿/, "")); } catch (e) { throw new Error("json"); } };
async function importText(text) { return importPayload(lireJSON(text)); }
async function saveFile(name, text) {
  const Fs = plugin("Filesystem"), Share = plugin("Share");
  if (isNative() && Fs && Share) {
    const w = await Fs.writeFile({ path: name, data: text, directory: "CACHE", encoding: "utf8" });
    await Share.share({ title: name, files: [w.uri] });
    return;
  }
  // Web (PWA iPhone) : feuille de partage du système (« Enregistrer dans Fichiers », Drive, mail…)
  try {
    const file = new File([text], name, { type: "application/json" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; }
  } catch (e) { if (e && e.name === "AbortError") return; }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "application/json" })); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
}
async function putImage(ref, data) { await IMG.put(ref, data); imgCache.set(ref, data); if (PERSO && store.garderImage) await store.garderImage(ref, data); }
async function imageData(ref) {
  if (imgCache.has(ref)) return imgCache.get(ref);
  try { const d = await IMG.get(ref); if (d) { imgCache.set(ref, d); return d; } } catch (e) {}
  // Version perso : image d'une fiche du serveur (téléchargée une fois, gardée pour le hors ligne)
  if (PERSO) { const f = S.fiches.find(x => refsOf(x).includes(ref)); const d = f ? await store.image(f.id, ref) : null; if (d) { imgCache.set(ref, d); return d; } }
  return null;
}
async function backup() {
  const pack = col => Object.fromEntries(S[col].map(({ id, ...v }) => [id, v]));
  const images = {};
  for (const f of S.fiches) for (const r of refsOf(f)) { const d = await imageData(r); if (d) images[r] = d; }
  return JSON.stringify({ format: "revids-backup/2", exportedAt: new Date().toISOString(), ...Object.fromEntries(COLS.map(c => [c, pack(c)])), images,
    ...(PERSO ? {} : { profil: ProgLocale.exporter() }) }, null, 1);
}
function quizFile(quizId) {
  const d = quizOf(quizId);
  const questions = qOf(quizId).map(q => {
    const e = { type: q.type, question: q.question };
    if (q.type === "qcm") { e.choix = q.choix; e.bonne = q.bonne; } else e.reponse = q.reponse;
    if (q.explication) e.explication = q.explication;
    if (q.auteur === "moi") e.auteur = "moi";
    return e;
  });
  const meta = { titre: d.titre, matiere: d.matiere || "" };
  if (d.chapitre) meta.chapitre = d.chapitre;
  if (d.date) meta.date = d.date;
  return JSON.stringify({ format: "revids/1", type: "quiz", quiz: meta, questions }, null, 2);
}
async function ficheFile(id) {
  const f = S.fiches.find(x => x.id === id), blocs = [];
  for (const b of f.blocs || []) {
    if (b.type !== "image") { blocs.push(b); continue; }
    const src = await imageData(b.ref); if (!src) continue;
    const e = { type: "image", src }; if (b.legende) e.legende = b.legende; blocs.push(e);
  }
  return JSON.stringify({ format: "revids/1", type: "fiche", fiche: { titre: f.titre, matiere: f.matiere || "", chapitre: f.chapitre || "", date: f.date || "" }, blocs }, null, 2);
}
// Calendrier partagé : liens manuels désignés par titre + matière (résolus en ids à l'import)
function calendrierFile() {
  const ref = (kind, ids) => ids.map(id => S[kind].find(x => x.id === id)).filter(Boolean).map(x => ({ titre: x.titre, matiere: x.matiere || "" }));
  const evenements = evTries().map(e => {
    const o = { titre: e.titre, type: e.type || "DS", matiere: e.matiere || "", chapitre: e.chapitre || "", date: e.date };
    if (e.heure) o.heure = e.heure; if (e.note) o.note = e.note;
    const lq = ref("quiz", e.liensQuiz || []), lf = ref("fiches", e.liensFiches || []);
    if (lq.length) o.liensQuiz = lq; if (lf.length) o.liensFiches = lf;
    return o;
  });
  return JSON.stringify({ format: "revids/1", type: "calendrier", evenements }, null, 2);
}
const slug = s => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "revids";
// « 2 quiz et 1 fiche ajoutés », « 1 DS ajouté au calendrier »
function bilan(n) {
  const parts = [];
  if (n.quiz) parts.push(`${n.quiz} quiz`);
  if (n.f) parts.push(`${n.f} ${pl(n.f, "fiche")}`);
  if (n.ev) parts.push(`${n.ev} DS`);
  const tot = n.quiz + n.f + n.ev, masc = n.quiz || n.ev;
  let msg = parts.length ? `${parts.length > 1 ? parts.slice(0, -1).join(", ") + " et " + parts[parts.length - 1] : parts[0]} ${masc ? pl(tot, "ajouté") : pl(tot, "ajoutée")}` : "";
  if (n.qmaj) msg += `${msg ? " · " : ""}${n.qmaj} ${pl(n.qmaj, "question")} ${pl(n.qmaj, "ajoutée")} à ${pl(n.qmaj, "un quiz existant", "des quiz existants")}`;
  return msg;
}

function vTransfer() {
  return `${header("Importer et sauvegarder", true)}
  <div class="stack">
    <div class="card stack">
      <h2>Importer un quiz, une fiche ou des DS</h2>
      <p class="muted" style="margin:0">Choisis un ou plusieurs fichiers <b>.revids</b> préparés par Claude (quiz, fiches de révision, calendrier de DS), ou une sauvegarde RéviDS. Les anciens fichiers de DS s'importent toujours.</p>
      <input type="file" id="f-file" multiple accept="*/*" hidden>
      <button class="primary block" id="pickfile">Choisir un fichier</button>
      <label for="f-paste" style="margin:4px 0 0">Ou colle le contenu du fichier</label>
      <textarea id="f-paste" placeholder='{"format": "revids/1", …}'></textarea>
      <button class="block" id="dopaste">Importer le texte collé</button>
    </div>
    ${PERSO ? "" : syncCard()}
    <div class="card stack">
      <h2>Sauvegarder</h2>
      <p class="muted" style="margin:0">${PERSO ? "Tout est gardé sur le serveur et sur cet appareil. Une sauvegarde reste utile pour garder une copie (ou partager tes quiz) : elle s'importe dans la version publique de RéviDS." : "Tes quiz, tes questions, tes notes, tes fiches et ton calendrier sont stockés uniquement sur cet appareil. Fais une sauvegarde de temps en temps (Drive, mail…) : elle se réimporte ici."}</p>
      <button class="block" id="dobackup">Exporter une sauvegarde</button>
      <p class="muted" id="imgsize" style="margin:0;font-size:.85rem" hidden></p>
    </div>
  </div>`;
}
after.transfer = () => {
  const report = n => {
    toast(bilan(n) || (n.q ? `${n.q} ${pl(n.q, "question")} ${pl(n.q, "importée")}` : "Rien de nouveau : tout est déjà là."));
    if (n.f && !n.quiz && !n.q && !n.ev) tab = "fiches"; else if (n.ev && !n.quiz && !n.q && !n.f) tab = "cal"; else if ((n.quiz || n.q) && !n.f) tab = "quiz";
  };
  const toList = () => go({ name: LISTE[tab] || "home" });
  const fail = e => toast(e && e.code === "quota_exceeded" ? "Stockage plein : import interrompu." : e && e.message === "json" ? "Ce fichier n'est pas un fichier RéviDS valide (JSON illisible)." : "Format non reconnu : il faut un fichier .revids ou une sauvegarde RéviDS.");
  imagesTaille().then(t => { const el = document.getElementById("imgsize"); if (el && t) { el.hidden = false; el.textContent = `Images des fiches : ${fmtMo(t)}${t > IMG_SEUIL ? " (beaucoup : la sauvegarde sera lourde)" : ""}.`; } });
  const fi = document.getElementById("f-file");
  document.getElementById("pickfile").addEventListener("click", () => fi.click());
  fi.addEventListener("change", async () => {
    const tot = N0();
    for (const f of fi.files) { try { addN(tot, await importText(await f.text())); } catch (e) { fail(e); fi.value = ""; return; } }
    fi.value = ""; if (view.name === "migration") return; report(tot); toList();
  });
  document.getElementById("dopaste").addEventListener("click", async () => {
    const t = document.getElementById("f-paste").value.trim(); if (!t) { toast("Colle d'abord le contenu d'un fichier."); return; }
    try { const n = await importText(t); if (view.name === "migration") return; report(n); toList(); } catch (e) { fail(e); }
  });
  app.querySelectorAll("[data-sync]").forEach(b => b.addEventListener("click", async () => {
    const k = b.dataset.k, act = b.dataset.sync;
    if (act === "pick") {
      try { const r = await DS_SYNC().pickFolder(); if (!r || !r.uri) return; SYNC.set(k, { uri: r.uri, nom: r.nom || "", vus: {}, dernier: "" }); render(); scanDossiers(true); }
      catch (e) { if (!/annul|cancel/i.test(String(e && e.message))) toast("Impossible d'ouvrir le sélecteur de dossier."); }
    } else if (act === "now") scanDossiers(true);
    else if (act === "off") {
      const c = SYNC.get(k); if (!c) return;
      const autre = SYNC.get(k === "quiz" ? "fiches" : "quiz");
      if (!autre || autre.uri !== c.uri) { try { await DS_SYNC().releaseFolder({ uri: c.uri }); } catch (e) {} } // même dossier choisi deux fois : l'accès reste pour l'autre
      SYNC.set(k, null); render(); toast("Dossier retiré. Rien n'a été supprimé dans l'appli.");
    }
  }));
  document.getElementById("dobackup").addEventListener("click", async () => {
    try { await saveFile(`revids-sauvegarde-${ymd(new Date())}.json`, await backup()); } catch (e) { if (!/cancel/i.test(String(e && e.message))) toast("Export impossible."); }
  });
};


/* ---------- dossiers de synchro (APK Android : Storage Access Framework, plugin natif « DossierSynchro ») ---------- */
// Deux dossiers choisis séparément. Au lancement et à chaque retour au premier plan : importe les .revids / .json
// nouveaux ou modifiés. Le dossier des quiz n'accepte que les quiz (ancien format compris) et les calendriers,
// celui des fiches que les fiches ; un fichier du mauvais type est ignoré et signalé. Un fichier retiré ne supprime rien ;
// les sauvegardes (revids-backup) sont ignorées.
const DOSSIERS = {
  quiz: { cle: "revids-synchro-quiz", nom: "Dossier des quiz", accepte: ["quiz", "calendrier"], aide: "les quiz et les calendriers de DS (.revids)" },
  fiches: { cle: "revids-synchro-fiches", nom: "Dossier des fiches", accepte: ["fiche"], aide: "les fiches de révision (.revids)" }
};
// Ancien dossier unique (version 3) → « Dossier des quiz », avec sa mémoire des fichiers déjà vus
try { const old = localStorage.getItem("revids-synchro"); if (old) { if (!localStorage.getItem(DOSSIERS.quiz.cle)) localStorage.setItem(DOSSIERS.quiz.cle, old); localStorage.removeItem("revids-synchro"); } } catch (e) {}
const SYNC = {
  get(k) { try { const c = JSON.parse(localStorage.getItem(DOSSIERS[k].cle) || "null"); return c && c.uri ? c : null; } catch (e) { return null; } },
  set(k, c) { try { if (c) localStorage.setItem(DOSSIERS[k].cle, JSON.stringify(c)); else localStorage.removeItem(DOSSIERS[k].cle); } catch (e) {} }
};
const DS_SYNC = () => plugin("DossierSynchro");
const syncDispo = () => isNative() && !!DS_SYNC();
const fmtQuand = iso => { const d = new Date(iso); if (isNaN(d)) return ""; const auj = ymd(d) === ymd(new Date()); return (auj ? "aujourd'hui" : d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })) + " à " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }); };
let scanEnCours = false;
function syncCard() {
  if (!syncDispo()) return `<div class="card stack"><h2>Dossiers de synchro</h2><p class="notice" style="margin:0">Synchro de dossier indisponible sur iPhone : utilise l'import (plusieurs fichiers possibles).</p></div>`;
  const un = k => {
    const D = DOSSIERS[k], c = SYNC.get(k);
    if (!c) return `<div class="stack" style="gap:8px"><b>${D.nom}</b><p class="muted" style="margin:0;font-size:.88rem">Pour ${D.aide}.</p><button class="block" data-sync="pick" data-k="${k}">Choisir</button></div>`;
    const n = Object.keys(c.vus || {}).length;
    return `<div class="stack" style="gap:8px"><b>${D.nom}</b>
      <div class="syncinfo"><b>📁 ${esc(c.nom || "Dossier choisi")}</b><div class="muted">${c.dernier ? `Dernier scan ${esc(fmtQuand(c.dernier))} · ${n} ${pl(n, "fichier")} suivi${n > 1 ? "s" : ""}` : "Pas encore scanné"}</div></div>
      <div class="row" style="flex-wrap:nowrap"><button style="flex:1" data-sync="pick" data-k="${k}">Choisir</button><button class="primary" style="flex:1.4" data-sync="now" data-k="${k}"${scanEnCours ? " disabled" : ""}>${scanEnCours ? "Synchro…" : "Synchroniser"}</button><button class="ghost" data-sync="off" data-k="${k}">Retirer</button></div></div>`;
  };
  return `<div class="card stack">
      <h2>Dossiers de synchro</h2>
      <p class="muted" style="margin:0">Les fichiers <b>.revids</b> qui arrivent dans ces dossiers du téléphone sont importés tout seuls, à chaque ouverture de l'appli.</p>
      ${un("quiz")}<hr class="sep">${un("fiches")}
      <p class="muted" style="margin:0;font-size:.85rem">Un fichier du mauvais type est ignoré et signalé. Supprimer un fichier d'un dossier ne supprime rien ici ; les sauvegardes sont ignorées.</p>
    </div>`;
}
async function scanUn(k, t) {
  const c = SYNC.get(k), P = DS_SYNC(), D = DOSSIERS[k];
  let fichiers;
  try { fichiers = (await P.listFiles({ uri: c.uri })).files || []; }
  catch (e) { t.perdus.push(D.nom.toLowerCase()); return; }
  const nouv = {};
  for (const f of fichiers) {
    const name = String(f.name || "");
    if (!/\.(revids|json)$/i.test(name)) continue;
    const sig = { lastModified: +f.lastModified || 0, size: +f.size || 0 };
    nouv[name] = sig;
    const avant = (c.vus || {})[name];
    if (avant && avant.lastModified === sig.lastModified && avant.size === sig.size) continue; // inchangé
    if (/^revids-sauvegarde/i.test(name)) continue;
    try {
      const obj = lireJSON((await P.readFile({ uri: f.uri })).text);
      const items = Array.isArray(obj) ? obj : [obj], types = items.map(typeDe);
      if (types.includes("backup")) continue; // sauvegarde : jamais importée automatiquement
      if (types.some(x => !x)) throw new Error("format");
      if (types.some(x => !D.accepte.includes(x))) { t.mauvais.push(name); continue; }
      for (const o of items) addN(t.n, await importPayload(o));
    } catch (e) { t.invalides.push(name); }
  }
  SYNC.set(k, Object.assign({}, SYNC.get(k) || c, { vus: nouv, dernier: new Date().toISOString() }));
}
async function scanDossiers(manuel) {
  if (!syncDispo() || scanEnCours || !loaded) return;
  const ks = Object.keys(DOSSIERS).filter(k => SYNC.get(k)); if (!ks.length) return;
  scanEnCours = true; if (view.name === "transfer") render();
  const t = { n: N0(), invalides: [], mauvais: [], perdus: [] };
  try { for (const k of ks) await scanUn(k, t); }
  finally { scanEnCours = false; if (view.name === "transfer") render(); }
  const liste = l => `${l.slice(0, 2).join(", ")}${l.length > 2 ? "…" : ""}`;
  let msg = bilan(t.n);
  if (t.mauvais.length) msg += `${msg ? " · " : ""}${t.mauvais.length} ${pl(t.mauvais.length, "fichier ignoré", "fichiers ignorés")} (mauvais dossier) : ${liste(t.mauvais)}`;
  if (t.invalides.length) msg += `${msg ? " · " : ""}${t.invalides.length} ${pl(t.invalides.length, "fichier invalide", "fichiers invalides")} : ${liste(t.invalides)}`;
  if (t.perdus.length) msg += `${msg ? " · " : ""}Accès perdu au ${t.perdus.join(" et au ")} : choisis-le à nouveau (Importer)`;
  if (msg) toast(msg, t.invalides.length || t.mauvais.length || t.perdus.length ? 6500 : 4000);
  else if (manuel) toast("Dossiers à jour : rien de nouveau.");
}
function setupSync() {
  if (!isNative()) return;
  const App = plugin("App");
  if (App) App.addListener("resume", () => scanDossiers(false));
  const auDemarrage = () => loaded ? scanDossiers(false) : setTimeout(auDemarrage, 150);
  auDemarrage();
}

/* ---------- bouton retour d'Android ---------- */
function setupBackButton() {
  const App = plugin("App"); if (!App || !isNative()) return;
  App.addListener("backButton", () => {
    const z = document.querySelector(".zoom"); if (z) { z.remove(); return; }
    const sh = document.querySelector(".sheet-bg"); if (sh) { sh._close(false); return; }
    if (SEL) { SEL = null; render(); return; } // quitte le mode sélection sans rien supprimer
    if (Object.values(LISTE).includes(view.name)) { App.exitApp(); return; }
    const b = app.querySelector('[data-act="back"],[data-act="quit"],[data-act="toquiz"]');
    if (b) b.click(); else go({ name: LISTE[tab] || "home" });
  });
}

/* ---------- navigation ---------- */
// Onglets : Quiz · Fiches · Calendrier. Chaque vue appartient à un onglet (les autres gardent l'onglet courant).
const LISTE = { quiz: "home", fiches: "fiches", cal: "cal" };
const ONGLET = { boutique: "quiz", migration: "quiz", assoc: "quiz", jeu: "quiz", home: "quiz", quizPage: "quiz", quizForm: "quiz", qForm: "quiz", import: "quiz", setup: "quiz", quiz: "quiz", result: "quiz",
  fiches: "fiches", fiche: "fiches", ficheForm: "fiches", note: "fiches", cal: "cal", ev: "cal", evForm: "cal" };
function go(v) {
  if (majEnAttente && !["quiz", "assoc", "result"].includes(v.name)) { location.reload(); return; }
  SEL = null;
  if (v.name !== "quiz") arreterChrono();
  if (ONGLET[v.name]) tab = ONGLET[v.name];
  view = v; render(); window.scrollTo(0, 0);
}
// Retour : vers l'écran d'où l'on vient (v.from), sinon vers le parent logique
function retour() {
  const v = view;
  if (v.from) { go(v.from); return; }
  const parent = {
    fiche: { name: "fiches" }, note: { name: "fiches" }, ficheForm: { name: "fiche", id: v.id }, transfer: { name: LISTE[tab] || "home" },
    quizPage: { name: "home" }, quizForm: v.id ? { name: "quizPage", id: v.id } : { name: "home" },
    qForm: { name: "quizPage", id: v.quizId }, import: { name: "quizPage", id: v.quizId },
    migration: { name: "transfer" }, boutique: { name: "home" }, setup: v.cfg && v.cfg.quizId ? { name: "quizPage", id: v.cfg.quizId } : { name: "home" }, jeu: { name: "home" },
    ev: { name: "cal" }, evForm: v.id ? { name: "ev", id: v.id } : { name: "cal" }, lier: { name: "ev", id: v.id },
    lierEv: { name: v.kind === "quiz" ? "quizPage" : "fiche", id: v.id }
  }[v.name];
  if (v.name === "qForm" || v.name === "import") qDraft = null;
  go(parent || { name: "home" });
}
function toast(msg, ms) {
  let t = document.getElementById("toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; t.setAttribute("role", "status");
    t.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);bottom:calc(20px + env(safe-area-inset-bottom,0px));background:var(--ink);color:var(--paper);padding:12px 16px;border-radius:12px;font-weight:700;z-index:20;max-width:calc(100% - 32px);text-align:center";
    document.body.appendChild(t); }
  t.textContent = msg; t.hidden = false; clearTimeout(t._h); t._h = setTimeout(() => t.hidden = true, ms || 3200);
}
function header(title, back, right) {
  return `<header class="top">${back ? `<button class="icon" data-act="back" aria-label="Retour">←</button>` : ""}<h1>${title}</h1>${right || ""}</header>`;
}

/* ---------- rendu ---------- */
function render() {
  if (!loaded) return;
  if (PERSO && !abonne && view.name !== "login" && view.name !== "attente") view = { name: "login" };
  const fn = { home: vHome, quizPage: vQuizPage, quizForm: vQuizForm, qForm: vQForm, import: vImport, quiz: vQuiz, result: vResult, transfer: vTransfer,
    fiches: vFiches, fiche: vFiche, ficheForm: vFicheForm, setup: vSetup, cal: vCal, ev: vEv, evForm: vEvForm, lier: vLier, lierEv: vLierEv,
    login: vLogin, attente: vAttente, note: vNote, assoc: vAssoc, jeu: vJeu, migration: vMigration, boutique: vBoutique }[view.name] || vHome;
  const withTabs = ["home", "quizPage", "transfer", "fiches", "fiche", "note", "cal", "ev"].includes(view.name);
  if (SEL && SEL.kind !== listKind()) SEL = null;
  app.innerHTML = fn() + (withTabs ? (SEL ? selBar() : tabBar()) : "");
  app.classList.toggle("tabs", withTabs); document.body.classList.toggle("tabs", withTabs);
  app.classList.toggle("sel", !!SEL); document.body.classList.toggle("sel", !!SEL);
  after[view.name] && after[view.name]();
}

function tabBar() {
  const t = (id, label) => `<button data-act="tab" data-tab="${id}"${tab === id ? ' aria-current="page"' : ""}><span>${label}</span></button>`;
  return `<nav class="tabbar" aria-label="Onglets"><div class="in">${t("quiz", "Quiz")}${t("fiches", "Fiches")}${t("cal", "Calendrier")}</div></nav>`;
}

/* ---------- filtres des listes (mémorisés) ---------- */
const FKEY = "revids-filtres";
const F = { quiz: { matiere: "", statut: "", ordre: "asc" }, fiches: { matiere: "", statut: "", ordre: "asc" } };
try { const raw = JSON.parse(localStorage.getItem(FKEY) || "{}"); for (const k of ["quiz", "fiches"]) Object.assign(F[k], raw[k] || {}); } catch (e) {}
const saveF = () => { try { localStorage.setItem(FKEY, JSON.stringify(F)); } catch (e) {} };
const ficheFaite = f => f.revisee === true;
const matieres = items => [...new Set(items.map(x => (x.matiere || "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"));
function filtered(kind, items, fait) {
  const f = F[kind];
  if (f.matiere && !matieres(items).includes(f.matiere)) f.matiere = "";
  const key = x => x.date ? x.date + "T" + (x.heure || (kind === "quiz" ? "99" : "")) : "";
  return items.filter(x => (!f.matiere || (x.matiere || "").trim() === f.matiere) && (!f.statut || (f.statut === "fait") === fait(x)))
    .sort((a, b) => {
      const ka = key(a), kb = key(b);
      if (!ka !== !kb) return ka ? -1 : 1; // sans date : toujours à la fin
      return (f.ordre === "desc" ? kb.localeCompare(ka) : ka.localeCompare(kb)) || (a.createdAt || "").localeCompare(b.createdAt || "");
    });
}
function filterBar(kind, items) {
  const f = F[kind], o = (v, l, cur) => `<option value="${esc(v)}"${cur === v ? " selected" : ""}>${esc(l)}</option>`;
  return `<div class="filters">
    <select data-filter="matiere" data-kind="${kind}" aria-label="Matière">${o("", "Toutes", f.matiere)}${matieres(items).map(m => o(m, m, f.matiere)).join("")}</select>
    <select data-filter="statut" data-kind="${kind}" aria-label="Statut">${o("", "Tous", f.statut)}${o("afaire", "À faire", f.statut)}${o("fait", "Fait", f.statut)}</select>
    <select data-filter="ordre" data-kind="${kind}" aria-label="Ordre">${o("asc", "Date croissante", f.ordre)}${o("desc", "Date décroissante", f.ordre)}</select>
  </div>`;
}
app.addEventListener("change", e => {
  const s = e.target.closest("select[data-filter]"); if (!s) return;
  F[s.dataset.kind][s.dataset.filter] = s.value; saveF(); render();
});
/* ---------- recherche (sans accents ni casse ; tous les mots doivent être trouvés) ---------- */
const RECH = { quiz: "", fiches: "" };
const mots = t => norm(t).split(" ").filter(Boolean);
const trouve = (texte, m) => { const h = norm(texte); return m.every(w => h.includes(w)); };
const texteQ = q => [q.question, ...(q.choix || []), typeof q.reponse === "string" ? q.reponse : "", q.explication].join(" ");
const texteQuiz = d => [d.titre, d.matiere, d.chapitre].join(" ");
const texteFiche = f => [f.titre, f.matiere, f.chapitre, ...(f.blocs || []).map(b => [b.texte, b.terme, b.titre, b.legende, ...(b.items || []), ...(b.entetes || []), ...(b.lignes || []).flat()].join(" "))].join(" ");
const searchBox = kind => `<input type="search" class="search" data-search="${kind}" value="${esc(RECH[kind])}" placeholder="${kind === "quiz" ? "Rechercher un quiz, une question…" : "Rechercher dans les fiches…"}" aria-label="Rechercher" autocomplete="off" enterkeyhint="search">`;
app.addEventListener("input", e => {
  const i = e.target.closest("input[data-search]"); if (!i) return;
  RECH[i.dataset.search] = i.value;
  const r = document.getElementById("results"); if (r) r.innerHTML = i.dataset.search === "quiz" ? quizList() : i.dataset.search === "cours" ? coursList() : fichesList();
  if (SEL) majSelBar();
});
const noMatch = kind => `<div class="empty stack"><p class="muted" style="margin:0">Aucun${kind === "quiz" ? " quiz" : "e fiche"} ne correspond à ${RECH[kind].trim() ? "ta recherche et " : ""}ces filtres.</p><button class="block" data-act="resetf" data-kind="${kind}">Tout afficher</button></div>`;

// Compte à rebours d'un DS : J-n, l'heure le jour même, ✓ une fois passé
function badgeEv(e) {
  const n = daysLeft(e.date);
  if (n === null) return `<div class="days">?<small>date</small></div>`;
  if (evPasse(e)) return `<div class="days">✓<small>passé</small></div>`;
  if (n <= 0) return `<div class="days soon"${e.heure ? ' style="font-size:.95rem"' : ""}>${e.heure ? esc(fmtHeure(e.heure)) : "J"}<small>auj.</small></div>`;
  return `<div class="days ${n <= 3 ? "soon" : ""}">J-${n}<small>${n === 1 ? "demain" : "jours"}</small></div>`;
}
const badgeDate = (date, fait) => { const d = date ? new Date(date + "T00:00:00") : null, ok = d && !isNaN(d);
  return `<div class="days ${fait ? "done" : ""}">${ok ? d.getDate() : "–"}<small>${ok ? esc(d.toLocaleDateString("fr-FR", { month: "short" })) : "date"}</small></div>`; };

// Quiz visibles avec les filtres + la recherche actuels (aussi utilisé par « Tout sélectionner »)
function quizVisible() {
  const m = mots(RECH.quiz), base = filtered("quiz", S.quiz, quizFait);
  return m.length ? base.filter(d => trouve(texteQuiz(d), m) || qOf(d.id).some(q => trouve(texteQ(q), m))) : base;
}
function quizList() {
  const m = mots(RECH.quiz);
  const base = filtered("quiz", S.quiz, quizFait);
  const list = quizVisible();
  const cards = list.map(d => {
    const qs = qOf(d.id), mm = mastery(qs), fait = quizFait(d), next = prochainEv("quiz", d);
    return `<button class="elem ${fait ? "past" : ""}${SEL ? " selm" : ""}" data-act="open" data-id="${esc(d.id)}"${selAttr(d.id)}>
      ${selBox(d.id)}${next ? badgeEv(next) : badgeDate(d.date, fait)}
      <div class="t"><b>${esc(d.titre || "Sans titre")}</b><span>${[d.matiere, d.chapitre].filter(Boolean).map(esc).join(" · ")}${d.matiere || d.chapitre ? " · " : ""}${qs.length} question${qs.length > 1 ? "s" : ""}</span>
        <div class="bar" style="margin-top:8px"><i style="width:${mm}%"></i></div></div>
      <div class="mastery">${mm}%<div class="muted" style="font-weight:400;font-size:.72rem">maîtrisé</div></div>
    </button>`;
  }).join("");
  // Questions qui correspondent à la recherche, avec leur quiz d'origine
  let hits = "";
  if (m.length && !SEL) {
    const ok = new Set(base.map(d => d.id));
    const qs = S.questions.filter(q => ok.has(q.quizId) && trouve(texteQ(q), m));
    if (qs.length) hits = `<div class="card"><div class="eyebrow" style="margin-bottom:4px">${qs.length} question${qs.length > 1 ? "s" : ""} trouvée${qs.length > 1 ? "s" : ""}</div>${qs.slice(0, 30).map(q => `<button class="hit" data-act="open" data-id="${esc(q.quizId)}"><span>${esc(q.question)}</span><small>${esc((quizOf(q.quizId) || {}).titre || "")}</small></button>`).join("")}${qs.length > 30 ? `<p class="muted" style="margin:8px 0 0;font-size:.85rem">… et ${qs.length - 30} autres : précise ta recherche.</p>` : ""}</div>`;
  }
  return (cards || (S.quiz.length ? noMatch("quiz") : "")) + hits;
}
// Questions de tous les quiz reliés à un DS (pour le quiz mixte « réviser ce DS »)
const questionsDuDs = e => reliesA(e, "quiz").flatMap(r => qOf(r.x.id));
function rappelDs() {
  const e = evTries().find(x => !evPasse(x) && daysLeft(x.date) !== null && daysLeft(x.date) <= 7);
  if (!e) return "";
  const n = daysLeft(e.date), nq = questionsDuDs(e).length, nf = reliesA(e, "fiches").length;
  const dans = n <= 0 ? `aujourd'hui${e.heure ? " à " + fmtH(e.heure) : ""}` : n === 1 ? `demain${e.heure ? " à " + fmtH(e.heure) : ""}` : `dans ${n} jours (${fmtJM(e.date)}${e.heure ? " à " + fmtH(e.heure) : ""})`;
  const quoi = nq ? `${nq} ${pl(nq, "question")} à réviser${nf ? ` · ${nf} ${pl(nf, "fiche")}` : ""}` : nf ? `${nf} ${pl(nf, "fiche")} ${pl(nf, "reliée")}` : "Rien de relié pour l'instant";
  return `<div class="card due rappel">
    <button class="rp-t" data-act="openev" data-id="${esc(e.id)}"><span class="eyebrow">${esc(e.type || "DS")} ${esc(dans)}</span><b>${esc(e.matiere ? `${e.matiere}${e.chapitre ? " · " + e.chapitre : ""}` : e.titre)}</b><span class="muted" style="font-size:.85rem">${esc(quoi)}</span></button>
    <button class="primary" data-act="${nq ? "playev" : "openev"}" data-id="${esc(e.id)}">${nq ? "Réviser" : "Voir"}</button>
  </div>`;
}
function carteDefi() {
  const d = defiCourant();
  return `<div class="card due"><div class="n">${d.fait ? "✓" : "🎯"}</div><div style="flex:1;min-width:0"><b>Défi du jour</b>
    <div class="muted" style="font-size:.85rem">${d.fait ? "Relevé aujourd'hui. Reviens demain !" : "10 questions choisies pour aujourd'hui · compte pour ta série"}</div></div>
    ${d.fait ? "" : `<button class="primary" data-act="defi">Relever</button>`}</div>`;
}
function vHome() {
  const due = S.questions.filter(q => quizOf(q.quizId) && aRevoir(q)).length + S.cours.filter(coursDue).length;
  return `${header('<span class="hl">RéviDS</span>', false, S.quiz.length && !SEL ? selBtn() : "")}
  ${bandeau()}
  <div class="stack">
    ${rappelDs()}
    ${S.questions.length || S.cours.length ? carteDefi() : ""}
    ${S.questions.length || S.cours.length ? `<div class="card due">${due ? `<div class="n">${due}</div><div style="flex:1;min-width:0"><b>question${due > 1 ? "s" : ""} à revoir aujourd'hui</b><div class="muted" style="font-size:.85rem">Répétition espacée : J+1, J+3, J+7, J+14, J+30</div></div><button class="primary" data-act="due">Réviser${due > 20 ? " (20)" : ""}</button>`
      : `<div class="n">✓</div><div style="flex:1"><b>Rien à revoir aujourd'hui</b><div class="muted" style="font-size:.85rem">Reviens demain, ou lance un quiz mixte.</div></div>`}</div>
    <button class="block" data-act="mixte">Quiz mixte</button>
    <div><div class="eyebrow" style="margin:4px 0 8px">Modes de jeu</div><div class="jeux">${Object.entries(JEUX).map(([k, j]) =>
      j.cache ? "" : `<button class="jeu" data-act="jeu" data-mode="${k}"><b>${esc(j.nom)}</b><span>${esc(j.desc)}</span></button>`).join("")}</div></div>` : ""}
    ${S.quiz.length ? searchBox("quiz") + filterBar("quiz", S.quiz) : ""}
    <div class="stack" id="results">${quizList() || `<div class="empty stack"><h2>Aucun quiz pour l'instant</h2><p class="muted" style="margin:0">Crée ton premier quiz, puis ajoute des questions ou envoie ton cours à Claude pour qu'il le prépare.</p></div>`}</div>
    <button class="primary block" data-act="newquiz">+ Nouveau quiz</button>
    <button class="block" data-act="transfer">Importer un quiz · Sauvegarder</button>
  </div>`;
}

/* ---------- sélection multiple (listes Quiz, Fiches et Calendrier) ---------- */
// Appui long sur un élément ou bouton « Sélectionner » ; un appui coche / décoche au lieu d'ouvrir.
let SEL = null; // { kind: "quiz" | "fiches" | "cal", ids: Set }
const listKind = () => view.name === "home" ? "quiz" : view.name === "fiches" ? "fiches" : view.name === "cal" ? "cal" : null;
const visibles = kind => kind === "quiz" ? quizVisible() : kind === "fiches" ? fichesVisible() : evTries();
const selAttr = id => SEL ? ` aria-pressed="${SEL.ids.has(id)}"` : "";
const selBox = id => SEL ? `<span class="selbox" aria-hidden="true">${SEL.ids.has(id) ? "✓" : ""}</span>` : "";
const selBtn = () => `<button class="selbtn" data-act="selon">Sélectionner</button>`;
const pl = (n, s, p) => n > 1 ? (p || s + "s") : s;
// Seuls les éléments visibles (filtres + recherche) restent sélectionnés
function elagueSel() { if (!SEL) return; const v = new Set(visibles(SEL.kind).map(x => x.id)); for (const id of [...SEL.ids]) if (!v.has(id)) SEL.ids.delete(id); }
function selBar() {
  elagueSel();
  const vis = visibles(SEL.kind), n = SEL.ids.size, tout = vis.length > 0 && vis.every(x => SEL.ids.has(x.id));
  return `<nav class="selbar" id="selbar" aria-label="Sélection"><div class="in">
    <span class="n" role="status">${n} ${pl(n, "sélectionné")}</span>
    <button data-act="seltout" ${vis.length ? "" : "disabled"}>${tout ? "Tout désélectionner" : "Tout sélectionner"}</button>
    <button class="ghost" data-act="seloff">Annuler</button>
    <button class="danger" data-act="seldel" ${n ? "" : "disabled"}>Supprimer</button>
  </div></nav>`;
}
function majSelBar() { const b = document.getElementById("selbar"); if (b) b.outerHTML = selBar(); }
function entrerSel(id) {
  const k = listKind(); if (!k || SEL) return;
  SEL = { kind: k, ids: new Set(id ? [id] : []) };
  try { navigator.vibrate && navigator.vibrate(15); } catch (e) {}
  render();
}
function basculerSel(b) {
  const id = b.dataset.id, on = !SEL.ids.has(id);
  if (on) SEL.ids.add(id); else SEL.ids.delete(id);
  b.setAttribute("aria-pressed", String(on));
  const x = b.querySelector(".selbox"); if (x) x.textContent = on ? "✓" : "";
  majSelBar();
}
// Appui long : contextmenu (Android, ordinateur) ou minuteur de 500 ms (iPhone, qui n'envoie pas contextmenu)
let lp = null, lpFait = false, avaleJusqua = 0;
const lpStop = () => { if (lp) { clearTimeout(lp.t); lp = null; } };
const carteListe = t => listKind() && t.closest && t.closest('.elem[data-act="open"],.elem[data-act="openf"],.elem[data-act="openev"]');
app.addEventListener("pointerdown", e => {
  lpStop(); lpFait = false;
  if (SEL || e.button > 0) return;
  const b = carteListe(e.target); if (!b) return;
  lp = { x: e.clientX, y: e.clientY, t: setTimeout(() => { lp = null; lpFait = true; entrerSel(b.dataset.id); }, 500) };
});
app.addEventListener("pointermove", e => { if (lp && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 10) lpStop(); });
app.addEventListener("pointerup", () => { lpStop(); if (lpFait) { lpFait = false; avaleJusqua = Date.now() + 400; } });
app.addEventListener("pointercancel", () => { lpStop(); lpFait = false; });
window.addEventListener("scroll", lpStop, { passive: true });
app.addEventListener("contextmenu", e => {
  const b = carteListe(e.target); if (!b) return;
  e.preventDefault();
  if (!SEL) { lpStop(); lpFait = true; entrerSel(b.dataset.id); }
});
// Le relâchement qui termine un appui long ne doit pas décocher l'élément qu'il vient de cocher
app.addEventListener("click", e => { if (Date.now() < avaleJusqua && e.target.closest && e.target.closest(".elem")) { avaleJusqua = 0; e.stopPropagation(); e.preventDefault(); } }, true);

// Fenêtre de confirmation (une seule, avec le détail)
function confirmer(titre, detail, ok) {
  return new Promise(res => {
    const bg = document.createElement("div"); bg.className = "sheet-bg";
    bg.innerHTML = `<div class="sheet" role="alertdialog" aria-modal="true" aria-labelledby="sh-t"><h2 id="sh-t">${esc(titre)}</h2>${detail ? `<p class="muted">${esc(detail)}</p>` : ""}
      <div class="row" style="flex-wrap:nowrap"><button style="flex:1" data-r="0">Annuler</button><button class="danger" style="flex:1" data-r="1">${esc(ok)}</button></div></div>`;
    const close = v => { bg.remove(); res(v); };
    bg._close = close;
    bg.addEventListener("click", e => { const b = e.target.closest("button[data-r]"); if (b) close(b.dataset.r === "1"); else if (e.target === bg) close(false); });
    document.body.appendChild(bg); bg.querySelector('[data-r="0"]').focus();
  });
}
// Bandeau « N éléments supprimés · Annuler » (6 s)
function annulable(msg, annuler) {
  document.querySelectorAll(".undo").forEach(u => { clearTimeout(u._h); u.remove(); });
  const u = document.createElement("div"); u.className = "undo"; u.setAttribute("role", "status");
  u.innerHTML = `<span>${esc(msg)}</span><button>Annuler</button>`;
  u.querySelector("button").addEventListener("click", async () => { clearTimeout(u._h); u.remove(); await annuler(); });
  u._h = setTimeout(() => u.remove(), 6000);
  document.body.appendChild(u);
}
// « et ses 52 questions », « et sa question », « et leurs 3 images », « et son image »
const etLeurs = (n, k, mot, fem) => k === 1 ? (n === 1 ? ` et ${fem ? "sa" : "son"} ${mot}` : ` et 1 ${mot}`) : ` et ${n > 1 ? "leurs" : "ses"} ${k} ${mot}s`;
const extrait = items => { const t = items.map(x => x.titre || "Sans titre"); return t.slice(0, 4).join(", ") + (t.length > 4 ? `… (+${t.length - 4})` : ""); };
async function supprimerSel() {
  if (!SEL || !SEL.ids.size) return;
  const kind = SEL.kind, ids = new Set(SEL.ids), n = ids.size;
  const snap = { docs: {}, images: {} };
  let titre, detail;
  if (kind === "quiz") {
    snap.docs.quiz = S.quiz.filter(d => ids.has(d.id));
    snap.docs.questions = S.questions.filter(q => ids.has(q.quizId));
    snap.docs.scores = S.scores.filter(s => ids.has(s.quizId));
    const nq = snap.docs.questions.length;
    titre = `Supprimer ${n} quiz${nq ? etLeurs(n, nq, "question", true) : ""} ?`;
    detail = `${extrait(snap.docs.quiz)}. Les notes et le suivi de répétition espacée de ${n > 1 ? "ces quiz" : "ce quiz"} sont supprimés aussi ; les DS du calendrier restent.`;
  } else if (kind === "fiches") {
    snap.docs.fiches = S.fiches.filter(f => ids.has(f.id));
    const autres = new Set(S.fiches.filter(f => !ids.has(f.id)).flatMap(refsOf));
    const refs = [...new Set(snap.docs.fiches.flatMap(refsOf))].filter(r => !autres.has(r));
    titre = `Supprimer ${n} ${pl(n, "fiche")}${refs.length ? etLeurs(n, refs.length, "image", false) : ""} ?`;
    detail = extrait(snap.docs.fiches) + ".";
    snap.refs = refs;
  } else {
    snap.docs.evenements = S.evenements.filter(e => ids.has(e.id));
    titre = `Supprimer ${n} DS du calendrier ?`;
    detail = `${extrait(snap.docs.evenements)}. Les quiz et les fiches reliés restent.`;
  }
  if (!(await confirmer(titre, detail, "Supprimer"))) return;
  for (const r of snap.refs || []) { const d = await imageData(r); if (d) snap.images[r] = d; }
  // Quiz ou fiches supprimés : retirés des liens des DS (les DS touchés sont gardés tels quels pour « Annuler »)
  let purge = [];
  if (kind !== "cal") { purge = patchesPurge([...ids]); const touches = new Set(purge.map(p => p[0])); snap.docs.evenements = S.evenements.filter(e => touches.has(e.id)); }
  for (const col of ["questions", "scores", "quiz", "fiches"]) { const l = snap.docs[col]; if (l && l.length) await write(() => store.delMany(col, l.map(x => x.id))); }
  if (kind === "cal") await write(() => store.delMany("evenements", [...ids]));
  else if (purge.length) await write(() => store.updateMany("evenements", purge));
  for (const r of snap.refs || []) { try { await IMG.del(r); } catch (e) {} imgCache.delete(r); }
  SEL = null; render();
  annulable(`${n} ${pl(n, "élément")} ${pl(n, "supprimé")}`, () => restaurer(snap));
}
// Remet tout à l'identique : mêmes identifiants, mêmes valeurs (compteurs, boîtes, notes, images, liens)
async function restaurer(snap) {
  for (const [r, d] of Object.entries(snap.images)) { try { await IMG.put(r, d); imgCache.set(r, d); } catch (e) {} }
  for (const col of ["quiz", "fiches", "questions", "scores", "evenements"]) { const l = snap.docs[col]; if (l && l.length) await write(() => store.setMany(col, l.map(({ id, ...v }) => [id, v]))); }
  render(); toast("Suppression annulée");
}

/* ----- fiches de révision ----- */
// Seul **gras** est interprété, après échappement du HTML
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
function bloc(b) {
  const t = b.texte;
  switch (b.type) {
    case "titre": return `<h3>${md(t)}</h3>`;
    case "texte": return `<p>${md(t)}</p>`;
    case "definition": return `<dl class="b-def"><dt>${md(b.terme)}</dt><dd>${md(t)}</dd></dl>`;
    case "liste": return `<ul>${(Array.isArray(b.items) ? b.items : []).map(i => `<li>${md(i)}</li>`).join("")}</ul>`;
    case "formule": return `<div class="b-formule">${esc(t)}</div>`;
    case "exemple": return `<div class="b-box b-exemple"><span class="lbl">${md(b.titre || "Exemple")}</span><p>${md(t)}</p></div>`;
    case "attention": return `<div class="b-box b-attention"><span class="lbl">⚠ ${md(b.titre || "Attention")}</span><p>${md(t)}</p></div>`;
    case "tableau": {
      const h = Array.isArray(b.entetes) ? b.entetes : [], rows = Array.isArray(b.lignes) ? b.lignes : [];
      return `<div class="b-table"><table>${h.length ? `<thead><tr>${h.map(c => `<th>${md(c)}</th>`).join("")}</tr></thead>` : ""}<tbody>${rows.map(r => `<tr>${(Array.isArray(r) ? r : [r]).map(c => `<td>${md(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    }
    case "image": {
      const src = imgCache.get(b.ref);
      return `<figure class="b-figure"><button class="b-img" data-act="zoom" data-ref="${esc(b.ref)}" aria-label="Agrandir l'image${b.legende ? " : " + esc(b.legende) : ""}"><img data-ref="${esc(b.ref)}" alt="${esc(b.legende || "")}"${src ? ` src="${src}"` : ""}></button>${b.legende ? `<figcaption>${md(b.legende)}</figcaption>` : ""}</figure>`;
    }
    default: return t ? `<p>${md(t)}</p>` : "";
  }
}
function fichesVisible() {
  const m = mots(RECH.fiches);
  return filtered("fiches", S.fiches, ficheFaite).filter(f => !m.length || trouve(texteFiche(f), m));
}
function fichesList() {
  return fichesVisible().map(f => {
    const sub = [f.matiere, f.chapitre].filter(Boolean).map(esc).join(" · ");
    return `<button class="elem${SEL ? " selm" : ""}" data-act="openf" data-id="${esc(f.id)}"${selAttr(f.id)}>
      ${selBox(f.id)}${badgeDate(f.date, f.revisee)}
      <div class="t"><b>${esc(f.titre || "Sans titre")}</b><span>${sub || "&nbsp;"}</span></div>
      <span class="tag ${f.revisee ? "good" : "todo"}">${f.revisee ? "Révisée" : "À revoir"}</span>
    </button>`;
  }).join("") || (S.fiches.length ? noMatch("fiches") : "");
}
let FV = "fiches";   // onglet Fiches : "fiches" (RéviDS) ou "cours" (notes Obsidian)
try { FV = localStorage.getItem("revids-fv") === "cours" ? "cours" : "fiches"; } catch (e) {}
const choixFV = () => PERSO ? `<div class="seg" style="grid-template-columns:1fr 1fr">${[["fiches", "Mes fiches"], ["cours", "Mes cours"]].map(([k, l]) =>
  `<button type="button" data-act="fv" data-v="${k}" aria-pressed="${FV === k}">${l}</button>`).join("")}</div>` : "";
function vFiches() {
  if (PERSO && FV === "cours") return vCours();
  const reste = S.fiches.filter(f => !f.revisee).length;
  return `${header('<span class="hl">Fiches</span>', false, S.fiches.length && !SEL ? selBtn() : "")}
  ${bandeau()}
  <div class="stack">
    ${choixFV()}
    ${S.fiches.length ? `<p class="muted" style="margin:0">${reste ? `<b style="color:var(--ink)">${reste}</b> fiche${reste > 1 ? "s" : ""} à revoir sur ${S.fiches.length}.` : "Toutes tes fiches sont révisées."}</p>` : ""}
    ${S.fiches.length ? searchBox("fiches") + filterBar("fiches", S.fiches) : ""}
    <div class="stack" id="results">${fichesList() || `<div class="empty stack"><h2>Aucune fiche pour l'instant</h2><p class="muted" style="margin:0">Demande à Claude une fiche de révision sur ton cours, puis importe le fichier <b>.revids</b> ici.</p></div>`}</div>
    <button class="block" data-act="transfer">Importer une fiche · Sauvegarder</button>
  </div>`;
}

/* ----- Mes cours : notes Obsidian en lecture seule (version perso) ----- */
const CF = { matiere: "" };
RECH.cours = "";
const qDeNote = id => coursJouables().filter(q => q.note === id);
function coursVisibles() {
  const m = mots(RECH.cours);
  return S.notes.filter(n => (!CF.matiere || n.matiere === CF.matiere) && (!m.length || trouve([n.matiere, n.chapitre, n.chemin].join(" "), m)))
    .sort((a, b) => a.matiere.localeCompare(b.matiere, "fr") || a.chapitre.localeCompare(b.chapitre, "fr"));
}
function coursList() {
  let mat = "";
  return coursVisibles().map(n => {
    const qs = qDeNote(n.id), due = qs.filter(coursDue).length, mm = mastery(qs);
    const titre = n.matiere !== mat ? `<div class="eyebrow" style="margin:8px 0 0">${esc(mat = n.matiere)}</div>` : "";
    return `${titre}<button class="elem" data-act="opennote" data-id="${esc(n.id)}">
      <div class="t"><b>${esc(n.chapitre)}</b><span>${qs.length} ${pl(qs.length, "question")}${due ? ` · ${due} à revoir` : ""}</span>
        <div class="bar" style="margin-top:8px"><i style="width:${mm}%"></i></div></div>
      <div class="mastery">${mm}%<div class="muted" style="font-weight:400;font-size:.72rem">maîtrisé</div></div></button>`;
  }).join("") || `<div class="empty"><p class="muted" style="margin:0">Aucun cours ne correspond.</p></div>`;
}
function vCours() {
  const mats = matieres(S.notes), o = (v, l) => `<option value="${esc(v)}"${CF.matiere === v ? " selected" : ""}>${esc(l)}</option>`;
  return `${header('<span class="hl">Fiches</span>')}
  ${bandeau()}
  <div class="stack">
    ${choixFV()}
    <p class="muted" style="margin:0">Tes notes Obsidian (dossier Cours), avec les questions générées depuis chacune.</p>
    <input type="search" class="search" data-search="cours" value="${esc(RECH.cours)}" placeholder="Rechercher un chapitre…" aria-label="Rechercher" autocomplete="off">
    <div class="filters"><select data-cf="matiere" aria-label="Matière">${o("", "Toutes")}${mats.map(m => o(m, m)).join("")}</select></div>
    <div class="stack" id="results">${coursList()}</div>
  </div>`;
}
app.addEventListener("change", e => { const s = e.target.closest("select[data-cf]"); if (s) { CF.matiere = s.value; render(); } });
function vNote() {
  const n = S.notes.find(x => x.id === view.id);
  if (!n) return `${header("Chapitre", true)}<div class="empty"><p class="muted">Cette note n'existe plus.</p></div>`;
  const qs = qDeNote(n.id), due = qs.filter(coursDue).length, err = qs.filter(q => q.dernier === false).length;
  return `${header(esc(n.chapitre), true)}
  <div class="stack">
    <div><div class="eyebrow">${esc(n.matiere)} · note Obsidian (lecture seule)</div></div>
    ${qs.length ? `<button class="primary block" data-act="trainnote">S'entraîner sur ce chapitre (${qs.length} ${pl(qs.length, "question")})</button>
      ${due ? `<button class="block" data-act="trainnote" data-src="due">Revoir les ${due} à revoir</button>` : ""}
      ${err ? `<button class="block" data-act="trainnote" data-src="erreurs">Revoir mes ${err} erreur${err > 1 ? "s" : ""}</button>` : ""}`
      : `<p class="muted" style="margin:0">Aucune question n'a été générée depuis cette note (voir « Comment écrire un cours pour les Révisions »).</p>`}
    <article class="card md" id="note-contenu"><p class="muted">Chargement de la note…</p></article>
  </div>`;
}
after.note = () => {
  const id = view.id, el = document.getElementById("note-contenu");
  if (!el) return;
  store.contenuNote(id).then(t => { if (view.name === "note" && view.id === id) el.innerHTML = t == null ? `<p class="muted">Note indisponible hors ligne : ouvre-la une fois avec du réseau.</p>` : mdObsidian(t); });
};
// Markdown d'Obsidian → HTML simple et sûr (tout est échappé ; pas de liens ni d'images)
function mdObsidian(texte) {
  const inline = t => esc(t)
    .replace(/!\[\[[^\]]*\]\]/g, "").replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2").replace(/\[\[([^\]]+)\]\]/g, (_, x) => x.split("#").pop())
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/__([^_]+)__/g, "<b>$1</b>")
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<i>$2</i>").replace(/==([^=]+)==/g, "<mark>$1</mark>").replace(/~~([^~]+)~~/g, "<s>$1</s>");
  let L = String(texte || "").replace(/\r/g, "").split("\n");
  if (L[0] && L[0].trim() === "---") { const f = L.indexOf("---", 1); if (f > 0) L = L.slice(f + 1); }
  const out = [];
  for (let i = 0; i < L.length; i++) {
    const l = L[i];
    if (/^```/.test(l)) { const c = []; while (++i < L.length && !/^```/.test(L[i])) c.push(L[i]); out.push(`<pre><code>${esc(c.join("\n"))}</code></pre>`); continue; }
    let m;
    if ((m = /^(#{1,6})\s+(.*)$/.exec(l))) { const n = Math.min(4, m[1].length + 1); out.push(`<h${n}>${inline(m[2])}</h${n}>`); continue; }
    if (/^\s*(---|\*\*\*)\s*$/.test(l)) { out.push("<hr>"); continue; }
    if (/^\s*\|/.test(l) && L[i + 1] && /^\s*\|?\s*:?-{2,}/.test(L[i + 1])) {
      const cel = x => x.trim().replace(/^\||\|$/g, "").split("|").map(c => c.trim());
      const t = [`<thead><tr>${cel(l).map(c => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>`]; i++;
      while (L[i + 1] && /^\s*\|/.test(L[i + 1])) t.push(`<tr>${cel(L[++i]).map(c => `<td>${inline(c)}</td>`).join("")}</tr>`);
      out.push(`<div class="tab"><table>${t.join("")}</tbody></table></div>`); continue;
    }
    if (/^>/.test(l)) {
      const c = [l]; while (L[i + 1] && /^>/.test(L[i + 1])) c.push(L[++i]);
      const lignes = c.map(x => x.replace(/^>\s?/, "")), co = /^\[!(\w+)\][+-]?\s*(.*)$/.exec(lignes[0]);
      out.push(`<blockquote class="${co ? "callout " + esc(co[1].toLowerCase()) : ""}">${co ? `<b>${inline(co[2] || co[1])}</b>` : ""}${mdObsidian(lignes.slice(co ? 1 : 0).join("\n"))}</blockquote>`); continue;
    }
    if (/^\s*([-*+]|\d+[.)])\s+/.test(l)) {
      const ordonnee = /^\s*\d/.test(l), items = [l];
      while (L[i + 1] && /^\s*([-*+]|\d+[.)])\s+/.test(L[i + 1])) items.push(L[++i]);
      out.push(`<${ordonnee ? "ol" : "ul"}>${items.map(x => `<li${/^\s{2,}/.test(x) ? ' class="sous"' : ""}>${inline(x.replace(/^\s*([-*+]|\d+[.)])\s+(\[[ xX]\]\s*)?/, ""))}</li>`).join("")}</${ordonnee ? "ol" : "ul"}>`); continue;
    }
    if (!l.trim()) continue;
    const p = [l]; while (L[i + 1] && L[i + 1].trim() && !/^(#|>|```|\s*[-*+]\s|\s*\d+[.)]\s|\s*\|)/.test(L[i + 1])) p.push(L[++i]);
    out.push(`<p>${p.map(inline).join("<br>")}</p>`);
  }
  return out.join("");
}

/* ----- DS reliés, sur les pages d'un quiz et d'une fiche ----- */
// « Prochain DS : CEJM, le 15/12 à 8 h »
function prochainLigne(kind, x) {
  const e = prochainEv(kind, x); if (!e) return "";
  return `<button class="notice prochain" data-act="openev" data-id="${esc(e.id)}">Prochain ${esc(e.type || "DS")} : <b>${esc(e.matiere || e.titre)}</b>, le ${esc(fmtJM(e.date))}${e.heure ? ` à ${esc(fmtH(e.heure))}` : ""}${daysLeft(e.date) > 0 ? ` · J-${daysLeft(e.date)}` : " · aujourd'hui"}</button>`;
}
const tagOrigine = o => `<span class="tag ${o === "manuel" ? "man" : ""}">${o}</span>`;
function blocDsRelies(kind, x) {
  const tous = evsDe(kind, x), evs = [...tous.filter(e => !evPasse(e)), ...tous.filter(evPasse).reverse()]; // à venir d'abord
  return `<div class="card">
    <h2 style="margin-bottom:4px">DS reliés</h2>
    ${evs.map(e => `<div class="lien">
      <button class="hit lt" data-act="openev" data-id="${esc(e.id)}"><span>${esc(e.titre)}${evPasse(e) ? ' <span class="muted">(passé)</span>' : ""}</span><small>${esc(e.type || "DS")} · ${esc(fmtDate(e.date))}${e.heure ? " à " + esc(fmtH(e.heure)) : ""} · ${tagOrigine(origine(e, kind, x))}</small></button>
      <button class="ghost" data-act="unlinkev" data-ev="${esc(e.id)}" data-kind="${kind}" data-id="${esc(x.id)}">Retirer</button></div>`).join("")
      || `<p class="muted" style="margin:0 0 8px">Aucun DS relié.</p>`}
    <button class="block" style="margin-top:8px" data-act="lierev" data-kind="${kind}" data-id="${esc(x.id)}">Relier à un DS</button>
  </div>`;
}

function vFiche() {
  const f = S.fiches.find(x => x.id === view.id);
  if (!f) return `${header("Fiche introuvable", true)}<div class="empty"><p>Cette fiche a été supprimée.</p></div>`;
  const sub = [f.chapitre, f.date ? fmtDate(f.date) : ""].filter(Boolean).map(esc).join(" · ");
  const body = (f.blocs || []).map(bloc).join("");
  const quizLies = S.quiz.filter(d => lies(f, d) && qOf(d.id).length);
  const train = !quizLies.length ? "" : quizLies.length === 1 || !view.showLies
    ? `<button class="primary block" data-act="train">S'entraîner sur ce chapitre</button>`
    : `<div class="card stack" style="gap:8px"><div class="eyebrow">S'entraîner sur ce chapitre</div>${quizLies.map(d => `<button class="block" data-act="trainquiz" data-id="${esc(d.id)}">${esc(d.titre)} · ${qOf(d.id).length} q.</button>`).join("")}</div>`;
  return `${header(esc(f.titre || "Sans titre"), true)}
  <div class="stack">
    <div><div class="eyebrow">${esc(f.matiere || "Matière")}</div>${sub ? `<div class="muted">${sub}</div>` : ""}</div>
    ${prochainLigne("fiches", f)}
    <div class="row"><span class="tag ${f.revisee ? "good" : "todo"}">${f.revisee ? "✓ Révisée" : "À revoir"}</span></div>
    <article class="card fiche">${body || `<p class="muted">Cette fiche est vide.</p>`}</article>
    ${train}
    ${f.revisee ? `<button class="block" data-act="revise">À revoir</button>` : `<button class="${quizLies.length ? "" : "primary "}block" data-act="revise">Marquer comme révisée</button>`}
    ${blocDsRelies("fiches", f)}
    <div class="row"><button class="ghost" data-act="editf">Modifier la fiche</button><button class="ghost" data-act="sharef">Partager la fiche (.revids)</button></div>
    <button class="danger block" data-act="delf">Supprimer la fiche</button>
  </div>`;
}

after.fiche = () => {
  app.querySelectorAll("img[data-ref]:not([src])").forEach(im => imageData(im.dataset.ref).then(d => {
    if (d) im.src = d; else { im.closest("figure").classList.add("missing"); im.alt = "Image manquante"; }
  }));
};
function zoomer(ref) {
  const d = imgCache.get(ref); if (!d) return;
  const z = document.createElement("div"); z.className = "zoom"; z.setAttribute("role", "dialog"); z.setAttribute("aria-label", "Image agrandie (appuie pour fermer)");
  const im = document.createElement("img"); im.src = d; im.alt = ""; z.appendChild(im);
  z.addEventListener("click", () => z.remove()); document.body.appendChild(z);
}

/* ----- champs Matière + Chapitre des formulaires : propositions des valeurs existantes (saisie libre possible) ----- */
function champsMatChap(x, aideChap) {
  const opts = l => l.map(v => `<option value="${esc(v)}"></option>`).join("");
  return `<div><label for="f-matiere">Matière</label><input type="text" id="f-matiere" list="dl-mat" autocomplete="off" placeholder="ex. Réseau, Maths, CEJM…" value="${esc(x.matiere || "")}"><datalist id="dl-mat">${opts(toutesMatieres())}</datalist></div>
    <div><label for="f-chapitre">Chapitre <span class="muted" style="font-weight:400">(${aideChap})</span></label><input type="text" id="f-chapitre" list="dl-chap" autocomplete="off" placeholder="ex. Équipements d'interconnexion" value="${esc(x.chapitre || "")}"><datalist id="dl-chap">${opts(chapitresDe(x.matiere || ""))}</datalist>
    <p class="muted" id="chap-aide" style="font-size:.82rem;margin:6px 0 0"></p></div>`;
}
// La liste des chapitres suit la matière tapée ; un chapitre proche d'un existant (même texte sans accents ni casse) est signalé
function brancherMatChap() {
  const m = document.getElementById("f-matiere"), c = document.getElementById("f-chapitre"), dl = document.getElementById("dl-chap"), aide = document.getElementById("chap-aide");
  if (!m || !c) return;
  const maj = () => {
    const l = chapitresDe(m.value);
    dl.innerHTML = l.map(v => `<option value="${esc(v)}"></option>`).join("");
    const v = c.value.trim(), proche = v && l.find(x => norm(x) === norm(v) && x !== v);
    aide.textContent = proche ? `Déjà écrit « ${proche} » : c'est le même chapitre (accents et majuscules ignorés).` : l.length ? `${l.length} ${pl(l.length, "chapitre")} déjà ${pl(l.length, "utilisé")} pour cette matière : appuie sur le champ pour les voir.` : "";
  };
  m.addEventListener("input", maj); c.addEventListener("input", maj); maj();
}

function vFicheForm() {
  const f = S.fiches.find(x => x.id === view.id) || {};
  return `${header("Modifier la fiche", true)}
  <form class="stack" id="ff">
    <div><label for="f-titre">Titre</label><input type="text" id="f-titre" required value="${esc(f.titre || "")}"></div>
    ${champsMatChap(f, "facultatif, relie la fiche aux DS et aux quiz du même chapitre")}
    <div><label for="f-date">Date <span class="muted" style="font-weight:400">(facultative, pour l'ordre de la liste)</span></label><input type="date" id="f-date" value="${esc(f.date || "")}"></div>
    <button class="primary block" type="submit">Enregistrer</button>
  </form>`;
}
after.ficheForm = () => {
  brancherMatChap();
  const f = document.getElementById("ff");
  f.addEventListener("submit", async e => {
    e.preventDefault();
    const titre = f.querySelector("#f-titre").value.trim(); if (!titre) { toast("Donne un titre à ta fiche."); return; }
    const id = view.id;
    await write(() => store.update("fiches", id, { titre, matiere: f.querySelector("#f-matiere").value.trim(), chapitre: f.querySelector("#f-chapitre").value.trim(), date: f.querySelector("#f-date").value }));
    go({ name: "fiche", id });
  });
};

function vQuizPage() {
  const d = S.quiz.find(x => x.id === view.id);
  if (!d) return `${header("Quiz introuvable", true)}<div class="empty"><p>Ce quiz a été supprimé.</p></div>`;
  const qs = qOf(d.id), sc = scoresOf(d.id), m = mastery(qs);
  const errs = qs.filter(q => q.dernier === false).length;
  const last = sc.slice(-6);
  const items = qs.map(q => `<div class="qitem">
      <span class="dot ${q.dernier === true ? "ok" : q.dernier === false ? "ko" : ""}" title="${q.dernier === true ? "Réussie la dernière fois" : q.dernier === false ? "Ratée la dernière fois" : "Jamais vue"}"></span>
      <div class="q"><p>${esc(q.question)}</p><div class="row"><span class="tag">${TYPES[q.type] || q.type}</span>${q.auteur === "claude" ? `<span class="tag claude">Claude</span>` : `<span class="tag">Toi</span>`}${q.vu ? `<span class="tag">${q.ok || 0}/${q.vu} réussies</span>` : ""}</div></div>
      <button class="ghost" data-act="editq" data-id="${esc(q.id)}" aria-label="Modifier la question">Modifier</button>
    </div>`).join("");
  const fl = S.fiches.filter(f => lies(f, d));
  return `${header(esc(d.titre || "Sans titre"), true)}
  <div class="stack">
    <div><div class="eyebrow">${esc([d.matiere || "Matière", d.chapitre].filter(Boolean).join(" · "))}</div>${d.date ? `<div class="muted">${esc(fmtDate(d.date))}</div>` : ""}</div>
    ${prochainLigne("quiz", d)}
    <div class="stats">
      <div class="stat"><b>${qs.length}</b><span>questions</span></div>
      <div class="stat"><b>${m}%</b><span>maîtrisé</span></div>
      <div class="stat"><b>${last.length ? fmtNote(last[last.length - 1].note) : "–"}</b><span>dernière note /20</span></div>
    </div>
    ${last.length > 1 || last.some(s => s.examen) ? `<div><div class="eyebrow" style="margin-bottom:6px">Tes dernières notes</div><div class="grades">${last.map(s => `<span class="grade${s.examen ? " exam" : ""}" title="${s.examen ? "Examen" : "Entraînement"}">${fmtNote(s.note)}${s.examen ? " ⏱" : ""}</span>`).join("")}</div>${last.some(s => s.examen) ? `<p class="muted" style="margin:6px 0 0;font-size:.8rem">⏱ = mode examen</p>` : ""}</div>` : ""}
    <button class="primary block" data-act="play" ${qs.length ? "" : "disabled"}>Lancer le quiz (${qs.length})</button>
    ${errs ? `<button class="block" data-act="playerr">Revoir mes ${errs} erreur${errs > 1 ? "s" : ""}</button>` : ""}
    ${qs.some(q => q.type !== "carte") ? `<button class="block" data-act="examquiz">Mode examen</button>` : ""}
    ${fantomeDe(d.id) ? `<button class="block" data-act="duel" data-id="${esc(fantomeDe(d.id).id)}">👻 Duel contre mon fantôme (${fmtNote(fantomeDe(d.id).note)}/20)</button>` : ""}
    ${fl.map(f => `<button class="block" data-act="voirfiche" data-id="${esc(f.id)}">Voir la fiche${fl.length > 1 ? " : " + esc(f.titre) : ""}</button>`).join("")}
    <div class="card">
      <div class="row" style="justify-content:space-between;margin-bottom:4px"><h2>Questions</h2></div>
      ${items || `<p class="muted">Pas encore de question. Ajoute-en une, colle-en plusieurs d'un coup, ou envoie ton cours à Claude.</p>`}
    </div>
    <div class="row"><button style="flex:1" data-act="addq">+ Question</button><button style="flex:1" data-act="import">Coller plusieurs</button></div>
    ${blocDsRelies("quiz", d)}
    <div class="row"><button class="ghost" data-act="editquiz">Modifier le quiz</button><button class="ghost" data-act="sharequiz">Partager ce quiz (.revids)</button></div>
  </div>`;
}

function vQuizForm() {
  const d = view.id ? S.quiz.find(x => x.id === view.id) || {} : {};
  return `${header(view.id ? "Modifier le quiz" : "Nouveau quiz", true)}
  <form class="stack" id="quizf">
    <div><label for="f-titre">Titre</label><input type="text" id="f-titre" required placeholder="ex. Comptabilité – Bilan" value="${esc(d.titre || "")}"></div>
    ${champsMatChap(d, "facultatif, relie le quiz aux DS et à la fiche du même chapitre")}
    <div><label for="f-date">Date <span class="muted" style="font-weight:400">(facultative, sert seulement à l'ordre de la liste)</span></label><input type="date" id="f-date" value="${esc(d.date || "")}"></div>
    <p class="notice" style="margin:0">Les dates de DS se gèrent dans l'onglet <b>Calendrier</b>.</p>
    <button class="primary block" type="submit">${view.id ? "Enregistrer" : "Créer le quiz"}</button>
    ${view.id ? `<button type="button" class="danger block" id="delquiz">Supprimer ce quiz et ses questions</button>` : ""}
  </form>`;
}
after.quizForm = () => {
  brancherMatChap();
  const f = document.getElementById("quizf");
  f.addEventListener("submit", async e => {
    e.preventDefault();
    const titre = f.querySelector("#f-titre").value.trim();
    if (!titre) { toast("Donne un titre à ton quiz."); return; }
    const v = { titre, matiere: f.querySelector("#f-matiere").value.trim(), chapitre: f.querySelector("#f-chapitre").value.trim(), date: f.querySelector("#f-date").value };
    if (view.id) { const id = view.id; await write(() => store.update("quiz", id, v)); go({ name: "quizPage", id }); }
    else { const id = uid(); await write(() => store.set("quiz", id, { ...v, createdAt: new Date().toISOString() })); go({ name: "quizPage", id }); }
  });
  const del = document.getElementById("delquiz");
  if (del) del.addEventListener("click", async () => {
    if (!del.dataset.sure) { del.dataset.sure = "1"; del.textContent = "Appuie encore pour confirmer"; return; }
    const id = view.id;
    const qs = qOf(id).map(q => q.id), sc = scoresOf(id).map(s => s.id);
    if (qs.length) await write(() => store.delMany("questions", qs));
    if (sc.length) await write(() => store.delMany("scores", sc));
    await write(() => store.del("quiz", id));
    await purgerLiens([id]);
    toast("Quiz supprimé"); go({ name: "home" });
  });
};

/* ----- calendrier : vue mois + « À venir » + « Passés » ----- */
const COULEURS = ["#2944C7", "#D2352B", "#1F8A5B", "#C77A00", "#8E44AD", "#0E8A9A", "#B8336A", "#6B7A1F"];
// Couleur par matière, la même partout : rang de la matière dans la liste triée (8 matières sans doublon de couleur)
const couleur = m => { const k = norm(m); if (!k) return "var(--muted)"; const i = toutesMatieres().map(norm).indexOf(k); return COULEURS[(i < 0 ? 0 : i) % COULEURS.length]; };
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
let calMois = null, calJour = null, calPasses = false;
function evCarte(e) {
  const sub = [e.type && e.type !== "DS" ? e.type : "", e.matiere, e.chapitre].filter(Boolean).map(esc).join(" · ");
  const nb = reliesA(e, "quiz").length + reliesA(e, "fiches").length;
  return `<button class="elem ${evPasse(e) ? "past" : ""}${SEL ? " selm" : ""}" data-act="openev" data-id="${esc(e.id)}"${selAttr(e.id)}>
    ${selBox(e.id)}${badgeEv(e)}
    <div class="t"><b>${esc(e.titre || "DS")}</b><span>${e.heure ? `<b style="display:inline;font-family:var(--body);font-size:inherit;color:var(--ink)">${esc(fmtH(e.heure))}</b> · ` : ""}${esc(fmtDate(e.date))}${sub ? " · " + sub : ""}</span></div>
    <span class="pastille" style="background:${couleur(e.matiere)}" title="${esc(e.matiere || "")}">${nb || ""}</span>
  </button>`;
}
function vCal() {
  const auj = ymd(new Date()), mois = calMois || auj.slice(0, 7);
  const [Y, M] = mois.split("-").map(Number);
  const nbj = new Date(Y, M, 0).getDate(), decal = (new Date(Y, M - 1, 1).getDay() + 6) % 7;
  const parJour = {};
  for (const e of evTries()) if ((e.date || "").startsWith(mois)) (parJour[e.date] = parJour[e.date] || []).push(e);
  let cases = "";
  for (let i = 0; i < decal; i++) cases += `<span></span>`;
  for (let j = 1; j <= nbj; j++) {
    const date = `${mois}-${String(j).padStart(2, "0")}`, evs = parJour[date] || [];
    const pts = [...new Set(evs.map(e => couleur(e.matiere)))].slice(0, 4).map(c => `<i style="background:${c}"></i>`).join("");
    cases += `<button class="cj${date === auj ? " auj" : ""}${date === calJour ? " choisi" : ""}${evs.length ? " plein" : ""}" data-act="calday" data-date="${date}" aria-label="${j} ${MOIS[M - 1]}${evs.length ? ` : ${evs.length} ${pl(evs.length, "DS")}` : ""}"><span>${j}</span><span class="pts">${pts}</span></button>`;
  }
  const jour = calJour && calJour.startsWith(mois) ? calJour : null;
  const duJour = jour ? `<div class="card stack" style="gap:6px"><div class="eyebrow">${esc(fmtDate(jour))}</div>
      ${(parJour[jour] || []).map(e => `<button class="hit" data-act="openev" data-id="${esc(e.id)}"><span><i class="pt" style="background:${couleur(e.matiere)}"></i>${esc(e.titre)}</span><small>${esc([e.heure ? fmtH(e.heure) : "", e.type || "DS", e.matiere].filter(Boolean).join(" · "))}</small></button>`).join("") || `<p class="muted" style="margin:0">Aucun DS ce jour-là.</p>`}
      <button class="block" data-act="newev" data-date="${jour}">+ DS le ${esc(fmtJM(jour))}</button></div>` : "";
  const tous = evTries(), avenir = tous.filter(e => !evPasse(e)), passes = tous.filter(evPasse).reverse();
  const legende = toutesMatieres().filter(m => S.evenements.some(e => norm(e.matiere) === norm(m))).map(m => `<span class="leg"><i class="pt" style="background:${couleur(m)}"></i>${esc(m)}</span>`).join("");
  return `${header('<span class="hl">Calendrier</span>', false, S.evenements.length && !SEL ? selBtn() : "")}
  ${bandeau()}
  <div class="stack">
    <div class="card cal">
      <div class="row" style="flex-wrap:nowrap;justify-content:space-between"><button class="icon" data-act="calmois" data-d="-1" aria-label="Mois précédent">‹</button><h2 style="text-transform:capitalize">${MOIS[M - 1]} ${Y}</h2><button class="icon" data-act="calmois" data-d="1" aria-label="Mois suivant">›</button></div>
      <div class="grille">${["L", "M", "M", "J", "V", "S", "D"].map(l => `<span class="jl">${l}</span>`).join("")}${cases}</div>
      ${mois !== auj.slice(0, 7) ? `<button class="ghost block" data-act="calmois" data-d="0">Revenir à aujourd'hui</button>` : ""}
      ${legende ? `<div class="legende">${legende}</div>` : ""}
    </div>
    ${duJour}
    <button class="primary block" data-act="newev">+ DS</button>
    <h2>À venir</h2>
    ${avenir.map(evCarte).join("") || `<div class="empty"><p class="muted" style="margin:0">Aucun DS à venir. Ajoute-les avec « + DS » : les quiz et fiches de la même matière s'y relient tout seuls.</p></div>`}
    ${passes.length ? `<details class="passes"${calPasses || SEL ? " open" : ""}><summary>Passés (${passes.length})</summary><div class="stack" style="margin-top:12px">${passes.map(evCarte).join("")}</div></details>` : ""}
    ${S.evenements.length ? `<button class="ghost block" data-act="sharecal">Partager le calendrier (.revids)</button>` : ""}
  </div>`;
}
after.cal = () => { const d = app.querySelector("details.passes"); if (d) d.addEventListener("toggle", () => { if (!SEL) calPasses = d.open; }); };

/* ----- page d'un DS ----- */
function vEv() {
  const e = evOf(view.id);
  if (!e) return `${header("DS introuvable", true)}<div class="empty"><p>Ce DS a été supprimé.</p></div>`;
  const n = daysLeft(e.date), h = e.heure ? ` à ${fmtH(e.heure)}` : "";
  const when = evPasse(e) ? `Passé (${fmtDate(e.date)}${h})` : n <= 0 ? `Aujourd'hui${h}` : `${fmtDate(e.date)}${h} · J-${n}`;
  const rq = reliesA(e, "quiz"), rf = reliesA(e, "fiches"), nq = questionsDuDs(e).length;
  const ligne = (kind, r) => {
    const x = r.x, sub = [x.matiere, x.chapitre].filter(Boolean).map(esc).join(" · "), k = kind === "quiz" ? qOf(x.id).length : 0;
    return `<div class="lien"><div class="lt"><b>${esc(x.titre || "Sans titre")}</b><small>${sub ? sub + " · " : ""}${kind === "quiz" ? `${k} q. · ` : ""}${tagOrigine(r.o)}</small></div>
      ${kind === "quiz" ? `<button data-act="playquiz" data-id="${esc(x.id)}" ${k ? "" : "disabled"}>Lancer</button>` : `<button data-act="voirfiche" data-id="${esc(x.id)}">Ouvrir</button>`}
      <button class="ghost" data-act="unlink" data-kind="${kind}" data-id="${esc(x.id)}" aria-label="Retirer le lien">Retirer</button></div>`;
  };
  return `${header(esc(e.titre || "DS"), true)}
  <div class="stack">
    <div><div class="eyebrow"><i class="pt" style="background:${couleur(e.matiere)}"></i>${esc([e.type || "DS", e.matiere || "Matière", e.chapitre].filter(Boolean).join(" · "))}</div><div class="muted">${esc(when)}</div></div>
    ${e.note ? `<div class="notice" style="white-space:pre-wrap;color:var(--ink)">${esc(e.note)}</div>` : ""}
    ${!rq.length && !rf.length ? `<div class="empty stack"><p class="muted" style="margin:0">Aucun quiz ni fiche relié.</p><button class="primary block" data-act="lier">Relier un quiz / une fiche</button></div>` : `
    ${!evPasse(e) && questionsBoss(e).length >= 3 ? `<button class="block" data-act="boss" data-id="${esc(e.id)}">⚔ Affronter le boss (${questionsBoss(e).length} questions)${bossBattu(e.id) ? " · déjà vaincu" : ""}</button>` : ""}
    ${nq ? `<button class="primary block" data-act="playev" data-id="${esc(e.id)}">Quiz mixte sur ${rq.length > 1 ? `les ${rq.length} quiz reliés` : "le quiz relié"} (${nq} q.)</button>` : ""}
    ${rq.length ? `<div class="card"><h2 style="margin-bottom:4px">Quiz reliés</h2>${rq.map(r => ligne("quiz", r)).join("")}</div>` : ""}
    ${rf.length ? `<div class="card"><h2 style="margin-bottom:4px">Fiches reliées</h2>${rf.map(r => ligne("fiches", r)).join("")}</div>` : ""}
    <button class="block" data-act="lier">Relier un quiz / une fiche</button>`}
    <p class="muted" style="margin:0;font-size:.82rem"><b>auto</b> : même matière${e.chapitre ? " et même chapitre" : " (ce DS n'a pas de chapitre)"} · <b>manuel</b> : relié à la main.</p>
    <div class="row"><button class="ghost" data-act="editev">Modifier le DS</button></div>
  </div>`;
}

/* ----- formulaire d'un DS ----- */
const TYPES_EV = ["DS", "Oral", "Rendu", "Examen blanc", "Partiel"];
function vEvForm() {
  const e = view.id ? evOf(view.id) || {} : { date: view.date || "" };
  return `${header(view.id ? "Modifier le DS" : "Nouveau DS", true)}
  <form class="stack" id="evf">
    <div><label for="f-titre">Titre</label><input type="text" id="f-titre" placeholder="ex. DS CEJM n°2 (sinon : type + matière)" value="${esc(e.titre || "")}"></div>
    <div><label for="f-type">Type</label><input type="text" id="f-type" list="dl-type" autocomplete="off" value="${esc(e.type || "DS")}"><datalist id="dl-type">${TYPES_EV.map(t => `<option value="${t}"></option>`).join("")}</datalist></div>
    ${champsMatChap(e, "facultatif ; vide = tous les quiz et fiches de la matière")}
    <div class="row" style="flex-wrap:nowrap">
      <div style="flex:3;min-width:0"><label for="f-date">Date</label><input type="date" id="f-date" required value="${esc(e.date || "")}"></div>
      <div style="flex:2;min-width:0"><label for="f-heure">Heure</label><input type="time" id="f-heure" value="${esc(e.heure || "")}"></div>
    </div>
    <div><label for="f-note">Note <span class="muted" style="font-weight:400">(facultative : salle, consignes, coefficient…)</span></label><textarea id="f-note" style="min-height:70px">${esc(e.note || "")}</textarea></div>
    <button class="primary block" type="submit">${view.id ? "Enregistrer" : "Ajouter au calendrier"}</button>
    ${view.id ? `<button type="button" class="danger block" id="delev">Supprimer ce DS</button>` : ""}
  </form>`;
}
after.evForm = () => {
  brancherMatChap();
  const f = document.getElementById("evf");
  f.addEventListener("submit", async ev => {
    ev.preventDefault();
    const g = s => f.querySelector(s).value.trim();
    const date = g("#f-date"); if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { toast("Choisis la date du DS."); return; }
    const type = g("#f-type") || "DS", matiere = g("#f-matiere");
    const v = { titre: g("#f-titre") || [type, matiere].filter(Boolean).join(" "), type, matiere, chapitre: g("#f-chapitre"), date, heure: g("#f-heure"), note: f.querySelector("#f-note").value.trim() };
    if (view.id) { const id = view.id; await write(() => store.update("evenements", id, v)); go({ name: "ev", id }); }
    else { const id = uid(); await write(() => store.set("evenements", id, { ...v, liensQuiz: [], liensFiches: [], exclus: [], createdAt: new Date().toISOString() })); calMois = date.slice(0, 7); go({ name: "ev", id }); }
  });
  const del = document.getElementById("delev");
  if (del) del.addEventListener("click", async () => {
    const e = evOf(view.id); if (!e) return;
    if (!del.dataset.sure) { del.dataset.sure = "1"; del.textContent = "Appuie encore pour confirmer"; return; }
    const { id, ...v } = e;
    await write(() => store.del("evenements", id));
    go({ name: "cal" });
    annulable("DS supprimé", async () => { await write(() => store.set("evenements", id, v)); render(); toast("Suppression annulée"); });
  });
};

/* ----- relier des quiz / fiches à un DS (liste à cocher) ----- */
function lierListe() {
  const e = evOf(view.id); if (!e) return "";
  const m = mots(view.q || ""), mat = norm(e.matiere);
  const garde = (x, texte) => !origine(e, view.onglet, x) && (view.toutes || !mat || norm(x.matiere) === mat) && (!m.length || trouve(texte, m));
  const items = view.onglet === "quiz" ? S.quiz.filter(x => garde(x, texteQuiz(x))) : S.fiches.filter(x => garde(x, [x.titre, x.matiere, x.chapitre].join(" ")));
  const coches = view.coches[view.onglet];
  return items.sort((a, b) => (a.titre || "").localeCompare(b.titre || "", "fr")).map(x => `<button type="button" class="toggle coche" data-act="coche" data-id="${esc(x.id)}" aria-pressed="${coches.has(x.id)}"><span class="box">${coches.has(x.id) ? "✓" : ""}</span><span><b>${esc(x.titre || "Sans titre")}</b><br><span class="muted" style="font-size:.85rem">${esc([x.matiere, x.chapitre].filter(Boolean).join(" · ") || "Sans matière")}${view.onglet === "quiz" ? ` · ${qOf(x.id).length} q.` : ""}</span></span></button>`).join("")
    || `<p class="muted" style="margin:0">${view.onglet === "quiz" ? "Aucun quiz" : "Aucune fiche"} à relier${!view.toutes && mat ? " dans cette matière (active « Toutes les matières »)" : ""}${m.length ? " pour cette recherche" : ""}.</p>`;
}
function vLier() {
  const e = evOf(view.id); if (!e) return `${header("DS introuvable", true)}`;
  view.onglet = view.onglet || "quiz"; view.coches = view.coches || { quiz: new Set(), fiches: new Set() };
  const n = view.coches.quiz.size + view.coches.fiches.size;
  const ong = (k, l) => `<button type="button" data-act="lieronglet" data-k="${k}" aria-pressed="${view.onglet === k}">${l}${view.coches[k].size ? ` (${view.coches[k].size})` : ""}</button>`;
  return `${header("Relier au DS", true)}
  <div class="stack">
    <p class="muted" style="margin:0">${esc(e.titre)} · ${esc(e.matiere || "sans matière")}</p>
    <div class="seg" style="grid-template-columns:1fr 1fr">${ong("quiz", "Quiz")}${ong("fiches", "Fiches")}</div>
    <input type="search" class="search" id="l-q" value="${esc(view.q || "")}" placeholder="Rechercher" aria-label="Rechercher" autocomplete="off">
    <button type="button" class="toggle" data-act="liertoutes" aria-pressed="${!!view.toutes}"><span class="box">${view.toutes ? "✓" : ""}</span><span><b>Toutes les matières</b></span></button>
    <div class="card stack" id="l-res" style="gap:12px">${lierListe()}</div>
    <div class="foot"><button class="primary block" data-act="lierok" ${n ? "" : "disabled"}>${n ? `Relier (${n})` : "Coche ce qu'il faut relier"}</button></div>
  </div>`;
}
after.lier = () => {
  const i = document.getElementById("l-q");
  if (i) i.addEventListener("input", () => { view.q = i.value; document.getElementById("l-res").innerHTML = lierListe(); });
};

/* ----- relier un quiz / une fiche à un DS (depuis sa page) ----- */
function vLierEv() {
  const x = S[view.kind].find(y => y.id === view.id);
  if (!x) return `${header("Introuvable", true)}`;
  const libres = evTries().filter(e => !origine(e, view.kind, x)), avenir = libres.filter(e => !evPasse(e)), passes = libres.filter(evPasse).reverse();
  const l = e => `<button class="elem" data-act="lierevok" data-ev="${esc(e.id)}">${badgeEv(e)}<div class="t"><b>${esc(e.titre)}</b><span>${esc([fmtDate(e.date) + (e.heure ? " à " + fmtH(e.heure) : ""), e.matiere].filter(Boolean).join(" · "))}</span></div><span class="pastille" style="background:${couleur(e.matiere)}"></span></button>`;
  return `${header("Relier à un DS", true)}
  <div class="stack">
    <p class="muted" style="margin:0">${view.kind === "quiz" ? "Quiz" : "Fiche"} : <b style="color:var(--ink)">${esc(x.titre)}</b></p>
    ${avenir.length ? `<div class="eyebrow">À venir</div>${avenir.map(l).join("")}` : ""}
    ${passes.length ? `<div class="eyebrow">Passés</div>${passes.map(l).join("")}` : ""}
    ${!libres.length ? `<div class="empty stack"><p class="muted" style="margin:0">${S.evenements.length ? "Déjà relié à tous les DS du calendrier." : "Aucun DS dans le calendrier."}</p><button class="block" data-act="newev">+ DS</button></div>` : ""}
  </div>`;
}


/* ----- formulaire question ----- */
let qDraft = null;
function vQForm() {
  if (!qDraft) {
    const q = view.qid ? S.questions.find(x => x.id === view.qid) : null;
    qDraft = q ? { type: q.type, question: q.question, choix: (q.choix || ["", ""]).slice(), bonne: q.bonne ?? 0, reponse: q.reponse ?? "", vf: q.type === "vf" ? q.reponse === true : true, explication: q.explication || "" }
               : { type: "qcm", question: "", choix: ["", "", ""], bonne: 0, reponse: "", vf: true, explication: "" };
  }
  const t = qDraft.type;
  let specific = "";
  if (t === "qcm") specific = `<div><label>Choix <span class="muted" style="font-weight:400">(coche la bonne réponse)</span></label><div class="stack" style="gap:8px">
    ${qDraft.choix.map((c, i) => `<div class="choice"><button type="button" class="radio" data-good="${i}" aria-pressed="${qDraft.bonne === i}" aria-label="Bonne réponse ${i + 1}">${qDraft.bonne === i ? "✓" : ""}</button><input type="text" id="f-c${i}" data-choice="${i}" value="${esc(c)}" placeholder="Choix ${i + 1}">${qDraft.choix.length > 2 ? `<button type="button" class="icon" data-rm="${i}" aria-label="Retirer ce choix">×</button>` : ""}</div>`).join("")}
    ${qDraft.choix.length < 6 ? `<button type="button" class="ghost" data-addc>+ Ajouter un choix</button>` : ""}</div></div>`;
  else if (t === "vf") specific = `<div><label>Bonne réponse</label><div class="row"><button type="button" style="flex:1" data-vf="1" class="${qDraft.vf ? "primary" : ""}">Vrai</button><button type="button" style="flex:1" data-vf="0" class="${!qDraft.vf ? "primary" : ""}">Faux</button></div></div>`;
  else if (t === "courte") specific = `<div><label for="f-rep">Réponse attendue</label><input type="text" id="f-rep" value="${esc(qDraft.reponse)}" placeholder="ex. 4 | quatre"><p class="muted" style="font-size:.85rem;margin:6px 0 0">Sépare plusieurs réponses acceptées par <b>|</b>. Majuscules et accents sont ignorés.</p></div>`;
  else specific = `<div><label for="f-rep">Réponse au dos de la carte</label><textarea id="f-rep" placeholder="La définition, la formule…">${esc(qDraft.reponse)}</textarea></div>`;
  return `${header(view.qid ? "Modifier la question" : "Nouvelle question", true)}
  <form class="stack" id="qf">
    <div><label>Type</label><div class="seg">${Object.entries(TYPES).map(([k, v]) => `<button type="button" data-type="${k}" aria-pressed="${t === k}">${v === "Réponse courte" ? "Courte" : v}</button>`).join("")}</div></div>
    <div><label for="f-q">Question</label><textarea id="f-q" placeholder="Écris ta question">${esc(qDraft.question)}</textarea></div>
    ${specific}
    <div><label for="f-exp">Explication <span class="muted" style="font-weight:400">(facultatif, affichée après la réponse)</span></label><textarea id="f-exp" style="min-height:70px">${esc(qDraft.explication)}</textarea></div>
    <div class="foot stack" style="gap:8px">
      <button class="primary block" type="submit">${view.qid ? "Enregistrer" : "Ajouter la question"}</button>
      ${view.qid ? `<button type="button" class="danger block" id="delq">Supprimer la question</button>` : `<button type="button" class="block" id="addmore">Ajouter et en écrire une autre</button>`}
    </div>
  </form>`;
}
function readDraft() {
  const f = document.getElementById("qf"); if (!f) return;
  qDraft.question = f.querySelector("#f-q").value;
  qDraft.explication = f.querySelector("#f-exp").value;
  f.querySelectorAll("[data-choice]").forEach(i => qDraft.choix[+i.dataset.choice] = i.value);
  const r = f.querySelector("#f-rep"); if (r) qDraft.reponse = r.value;
}
after.qForm = () => {
  const f = document.getElementById("qf");
  f.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b || b.type === "submit") return;
    if (b.dataset.type) { readDraft(); qDraft.type = b.dataset.type; render(); }
    else if (b.dataset.good !== undefined) { readDraft(); qDraft.bonne = +b.dataset.good; render(); }
    else if (b.dataset.rm !== undefined) { readDraft(); const i = +b.dataset.rm; qDraft.choix.splice(i, 1); if (qDraft.bonne >= qDraft.choix.length || qDraft.bonne === i) qDraft.bonne = 0; else if (qDraft.bonne > i) qDraft.bonne--; render(); }
    else if (b.hasAttribute("data-addc")) { readDraft(); qDraft.choix.push(""); render(); }
    else if (b.dataset.vf !== undefined) { readDraft(); qDraft.vf = b.dataset.vf === "1"; render(); }
  });
  const save = async more => {
    readDraft();
    const d = qDraft, question = d.question.trim();
    if (!question) { toast("Écris la question."); return; }
    const v = { quizId: view.quizId, type: d.type, question, explication: d.explication.trim() };
    if (d.type === "qcm") {
      const choix = d.choix.map(c => c.trim());
      if (choix.filter(Boolean).length < 2 || !choix[d.bonne]) { toast("Il faut au moins 2 choix, dont la bonne réponse."); return; }
      const good = choix[d.bonne]; v.choix = choix.filter(Boolean); v.bonne = v.choix.indexOf(good);
    } else if (d.type === "vf") v.reponse = d.vf;
    else { if (!d.reponse.trim()) { toast("Écris la réponse attendue."); return; } v.reponse = d.reponse.trim(); }
    if (view.qid) { const id = view.qid; await write(() => store.update("questions", id, v)); }
    else { const id = uid(); await write(() => store.set("questions", id, { ...v, auteur: "moi", createdAt: new Date().toISOString() })); }
    if (more) { toast("Question ajoutée"); qDraft = { type: d.type, question: "", choix: d.type === "qcm" ? ["", "", ""] : ["", ""], bonne: 0, reponse: "", vf: true, explication: "" }; render(); f.scrollIntoView && window.scrollTo(0, 0); }
    else { qDraft = null; go({ name: "quizPage", id: view.quizId }); }
  };
  f.addEventListener("submit", e => { e.preventDefault(); save(false); });
  const more = document.getElementById("addmore"); if (more) more.addEventListener("click", () => save(true));
  const del = document.getElementById("delq");
  if (del) del.addEventListener("click", async () => {
    if (!del.dataset.sure) { del.dataset.sure = "1"; del.textContent = "Appuie encore pour confirmer"; return; }
    const id = view.qid; await write(() => store.del("questions", id)); qDraft = null; toast("Question supprimée"); go({ name: "quizPage", id: view.quizId });
  });
};

/* ----- import en lot ----- */
function parseBulk(text) {
  const blocks = text.replace(/\r/g, "").split(/\n\s*\n/).map(b => b.split("\n").map(l => l.trim()).filter(Boolean)).filter(b => b.length);
  const out = []; let skipped = 0;
  for (const b of blocks) {
    const question = b[0].replace(/^(q\s*[:.)-]|\d+\s*[.)-])\s*/i, "").trim();
    const choix = [], exp = []; let bonne = -1, rep = null, carte = null;
    for (const l of b.slice(1)) {
      if (/^\+\s*/.test(l)) { if (bonne < 0) bonne = choix.length; choix.push(l.replace(/^\+\s*/, "")); }
      else if (/^-\s+/.test(l)) choix.push(l.replace(/^-\s+/, ""));
      else if (/^=\s*/.test(l)) rep = l.replace(/^=\s*/, "");
      else if (/^~\s*/.test(l)) carte = (carte ? carte + "\n" : "") + l.replace(/^~\s*/, "");
      else if (/^\?\s*/.test(l)) exp.push(l.replace(/^\?\s*/, ""));
      else if (carte !== null) carte += "\n" + l;
    }
    const base = { question, explication: exp.join("\n") };
    if (choix.length >= 2 && bonne >= 0) out.push({ ...base, type: "qcm", choix, bonne });
    else if (rep !== null && /^(v|vrai|f|faux)$/i.test(rep)) out.push({ ...base, type: "vf", reponse: /^v/i.test(rep) });
    else if (rep) out.push({ ...base, type: "courte", reponse: rep });
    else if (carte) out.push({ ...base, type: "carte", reponse: carte });
    else skipped++;
  }
  return { out, skipped };
}
function vImport() {
  return `${header("Coller plusieurs questions", true)}
  <div class="stack">
    <p class="muted" style="margin:0">Une question par paragraphe, séparés par une ligne vide. Les symboles en début de ligne disent ce que c'est :</p>
    <pre class="fmt">Quel est le résultat de 2³ ?
- 6
+ 8
- 9
? 2 × 2 × 2 = 8

La TVA normale en France est de 20 %.
= vrai

Formule du taux de marque ?
= (PV HT − CA HT) / PV HT

Définis le seuil de rentabilité.
~ Chiffre d'affaires pour lequel
~ le résultat est nul.</pre>
    <p class="muted" style="margin:0;font-size:.9rem"><b>+</b> bonne réponse et <b>-</b> mauvaise (QCM) · <b>= vrai / faux</b> · <b>=</b> réponse courte · <b>~</b> carte · <b>?</b> explication</p>
    <div><label for="f-bulk">Tes questions</label><textarea id="f-bulk" style="min-height:200px">${esc(view.text || "")}</textarea></div>
    <p class="muted" id="bulkinfo" style="margin:0">Colle ou écris tes questions ci-dessus.</p>
    <button class="primary block" id="dobulk" disabled>Importer</button>
  </div>`;
}
after.import = () => {
  const ta = document.getElementById("f-bulk"), info = document.getElementById("bulkinfo"), btn = document.getElementById("dobulk");
  const upd = () => {
    view.text = ta.value; const { out, skipped } = parseBulk(ta.value);
    btn.disabled = !out.length; btn.textContent = out.length ? `Importer ${out.length} question${out.length > 1 ? "s" : ""}` : "Importer";
    info.textContent = ta.value.trim() ? `${out.length} reconnue${out.length > 1 ? "s" : ""}${skipped ? ` · ${skipped} ignorée${skipped > 1 ? "s" : ""} (format non reconnu)` : ""}` : "Colle ou écris tes questions ci-dessus.";
  };
  ta.addEventListener("input", upd); upd();
  btn.addEventListener("click", async () => {
    const { out } = parseBulk(ta.value); btn.disabled = true;
    const t0 = Date.now();
    for (let i = 0; i < out.length; i++) { const id = uid(); const v = { ...out[i], quizId: view.quizId, auteur: "moi", createdAt: new Date(t0 + i).toISOString() }; await write(() => store.set("questions", id, v)); }
    toast(`${out.length} question${out.length > 1 ? "s" : ""} ajoutée${out.length > 1 ? "s" : ""}`); go({ name: "quizPage", id: view.quizId });
  });
};

/* ----- quiz : un quiz, quiz mixte (dont « réviser un DS »), mode examen ----- */
let Q = null, tick = null;
const SOURCES = { toutes: "Toutes les questions", due: "À revoir aujourd'hui", erreurs: "Mes erreurs", ds: "Révision d'un DS" };
const MKEY = "revids-mixte";
let M = { matiere: "", source: "toutes", nombre: 20, examen: false };
try { Object.assign(M, JSON.parse(localStorage.getItem(MKEY) || "{}")); } catch (e) {}
const saveM = () => { try { localStorage.setItem(MKEY, JSON.stringify(M)); } catch (e) {} };
const matiereQ = q => ((quizOf(q.quizId) || {}).matiere || "").trim();
// Questions retenues pour une configuration : {quizId?, ids?, matiere, source, nombre, examen}
// Les questions jouables : celles des quiz RéviDS (S.questions) et, en version perso, celles générées depuis
// les notes Obsidian (S.cours, format Révisions). Les deux passent par la même correction (commun/jeu.js).
// Questions Obsidian « à revoir » : seulement celles déjà vues (les nouvelles ne gonflent pas le compteur).
const coursDue = q => q.vu > 0 && aRevoir(q);
const coursJouables = () => S.cours.filter(q => RevJeu.formats(q, "classique").length);
function pool(cfg) {
  let qs;
  if (cfg.ids) qs = [...S.questions, ...S.cours].filter(q => cfg.ids.includes(q.id));
  else if (cfg.quizId) qs = qOf(cfg.quizId);
  else if (cfg.note) qs = coursJouables().filter(q => q.note === cfg.note);
  else qs = [...S.questions.filter(q => quizOf(q.quizId) && (!cfg.matiere || matiereQ(q) === cfg.matiere)),
    ...(cfg.sansCours ? [] : coursJouables().filter(q => !cfg.matiere || norm(q.matiere) === norm(cfg.matiere)))];
  if (cfg.source === "due") qs = qs.filter(q => q.quizId ? aRevoir(q) : coursDue(q));
  else if (cfg.source === "erreurs") qs = qs.filter(q => q.dernier === false);
  if (cfg.examen) qs = qs.filter(q => q.type !== "carte" && (q.quizId || RevJeu.formats(q, "examen").some(f => f !== "flashcard")));
  return qs;
}
function choisir(cfg) {
  let qs = pool(cfg);
  if (cfg.source === "due") qs = shuffle(qs).sort((a, b) => (a.prochaine || "").localeCompare(b.prochaine || "")); // les plus en retard d'abord
  else qs = shuffle(qs);
  if (cfg.nombre) qs = qs.slice(0, cfg.nombre);
  return shuffle(qs);
}
// Question RéviDS → format commun (celui des questions Obsidian et du serveur)
function versCommun(q) {
  const z = quizOf(q.quizId) || {};
  return { id: q.id, type: q.type, question: q.question, explication: q.explication || "", quiz: q.quizId, matiere: z.matiere || "", chapitre: z.chapitre || "",
    reponse: q.type === "qcm" ? q.choix[q.bonne] : q.type === "vf" ? (q.reponse === true ? "vrai" : "faux") : q.reponse,
    distracteurs: q.type === "qcm" ? q.choix.filter((_, i) => i !== q.bonne) : [], donnees: q.type === "qcm" ? { choix: q.choix, bonne: q.bonne } : {} };
}
const communDe = q => q.quizId ? versCommun(q) : q;
// Une question → un élément de partie : affichage (qcm, vf, courte, carte, liste, ordre), question au format commun
// pour la correction, format envoyé au serveur. Le format est tiré parmi ceux possibles pour ce mode (commun/jeu.js).
function element(q, mode) {
  const c = communDe(q), d = c.donnees || {};
  const fs = RevJeu.formats(c, mode).filter(f => !(mode === "examen" && f === "flashcard") && f !== "paire");
  const format = fs[Math.floor(Math.random() * fs.length)] || "flashcard";
  const base = { id: q.id, quizId: q.quizId, question: c.question, explication: c.explication || "", cours: !q.quizId, matiere: c.matiere, chapitre: c.chapitre, section: c.section };
  let v;
  if (format === "qcm") {
    const choix = q.quizId && q.type === "qcm" ? q.choix.slice() : shuffle([c.reponse, ...shuffle(c.distracteurs || []).slice(0, 3)]);
    v = { ...base, type: "qcm", choix, bonne: q.quizId && q.type === "qcm" ? q.bonne : choix.indexOf(c.reponse) };
  }
  else if (format === "vf") v = { ...base, type: "vf", reponse: RevJeu.enBooleen(c.reponse) === true };
  else if (format === "vf_def") {
    const faux = shuffle(c.distracteurs || [])[0], vrai = !faux || Math.random() < .5, proposee = vrai ? String(c.reponse) : String(faux);
    v = { ...base, type: "vf", reponse: vrai, question: c.type === "definition" && d.terme ? `${d.terme} : « ${proposee.replace(/\.$/, "")} »` : `${c.question}\n→ ${proposee}` };
    return { q: v, commun: c, format, proposee, order: null, cours: !q.quizId };
  }
  else if (format === "saisie") v = { ...base, type: "courte", reponse: c.reponse };
  else if (format === "saisie_inverse") v = { ...base, type: "courte", question: `Quel terme correspond à : « ${String(c.reponse).replace(/\.$/, "")} » ?`, reponse: d.terme || "" };
  else if (format === "liste") v = { ...base, type: "liste", elements: d.elements || [], reponse: (d.elements || []).join("\n") };
  else if (format === "ordre") { let el = shuffle(d.elements || []); if (el.join("\n") === (d.elements || []).join("\n")) el = el.slice().reverse(); v = { ...base, type: "ordre", melange: el, elements: d.elements || [], reponse: (d.elements || []).join("\n") }; }
  else v = { ...base, type: "carte", question: c.type === "definition" && d.terme ? d.terme : c.question, reponse: q.quizId ? bonneRep(q) : c.reponse };
  return { q: v, commun: c, format, order: v.type === "qcm" ? shuffle(v.choix.map((_, i) => i)) : null, cours: !q.quizId };
}
function modeDe(cfg) { return cfg.boss ? "boss" : cfg.duel ? "duel" : cfg.jeu ? cfg.jeu : cfg.examen ? "examen" : cfg.quizId || cfg.note ? (cfg.source === "erreurs" || cfg.ids ? "erreurs" : "classique") : cfg.ids ? "erreurs" : "mixte"; }

/* ----- modes de jeu (repris de la page Révisions) ----- */
const JEUX = {
  express: { nom: "Réviser 5 min", desc: "10 questions prioritaires (à revoir, DS proches), 30 s chacune.", nb: 10, limite: 30 },
  qcm: { nom: "QCM chrono", desc: "10 questions, 20 s chacune. Plus tu vas vite, plus tu gagnes.", nb: 10, limite: 20 },
  flashcards: { nom: "Flashcards", desc: "Les cartes à revoir d'abord, puis des nouvelles. Tu te notes : raté, dur ou facile.", nb: 20 },
  trous: { nom: "Texte à trous", desc: "Tape la réponse : mot manquant, terme, commande, liste à citer.", nb: 10 },
  association: { nom: "Association", desc: "Relie chaque terme à sa définition, chrono lancé.", nb: 6 },
  survie: { nom: "Survie", desc: "Questions sans fin, 30 s chacune, 3 vies. Jusqu'où iras-tu ?", limite: 30, vies: 3 },
  eclair: { nom: "Vrai/faux éclair", desc: "Un maximum de bonnes réponses en 60 secondes. Bats ton record !", duree: 60 },
  defi: { nom: "Défi du jour", desc: "10 questions choisies pour aujourd'hui.", nb: 10, cache: true },
  boss: { nom: "Boss de chapitre", desc: "Avant un DS : tes erreurs et les questions les plus dures, en mode examen. 14/20 pour gagner.", cache: true },
  duel: { nom: "Duel contre ton fantôme", desc: "Rejoue un quiz contre ta partie précédente.", cache: true },
};
// Défi du jour : choisi par le serveur (le même sur tous les appareils) ; hors ligne ou version publique, tiré ici
function defiCourant() {
  const jour = ymd(today());
  let local = null; try { local = JSON.parse(localStorage.getItem("revids-defi") || "null"); } catch (e) {}
  const p = PERSO && store.profil && store.profil.defi;
  if (p && p.jour === jour) return { jour, ids: p.ids || [], fait: !!p.fait || !!(local && local.jour === jour && local.fait) };
  if (local && local.jour === jour) return local;
  const ds = dsProches();
  const qs = [...S.questions.filter(q => quizOf(q.quizId)), ...S.cours].filter(q => RevJeu.formats(communDe(q), "defi").length);
  const d = { jour, ids: qs.map(q => [q.id, priorite(q, ds)]).sort((a, b) => b[1] - a[1]).slice(0, 10).map(x => x[0]), fait: false };
  try { localStorage.setItem("revids-defi", JSON.stringify(d)); } catch (e) {}
  return d;
}
function defiFait() { const d = defiCourant(); d.fait = true; try { localStorage.setItem("revids-defi", JSON.stringify(d)); } catch (e) {} }
// Boss : questions du DS (quiz reliés, chapitres Obsidian), tes erreurs d'abord puis les plus mal connues ; 15 au plus
function questionsBoss(e) {
  if (!e) return [];
  const ids = new Set(), qs = [];
  const ajouter = q => { if (!ids.has(q.id) && RevJeu.formats(communDe(q), "boss").some(f => f !== "flashcard")) { ids.add(q.id); qs.push(q); } };
  questionsDuDs(e).forEach(ajouter);
  S.cours.filter(q => (e.notes || []).includes(q.note) || (norm(e.chapitre) && norm(q.matiere) === norm(e.matiere) && norm(q.chapitre) === norm(e.chapitre))).forEach(ajouter);
  const dur = q => q.dernier === false ? 0 : q.vu ? 1 + (q.ok || 0) / q.vu : 3;
  return shuffle(qs).sort((a, b) => dur(a) - dur(b)).slice(0, 15).filter(q => q.type !== "carte");
}
const bossBattu = id => { const p = profilCourant(); return !!(p && p.records && p.records.boss && p.records.boss[id]); };
// Duel : la dernière partie de ce quiz qui a gardé le détail des réponses
function fantomeDe(quizId) {
  return S.scores.filter(x => x.quizId === quizId && !x.provisoire && !x.abandon && Array.isArray(x.journal) && x.journal.length >= 3)
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""))[0] || null;
}
function recordEclair() {
  const local = Math.max(0, ...S.scores.filter(x => x.mode === "eclair" && !x.provisoire).map(x => x.ok || 0));
  const p = profilCourant();
  return Math.max(local, p && p.records ? p.records.eclair || 0 : 0);
}
// DS proches (moins de 7 jours) : priorité dans les tirages, comme le bonus ×1,5 du serveur
function dsProches() {
  const out = { quiz: {}, notes: {}, matieres: {} };
  for (const e of evTries()) {
    const n = daysLeft(e.date);
    if (evPasse(e) || n === null || n > 6) continue;
    const prio = 40 + (7 - n) * 6, max = (o, k) => { o[k] = Math.max(o[k] || 0, prio); };
    const quiz = reliesA(e, "quiz");
    quiz.forEach(r => max(out.quiz, r.x.id));
    (e.notes || []).forEach(id => max(out.notes, id));
    if (norm(e.chapitre)) S.notes.forEach(x => { if (norm(x.matiere) === norm(e.matiere) && norm(x.chapitre) === norm(e.chapitre)) max(out.notes, x.id); });
    else if (!quiz.length && !(e.notes || []).length && e.matiere) max(out.matieres, norm(e.matiere));
  }
  return out;
}
function priorite(q, ds) {
  let s;
  if (!q.vu) s = 60;
  else {
    const retard = q.prochaine ? RevJeu.ecartJours(q.prochaine, ymd(today())) : 0;
    s = retard >= 0 ? 100 + Math.min(retard, 30) : 25 + retard + (1 - (q.ok || 0) / q.vu) * 30;
  }
  if (q.auteur === "moi") s += 30;
  const c = communDe(q);
  s += Math.max(ds.quiz[q.quizId] || 0, ds.notes[q.note] || 0, ds.matieres[norm(c.matiere)] || 0);
  return s + Math.random() * 15;
}
// Questions possibles pour un mode, dans la portée choisie (tout, une matière, un quiz, un chapitre Obsidian)
function candidatsJeu(cfg) {
  let qs = [...S.questions.filter(q => quizOf(q.quizId)), ...S.cours];
  if (cfg.quizId) qs = qs.filter(q => q.quizId === cfg.quizId);
  else if (cfg.note) qs = qs.filter(q => q.note === cfg.note);
  else if (cfg.matiere) qs = qs.filter(q => norm(communDe(q).matiere) === norm(cfg.matiere));
  return qs.filter(q => RevJeu.formats(communDe(q), cfg.jeu).length);
}
function tirageJeu(cfg) {
  if (cfg.jeu === "defi") {
    const tous = new Map([...S.questions, ...S.cours].map(q => [q.id, q]));
    const choisies = defiCourant().ids.map(id => tous.get(id)).filter(Boolean);
    if (choisies.length >= 10) return choisies.slice(0, 10);
    const ds = dsProches(), deja = new Set(choisies.map(q => q.id));
    return choisies.concat(candidatsJeu({ jeu: "defi" }).filter(q => !deja.has(q.id)).map(q => [q, priorite(q, ds)]).sort((a, b) => b[1] - a[1]).map(x => x[0])).slice(0, 10);
  }
  const j = JEUX[cfg.jeu], qs = candidatsJeu(cfg), ds = dsProches();
  if (cfg.jeu === "flashcards") {
    // Cartes à revoir aujourd'hui (les plus en retard d'abord), puis 10 nouvelles au plus, puis les autres
    const dues = qs.filter(q => q.vu && aRevoir(q)).sort((a, b) => (a.prochaine || "").localeCompare(b.prochaine || ""));
    const nouvelles = shuffle(qs.filter(q => !q.vu)).sort((a, b) => (b.auteur === "moi") - (a.auteur === "moi")).slice(0, 10);
    const autres = qs.filter(q => q.vu && !aRevoir(q)).sort((a, b) => (a.prochaine || "").localeCompare(b.prochaine || ""));
    return [...dues, ...nouvelles, ...autres].slice(0, j.nb);
  }
  const tries = qs.map(q => [q, priorite(q, ds)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  return cfg.jeu === "survie" ? tries.slice(0, 300) : cfg.jeu === "eclair" ? shuffle(qs).slice(0, 300) : tries.slice(0, j.nb);
}
// Association : paires des tableaux (la moitié au plus), puis terme ↔ définition, question courte ↔ réponse
function pairesAssoc(cfg, nb) {
  const paires = [], vus = new Set();
  const ajouter = (g, d, qid) => {
    g = String(g || "").trim(); d = String(d || "").split("|")[0].trim().replace(/\.$/, "");
    if (!g || !d || g.length > 90 || d.length > 110 || vus.has(norm(g)) || vus.has(norm(d))) return;
    vus.add(norm(g)); vus.add(norm(d)); paires.push({ g, d, q: qid });
  };
  const qs = shuffle(candidatsJeu({ ...cfg, jeu: "association" }));
  for (const q of qs) if (q.type === "association") for (const p of shuffle((q.donnees || {}).paires || [])) { if (paires.length >= Math.ceil(nb / 2)) break; ajouter(p[0], p[1], q.id); }
  for (const q of qs) {
    if (paires.length >= nb) break;
    if (q.type === "definition") ajouter((q.donnees || {}).terme, q.reponse, q.id);
    else if (q.type === "courte" || q.type === "carte") ajouter(q.question, q.reponse, q.id);
  }
  return paires.slice(0, nb);
}
function launch(cfg) {
  const mode = modeDe(cfg), j = cfg.jeu ? JEUX[cfg.jeu] : null;
  if (cfg.jeu === "association") return lancerAssoc(cfg);
  const fantome = cfg.duel ? S.scores.find(x => x.id === cfg.duel) : null;
  const qs = cfg.boss ? questionsBoss(evOf(cfg.boss)) : fantome ? fantome.journal.map(j => S.questions.find(q => q.id === j.q) || S.cours.find(q => q.id === j.q)).filter(Boolean)
    : cfg.jeu ? tirageJeu(cfg) : choisir(cfg);
  if (!qs.length) { toast(cfg.examen ? "Aucune question notable (les cartes sont exclues en mode examen)." : cfg.jeu ? "Aucune question pour ce mode ici : essaie une autre matière ou un autre mode." : "Aucune question ne correspond."); return; }
  const minutes = cfg.examen ? Math.max(1, +cfg.minutes || qs.length) : 0;
  Q = { cfg, mode, quizId: cfg.quizId || null, onlyErrors: cfg.source === "erreurs" || (!!cfg.ids && !cfg.evId),
    items: qs.map(q => element(q, mode)), reserve: cfg.jeu === "survie" ? qs : null,
    limite: j && j.limite ? j.limite : 0, vies: j && j.vies ? j.vies : 0,
    i: 0, results: [], journal: [], phase: "ask", picked: null, typed: "", flipped: false, ordre: null, montre: Date.now(), debut: new Date().toISOString(),
    exam: cfg.examen ? { minutes, fin: Date.now() + minutes * 60000 } : null,
    eclairFin: cfg.jeu === "eclair" ? Date.now() + JEUX.eclair.duree * 1000 : 0,
    fantome: fantome ? { id: fantome.id, cumul: fantome.journal.reduce((t, j) => t.concat([(t.length ? t[t.length - 1] : 0) + (j.ms || 0)]), []), ok: fantome.journal.map(j => !!j.ok),
      bonnes: fantome.journal.filter(j => j.ok).length, duree: fantome.journal.reduce((t, j) => t + (j.ms || 0), 0), debut: Date.now() } : null };
  if (cfg.jeu === "eclair") Q.reserve = qs;
  go({ name: "quiz" });
}
function lancerAssoc(cfg) {
  const paires = pairesAssoc(cfg, JEUX.association.nb);
  if (paires.length < 3) { toast("Pas assez de paires ici (tableaux à 2 colonnes, définitions ou questions courtes) pour jouer à l'association."); return; }
  Q = { cfg, mode: "association", quizId: cfg.quizId || null, items: [], results: [], journal: [], debut: new Date().toISOString(), montre: Date.now(),
    assoc: { paires, gauche: shuffle(paires.map((p, i) => i)), droite: shuffle(paires.map((p, i) => i)), trouvees: new Set(), choix: null, erreurs: 0, rate: null } };
  go({ name: "assoc" });
}
function vAssoc() {
  const A = Q.assoc, n = A.trouvees.size, total = A.paires.length;
  const carte = (cote, i) => {
    const p = A.paires[i], fait = A.trouvees.has(i), choisi = A.choix && A.choix.cote === cote && A.choix.i === i, rate = A.rate && A.rate[cote] === i;
    return `<button class="opt assoc${fait ? " right" : ""}${choisi ? " choisi" : ""}${rate ? " wrong" : ""}" data-assoc="${cote}" data-i="${i}" ${fait ? "disabled" : ""}>${esc(cote === "g" ? p.g : p.d)}</button>`;
  };
  return `<header class="top"><button class="icon" data-act="quit" aria-label="Quitter">×</button><div class="progress"><i style="width:${n / total * 100}%"></i></div>
    <span class="chrono" id="chrono-assoc">${fmtChrono(Date.now() - Date.parse(Q.debut))}</span></header>
  <div class="stack">
    <div class="row"><span class="tag">Association</span><span class="tag">${n}/${total} paires</span>${A.erreurs ? `<span class="tag todo">${A.erreurs} erreur${A.erreurs > 1 ? "s" : ""}</span>` : ""}</div>
    <p class="muted" style="margin:0">Touche un terme, puis ce qui va avec.</p>
    <div class="assoc-grille"><div class="stack" style="gap:8px">${A.gauche.map(i => carte("g", i)).join("")}</div><div class="stack" style="gap:8px">${A.droite.map(i => carte("d", i)).join("")}</div></div>
  </div>`;
}
after.assoc = () => {
  clearInterval(tick);
  tick = setInterval(() => { const el = document.getElementById("chrono-assoc"); if (!el || !Q || !Q.assoc) { clearInterval(tick); tick = null; return; } el.textContent = fmtChrono(Date.now() - Date.parse(Q.debut)); }, 500);
};
function choixAssoc(cote, i) {
  const A = Q.assoc;
  if (!A.choix || A.choix.cote === cote) { A.choix = { cote, i }; A.rate = null; render(); return; }
  const g = cote === "g" ? i : A.choix.i, d = cote === "d" ? i : A.choix.i;
  A.choix = null;
  if (g === d) {
    const p = A.paires[g];
    A.trouvees.add(g);
    Q.results.push({ id: p.q, ok: true });
    jouerEffet(valeurCosm("effet").effet, document.querySelector(".assoc-grille")); jouerSon(valeurCosm("son").son);
    Q.journal.push({ q: p.q, format: "paire", reponse: { gauche: p.g, droite: p.d }, ms: Date.now() - Q.montre });
    Q.montre = Date.now();
    if (A.trouvees.size === A.paires.length) { finir(); return; }
  } else { A.erreurs++; A.rate = { g, d }; setTimeout(() => { if (Q && Q.assoc && Q.assoc.rate) { Q.assoc.rate = null; if (view.name === "assoc") render(); } }, 700); }
  render();
}
const startQuiz = (quizId, onlyErrors) => launch({ quizId, source: onlyErrors ? "erreurs" : "toutes" });
// Réponse donnée → valeur envoyée au serveur pour ce format
function valeurEnvoyee(it, ans) {
  if (it.format === "qcm") return it.q.choix[ans];
  if (it.format === "flashcard") return typeof ans === "string" ? ans : ans === true;   // "rate" | "dur" | "facile" (mode Flashcards)
  return ans;
}
const check = (it, ans) => RevJeu.corriger(it.commun, it.format, valeurEnvoyee(it, ans)).ok;
const bonneRep = q => q.type === "qcm" ? q.choix[q.bonne] : q.type === "vf" ? (q.reponse === true ? "Vrai" : "Faux") : q.type === "courte" ? String(q.reponse).split("|")[0].trim()
  : q.type === "liste" || q.type === "ordre" ? q.elements.join(" → ") : String(q.reponse);
const taRep = (q, r) => !r || r.sans ? "(pas de réponse)" : q.type === "qcm" ? q.choix[r.given] : q.type === "vf" ? (r.given ? "Vrai" : "Faux")
  : Array.isArray(r.given) ? r.given.join(" → ") || "(vide)" : String(r.given || "") || "(vide)";
const fmtChrono = ms => { const t = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };
function arreterChrono() { clearInterval(tick); tick = null; clearInterval(tickQ); tickQ = null; }
// Modes chronométrés (QCM chrono, Survie, Réviser 5 min) : un temps par question ; écoulé = faux
let tickQ = null;
function lancerMinuteur() {
  clearInterval(tickQ); tickQ = null;
  if (!Q || !Q.limite || Q.phase !== "ask") return;
  const fin = Q.montre + Q.limite * 1000;
  tickQ = setInterval(() => {
    if (!Q || view.name !== "quiz" || Q.phase !== "ask") { clearInterval(tickQ); tickQ = null; return; }
    const reste = fin - Date.now(), el = document.getElementById("minuteur");
    if (el) { el.style.width = Math.max(0, reste / (Q.limite * 1000) * 100) + "%"; el.parentNode.classList.toggle("low", reste < 5000); }
    if (reste <= 0) { clearInterval(tickQ); tickQ = null; Q.horsDelai = true; answer(null); }
  }, 100);
}
function lancerChrono() {
  if (tick || !Q) return;
  if (Q.eclairFin || Q.fantome) {
    tick = setInterval(() => {
      if (!Q || view.name !== "quiz") { arreterChrono(); return; }
      if (Q.eclairFin) {
        const left = Q.eclairFin - Date.now(), el = document.getElementById("chrono");
        if (left <= 0) { finir(); return; }
        if (el) { el.textContent = fmtChrono(left); el.classList.toggle("low", left < 10000); }
      }
      if (Q.fantome) { const el = document.getElementById("fantome"); if (el) el.innerHTML = ligneFantome(); }
    }, 250);
    return;
  }
  if (!Q.exam) return;
  tick = setInterval(() => {
    if (!Q || !Q.exam || view.name !== "quiz") { arreterChrono(); return; }
    const left = Q.exam.fin - Date.now(), el = document.getElementById("chrono");
    if (left <= 0) { toast("Temps écoulé"); finir(); return; }
    if (el) { el.textContent = fmtChrono(left); el.classList.toggle("low", left < 60000); }
  }, 500);
}
const ETIQUETTE = { qcm: "QCM", vf: "Vrai / Faux", courte: "Réponse courte", carte: "Carte", liste: "Liste", ordre: "Remettre dans l'ordre" };
function vQuiz() {
  const it = Q.items[Q.i], q = it.q, total = Q.items.length, fb = Q.phase === "feedback", ex = !!Q.exam;
  const last = Q.results[Q.results.length - 1];
  let body = "";
  if (q.type === "qcm") body = `<div class="stack" style="gap:8px">${it.order.map(ci => {
      let cls = ""; if (fb) { if (ci === q.bonne) cls = "right"; else if (ci === Q.picked) cls = "wrong"; }
      return `<button class="opt ${cls}" data-pick="${ci}" ${fb ? "disabled" : ""}>${esc(q.choix[ci])}</button>`; }).join("")}</div>`;
  else if (q.type === "vf") body = `<div class="row">${[[true, "Vrai"], [false, "Faux"]].map(([v, l]) => {
      let cls = ""; if (fb) { if (v === (q.reponse === true)) cls = "right"; else if (v === Q.picked) cls = "wrong"; }
      return `<button class="opt ${cls}" style="flex:1;text-align:center;font-weight:700" data-vfp="${v ? 1 : 0}" ${fb ? "disabled" : ""}>${l}</button>`; }).join("")}</div>`;
  else if (q.type === "courte") body = fb ? `<div class="card"><div class="eyebrow">Ta réponse</div><div style="overflow-wrap:anywhere">${esc(Q.typed) || "<span class='muted'>(vide)</span>"}</div></div>`
      : `<form id="sf" class="stack" style="gap:8px"><input type="text" id="f-ans" autocomplete="off" autocapitalize="off" placeholder="Ta réponse" value="${esc(Q.typed)}"><button class="primary block" type="submit">Valider</button></form>`;
  else if (q.type === "liste") body = fb ? `<div class="card"><div class="eyebrow">Ta réponse</div><div style="white-space:pre-line">${esc(Q.typed) || "<span class='muted'>(vide)</span>"}</div></div>`
      : `<form id="sf" class="stack" style="gap:8px"><p class="muted" style="margin:0">${q.elements.length} éléments à citer, un par ligne (les trois quarts suffisent).</p><textarea id="f-ans" rows="${Math.min(8, q.elements.length + 1)}" autocapitalize="off">${esc(Q.typed)}</textarea><button class="primary block" type="submit">Valider</button></form>`;
  else if (q.type === "ordre") {
    const ord = Q.ordre || (Q.ordre = q.melange.slice());
    body = `<ol class="ordre">${ord.map((x, i) => `<li><span>${esc(x)}</span>${fb ? "" : `<button class="icon" data-monter="${i}" aria-label="Monter" ${i ? "" : "disabled"}>↑</button>`}</li>`).join("")}</ol>
      ${fb ? "" : `<button class="primary block" data-ordreok>Valider cet ordre</button>`}`;
  }
  else body = !Q.flipped ? `<button class="primary block" data-flip>Voir la réponse</button>`
      : `<div class="flash">${esc(q.reponse)}</div>${fb ? "" : Q.mode === "flashcards"
        ? `<div class="row"><button style="flex:1" class="danger" data-self3="rate">Raté</button><button style="flex:1" data-self3="dur">Dur</button><button style="flex:1" class="primary" data-self3="facile">Facile</button></div>`
        : `<div class="row"><button style="flex:1" class="danger" data-self="0">Je ne savais pas</button><button style="flex:1" class="primary" data-self="1">Je savais</button></div>`}`;
  let feedback = "";
  if (fb) {
    const ok = last.ok;
    const attendu = (q.type === "courte" || q.type === "liste" || q.type === "ordre") && !ok ? `\nRéponse attendue : ${bonneRep(q)}` : "";
    feedback = `<div class="feedback ${ok ? "ok" : "ko"}"><b class="h">${ok ? "Bonne réponse" : last.horsDelai ? "Temps écoulé" : "Raté"}</b>${esc((attendu + (q.explication ? "\n" + q.explication : "")).trim())}</div>
      ${q.type === "courte" && !ok ? `<button class="ghost" data-override>J'avais bon (compter juste)</button>` : ""}
      <div class="foot"><button class="primary block" data-next>${Q.mode === "survie" ? (Q.vies > 0 ? "Question suivante" : "Voir mon score") : Q.i + 1 < total ? "Question suivante" : JEUX[Q.mode] && !["qcm", "trous", "express"].includes(Q.mode) ? "Terminer" : "Voir ma note"}</button></div>`;
  }
  const d = q.quizId ? quizOf(q.quizId) : null;
  const survie = Q.mode === "survie", eclair = Q.mode === "eclair";
  const counter = eclair ? `<span class="chrono" id="chrono">${fmtChrono(Q.eclairFin - Date.now())}</span>` : survie ? `<span class="vies" aria-label="${Q.vies} vies">${"♥".repeat(Math.max(0, Q.vies))}${"♡".repeat(Math.max(0, JEUX.survie.vies - Q.vies))}</span>` : ex ? `<span class="chrono${Q.exam.fin - Date.now() < 60000 ? " low" : ""}" id="chrono" aria-label="Temps restant">${fmtChrono(Q.exam.fin - Date.now())}</span>`
    : `<span class="muted" style="font-variant-numeric:tabular-nums;font-weight:700">${Q.i + 1}/${total}</span>`;
  const avance = eclair ? `<span class="muted" style="font-weight:700;flex:1">${Q.results.filter(r => r.ok).length} bonne${Q.results.filter(r => r.ok).length > 1 ? "s" : ""} · record ${recordEclair()}</span>` : survie ? `<span class="muted" style="font-weight:700">${Q.results.filter(r => r.ok).length} bonne${Q.results.filter(r => r.ok).length > 1 ? "s" : ""}</span>`
    : `<div class="progress"><i style="width:${(Q.i + (fb ? 1 : 0)) / total * 100}%"></i></div>`;
  return `<header class="top"><button class="icon" data-act="quit" aria-label="${ex ? "Abandonner l'examen" : "Quitter le quiz"}">×</button>${avance}${counter}</header>
  ${Q.fantome ? `<div class="fantome" id="fantome">${ligneFantome()}</div>` : ""}
  ${Q.limite && !fb ? `<div class="minuteur"><i id="minuteur" style="width:${Math.max(0, (Q.montre + Q.limite * 1000 - Date.now()) / (Q.limite * 10))}%"></i></div>` : ""}
  <div class="stack">
    <div class="row"><span class="tag">${ETIQUETTE[q.type]}</span>${JEUX[Q.mode] ? `<span class="tag">${esc(JEUX[Q.mode].nom)}</span>` : ""}${ex ? `<span class="tag todo">Examen · ${Q.i + 1}/${total}</span>` : ""}${Q.onlyErrors && !ex ? `<span class="tag">Erreurs</span>` : ""}${!Q.quizId && d ? `<span class="tag">${esc(d.titre)}</span>` : ""}${q.cours && !Q.cfg.note ? `<span class="tag">${esc(q.chapitre || q.matiere)}</span>` : ""}</div>
    ${q.cours && q.section ? `<div class="eyebrow">${esc(q.section)}</div>` : ""}
    <div class="question${Q.flash ? " eclair-flash" : ""}">${esc(q.question)}</div>
    ${body}${feedback}
    ${ex ? `<button class="ghost block" data-skip>Passer (comptera faux)</button>` : ""}
  </div>`;
}
function ligneFantome() {
  const F = Q.fantome, t = Date.now() - F.debut, n = F.cumul.filter(c => c <= t).length, okF = F.ok.slice(0, n).filter(Boolean).length;
  const moi = Q.results.length, okM = Q.results.filter(r => r.ok).length, total = Q.items.length;
  return `<span>Toi : ${moi}/${total} · ${okM} ✓</span><span class="lui">Fantôme : ${n}/${F.cumul.length} · ${okF} ✓</span>`;
}
// Progression Leitner tout de suite à l'écran (le serveur la recalcule à partir de la partie)
// avant : état de la question avant la réponse (pour « J'avais bon », qui la recompte juste)
function noterLeitner(it, ok, avant) {
  const q = avant || (it.cours ? S.cours.find(x => x.id === it.q.id) : S.questions.find(x => x.id === it.q.id) || it.q);
  if (!q) return;
  write(() => store.update(it.cours ? "cours" : "questions", it.q.id, resultat(q, ok)));
}
const etatLeitner = it => { const q = it.cours ? S.cours.find(x => x.id === it.q.id) : S.questions.find(x => x.id === it.q.id) || it.q;
  return q ? { boite: q.boite, vu: q.vu, ok: q.ok, dernier: q.dernier, prochaine: q.prochaine } : {}; };
function answer(ans) {
  clearInterval(tickQ); tickQ = null;
  const horsDelai = !!Q.horsDelai; Q.horsDelai = false;
  const it = Q.items[Q.i], ok = !horsDelai && check(it, ans), q = it.q;
  Q.results.push({ id: q.id, ok, given: ans, avant: etatLeitner(it), horsDelai });
  if (ok && !Q.exam) { jouerEffet(valeurCosm("effet").effet); jouerSon(valeurCosm("son").son); }
  if (Q.mode === "survie" && !ok) Q.vies--;
  // Flashcard ratée : elle revient une fois en fin de séance
  if (Q.mode === "flashcards" && !ok && Q.items.filter(x => x.q.id === q.id).length < 2) {
    const brute = S.questions.find(x => x.id === q.id) || S.cours.find(x => x.id === q.id);
    if (brute) Q.items.push(element(brute, "flashcards"));
  }
  Q.journal.push({ q: q.id, format: it.format, reponse: valeurEnvoyee(it, ans), ms: Date.now() - Q.montre, ...(it.proposee !== undefined ? { proposee: it.proposee } : {}) });
  noterLeitner(it, ok);
  if (Q.exam) { suivante(); return; } // examen : pas de correction, pas de retour en arrière
  if (Q.mode === "eclair") { Q.flash = ok ? "ok" : "ko"; suivante(); return; } // éclair : on enchaîne, la couleur dit juste / faux
  Q.phase = "feedback"; render();
}
function suivante() {
  if (Q.mode === "survie" || Q.mode === "eclair") {
    if (Q.mode === "survie" && Q.vies <= 0) { finir(); return; }
    if (Q.i + 1 >= Q.items.length) Q.items.push(...shuffle(Q.reserve).map(q => element(q, Q.mode)));   // sans fin : on remélange
  }
  if (Q.i + 1 < Q.items.length) { Q.i++; Q.phase = "ask"; Q.picked = null; Q.typed = ""; Q.flipped = false; Q.ordre = null; Q.montre = Date.now(); render(); window.scrollTo(0, 0); }
  else finir();
}
// La partie telle qu'envoyée au serveur (version perso) : il recorrige, met à jour Leitner, calcule XP et pièces
function partieDe(abandon) {
  const c = Q.cfg;
  return { cle: Q.cle || (Q.cle = "p" + uid()), mode: Q.mode, quiz: Q.quizId || "", note: c.note || "", matiere: c.matiere || (Q.quizId && quizOf(Q.quizId) ? quizOf(Q.quizId).matiere : ""),
    source: c.boss ? "boss" : c.evId ? "ds" : c.ids ? "erreurs" : c.source || "toutes", evenement: c.evId || c.boss || "", examen: !!Q.exam, abandon: !!abandon,
    total: Q.assoc ? Q.assoc.paires.length : ["survie", "flashcards", "eclair"].includes(Q.mode) ? Q.journal.length : Q.items.length,
    fantome: Q.fantome ? Q.fantome.id : "",
    erreurs_assoc: Q.assoc ? Q.assoc.erreurs : 0, debut: Q.debut, fin: new Date().toISOString(), journal: Q.journal };
}
function finir() {
  arreterChrono();
  // Examen : les questions non répondues comptent fausses (pas en Survie, Flashcards ni Association : nombre libre)
  if (!["survie", "flashcards", "association", "eclair"].includes(Q.mode)) for (const it of Q.items.slice(Q.results.length)) Q.results.push({ id: it.q.id, ok: false, sans: true });
  const ok = Q.results.filter(r => r.ok).length, total = Q.results.length, id = uid();
  const sc = { quizId: Q.quizId, date: new Date().toISOString(), ok, total, note: note20(ok, total), erreurs: !!Q.onlyErrors, mode: Q.mode };
  if (Q.exam) { sc.examen = true; sc.minutes = Q.exam.minutes; }
  sc.journal = Q.journal.map((j, i) => ({ q: j.q, ok: !!(Q.results[i] && Q.results[i].ok), ms: j.ms }));   // pour le duel contre le fantôme
  if (Q.mode === "defi") defiFait();
  Q.recordAvant = recordEclair();
  if (!Q.quizId) { sc.matiere = Q.cfg.matiere || ""; sc.source = Q.cfg.evId ? "ds" : Q.cfg.ids ? "erreurs" : Q.cfg.source || "toutes"; if (Q.cfg.evId) sc.evId = Q.cfg.evId; }
  if (PERSO) {
    // Note affichée tout de suite ; XP et pièces quand le serveur a validé (hors ligne : à la prochaine synchro)
    Q.validation = "attente";
    const partie = Q;
    store.terminerPartie(partieDe(false), sc).then(res => {
      partie.validation = res ? "ok" : "plustard"; partie.serveur = res;
      if (Q === partie && view.name === "result") render();
    });
  } else {
    write(() => store.set("scores", id, sc));
    const partie = partieDe(false);
    if (Q.fantome) { const t = Q.journal.reduce((x, j) => x + j.ms, 0); partie.fantomeGagne = ok > Q.fantome.bonnes || (ok === Q.fantome.bonnes && t < Q.fantome.duree); }
    Q.serveur = { fin: ProgLocale.finPartie(partie, Q.results, bonusDsLocal()) }; Q.validation = "ok";
    appliquerCosmetiques(ProgLocale.profil().equipes);
  }
  go({ name: "result" });
}
// Quitter en cours de route : les réponses déjà données comptent pour Leitner (et l'XP), sans note ni pièces
function abandonner() {
  if (PERSO && Q && Q.journal.length) store.terminerPartie(partieDe(true), null).catch(() => {});
  else if (Q && Q.journal.length) ProgLocale.finPartie(partieDe(true), Q.results, bonusDsLocal());
}
after.quiz = () => {
  lancerChrono();
  if (!tickQ) lancerMinuteur();
  const sf = document.getElementById("sf");
  if (sf) {
    const inp = sf.querySelector("#f-ans"); inp.focus({ preventScroll: true });
    sf.addEventListener("submit", e => { e.preventDefault(); Q.typed = inp.value; answer(inp.value); });
    // Liste : Entrée passe à la ligne, Ctrl+Entrée valide
    if (inp.tagName === "TEXTAREA") inp.addEventListener("keydown", e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); sf.requestSubmit(); } });
  }
};
function blocRecompense() {
  if (Q.validation === "attente") return `<div class="card recomp"><span class="muted">Validation par le serveur…</span></div>`;
  if (Q.validation === "plustard" || !Q.serveur) return `<div class="card recomp"><span class="muted">Hors ligne : ta partie est gardée sur l'appareil. XP et pièces seront validées à la prochaine synchro.</span></div>`;
  const f = Q.serveur.fin || {};
  const lignes = [];
  const nClient = note20(Q.results.filter(r => r.ok).length, Q.results.length);
  if (PERSO && typeof f.note20 === "number" && f.note20 !== nClient && !["survie", "flashcards", "association", "eclair"].includes(Q.mode)) lignes.push(`Note validée par le serveur : <b>${fmtNote(f.note20)}/20</b>`);
  if (f.niveau > f.niveau_avant) lignes.push(`<b>Niveau ${f.niveau} !</b>`);
  if (f.defi_reussi) lignes.push("🎯 Défi du jour relevé !");
  if (f.boss_premiere) lignes.push("⚔ Premier boss vaincu : +60 🪙 et +50 XP");
  if (f.duel === "gagne") lignes.push("👻 Duel gagné");
  if (f.streak_augmente) lignes.push(`🔥 Série : ${f.streak} jour${f.streak > 1 ? "s" : ""}`);
  for (const su of (f.nouveaux_succes || [])) lignes.push(`${esc(su.icone || "🏅")} Succès : <b>${esc(su.nom)}</b>`);
  for (const o of (f.objectifs || [])) lignes.push(`🎯 Objectif : ${esc(o)}`);
  return `<div class="card recomp">
    <div class="gains"><span class="gain">+${f.xp_total || 0} XP</span><span class="gain">+${f.pieces || 0} 🪙</span></div>
    ${lignes.length ? `<div class="stack" style="gap:4px">${lignes.map(l => `<div>${l}</div>`).join("")}</div>` : ""}
  </div>`;
}
function vResult() {
  const ok = Q.results.filter(r => r.ok).length, total = Q.results.length, n = note20(ok, total);
  const wrong = Q.results.filter(r => !r.ok);
  const msg = n >= 16 ? "Excellent, tu es prêt·e." : n >= 12 ? "Solide. Revois tes erreurs pour assurer." : n >= 10 ? "La moyenne est là, il reste des points à aller chercher." : "Pas encore. Relis ton cours puis refais tes erreurs.";
  const byId = Object.fromEntries(Q.items.map(it => [it.q.id, it.q]));
  const revue = Q.exam && wrong.length ? `<div class="card" style="text-align:left"><h2>Revue des erreurs</h2>${wrong.map(r => { const q = byId[r.id]; return `<div class="rev">
      <p class="rq">${esc(q.question)}</p>
      <p><span class="muted">Ta réponse :</span> ${esc(taRep(q, r))}</p>
      <p><span class="muted">Bonne réponse :</span> <b>${esc(bonneRep(q))}</b></p>
      ${q.explication ? `<p class="muted">${esc(q.explication)}</p>` : ""}</div>`; }).join("")}</div>` : "";
  const sans = Q.results.filter(r => r.sans).length;
  const retour = Q.quizId ? "Retour au quiz" : Q.cfg.note ? "Retour au chapitre" : Q.cfg.evId ? "Retour au DS" : "Retour à l'accueil";
  const duree = fmtChrono(Date.now() - Date.parse(Q.debut));
  let tete;
  if (Q.mode === "eclair") {
    tete = `<div><span class="bignote">${ok}</span></div><p style="margin:0"><b>bonne${ok > 1 ? "s" : ""} réponse${ok > 1 ? "s" : ""}</b> en ${JEUX.eclair.duree} secondes (${total} ${pl(total, "réponse")})</p>
      <p class="muted" style="margin:0">${ok > (Q.recordAvant || 0) ? "Nouveau record !" : `Record : ${Q.recordAvant}`}</p>`;
  } else if (Q.mode === "boss") {
    const e = evOf(Q.cfg.boss);
    tete = `<div><span class="bignote">${fmtNote(n)}<small>/20</small></span></div>
      <p style="margin:0"><b>${n >= 14 ? "Boss vaincu !" : "Le boss résiste."}</b>${e ? ` ${esc(e.titre)}` : ""}</p>
      <p class="muted" style="margin:0">${n >= 14 ? "Tu es prêt·e pour ce DS." : "Il faut 14/20 : revois tes erreurs, puis retente ta chance."}</p>`;
  } else if (Q.mode === "duel") {
    const F = Q.fantome, monTemps = Q.journal.reduce((t, j) => t + j.ms, 0), gagne = ok > F.bonnes || (ok === F.bonnes && monTemps < F.duree);
    tete = `<div><span class="bignote">${fmtNote(n)}<small>/20</small></span></div>
      <p style="margin:0"><b>${gagne ? "Tu bats ton fantôme !" : "Ton fantôme gagne."}</b></p>
      <p class="muted" style="margin:0">Toi : ${ok} ✓ en ${fmtChrono(monTemps)} · fantôme : ${F.bonnes} ✓ en ${fmtChrono(F.duree)}</p>`;
  } else if (Q.mode === "survie") {
    const record = Math.max(0, ...S.scores.filter(x => x.mode === "survie" && !x.provisoire).map(x => x.ok || 0));
    tete = `<div><span class="bignote">${ok}</span></div><p style="margin:0"><b>bonne${ok > 1 ? "s" : ""} réponse${ok > 1 ? "s" : ""}</b> avant de perdre tes 3 vies</p>
      <p class="muted" style="margin:0">${ok > record ? "Nouveau record !" : `Record : ${record}`}</p>`;
  } else if (Q.mode === "association") {
    tete = `<div><span class="bignote">${duree}</span></div><p style="margin:0"><b>${Q.assoc.paires.length}</b> paires trouvées${Q.assoc.erreurs ? ` · ${Q.assoc.erreurs} erreur${Q.assoc.erreurs > 1 ? "s" : ""}` : " sans erreur"}</p>`;
  } else if (Q.mode === "flashcards") {
    tete = `<div><span class="bignote">${ok}<small>/${total}</small></span></div><p style="margin:0">cartes sues · ${new Set(Q.results.map(r => r.id)).size} cartes revues</p>
      <p class="muted" style="margin:0">Les cartes ratées reviennent demain.</p>`;
  } else tete = `<div><span class="bignote">${fmtNote(n)}<small>/20</small></span></div>
    <p style="margin:0"><b>${ok}</b> bonne${ok > 1 ? "s" : ""} réponse${ok > 1 ? "s" : ""} sur ${total}${sans ? ` · ${sans} sans réponse` : ""}</p>
    <p class="muted" style="margin:0">${msg}</p>`;
  return `${header(Q.exam ? "Résultat de l'examen" : JEUX[Q.mode] ? JEUX[Q.mode].nom : "Résultat")}
  <div class="stack center" style="padding-top:16px">
    ${tete}
    ${blocRecompense()}
    ${revue}
    ${wrong.length && !["association", "eclair"].includes(Q.mode) ? `<button class="primary block" data-act="playerr">Refaire mes ${wrong.length} erreur${wrong.length > 1 ? "s" : ""}</button>` : ""}
    <button class="block" data-act="replay">${JEUX[Q.mode] ? "Rejouer" : Q.exam ? "Refaire un examen" : Q.quizId || Q.cfg.note ? "Refaire tout le quiz" : Q.cfg.evId ? "Refaire la révision" : "Refaire un quiz mixte"}</button>
    <button class="ghost block" data-act="toquiz">${Q.cfg.boss && evOf(Q.cfg.boss) ? "Retour au DS" : retour}</button>
  </div>`;
}

/* ----- migration d'une sauvegarde RéviDS dans le compte (version perso) ----- */
function vMigration() {
  const r = view.rapport, fait = view.fait;
  const lignes = r ? [
    `${r.quiz.associes} quiz déjà sur le serveur${r.quiz.crees ? ` · ${r.quiz.crees} ${pl(r.quiz.crees, "quiz ajouté", "quiz ajoutés")}` : ""}`,
    `${r.questions.associees} ${pl(r.questions.associees, "question retrouvée", "questions retrouvées")}${r.questions.creees ? ` · ${r.questions.creees} ${pl(r.questions.creees, "ajoutée")}` : ""}${r.questions.ignorees ? ` · ${r.questions.ignorees} ${pl(r.questions.ignorees, "illisible")}` : ""}`,
    `Progression (boîtes de Leitner) reportée sur ${r.progression.reportees} ${pl(r.progression.reportees, "question")}${r.progression.gardees ? ` · ${r.progression.gardees} déjà plus ${pl(r.progression.gardees, "avancée", "avancées")} ici (gardée${r.progression.gardees > 1 ? "s" : ""})` : ""}`,
    `${r.fiches.associees + r.fiches.creees} ${pl(r.fiches.associees + r.fiches.creees, "fiche")}${r.fiches.creees ? ` (dont ${r.fiches.creees} ${pl(r.fiches.creees, "ajoutée")})` : ""}${r.fiches.revisees ? ` · ${r.fiches.revisees} ${pl(r.fiches.revisees, "révisée")}` : ""}`,
    `${r.ds.crees + r.ds.fusionnes} DS${r.ds.fusionnes ? ` dont ${r.ds.fusionnes} ${pl(r.ds.fusionnes, "fusionné")} avec un DS existant` : ""}`,
    ...r.ds.details.map(d => `<span class="muted">${esc(d)}</span>`),
    `${r.notes.importees} ${pl(r.notes.importees, "note")} dans l'historique (sans XP)${r.notes.deja ? ` · ${r.notes.deja} déjà là` : ""}`,
  ] : [];
  return `${header("Fusionner une sauvegarde", true)}
  <div class="stack">
    <p class="muted" style="margin:0">${fait ? "C'est fait. Rien n'a été dupliqué : tu peux relancer la fusion sans risque." : "La sauvegarde de l'ancienne appli rejoint ton compte. Rien n'est perdu ni dupliqué ; voici ce qui va se passer :"}</p>
    <div class="card stack" style="gap:6px">${view.erreur ? `<p style="margin:0;color:var(--pen)">${esc(view.erreur)}</p>` : r ? lignes.map(l => `<div>${l}</div>`).join("") : `<p class="muted" style="margin:0">Calcul de l'aperçu par le serveur…</p>`}</div>
    ${fait ? `<button class="primary block" data-act="tab" data-tab="quiz">Voir mes quiz</button>` : `<button class="primary block" data-act="migrerok" ${r && !view.enCours ? "" : "disabled"}>${view.enCours ? "Fusion en cours…" : "Fusionner"}</button>`}
  </div>`;
}
after.migration = () => {
  if (view.rapport || view.erreur || view.demande) return;
  const v = view; v.demande = true;
  store.migrer(v.sauvegarde, true).then(r => { v.rapport = r; }).catch(e => { v.erreur = e.reseau ? "Le serveur ne répond pas : la fusion demande une connexion." : e.message; })
    .then(() => { if (view === v) render(); });
};

/* ----- boutique : thèmes de l'appli, protections de série, cosmétiques du tableau de bord ----- */
const CATS_BOUTIQUE = RevBoutique.CATEGORIES;
const RARETES = { commun: "Commun", rare: "Rare", epique: "Épique", legendaire: "Légendaire" };
const INFO_CAT = { cadre: "Autour de ton avatar, dans le bandeau" + (PERSO ? " et dans le menu du tableau de bord." : "."), titre: "Sous ton niveau" + (PERSO ? ", et dans le menu du tableau de bord." : "."),
  effet: "À chaque bonne réponse (pas en mode examen).", son: "À chaque bonne réponse. Monte le volume pour essayer.", accent: "Couleur des boutons et des barres, par-dessus le thème.", fond: "Motif discret derrière l'appli." };
function apercuArticle(it) {
  const v = it.valeur || {};
  switch (it.categorie) {
    case "theme": return `<div class="apercu">${(THEMES[v.theme] || THEMES.sobre).couleurs.map(c => `<i style="background:${c}"></i>`).join("")}</div>`;
    case "accent": return `<div class="apercu">${(v.couleurs || []).map(c => `<i style="background:${esc(c)}"></i>`).join("")}</div>`;
    case "fond": return `<div class="apercu-zone"><div class="apercu-fond" data-fond-apercu="${esc(v.classe || "")}"></div></div>`;
    case "cadre": return `<div class="apercu-zone"><span class="avatar ${esc(v.classe || "")}">${esc(PERSO ? (((store.compte || {}).name || "?")[0] || "?").toUpperCase() : "★")}</span></div>`;
    case "titre": return `<div class="apercu-zone"><span class="titre-perso ${esc(v.classe || "")}">${esc(v.texte || "")}</span></div>`;
    default: return "";
  }
}
function vBoutique() {
  const B = view.data, cat = view.cat || "theme";
  let contenu;
  if (view.erreur) contenu = `<p class="muted" style="margin:0">${esc(view.erreur)}</p>`;
  else if (!B) contenu = `<p class="muted" style="margin:0">Chargement de la boutique…</p>`;
  else {
    let items = B.items.filter(it => it.categorie === cat);
    if (cat === "theme") items = [{ code: "", nom: "Sobre", categorie: "theme", rarete: "commun", prix: 0, description: "Le thème de base : simple et calme.", valeur: { theme: "sobre" }, possede: true, equipe: !B.items.some(x => x.categorie === "theme" && x.equipe) }, ...items];
    const essai = it => it.categorie === "effet" ? `<button data-essai-effet="${esc(it.valeur.effet)}">Essayer</button>` : it.categorie === "son" ? `<button data-essai-son="${esc(it.valeur.son)}">Écouter</button>` : "";
    contenu = `${INFO_CAT[cat] ? `<p class="muted" style="margin:0;font-size:.88rem">${INFO_CAT[cat]}</p>` : ""}<div class="boutique">${items.map(it => {
      const principal = it.categorie === "protection" ? `<button class="primary" data-achat="${esc(it.code)}" ${B.solde < it.prix || B.protections >= B.protections_max ? "disabled" : ""}>${B.protections >= B.protections_max ? "Stock plein" : `Acheter · ${it.prix} 🪙`}</button>`
        : it.equipe ? (it.categorie === "theme" ? `<button disabled>Équipé</button>` : `<button data-equiper="" data-cat="${esc(it.categorie)}">Retirer</button>`)
        : it.possede ? `<button class="primary" data-equiper="${esc(it.code)}" data-cat="${esc(it.categorie)}">Équiper</button>`
        : it.verrou ? `<button disabled>🔒 ${esc(it.verrou)}</button>`
        : `<button class="primary" data-achat="${esc(it.code)}" ${B.solde < it.prix ? "disabled" : ""}>${it.prix ? `Acheter · ${it.prix} 🪙` : "Gratuit"}</button>`;
      return `<div class="article">${apercuArticle(it)}<span class="rarete ${esc(it.rarete)}">${RARETES[it.rarete] || ""}${it.equipe && it.categorie !== "theme" ? " · équipé" : ""}</span>
        <b>${esc(it.nom)}</b><span class="desc">${esc(it.description || "")}</span><div class="actions">${essai(it)}${principal}</div></div>`;
    }).join("")}</div>
    ${cat === "protection" ? `<p class="muted" style="margin:0;font-size:.85rem">Protections en stock : ${B.protections}/${B.protections_max}. Elles sauvent ta série si tu oublies de réviser un jour.</p>` : ""}`;
  }
  return `${header("Boutique", true, B ? `<span class="cpt" style="font-weight:800">🪙 ${B.solde}</span>` : "")}
  <div class="stack">
    <div class="puces-cat">${CATS_BOUTIQUE.map(([k, l]) => `<button type="button" data-bcat="${k}" aria-pressed="${cat === k}">${l}</button>`).join("")}</div>
    ${contenu}
  </div>`;
}
after.boutique = () => {
  if (view.data || view.erreur || view.demande) return;
  const v = view; v.demande = true;
  sourceBoutique().boutique().then(d => { v.data = d; }).catch(e => { v.erreur = e.reseau ? "La boutique demande une connexion au serveur." : e.message; }).then(() => { if (view === v) render(); });
};
async function acheterArticle(code, b) {
  b.disabled = true;
  try { const r = await sourceBoutique().acheter(code); toast("Acheté !"); view.data = await sourceBoutique().boutique(); if (r.nouveaux_succes && r.nouveaux_succes.length) toast("Succès : " + r.nouveaux_succes.map(x => x.nom).join(", "), 4000); }
  catch (e) { toast(e.reseau ? "Pas de connexion : achat impossible." : e.message); }
  appliquerCosmetiques((profilCourant() || {}).equipes); render();
}
async function equiperArticle(cat, code) {
  try { await sourceBoutique().equiper(cat, code); view.data = await sourceBoutique().boutique(); appliquerCosmetiques((profilCourant() || {}).equipes); }
  catch (e) { toast(e.reseau ? "Pas de connexion : réessaie plus tard." : e.message); }
  render();
}

/* ----- un mode de jeu : choix de la matière ----- */
function vJeu() {
  const j = JEUX[view.mode] || JEUX.express;
  const mats = [...new Set([...matieres(S.quiz.filter(x => qOf(x.id).length)), ...matieres(S.notes)])].sort((a, b) => a.localeCompare(b, "fr"));
  const n = view.mode === "association" ? pairesAssoc({ matiere: view.matiere }, 99).length : candidatsJeu({ jeu: view.mode, matiere: view.matiere }).length;
  return `${header(esc(j.nom), true)}
  <div class="stack">
    <p class="muted" style="margin:0">${esc(j.desc)}</p>
    <div><label for="f-jmat">Matière</label><select id="f-jmat"><option value="">Toutes les matières</option>${mats.map(m => `<option${m === view.matiere ? " selected" : ""}>${esc(m)}</option>`).join("")}</select></div>
    <p class="muted" style="margin:0">${n ? `<b style="color:var(--ink)">${n}</b> ${view.mode === "association" ? pl(n, "paire") + " possible" + (n > 1 ? "s" : "") : pl(n, "question") + " possible" + (n > 1 ? "s" : "")} pour ce mode.` : "Rien à jouer dans ce mode ici : essaie une autre matière."}</p>
    <button class="primary block" data-act="golancerjeu" ${n ? "" : "disabled"}>Jouer</button>
  </div>`;
}
after.jeu = () => { const m = document.getElementById("f-jmat"); if (m) m.addEventListener("change", () => { view.matiere = m.value; render(); }); };

/* ----- lancement : quiz mixte, ou mode examen d'un quiz ----- */
function vSetup() {
  const c = view.cfg, isQuiz = !!c.quizId, d = isQuiz ? quizOf(c.quizId) : null;
  const dispo = pool(c).length, nb = c.nombre ? Math.min(c.nombre, dispo) : dispo;
  if (c.examen && !c.minutesTouchees) c.minutes = Math.max(1, nb);
  const seg = (key, opts) => `<div class="seg" style="grid-template-columns:repeat(${opts.length},1fr)">${opts.map(([v, l]) => `<button type="button" data-set="${key}" data-val="${v}" aria-pressed="${String(c[key]) === String(v)}">${l}</button>`).join("")}</div>`;
  const mats = [...new Set([...matieres(S.quiz.filter(x => qOf(x.id).length)), ...matieres(S.notes)])].sort((a, b) => a.localeCompare(b, "fr"));
  const hist = isQuiz ? [] : S.scores.filter(s => !s.quizId).sort((a, b) => (b.date || "").localeCompare(a.date || "")).slice(0, 6);
  return `${header(isQuiz ? "Mode examen" : "Quiz mixte", true)}
  <div class="stack">
    ${isQuiz ? `<div><div class="eyebrow">${esc(d.matiere || "Matière")}</div><b>${esc(d.titre)}</b></div>` : `
    <div><label for="f-mat">Matière</label><select id="f-mat"><option value="">Toutes les matières</option>${mats.map(m => `<option${m === c.matiere ? " selected" : ""}>${esc(m)}</option>`).join("")}</select></div>
    <div><label>Questions</label>${seg("source", [["toutes", "Toutes"], ["due", "À revoir auj."], ["erreurs", "Mes erreurs"]])}</div>
    <div><label>Nombre</label>${seg("nombre", [[10, "10"], [20, "20"], [30, "30"], [0, "Toutes"]])}</div>`}
    <div class="card stack" style="gap:10px">
      <button type="button" class="toggle" data-set="examen" aria-pressed="${!!c.examen}"><span class="box">${c.examen ? "✓" : ""}</span><span><b>Mode examen</b><br><span class="muted" style="font-weight:400;font-size:.88rem">Chrono, pas de correction avant la fin, cartes exclues de la note.</span></span></button>
      ${c.examen ? `<div><label for="f-min">Durée (minutes)</label><input type="number" id="f-min" min="1" max="300" inputmode="numeric" value="${c.minutes}"><p class="muted" style="font-size:.85rem;margin:6px 0 0">Par défaut : 1 minute par question.</p></div>` : ""}
    </div>
    <p class="muted" style="margin:0">${nb ? `<b style="color:var(--ink)">${nb}</b> question${nb > 1 ? "s" : ""}${!isQuiz && c.nombre && dispo > nb ? ` sur ${dispo} disponibles` : ""}${c.examen ? ` · ${c.minutes} min` : ""}.` : "Aucune question ne correspond."}</p>
    <button class="primary block" data-act="golaunch" ${nb ? "" : "disabled"}>${c.examen ? "Commencer l'examen" : "Lancer le quiz"}</button>
    ${hist.length ? `<div><div class="eyebrow" style="margin-bottom:6px">Derniers quiz mixtes</div><div class="stack" style="gap:6px">${hist.map(s => `<div class="row" style="flex-wrap:nowrap"><span class="grade${s.examen ? " exam" : ""}">${fmtNote(s.note)}${s.examen ? " ⏱" : ""}</span><span class="muted" style="font-size:.88rem;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(s.matiere || "Toutes matières")} · ${esc(SOURCES[s.source] || "")}${s.examen ? " · examen" : ""}</span></div>`).join("")}</div></div>` : ""}
  </div>`;
}
after.setup = () => {
  const c = view.cfg, mat = document.getElementById("f-mat"), min = document.getElementById("f-min");
  if (mat) mat.addEventListener("change", () => { c.matiere = mat.value; render(); });
  if (min) min.addEventListener("input", () => { c.minutes = Math.max(1, Math.min(300, parseInt(min.value, 10) || 1)); c.minutesTouchees = true; });
};

/* ---------- clics ---------- */
app.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || b.disabled) return;
  const a = b.dataset.act;
  if (a === "back") retour();
  else if (SEL && (a === "open" || a === "openf" || a === "openev") && b.classList.contains("elem")) basculerSel(b);
  else if (a === "selon") entrerSel();
  else if (a === "seloff") { SEL = null; render(); }
  else if (a === "seltout") { const vis = visibles(SEL.kind), tout = vis.every(x => SEL.ids.has(x.id)); vis.forEach(x => tout ? SEL.ids.delete(x.id) : SEL.ids.add(x.id)); render(); }
  else if (a === "seldel") supprimerSel();
  else if (a === "tab") go({ name: LISTE[b.dataset.tab] || "home" });
  /* calendrier et liens */
  else if (a === "calday") { calJour = calJour === b.dataset.date ? null : b.dataset.date; render(); }
  else if (a === "calmois") {
    const d = +b.dataset.d;
    if (!d) { calMois = null; calJour = null; }
    else { const [y, m] = (calMois || ymd(new Date()).slice(0, 7)).split("-").map(Number), t = new Date(y, m - 1 + d, 1); calMois = ymd(t).slice(0, 7); calJour = null; }
    render();
  }
  else if (a === "newev") go({ name: "evForm", date: b.dataset.date || "" });
  else if (a === "openev") go({ name: "ev", id: b.dataset.id, from: ["quizPage", "fiche"].includes(view.name) ? { name: view.name, id: view.id } : undefined });
  else if (a === "editev") go({ name: "evForm", id: view.id });
  else if (a === "sharecal") saveFile(`calendrier-revids-${ymd(new Date())}.revids`, calendrierFile()).catch(e => { if (!/cancel/i.test(String(e && e.message))) toast("Partage impossible."); });
  else if (a === "lier") go({ name: "lier", id: view.id });
  else if (a === "lieronglet") { view.onglet = b.dataset.k; render(); }
  else if (a === "liertoutes") { view.toutes = !view.toutes; render(); }
  else if (a === "coche") { const c = view.coches[view.onglet], id = b.dataset.id; if (c.has(id)) c.delete(id); else c.add(id); render(); }
  else if (a === "lierok") {
    const id = view.id, q = [...view.coches.quiz], f = [...view.coches.fiches];
    relier(id, "quiz", q).then(() => relier(id, "fiches", f)).then(() => { toast(`${q.length + f.length} ${pl(q.length + f.length, "élément relié", "éléments reliés")}`); go({ name: "ev", id }); });
  }
  else if (a === "unlink") retirerLien(view.id, b.dataset.kind, b.dataset.id).then(() => toast("Lien retiré"));
  else if (a === "unlinkev") retirerLien(b.dataset.ev, b.dataset.kind, b.dataset.id).then(() => toast("Lien retiré"));
  else if (a === "lierev") go({ name: "lierEv", kind: b.dataset.kind, id: b.dataset.id });
  else if (a === "lierevok") { const k = view.kind, id = view.id, e = evOf(b.dataset.ev);
    relier(b.dataset.ev, k, [id]).then(() => { toast(`Relié à « ${e ? e.titre : "DS"} »`); go({ name: k === "quiz" ? "quizPage" : "fiche", id }); }); }
  else if (a === "playev") { const e = evOf(b.dataset.id); if (e) launch({ ids: questionsDuDs(e).map(q => q.id), evId: e.id, source: "toutes", nombre: 0, matiere: e.matiere || "" }); }
  else if (a === "playquiz") startQuiz(b.dataset.id, false);
  else if (a === "editf") go({ name: "ficheForm", id: view.id });
  else if (a === "resetf") { const k = b.dataset.kind; F[k].matiere = ""; F[k].statut = ""; RECH[k] = ""; saveF(); render(); }
  else if (a === "zoom") zoomer(b.dataset.ref);
  else if (a === "voirfiche") go({ name: "fiche", id: b.dataset.id, from: view.name === "ev" ? { name: "ev", id: view.id } : undefined });
  else if (a === "train") { const f = S.fiches.find(x => x.id === view.id), l = f ? S.quiz.filter(d => lies(f, d) && qOf(d.id).length) : [];
    if (l.length === 1) startQuiz(l[0].id, false); else if (l.length) { view.showLies = true; render(); } }
  else if (a === "trainquiz") startQuiz(b.dataset.id, false);
  else if (a === "due") launch({ matiere: "", source: "due", nombre: 20 });
  else if (a === "mixte") go({ name: "setup", cfg: { ...M } });
  else if (a === "examquiz") go({ name: "setup", cfg: { quizId: view.id, source: "toutes", nombre: 0, examen: true } });
  else if (a === "golaunch") { const c = view.cfg; if (!c.quizId) { Object.assign(M, { matiere: c.matiere, source: c.source, nombre: c.nombre, examen: !!c.examen }); saveM(); } launch({ ...c }); }
  else if (view.name === "setup" && b.dataset.set) {
    const c = view.cfg, k = b.dataset.set;
    if (k === "examen") c.examen = !c.examen; else if (k === "nombre") c.nombre = +b.dataset.val; else c[k] = b.dataset.val;
    if (!c.quizId) { M[k] = c[k]; saveM(); }
    render();
  }
  else if (a === "openf") go({ name: "fiche", id: b.dataset.id });
  else if (a === "fv") { FV = b.dataset.v; try { localStorage.setItem("revids-fv", FV); } catch (e) {} render(); }
  else if (a === "opennote") go({ name: "note", id: b.dataset.id });
  else if (a === "trainnote") launch({ note: view.id, source: b.dataset.src || "toutes", nombre: 20, matiere: "" });
  else if (a === "synchro") { if (store.etat.connexionRequise) { view = { name: "login" }; render(); } else store.synchroniser(); }
  else if (a === "revise") { const f = S.fiches.find(x => x.id === view.id); if (f) { const v = !f.revisee; write(() => store.update("fiches", f.id, { revisee: v })).then(() => toast(v ? "Fiche marquée comme révisée" : "Fiche remise à revoir")); } }
  else if (a === "sharef") { const f = S.fiches.find(x => x.id === view.id); ficheFile(view.id).then(t => saveFile(`${slug(f.titre)}.revids`, t)).catch(e => { if (!/cancel/i.test(String(e && e.message))) toast("Partage impossible."); }); }
  else if (a === "delf") {
    if (!b.dataset.sure) { b.dataset.sure = "1"; b.textContent = "Appuie encore pour confirmer"; return; }
    const id = view.id, f = S.fiches.find(x => x.id === id), autres = new Set(S.fiches.filter(x => x.id !== id).flatMap(refsOf));
    for (const r of f ? refsOf(f) : []) if (!autres.has(r)) { IMG.del(r).catch(() => {}); imgCache.delete(r); }
    write(() => store.del("fiches", id)).then(() => purgerLiens([id])).then(() => { toast("Fiche supprimée"); go({ name: "fiches" }); });
  }
  else if (a === "open") go({ name: "quizPage", id: b.dataset.id });
  else if (a === "newquiz") go({ name: "quizForm" });
  else if (a === "transfer") go({ name: "transfer" });
  else if (a === "sharequiz") { const d = S.quiz.find(x => x.id === view.id); saveFile(`${slug(d.titre)}.revids`, quizFile(view.id)).catch(e => { if (!/cancel/i.test(String(e && e.message))) toast("Partage impossible."); }); }
  else if (a === "editquiz") go({ name: "quizForm", id: view.id });
  else if (a === "addq") { qDraft = null; go({ name: "qForm", quizId: view.id }); }
  else if (a === "editq") { qDraft = null; go({ name: "qForm", quizId: view.id, qid: b.dataset.id }); }
  else if (a === "import") go({ name: "import", quizId: view.id });
  else if (a === "play") startQuiz(view.id, false);
  else if (a === "replay") launch({ ...Q.cfg, minutesTouchees: false, minutes: Q.exam ? Q.exam.minutes : 0 });
  else if (a === "playerr") {
    if (view.name === "result") launch({ quizId: Q.quizId, note: Q.cfg.note, ids: Q.results.filter(r => !r.ok).map(r => r.id), source: "toutes", matiere: Q.cfg.matiere || "" });
    else startQuiz(view.id, true);
  }
  else if (a === "quit") {
    if (Q.exam && !b.dataset.sure) { b.dataset.sure = "1"; toast("Appuie encore sur × pour abandonner l'examen (aucune note)."); setTimeout(() => { delete b.dataset.sure; }, 3000); return; }
    abandonner();
    const id = Q.quizId, ev = Q.cfg.evId, note = Q.cfg.note; arreterChrono(); Q = null;
    go(id ? { name: "quizPage", id } : note ? { name: "note", id: note } : ev && evOf(ev) ? { name: "ev", id: ev } : { name: "home" });
  }
  else if (a === "toquiz" && Q.cfg.boss && evOf(Q.cfg.boss)) go({ name: "ev", id: Q.cfg.boss });
  else if (a === "toquiz") go(Q.quizId ? { name: "quizPage", id: Q.quizId } : Q.cfg.note ? { name: "note", id: Q.cfg.note } : Q.cfg.evId && evOf(Q.cfg.evId) ? { name: "ev", id: Q.cfg.evId } : { name: "home" });
  else if (view.name === "assoc" && b.dataset.assoc) choixAssoc(b.dataset.assoc, +b.dataset.i);
  else if (a === "jeu") go({ name: "jeu", mode: b.dataset.mode, matiere: M.matiere || "" });
  else if (a === "migrerok") {
    const v = view; v.enCours = true; render();
    store.migrer(v.sauvegarde, false).then(r => { v.rapport = r; v.fait = true; toast("Sauvegarde fusionnée"); })
      .catch(e => { v.erreur = e.reseau ? "Le serveur ne répond pas : la fusion demande une connexion." : e.message; })
      .then(() => { v.enCours = false; if (view === v) render(); });
  }
  else if (a === "defi") launch({ jeu: "defi" });
  else if (a === "boss") { const qs = questionsBoss(evOf(b.dataset.id)); launch({ boss: b.dataset.id, examen: true, minutes: qs.length, source: "toutes" }); }
  else if (a === "duel") launch({ duel: b.dataset.id, quizId: view.id, source: "toutes" });
  else if (a === "boutique") go({ name: "boutique" });
  else if (view.name === "boutique" && b.dataset.achat) acheterArticle(b.dataset.achat, b);
  else if (view.name === "boutique" && b.dataset.equiper !== undefined) equiperArticle(b.dataset.cat, b.dataset.equiper);
  else if (view.name === "boutique" && b.dataset.bcat) { view.cat = b.dataset.bcat; render(); }
  else if (b.dataset.essaiEffet) jouerEffet(b.dataset.essaiEffet, b);
  else if (b.dataset.essaiSon) jouerSon(b.dataset.essaiSon);
  else if (a === "golancerjeu") launch({ jeu: view.mode, matiere: view.matiere || "" });
  else if (view.name === "jeu" && b.dataset.jeumode) { view.mode = b.dataset.jeumode; render(); }
  else if (view.name === "quiz") {
    if (b.dataset.pick !== undefined && Q.phase === "ask") { Q.picked = +b.dataset.pick; answer(Q.picked); }
    else if (b.dataset.vfp !== undefined && Q.phase === "ask") { Q.picked = b.dataset.vfp === "1"; answer(Q.picked); }
    else if (b.hasAttribute("data-flip")) { Q.flipped = true; render(); }
    else if (b.dataset.self !== undefined && Q.phase === "ask") answer(b.dataset.self === "1");
    else if (b.dataset.self3 !== undefined && Q.phase === "ask") answer(b.dataset.self3);
    else if (b.hasAttribute("data-skip") && Q.exam) { Q.results.push({ id: Q.items[Q.i].q.id, ok: false, sans: true }); suivante(); }
    else if (b.hasAttribute("data-override")) {
      const r = Q.results[Q.results.length - 1]; if (r.ok) return; r.ok = true;
      // « J'avais bon » : comptée juste (le serveur la traite comme auto-évaluée : moins d'XP)
      const j = Q.journal[Q.journal.length - 1]; if (j) j.force = true;
      noterLeitner(Q.items[Q.i], true, r.avant);
      render();
    }
    else if (b.dataset.monter !== undefined && Q.phase === "ask") { const i = +b.dataset.monter, o = Q.ordre; [o[i - 1], o[i]] = [o[i], o[i - 1]]; render(); }
    else if (b.hasAttribute("data-ordreok") && Q.phase === "ask") answer(Q.ordre.slice());
    else if (b.hasAttribute("data-next")) suivante();
  }
});

start();
})();

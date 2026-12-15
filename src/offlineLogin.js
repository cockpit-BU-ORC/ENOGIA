// v869 : connexion sans internet — un appareil activé (une fois, avec réseau) rouvre la session Google qu'il garde, avec un code
// personnel ou Windows Hello / l'empreinte. Rien ici ne parle à Firebase : la session reste celle de Google, ce module décide
// seulement si l'écran de connexion la montre (« session gardée ») et vérifie le code.
//  · code de 6 à 12 chiffres, codes trop simples refusés (`weakCode`) ;
//  · empreinte lente (PBKDF2-SHA-256, environ 1 s par essai, `calibrate`) : le code n'est jamais gardé ;
//  · 5 codes faux = l'appareil est vidé (session et données, `wipeDevice` de offline.js) ;
//  · valable 7 jours après la dernière connexion Google (`lastSignInTime`) ;
//  · Windows Hello / empreinte (WebAuthn, authentificateur de l'appareil) vérifié par sa signature.
export const OFF_KEY = "enogia_offline_login";
export const SOFT_KEY = "enogia_soft_out";
export const MAX_FAILS = 5;
export const VALID_DAYS = 7;
const DAY = 86400000;

const ls = () => { try { return window.localStorage; } catch (e) { return null; } };
const readJson = k => { try { const s = ls(); const v = s && s.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } };
const writeJson = (k, v) => { try { const s = ls(); if (s) { if (v == null) s.removeItem(k); else s.setItem(k, JSON.stringify(v)); } } catch (e) { /* rien */ } };

export const readEnroll = () => readJson(OFF_KEY);
export const enrolledFor = uid => { const e = readEnroll(); return !!(e && uid && e.uid === uid); };
export const forget = () => { writeJson(OFF_KEY, null); writeJson(SOFT_KEY, null); };
// un autre compte se connecte sur l'appareil : l'activation de l'ancien disparaît avec ses données
export const forgetOther = uid => { const e = readEnroll(); if (e && uid && e.uid !== uid) forget(); };

// ---- codes refusés ----
const validDate = (d, m, y) => { if (m < 1 || m > 12 || d < 1) return false; const n = new Date(y, m, 0).getDate(); return d <= n; };
const COMMON = ["112233", "121212", "123123", "123321", "147258", "159753", "258369", "369258", "696969", "101010", "142536", "102030", "202020", "131313", "252525", "314159", "271828"];
export function weakCode(code) {
  const c = String(code || "");
  if (!/^\d+$/.test(c)) return "Le code ne contient que des chiffres";
  if (c.length < 6) return "6 chiffres au moins";
  if (c.length > 12) return "12 chiffres au plus";
  if (/^(\d)\1+$/.test(c)) return "Un même chiffre répété est trop simple";
  const steps = [...c].slice(1).map((x, i) => (Number(x) - Number(c[i]) + 10) % 10);
  if (steps.every(s => s === 1) || steps.every(s => s === 9)) return "Une suite de chiffres est trop simple";
  for (const p of [2, 3, 4]) if (c.length % p === 0 && c.slice(0, p).repeat(c.length / p) === c) return "Un motif répété est trop simple";
  if (c.length % 2 === 0 && c.slice(c.length / 2) === [...c.slice(0, c.length / 2)].reverse().join("")) return "Un code en miroir est trop simple";
  if (COMMON.includes(c)) return "Ce code est trop courant";
  const n = s => Number(s);
  if (c.length === 6) {
    const y2 = n(c.slice(4, 6));
    if (validDate(n(c.slice(0, 2)), n(c.slice(2, 4)), 2000 + y2) || validDate(n(c.slice(2, 4)), n(c.slice(0, 2)), 2000 + y2)) return "Une date est trop facile à deviner";
    if (validDate(n(c.slice(4, 6)), n(c.slice(2, 4)), 2000 + n(c.slice(0, 2)))) return "Une date est trop facile à deviner";
  }
  if (c.length === 8) {
    const y = n(c.slice(4, 8)), y0 = n(c.slice(0, 4));
    if (y >= 1900 && y <= 2099 && (validDate(n(c.slice(0, 2)), n(c.slice(2, 4)), y) || validDate(n(c.slice(2, 4)), n(c.slice(0, 2)), y))) return "Une date est trop facile à deviner";
    if (y0 >= 1900 && y0 <= 2099 && validDate(n(c.slice(6, 8)), n(c.slice(4, 6)), y0)) return "Une date est trop facile à deviner";
  }
  return "";
}

// ---- empreinte lente ----
const subtle = () => (typeof crypto !== "undefined" && crypto.subtle) || null;
export const b64 = buf => { const b = new Uint8Array(buf); let s = ""; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s); };
export const unb64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0));
export const randomB64 = (n = 16) => { const b = new Uint8Array(n); crypto.getRandomValues(b); return b64(b); };
export async function hashCode(code, salt, iter) {
  const S = subtle(); const key = await S.importKey("raw", new TextEncoder().encode(String(code)), "PBKDF2", false, ["deriveBits"]);
  return b64(await S.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: unb64(salt), iterations: iter }, key, 256));
}
// nombre d'itérations pour environ `ms` millisecondes sur cet appareil (200 000 au moins)
export async function calibrate(ms = 1000) {
  const t = Date.now(); await hashCode("000000", randomB64(), 50000); const d = Math.max(1, Date.now() - t);
  return Math.min(5000000, Math.max(200000, Math.round(50000 * ms / d)));
}
const sameStr = (a, b) => { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };

// ---- activation ----
export async function enroll(user, code, opts = {}) {
  const weak = weakCode(code); if (weak) throw new Error(weak);
  const iter = opts.iter || await calibrate(), salt = randomB64();
  const prev = readEnroll();
  const e = { v: 1, uid: user.uid, email: user.email || "", name: user.displayName || user.email || "", salt, iter, hash: await hashCode(code, salt, iter), fails: 0, at: Date.now(),
    hello: prev && prev.uid === user.uid ? prev.hello || null : null };
  writeJson(OFF_KEY, e); return e;
}
export const setHello = hello => { const e = readEnroll(); if (e) writeJson(OFF_KEY, { ...e, hello }); };

// ---- état et décisions ----
const signInMs = user => { const t = user && user.metadata && user.metadata.lastSignInTime; const ms = t ? new Date(t).getTime() : 0; return isNaN(ms) ? 0 : ms; };
export const expiresAt = user => signInMs(user) + VALID_DAYS * DAY;
export const dayKeyOf = ms => new Date(ms).toDateString();

// session gardée, écran de connexion montré : jusqu'au code, à Windows Hello ou à une nouvelle connexion Google
export const softOut = uid => writeJson(SOFT_KEY, { uid, at: Date.now() });
export const clearSoft = () => writeJson(SOFT_KEY, null);
export const softUid = () => { const s = readJson(SOFT_KEY); return s && s.uid; };
const softActive = user => { const s = readJson(SOFT_KEY); return !!(s && user && s.uid === user.uid && signInMs(user) <= s.at); };

// à l'ouverture (onAuthStateChanged) : "signout" (déconnexion du jour, V179), "soft" (session gardée, écran de connexion) ou "in"
export function authGate(user, offline, now = Date.now()) {
  if (!user) return "in";
  const today = dayKeyOf(now), signedDay = signInMs(user) ? dayKeyOf(signInMs(user)) : today;
  const e = readEnroll();
  if (e && e.uid === user.uid) {
    if (softActive(user)) return "soft";
    if (signedDay !== today && e.unlockedDay !== today) return "soft";
    return "in";
  }
  return signedDay !== today && !offline ? "signout" : "in";
}

// ce que peut proposer l'écran de connexion sans internet pour la session gardée sur l'appareil
export function offlineChoice(user, now = Date.now()) {
  const e = readEnroll();
  if (!user || !e || e.uid !== user.uid) return null;
  return { name: e.name, email: e.email, hello: !!e.hello, fails: e.fails || 0, left: MAX_FAILS - (e.fails || 0), expired: now > expiresAt(user), expires: expiresAt(user) };
}
const opened = () => { const e = readEnroll(); if (e) writeJson(OFF_KEY, { ...e, fails: 0, unlockedDay: dayKeyOf(Date.now()) }); clearSoft(); };

// "ok", "bad" (encore N essais), "wipe" (5e code faux : vider l'appareil), "expired"
export async function checkCode(user, code) {
  const e = readEnroll();
  if (!e || !user || e.uid !== user.uid) return { r: "none" };
  if (Date.now() > expiresAt(user)) return { r: "expired" };
  const fails = (e.fails || 0) + 1;
  writeJson(OFF_KEY, { ...e, fails }); // compté avant le calcul : recharger la page ne rend pas l'essai
  const h = await hashCode(code, e.salt, e.iter);
  if (sameStr(h, e.hash)) { opened(); return { r: "ok" }; }
  if (fails >= MAX_FAILS) return { r: "wipe" };
  return { r: "bad", left: MAX_FAILS - fails };
}

// ---- Windows Hello / empreinte (WebAuthn, authentificateur de l'appareil) ----
export async function helloAvailable() {
  try { return !!(window.PublicKeyCredential && window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable && await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch (e) { return false; }
}
export async function helloEnroll(user) {
  const cred = await navigator.credentials.create({ publicKey: {
    challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: "Cockpit BU ORC", id: window.location.hostname },
    user: { id: new TextEncoder().encode(String(user.uid).slice(0, 64)), name: user.email || "compte", displayName: user.displayName || user.email || "compte" },
    pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
    authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" }, timeout: 60000, attestation: "none" } });
  const r = cred && cred.response;
  if (!r || !r.getPublicKey || !r.getPublicKey()) throw new Error("Cet appareil ne donne pas la clé de Windows Hello / de l'empreinte");
  const hello = { id: b64(cred.rawId), key: b64(r.getPublicKey()), alg: r.getPublicKeyAlgorithm() };
  setHello(hello); return hello;
}
// signature ECDSA de WebAuthn (DER) → r||s de 32 octets chacun, attendu par WebCrypto
export function derToRaw(der) {
  const d = new Uint8Array(der); let i = 2; if (d[1] & 0x80) i = 2 + (d[1] & 0x7f);
  const part = () => { i++; const len = d[i++]; let v = d.slice(i, i + len); i += len; while (v.length > 32 && v[0] === 0) v = v.slice(1); const out = new Uint8Array(32); out.set(v, 32 - v.length); return out; };
  const r = part(), s = part(), raw = new Uint8Array(64); raw.set(r, 0); raw.set(s, 32); return raw;
}
export async function helloOpen(user) {
  const e = readEnroll();
  if (!e || !e.hello || !user || e.uid !== user.uid) return { r: "none" };
  if (Date.now() > expiresAt(user)) return { r: "expired" };
  const challenge = crypto.getRandomValues(new Uint8Array(32));
  let a;
  try { a = await navigator.credentials.get({ publicKey: { challenge, rpId: window.location.hostname, allowCredentials: [{ type: "public-key", id: unb64(e.hello.id) }], userVerification: "required", timeout: 60000 } }); }
  catch (err) { return { r: "cancel" }; }
  const res = a && a.response; if (!res) return { r: "cancel" };
  const S = subtle(), auth = new Uint8Array(res.authenticatorData), cdj = new Uint8Array(res.clientDataJSON);
  let cd = {}; try { cd = JSON.parse(new TextDecoder().decode(cdj)); } catch (err) { /* rien */ }
  const want = b64(challenge).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  if (cd.type !== "webauthn.get" || cd.challenge !== want || !(auth[32] & 0x04)) return { r: "bad" };
  const data = new Uint8Array(auth.length + 32); data.set(auth, 0); data.set(new Uint8Array(await S.digest("SHA-256", cdj)), auth.length);
  let ok = false;
  try {
    if (e.hello.alg === -7) { const k = await S.importKey("spki", unb64(e.hello.key), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]); ok = await S.verify({ name: "ECDSA", hash: "SHA-256" }, k, derToRaw(res.signature), data); }
    else { const k = await S.importKey("spki", unb64(e.hello.key), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]); ok = await S.verify("RSASSA-PKCS1-v1_5", k, res.signature, data); }
  } catch (err) { ok = false; }
  if (!ok) return { r: "bad" };
  opened(); return { r: "ok" };
}

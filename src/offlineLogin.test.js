import { webcrypto } from "crypto";
import { TextEncoder, TextDecoder } from "util";
import { weakCode, enroll, checkCode, authGate, offlineChoice, softOut, clearSoft, forgetOther, readEnroll, derToRaw, MAX_FAILS, OFF_KEY } from "./offlineLogin";

beforeAll(() => {
  Object.defineProperty(global, "crypto", { value: webcrypto, configurable: true });
  global.TextEncoder = global.TextEncoder || TextEncoder; global.TextDecoder = global.TextDecoder || TextDecoder;
});
beforeEach(() => localStorage.clear());

const NOW = new Date(2026, 11, 15, 10).getTime();
const user = (signIn = NOW - 3600000, uid = "u1") => ({ uid, email: "a@enogia.com", displayName: "A", metadata: { lastSignInTime: new Date(signIn).toUTCString() } });

test("codes refusés", () => {
  ["12345", "abcdef", "000000", "123456", "654321", "890123", "121212", "123123", "123321", "150390", "03151990", "19900315", "112233"].forEach(c => expect(weakCode(c)).not.toBe(""));
  ["583921", "740265", "9182736450"].forEach(c => expect(weakCode(c)).toBe(""));
});

test("code juste, codes faux, effacement au 5e", async () => {
  const u = user(Date.now() - 3600000);
  await enroll(u, "583921", { iter: 1000 });
  expect(readEnroll().hash).toBeTruthy(); expect(JSON.stringify(readEnroll())).not.toContain("583921");
  expect((await checkCode(u, "583921")).r).toBe("ok");
  for (let i = 1; i < MAX_FAILS; i++) expect(await checkCode(u, "111222")).toEqual({ r: "bad", left: MAX_FAILS - i });
  expect((await checkCode(u, "111222")).r).toBe("wipe");
});

test("un essai compte avant le calcul", async () => {
  const u = user(Date.now() - 3600000);
  await enroll(u, "583921", { iter: 1000 });
  const p = checkCode(u, "000001"); expect(readEnroll().fails).toBe(1); await p;
});

test("7 jours après la dernière connexion Google", async () => {
  const u = user(Date.now() - 8 * 86400000);
  await enroll(u, "583921", { iter: 1000 });
  expect((await checkCode(u, "583921")).r).toBe("expired");
  expect(offlineChoice(u).expired).toBe(true);
});

test("ouverture : déconnexion du jour, session gardée", async () => {
  const yesterday = user(NOW - 86400000);
  expect(authGate(yesterday, false, NOW)).toBe("signout");
  expect(authGate(yesterday, true, NOW)).toBe("in");
  expect(authGate(user(), false, NOW)).toBe("in");
  await enroll(yesterday, "583921", { iter: 1000 });
  expect(authGate(yesterday, true, NOW)).toBe("soft");
  expect(authGate(yesterday, false, NOW)).toBe("soft");
  const today = user(NOW - 3600000);
  expect(authGate(today, false, NOW)).toBe("in");
  softOut("u1"); expect(authGate(today, false, NOW)).toBe("soft");
  clearSoft(); expect(authGate(today, false, NOW)).toBe("in");
});

test("un autre compte efface l'activation", async () => {
  await enroll(user(), "583921", { iter: 1000 });
  forgetOther("u1"); expect(localStorage.getItem(OFF_KEY)).toBeTruthy();
  forgetOther("u2"); expect(localStorage.getItem(OFF_KEY)).toBeNull();
});

test("signature DER → r||s", () => {
  const r = new Uint8Array(33).fill(7); r[0] = 0; const s = new Uint8Array(31).fill(9);
  const der = Uint8Array.from([0x30, 4 + r.length + s.length, 0x02, r.length, ...r, 0x02, s.length, ...s]);
  const raw = derToRaw(der);
  expect(raw.length).toBe(64); expect(raw[0]).toBe(7); expect(raw[31]).toBe(7); expect(raw[32]).toBe(0); expect(raw[33]).toBe(9);
});

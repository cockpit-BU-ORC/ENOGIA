// v570 : nodemailer 10 — le message de la fiche du lundi et du résumé du matin se construit comme avant (sans réseau : streamTransport)
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const nodemailer = require("nodemailer");

test("v570 : mail avec courbe en ligne (cid) et PDF joint, expéditeur nommé, accents", async () => {
  const tr = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: "unix" });
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47]), pdf = Buffer.from("%PDF-1.4 test");
  const info = await tr.sendMail({ from: { name: "Cockpit BU ORC", address: "envoi@enogia.com" }, to: ["a@enogia.com", "b@enogia.com"], subject: "[Test] Cash in · S48 — échéances",
    html: '<p>Courbe <img src="cid:courbe"></p>', text: "Courbe",
    attachments: [{ filename: "courbe.png", content: png, cid: "courbe", contentType: "image/png" }, { filename: "Cash-in_S48_2026.pdf", content: pdf, contentType: "application/pdf" }] });
  const raw = info.message.toString();
  assert.deepStrictEqual(info.envelope.to, ["a@enogia.com", "b@enogia.com"]);
  assert.match(raw, /From: Cockpit BU ORC <envoi@enogia\.com>/);
  assert.match(raw, /Content-Id: <courbe>/i);
  assert.match(raw, /filename=Cash-in_S48_2026\.pdf/);
  assert.match(raw, /Subject: =\?UTF-8\?/);
});

test("v570 : transport SMTP de Gmail accepté tel quel (port 465, TLS)", () => {
  const tr = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: "u@enogia.com", pass: "x" } });
  assert.strictEqual(tr.options.host, "smtp.gmail.com");
  assert.strictEqual(tr.options.secure, true);
  tr.close();
});

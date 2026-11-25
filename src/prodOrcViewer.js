// v583 — service du Cockpit pour la page Production ORC : rendu 3D d'un fichier OBJ d'étape (viewer THREE.JS de l'app « Checklist
// Montage », index.html l. 2415-2600, 3400-3560). three.js 0.169.0, chargé à la demande avec ce fichier. La page du kit décide quoi
// afficher (fichier, couleurs, pièce suivante, flèches : src/prodorc/view3dModel.js) ; ici seulement la scène, la caméra et les gestes :
// glisser = tourner, clic droit glissé = déplacer, molette = zoom vers le pointeur, deux doigts = zoom, double clic / double toucher =
// cadrer la pièce touchée. Boutons : vue de départ, filaire, rotation auto (sur demande), face, dessus, iso.
import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { T, FZF } from "./theme";
import * as V from "./prodorc/view3dModel";

const btn = on => ({ border: "1px solid " + T.line, background: on ? T.navy900 : T.card, color: on ? T.onFill : T.ink900, borderRadius: 10, minHeight: 36, padding: "0 10px", fontFamily: T.font, fontSize: FZF.sm, fontWeight: 500, cursor: "pointer" });

export default function Viewer3D({ name, text, colorOf, hi, arrows, height = 420 }) {
  const wrap = useRef(null), cvs = useRef(null), S = useRef(null), [wire, setWire] = useState(false), [auto, setAuto] = useState(false), [err, setErr] = useState("");
  // scène, caméra, lumières, boucle de rendu, gestes
  useEffect(() => {
    const canvas = cvs.current, renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setClearColor(new THREE.Color(T.card), 1);
    const scene = new THREE.Scene(); scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const d1 = new THREE.DirectionalLight(0xffffff, 0.7); d1.position.set(5, 10, 7); scene.add(d1); const d2 = new THREE.DirectionalLight(0xffffff, 0.4); d2.position.set(-5, -3, -5); scene.add(d2);
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200000);
    const st = { renderer, scene, camera, grid: null, model: null, arrows: [], rotX: 20, rotY: 30, zoom: 10, home: 10, pan: { x: 0, y: 0, z: 0 }, auto: false, raf: 0, ptrs: new Map(), last: null, pinch: null, right: false };
    S.current = st;
    const loop = () => { st.raf = requestAnimationFrame(loop); if (st.auto) st.rotY += 0.3; const r = st.rotY * Math.PI / 180, rx = st.rotX * Math.PI / 180;
      camera.position.set(Math.sin(r) * Math.cos(rx) * st.zoom + st.pan.x, Math.sin(rx) * st.zoom + st.pan.y, Math.cos(r) * Math.cos(rx) * st.zoom + st.pan.z); camera.lookAt(st.pan.x, st.pan.y, st.pan.z);
      const near = Math.max(0.1, st.zoom / 1000); if (Math.abs(camera.near - near) > near * 0.05) { camera.near = near; camera.updateProjectionMatrix(); } renderer.render(scene, camera); };
    loop();
    const size = () => { const w = wrap.current ? wrap.current.clientWidth : 600; if (!w) return; renderer.setSize(w, height, false); camera.aspect = w / height; camera.updateProjectionMatrix(); };
    size(); const ro = new ResizeObserver(size); ro.observe(wrap.current);
    const down = e => { try { canvas.setPointerCapture(e.pointerId); } catch (er) { /* pointeur déjà relâché */ } st.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); st.right = e.button === 2; st.last = { x: e.clientX, y: e.clientY }; if (st.ptrs.size === 2) { const [a, b] = [...st.ptrs.values()]; st.pinch = Math.hypot(a.x - b.x, a.y - b.y); } };
    const move = e => { if (!st.ptrs.has(e.pointerId)) return; st.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (st.ptrs.size === 2) { const [a, b] = [...st.ptrs.values()], dd = Math.hypot(a.x - b.x, a.y - b.y); if (st.pinch) st.zoom = Math.max(0.5, Math.min(50000, st.zoom - (dd - st.pinch) * Math.max(0.15, st.zoom * 0.004))); st.pinch = dd; return; }
      const dx = e.clientX - st.last.x, dy = e.clientY - st.last.y; st.last = { x: e.clientX, y: e.clientY };
      if (st.right) { const sp = st.zoom * 0.0012, r = st.rotY * Math.PI / 180; st.pan.x += -Math.cos(r) * dx * sp; st.pan.z += Math.sin(r) * dx * sp; st.pan.y += dy * sp; }
      else { st.rotY += dx * 0.5; st.rotX = Math.max(-89, Math.min(89, st.rotX + dy * 0.5)); } };
    const up = e => { st.ptrs.delete(e.pointerId); if (st.ptrs.size < 2) st.pinch = null; if (!st.ptrs.size) st.right = false; const p = [...st.ptrs.values()][0]; if (p) st.last = p; };
    // molette : zoom vers le point sous le pointeur (le pivot glisse vers lui)
    const wheel = e => { e.preventDefault(); const rc = canvas.getBoundingClientRect(), mx = ((e.clientX - rc.left) / rc.width) * 2 - 1, my = -((e.clientY - rc.top) / rc.height) * 2 + 1;
      const delta = e.deltaY * Math.max(0.05, st.zoom * 0.0012), r = st.rotY * Math.PI / 180, rx = st.rotX * Math.PI / 180;
      const rX = Math.cos(r), rZ = -Math.sin(r), uX = -Math.sin(r) * Math.sin(rx), uY = Math.cos(rx), uZ = -Math.cos(r) * Math.sin(rx), k = st.zoom * 0.8;
      const w = { x: st.pan.x + mx * rX * k + my * uX * k, y: st.pan.y + my * uY * k, z: st.pan.z + mx * rZ * k + my * uZ * k }, t = Math.min(0.35, Math.abs(delta / st.zoom) * 1.2) * Math.sign(delta);
      st.pan.x -= (w.x - st.pan.x) * t; st.pan.y -= (w.y - st.pan.y) * t; st.pan.z -= (w.z - st.pan.z) * t; st.zoom = Math.max(0.5, Math.min(50000, st.zoom + delta)); };
    // double clic : centre et rapproche la vue sur la pièce touchée
    const dbl = e => { if (!st.model) return; const rc = canvas.getBoundingClientRect(), ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1), camera);
      const hit = ray.intersectObject(st.model, true)[0]; if (!hit) return; st.pan = { x: hit.point.x, y: hit.point.y, z: hit.point.z }; let diag = 100;
      if (hit.object.geometry) { if (!hit.object.geometry.boundingBox) hit.object.geometry.computeBoundingBox(); const bb = hit.object.geometry.boundingBox; diag = bb.max.distanceTo(bb.min); }
      st.zoom = Math.max(40, Math.min(st.zoom * 0.5, diag * 2.5)); };
    const ctx = e => e.preventDefault();
    canvas.addEventListener("pointerdown", down); canvas.addEventListener("pointermove", move); canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("wheel", wheel, { passive: false }); canvas.addEventListener("dblclick", dbl); canvas.addEventListener("contextmenu", ctx);
    return () => { cancelAnimationFrame(st.raf); ro.disconnect(); ["pointerdown", "pointermove", "pointerup", "pointercancel", "wheel", "dblclick", "contextmenu"].forEach((n, i) => canvas.removeEventListener(n, [down, move, up, up, wheel, dbl, ctx][i]));
      scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); }); renderer.dispose(); S.current = null; };
  }, [height]);
  // fichier : objets nommés → maillages, couleurs de base, cadrage
  useEffect(() => { const st = S.current; if (!st) return; setErr("");
    if (st.model) { st.scene.remove(st.model); st.model.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); st.model = null; }
    if (st.grid) { st.scene.remove(st.grid); st.grid = null; }
    const P = V.parseObj(text), k = V.fileKind(name); if (P.empty) { setErr("Fichier OBJ vide ou non pris en charge"); return; }
    if (!k.lub) { st.grid = new THREE.GridHelper(10, 20, 0xc0c0c0, 0xc0c0c0); st.scene.add(st.grid); } // pas de grille sur le cycle Lub (comme l'origine)
    const grp = new THREE.Group(), mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    P.objects.forEach(o => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(o.pos, 3));
      if (o.nm) g.setAttribute("normal", new THREE.Float32BufferAttribute(o.nm, 3)); else if (k.lub) g.setAttribute("normal", new THREE.Float32BufferAttribute(V.smoothNormalsCrease(o.pos, o.vidx, 35), 3)); else g.computeVertexNormals();
      if (o.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(o.uv, 2));
      const base = colorOf ? colorOf(o) : 0xb0b0b0, mesh = new THREE.Mesh(g, new THREE.MeshPhongMaterial({ color: base, specular: 0x303030, shininess: 25, side: THREE.DoubleSide }));
      mesh.userData = { o, base }; grp.add(mesh);
      if (!V.farPart(k, o.part)) for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], o.min[i]); mx[i] = Math.max(mx[i], o.max[i]); } });
    grp.position.set(-(mn[0] + mx[0]) / 2, -(mn[1] + mx[1]) / 2, -(mn[2] + mx[2]) / 2); st.home = Math.max(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) * V.zoomK(k);
    st.model = grp; st.scene.add(grp); st.rotX = 20; st.rotY = 30; st.zoom = st.home; st.pan = { x: 0, y: 0, z: 0 };
  }, [name, text, colorOf]);
  // pièce suivante en rouge, flèches de sens du flux
  useEffect(() => { const st = S.current; if (!st || !st.model) return;
    st.model.traverse(m => { if (!m.isMesh || !m.userData.o) return; const on = hi && hi.test(m.userData.o), M = m.material;
      M.color.setHex(on ? V.HI.color : m.userData.base); M.emissive.setHex(on ? V.HI.emissive : 0); M.specular.setHex(on ? V.HI.specular : 0x303030); M.shininess = on ? V.HI.shininess : 25; M.wireframe = wire; });
    st.arrows.forEach(a => { st.scene.remove(a); a.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }); st.arrows = [];
    const off = st.model.position;
    (arrows || []).forEach(([ox, oy, oz, dx, dy, dz, len]) => { const mat = () => new THREE.MeshPhongMaterial({ color: V.ARROW.color, emissive: V.ARROW.emissive, specular: V.ARROW.specular, shininess: V.ARROW.shininess });
      const sL = len * 0.62, hL = len * 0.38, shaft = new THREE.Mesh(new THREE.CylinderGeometry(len * 0.055, len * 0.055, sL, 16), mat()), head = new THREE.Mesh(new THREE.ConeGeometry(len * 0.13, hL, 16), mat());
      shaft.position.set(0, sL / 2, 0); head.position.set(0, sL + hL / 2, 0); const g = new THREE.Group(); g.add(shaft, head);
      g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize()); g.position.set(ox + off.x, oy + off.y, oz + off.z); st.scene.add(g); st.arrows.push(g); });
  }, [hi, arrows, wire, name, text, colorOf]);
  useEffect(() => { if (S.current) S.current.auto = auto; }, [auto]);
  const view = (x, y) => { const st = S.current; if (st) { st.rotX = x; st.rotY = y; } };
  return <div>
    <div className="e-tb" role="toolbar" aria-label="Vue 3D" style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>
      <button type="button" onClick={() => { const st = S.current; if (st) { st.rotX = 20; st.rotY = 30; st.zoom = st.home; st.pan = { x: 0, y: 0, z: 0 }; } }} style={btn(false)}>Vue de départ</button>
      <button type="button" aria-pressed={wire} onClick={() => setWire(w => !w)} style={btn(wire)}>Filaire</button>
      <button type="button" aria-pressed={auto} onClick={() => setAuto(a => !a)} style={btn(auto)}>Rotation auto</button>
      <button type="button" onClick={() => view(0, 0)} style={btn(false)}>Face</button><button type="button" onClick={() => view(89, 0)} style={btn(false)}>Dessus</button><button type="button" onClick={() => view(25, 45)} style={btn(false)}>Iso</button></div>
    <div ref={wrap} style={{ position: "relative", width: "100%", height, borderRadius: 12, overflow: "hidden", border: "1px solid " + T.line }}>
      <canvas ref={cvs} role="img" aria-label={"Modèle 3D " + name} style={{ display: "block", width: "100%", height: "100%", touchAction: "none", cursor: "grab" }} />
      {err && <div role="alert" style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: T.ink500, fontSize: FZF.sm }}>{err}</div>}</div>
    <p style={{ margin: "6px 0 0", fontSize: 12, color: T.ink500 }}>Glisser : tourner · clic droit glissé : déplacer · molette ou deux doigts : zoom · double clic : cadrer la pièce</p>
  </div>;
}

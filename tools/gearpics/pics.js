// Pictures for the "most carried" cards in the gear list (assets/gear/*.webp): the game's own packs, tents and hammocks. See make.py.
import * as THREE from 'three';
import { PICKS } from '@src/gear.js';
import { buildPack, packSize } from '@src/people/pack.js';
import { bedEditor, useRenderer } from '@src/bed.js';
import { loadTown } from '@src/build.js';

const COL = { xmid1: ['#6f8f6a', '#3f5243'], xdome1: ['#8d9a86', '#4a5a4c'], xmid2: ['#7c9a8c', '#3f5243'], copper: ['#c8742a', '#8a8f96'], eno: ['#2f5f9f', '#5f7a35'], blackbird: ['#5b6f4a', '#4d5b3c'], hennessy: ['#3a3f45', '#4b5a40'] };
window.make = async () => {
  await loadTown('high').catch((e) => console.log('town', e.message));
  const cv = document.createElement('canvas'), R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }), out = {};
  R.setSize(640, 400, false); useRenderer(R);
  for (const [id, p] of Object.entries(PICKS)) {
    if (p.style) {
      const el = document.createElement('div'); document.body.append(el); const [a, b] = COL[id];
      const S = { bed: { kind: p.as, ...p.style, col: p.as === 'tent' ? { tent: a, trim: b, bag: '#2f5f9f' } : { ham: a, tarpC: b, bag: '#8a4b2a' } } };
      bedEditor(el, S, { kinds: [p.as], yaw: p.as === 'tent' ? 0.62 : 0.42 }); const c = document.createElement('canvas'); c.width = 432; c.height = 270; c.getContext('2d').drawImage(el.querySelector('canvas'), 24, 0, 432, 270, 0, 0, 432, 270); out[id] = c.toDataURL('image/webp', 0.86); continue;
    }
    const s = new THREE.Scene(); s.background = new THREE.Color(0x0c1210); s.add(new THREE.HemisphereLight(0xdfe9f5, 0x55503c, 2.2)); const l = new THREE.DirectionalLight(0xfff2dc, 3.2); l.position.set(2, 3, -4); s.add(l);
    const spec = { kind: p.as, liters: p.size, color: p.color, bottles: 2 }, { w, h, d } = packSize(spec), g = buildPack(spec, { k: 1, w, h, d, tilt: 0, front: 0, bottom: 0 }, new THREE.Vector3()); g.position.set(0, 0, 0); g.traverse((o) => { o.receiveShadow = false; }); s.add(g);
    const eye = new THREE.PerspectiveCamera(26, 1.6, 0.05, 20); eye.position.set(1.0, h * 0.5 + 0.35, -1.75); eye.lookAt(0, h * 0.5 + 0.01, -d / 2);
    R.setRenderTarget(null); R.outputColorSpace = THREE.SRGBColorSpace; R.render(s, eye); out[id] = cv.toDataURL('image/webp', 0.86);
  }
  return out;
};
document.title = 'ready';

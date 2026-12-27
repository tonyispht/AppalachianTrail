// The faster drawing (December 2026). It runs in the preview; the live game keeps the old way until the owner says yes.
// Every part must look the same as before or better. ?old switches all of it off, ?fast=order,post switches on only those parts (for measuring).
//   order  near things first, the sky last, so what ends up hidden is never painted
//   shade  shorter sums per pixel: shadow edges are only filtered where there is an edge, lamps that are off cost nothing
//   slice  shadows are redrawn in strips, a little every frame, instead of all at once eight times a second (src/shade.js)
//   post   leaner finishing effects (post.js)
import * as THREE from 'three';
import { PREVIEW, KEYX } from './util.js';
const q = new URLSearchParams(location.search), ALL = ['order', 'shade', 'slice', 'post'], stored = (() => { try { return localStorage.getItem('at-drawing' + KEYX); } catch { return null; } })();
const on = q.has('fast') ? (q.get('fast') ? q.get('fast').split(',') : ALL) : q.has('old') || !PREVIEW || (stored !== 'new' && !q.has('new')) ? [] : ALL;       // off by default: on the owner's phone it was 17% slower (2026-12-27), see findslow.js
export const FAST = Object.fromEntries(ALL.map((k) => [k, on.includes(k)])); FAST.any = on.length > 0;
export const useDrawing = (k) => { try { localStorage.setItem('at-drawing' + KEYX, k); } catch {} };

if (FAST.shade) {
  const C = THREE.ShaderChunk, taps = (a) => a.map(([x, y]) => `texture2DCompare( shadowMap, shadowCoord.xy + vec2( ${x}, ${y} ), shadowCoord.z )`).join(' + ');
  // the same 17 looks at the shadow map as three.js, but the middle and the corners first: when those agree there is no edge here and the rest are skipped
  const head = '#if defined( SHADOWMAP_TYPE_PCF )', a = C.shadowmap_pars_fragment.indexOf(head), i = C.shadowmap_pars_fragment.indexOf('shadow = (', a), j = C.shadowmap_pars_fragment.indexOf('( 1.0 / 17.0 );', i);
  if (a > 0 && i > 0 && j > 0) C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.slice(0, i) + `shadow = ${taps([['0.0', '0.0'], ['dx0', 'dy0'], ['dx1', 'dy0'], ['dx0', 'dy1'], ['dx1', 'dy1']])};
			if ( shadow > 0.5 && shadow < 4.5 ) shadow = ( shadow + ${taps([['0.0', 'dy0'], ['dx2', 'dy2'], ['0.0', 'dy2'], ['dx3', 'dy2'], ['dx0', '0.0'], ['dx2', '0.0'], ['dx3', '0.0'], ['dx1', '0.0'], ['dx2', 'dy3'], ['0.0', 'dy3'], ['dx3', 'dy3'], ['0.0', 'dy1']])} ) * ( 1.0 / 17.0 );
			else shadow *= 0.2;` + C.shadowmap_pars_fragment.slice(j + '( 1.0 / 17.0 );'.length);
  else console.warn('shadow filter not found');
  // headlamps and camp fires that are out, or too far off to reach this spot, add nothing: skip their sums
  const L = C.lights_fragment_begin, d = L.indexOf('NUM_DIR_LIGHTS > 0'), lit = (s) => s.replace(/RE_Direct\( directLight,[^;]*;/g, (m) => `if ( directLight.color.r + directLight.color.g + directLight.color.b > 0.0 ) { ${m} }`);
  C.lights_fragment_begin = lit(L.slice(0, d)) + L.slice(d);
}

// things in front first. Trunks hide the most, then leaves close by, then farther ones; the ground after them, the pictures of trees and the hills last (they were already)
export const ORDER = { hiker: -4, trunk: (l) => -3 + l, leaf: (l) => -2.5 + l, ground: 2.5, sky: 900 };


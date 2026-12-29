// The state lines everybody stops at: a sign beside the trail, a small celebration and a selfie. Miles are the game's own (data/trail.json `states`).
// The trail wanders back and forth over some lines (North Carolina and Tennessee above all); only the crossing hikers celebrate gets a stop.
import * as THREE from 'three';
import { Kit, mats } from './build.js';

export const STATES = { GA: 'Georgia', NC: 'North Carolina', TN: 'Tennessee', VA: 'Virginia', WV: 'West Virginia', MD: 'Maryland', PA: 'Pennsylvania', NJ: 'New Jersey', NY: 'New York', CT: 'Connecticut', MA: 'Massachusetts', VT: 'Vermont', NH: 'New Hampshire', ME: 'Maine' };
// [mile, state to the south, state to the north, on a bridge?, what it is like]
const LINES = [
  [78, 'GA', 'NC', 0, 'A small wooden sign on a tree and a scrap of old pipe. One state down.'],
  [174.7, 'NC', 'TN', 0, 'From here the trail runs along the crest of the Smokies with one foot in each state.'],
  [466.8, 'TN', 'VA', 0, 'Damascus is just down the hill, and about a quarter of the whole trail lies in the next state.'],
  [1023.5, 'VA', 'WV', 0, 'Out of the longest state at last. Harpers Ferry is close.'],
  [1026.1, 'WV', 'MD', 1, 'The line is out over the Potomac, on the old railroad bridge.'],
  [1067.8, 'MD', 'PA', 0, 'The Mason-Dixon Line. The rocks are waiting on the far side.'],
  [1297.8, 'PA', 'NJ', 1, 'The line is painted on the walkway in the middle of the Delaware, with trucks going by at your elbow.'],
  [1368.1, 'NJ', 'NY', 0, 'A white line painted across bare rock, with a letter or two on each side.'],
  [1469, 'NY', 'CT', 0, 'A quiet line in quiet woods.'],
  [1513.3, 'CT', 'MA', 0, 'Down in a cool ravine, with a brook for a welcome.'],
  [1603.8, 'MA', 'VT', 0, 'A big sign here says hello from the Long Trail, which shares the path for about a hundred miles.'],
  [1754.4, 'VT', 'NH', 1, 'The line is on the bridge over the Connecticut River, and Hanover is at the other end.'],
  [1915.8, 'NH', 'ME', 0, 'Deep in the woods, hours from any road. People have cried at this one.']
];
export const STATE_LINES = LINES.map(([m, a, b, bridge, about]) => ({ kind: 'piece', id: 'line-' + a + b, m, name: `${STATES[a]} / ${STATES[b]} line`, line: { a, b, bridge: !!bridge, about } }));

function board(rows) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#6d4a2c'; g.fillRect(0, 0, 512, 300);
  for (let i = 0; i < 46; i++) { g.fillStyle = `rgba(${i % 2 ? '30,16,6' : '190,140,90'},${0.05 + (i * 7 % 5) * 0.02})`; g.fillRect(0, (i * 47) % 300, 512, 1 + i % 3); }
  g.strokeStyle = 'rgba(240,226,190,.75)'; g.lineWidth = 6; g.strokeRect(14, 14, 484, 272); g.textAlign = 'center'; g.fillStyle = '#f3e7c6';
  for (const [t, y, s] of rows) { g.font = `700 ${s}px Georgia,serif`; const w = g.measureText(t).width; if (w > 450) g.font = `700 ${Math.floor(s * 450 / w)}px Georgia,serif`; g.fillText(t, 256, y); }
  const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return x;
}
// +z faces the hiker who walks up to it
export function stateSign(line, dir) {
  const g = new THREE.Group(), K = new Kit(7), to = dir > 0 ? line.b : line.a, from = dir > 0 ? line.a : line.b; K.frame.identity();
  for (const x of [-0.5, 0.5]) K.cyl('cloth', 0x5a4330, 0.05, 0.06, 1.75, x, 0.8, -0.04, 9); K.box('cloth', 0x5a3c22, 1.3, 0.78, 0.045, 0, 1.28, 0); K.build(mats(), g);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 0.74), new THREE.MeshStandardMaterial({ map: board([['WELCOME TO', 72, 34], [STATES[to].toUpperCase(), 148, 66], ['APPALACHIAN TRAIL', 208, 32], [`leaving ${STATES[from]}`, 256, 28]]), roughness: 0.85 })); f.position.set(0, 1.28, 0.026); f.receiveShadow = true; g.add(f); return g;
}

// python3 -I shot.py looks.js out/looks : the ready-made hikers, front and back
const list = lab.HIKER_PRESETS.map((p) => ({ look: p.look, yaw: 0.4 })), out = [];
for (let i = 0; i < list.length; i += 6) for (const yaw of [0.4, 2.7]) out.push(await lab.shoot(list.slice(i, i + 6).map((x) => ({ ...x, yaw })), { view: 'body', w: 2000, h: 900, gap: 0.92, speed: yaw > 1 ? 1.3 : 0, steps: 12 }));
return out;

// Takes a screenshot of a game for the Trailhead page.
//   1. serve the game:   python3 -m http.server 8101 --bind 127.0.0.1   (in that game's folder)
//   2. node tools/trailhead/shot.cjs 8101 <name> <mile> <hour> [yaw=.5] [pitch=.25] [weather=clear] ["code to run before the picture"]
//   3. trailhead/shots/<name>.webp is written (1600x900). LOOK AT IT before you publish. Needs playwright, Chrome and python3 with Pillow. About a minute each.
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/npm-tools/node_modules/playwright'), { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const [, , port, name, mile, hour, yaw = '.5', pitch = '.25', weather = 'clear', code = ''] = process.argv;
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: 1600, height: 900 } }); pg.setDefaultTimeout(600000);
  await pg.route('**/*', (r) => (/127\.0\.0\.1/.test(r.request().url()) ? r.continue() : r.abort()));
  await pg.goto(`http://127.0.0.1:${port}/index.html?test&q=high`); await pg.waitForFunction('window.__ready===true'); await pg.evaluate('__game.start()');
  const url = await pg.evaluate(async ([m, o, code]) => {
    const G = window.__game, nap = (n) => new Promise((r) => setTimeout(r, n));
    await G.at(m, o); await G.landIn?.(); G.run(4, .1); await nap(4000); G.walk(true); G.run(1); await G.at(m, o); if (code) await (0, eval)(`(async()=>{${code}})()`);
    G.walk(true); for (let i = 0; i < 3; i++) { G.frame1(.06); await nap(60); } return document.querySelector('canvas').toDataURL('image/png');
  }, [+mile, { hour: +hour, yaw: +yaw, pitch: +pitch, weather }, code]);
  const png = `/tmp/${name}.png`, out = path.join(__dirname, '../../trailhead/shots', name + '.webp'); fs.writeFileSync(png, Buffer.from(url.split(',')[1], 'base64'));
  execFileSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2],quality=82,method=6)', png, out]); console.log(out); await b.close();
})();

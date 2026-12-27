// QR codes that open the trail games, the same file in all four. The four codes are worked out already (one hex number a row, left dot = highest bit), so there is no
// library and it works offline. Another address needs a new row: python segno, error 'm'. Keep dark dots on white with 4 dots of white round them, or phones cannot read it.
export const CODES = [
  { url: 'https://tonyispht.github.io/AppalachianTrail/', name: 'Appalachian Trail', n: 33, m: '1fd93ce7f.104a1bc41.1748b1a5d.175f6dc5d.175acf35d.1053d6941.1fd55557f.1c38b00.11780aff9.d289068e.ad629fca.1c234ce40.126fe5358.18bd12264.b551efd2.1a0b0fef0.75ba9e52.14892ca0e.7c6a52aa.1020c3522.196f7275b.169c87a26.2c0a1f96.436b8e22.1efbcfdf0.1eb4516.1fd1a8d5a.1042bf910.1751a51fb.17415a672.174296978.10468bf00.1fdf29b81' },
  { url: 'https://tonyispht.github.io/PCT/', name: 'Pacific Crest Trail', n: 29, m: '1fc5e87f.105e2041.1751505d.17576b5d.174ae75d.1048dc41.1fd5557f.168500.10566dce.7214e36.3ec09f0.1a077488.1060d141.151dcff3.1e4fe58c.17afd2a5.1d74680c.17b70ff7.1a79e3c9.168e7320.117a0ff7.12bd18.1fc1eb5c.10469110.1740abfb.1746908d.1744b6fe.1047761d.1fd2e2bc' },
  { url: 'https://tonyispht.github.io/CDT/', name: 'Continental Divide Trail', n: 29, m: '1fd0e87f.1058e341.175ec25d.17466b5d.1754ae5d.104bc441.1fd5557f.84600.13ffff97.1b94e36.ed940d4.9956ce9.3ead141.11940cff.b4c77c5.143dd2a5.5e12128.1eb31796.1dfbe3c9.19bcb02c.1cc29dfe.17bd18.1fd2a358.10588911.175fabfb.175a5781.174c7cb7.1042021d.1fda6b98' },
  { url: 'https://tonyispht.github.io/FloridaTrail/', name: 'Florida Trail', n: 29, m: '1fca887f.105f8041.1756305d.17578b5d.1747375d.10491c41.1fd5557f.174500.1054edce.b9dee36.c7d29f0.139b5488.137e3141.b09bff3.a43758c.179652a5.3e0880c.1d2dbff7.1c5133c9.10b16320.12693ff7.1e6d18.1fc13b5c.10433112.174fdbfa.1743348d.17486afe.1045861d.1fd80abc' }
];
/** draws the code of that address into a square of the given size, white edge included */
export function drawQR(g, x, y, size, url) {
  const q = CODES.find((c) => c.url === url); if (!q) return false; const d = Math.floor(size / (q.n + 8)), o = Math.round((size - d * q.n) / 2);
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect ? g.roundRect(x, y, size, size, size * 0.06) : g.rect(x, y, size, size); g.fill(); g.fillStyle = '#10160f';
  q.m.split('.').forEach((h, r) => { const b = parseInt(h, 16).toString(2).padStart(q.n, '0'); for (let c = 0; c < q.n; c++) if (b[c] === '1') g.fillRect(x + o + c * d, y + o + r * d, d, d); });
  return true;
}
function picture(q) {
  const W = 1000, H = 1240, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); drawQR(g, 50, 30, 900, q.url);
  g.textAlign = 'center'; g.fillStyle = '#1d3325'; g.font = '700 66px Georgia, serif'; g.fillText(q.name, W / 2, 1010, W - 80); g.font = '38px Georgia, serif'; g.fillText('Hike it in your browser, free. Scan to play.', W / 2, 1082, W - 80);
  g.fillStyle = '#4c6b3c'; g.font = '34px Georgia, serif'; g.fillText(q.url.replace('https://', ''), W / 2, 1150, W - 80); return c;
}
/** the big code to hold up to somebody's camera. X: { box, url, toast } */
export function openQR({ box, url, toast }) {
  let q = CODES.find((c) => c.url === url) || CODES[0];
  const draw = () => {
    const c = picture(q), v = document.createElement('canvas'); v.width = v.height = (q.n + 8) * 14; drawQR(v.getContext('2d'), 0, 0, v.width, q.url); box.innerHTML = `<h2>📱 Scan to play</h2><p>Hold this up to a friend's phone. Their camera opens the game: nothing to install, and it is free.</p><img id="qrPic" alt="QR code that opens ${q.url}" src="${v.toDataURL('image/png')}">
      <div class="bdTabs">${CODES.map((k, i) => `<button data-qri="${i}" class="${k === q ? 'on' : ''}">${k.name.replace(' Trail', '')}</button>`).join('')}</div>
      <div class="choices two"><button data-qrdo="share">📤 Send the link</button><button data-qrdo="save">⬇️ Save the QR picture</button><button data-close>Close</button></div>`;
    box.querySelectorAll('[data-qri]').forEach((b) => { b.onclick = () => { q = CODES[+b.dataset.qri]; draw(); }; });
    box.querySelector('[data-qrdo="share"]').onclick = async () => {
      if (navigator.share) { try { await navigator.share({ title: q.name, text: `Hike the ${q.name} in your browser, free`, url: q.url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(q.url); toast('Link copied', 'paste it wherever you like', 4); } catch { toast('This is the link', q.url, 8); }
    };
    box.querySelector('[data-qrdo="save"]').onclick = () => c.toBlob((b) => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = q.name + ' QR code.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Saved to your downloads', 'print it, or post it', 4); }, 'image/png');
  };
  draw();
}

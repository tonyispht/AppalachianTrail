const W = lab.Wd, res = []; const ids = Object.keys(W.ITEMS).filter((k) => /^[tpsj]-/.test(k)); await Promise.all(ids.map(W.load));
for (const k of ids) { const it = W.item(k); if (!it) continue; const had = !!it.ni, t0 = performance.now(); W.near(it); res.push([k, it.nv, had ? 'had' : Math.round(performance.now() - t0)]); }
return [{ res: res.sort((a, b) => (b[2] | 0) - (a[2] | 0)).slice(0, 25), sum: res.reduce((a, b) => a + (b[2] | 0), 0) }];

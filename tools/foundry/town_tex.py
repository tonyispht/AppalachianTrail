"""Foundry, part 5: building materials and the prop atlas for towns and shelters (Poly Haven, CC0).
usage: python3 -I town_tex.py <dir with t/ and m/> <out dir>
Materials are divided by their own average colour, so the game can tint one brick or board texture any colour."""
import sys, cv2, json, numpy as np
SRC, OUT = sys.argv[1], sys.argv[2]
rd = lambda p: cv2.imread(f'{SRC}/{p}', cv2.IMREAD_COLOR)
def out(k, c, n, sizes=(1024, 512)):
    for s in sizes:
        f = lambda im: cv2.resize(im, (s, s), interpolation=cv2.INTER_AREA)
        cv2.imwrite(f'{OUT}/{k}-{s}-c.webp', f(c), [cv2.IMWRITE_WEBP_QUALITY, 82]); cv2.imwrite(f'{OUT}/{k}-{s}-n.webp', f(n), [cv2.IMWRITE_WEBP_QUALITY, 84])
def neutral(c, level=150, sat=0.8, con=1.0):
    c = c.astype(np.float32); m = c.reshape(-1, 3).mean(0); r = c / m; g = r.mean(2, keepdims=True); r = g + (r - g) * sat; r = 1 + (r - 1) * con; return (r * level).clip(0, 255).astype(np.uint8)
def flat(c, s=90):                                            # take out big stains that would show the repeat
    f = c.astype(np.float32); b = cv2.GaussianBlur(np.tile(cv2.resize(f, (256, 256)), (3, 3, 1)), (0, 0), s / 4)[256:512, 256:512]; b = cv2.resize(b, (c.shape[1], c.shape[0])); return (f / b * b.mean((0, 1))).clip(0, 255).astype(np.uint8)
for k, src, lv, sat, con in [('tbrick', 'red_brick_03', 150, 0.7, 1.0), ('tstone', 'rustic_stone_wall', 145, 1.0, 1.05), ('tside', 'weathered_plank_siding', 170, 0.25, 0.7), ('tboard', 'weathered_planks', 150, 0.6, 1.0),
                             ('troof', 'grey_roof_01', 145, 0.5, 0.9), ('trib', 'box_profile_metal_sheet', 175, 0.4, 0.9), ('tconc', 'concrete_floor_worn_001', 170, 0.5, 1.3)]:
    out(k, neutral(flat(rd(f't/{src}-c.jpg')), lv, sat, con), rd(f't/{src}-n.jpg'))
# single boards and logs: four boards side by side, grain up the picture, so every plank in the game can be its own piece of wood
def boards(o):
    a, b = rd(f't/wood_planks_grey-{o}.jpg'), rd(f't/wood_trunk_wall-{o}.jpg'); g = cv2.cvtColor(rd('t/wood_planks_grey-c.jpg'), cv2.COLOR_BGR2GRAY).mean(0), cv2.cvtColor(rd('t/wood_trunk_wall-c.jpg'), cv2.COLOR_BGR2GRAY).mean(0); r = []
    for im, dark in ((a, g[0]), (b, g[1])):
        d = dark - cv2.GaussianBlur(dark.reshape(1, -1), (0, 0), 25).ravel(); cuts = []
        for i in np.argsort(d):
            if all(abs(i - j) > 90 for j in cuts): cuts.append(int(i))
            if len(cuts) == 6: break
        cuts.sort(); w = sorted(((cuts[i + 1] - cuts[i], cuts[i]) for i in range(5)), reverse=True)[:2]
        for ww, x in w: r.append(cv2.resize(im[:, x + 9:x + ww - 9], (256, 1024), interpolation=cv2.INTER_AREA))
    return r
c = [neutral(x, 150, 0.7, 1.0) for x in boards('c')]; out('twood', np.hstack(c), np.hstack(boards('n')))
# the creek bed: river pebbles, a little darker because they are wet
out('tpebble', (rd('t/ganges_river_pebbles-c.jpg') * 0.8).astype(np.uint8), rd('t/ganges_river_pebbles-n.jpg'))
# props
A = json.load(open(f'{OUT}/../../data/props.json')); G = A['grid']; S = 2048; q = S // G; C = np.zeros((S, S, 3), np.uint8); N = np.full((S, S, 3), (255, 128, 128), np.uint8)
for i, (m, col, nor) in enumerate(A['tex']):
    y, x = (i // G) * q, (i % G) * q; fit = lambda im: cv2.resize(im, (q, q), interpolation=cv2.INTER_AREA); C[y:y + q, x:x + q] = fit(rd(f'm/{m}/{col}'))
    if nor: N[y:y + q, x:x + q] = fit(rd(f'm/{m}/{nor}'))
out('props', C, N, (2048, 1024))

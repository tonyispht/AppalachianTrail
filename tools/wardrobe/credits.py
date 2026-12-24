# Writes who made what: assets/people/credits.json (shown in the game) and CREDITS-PEOPLE.md (for the repository).
# Usage: python3 -I tools/wardrobe/credits.py <unpacked asset packs folder> <repo folder>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import json, glob
from items import ITEMS
packs, repo = sys.argv[1:3]; info = {}
for j in sorted(glob.glob(f'{packs}/*/packs/*.json')): info.update({k: v for k, v in json.load(open(j)).items() if isinstance(v, dict)})
cat = json.load(open(f'{repo}/src/people/wardrobe.json')); rows = []
for i in ITEMS:
    e = cat.get(i['id']); d = info.get(i['src'], {})
    if not e: continue
    rows.append(dict(id=i['id'], label=e['label'], name=i.get('credit') or i['src'].replace('_', ' '), by=e.get('by') or d.get('author') or 'MakeHuman team', lic=e.get('lic') or d.get('license') or 'CC0', url=d.get('source') or 'http://www.makehumancommunity.org/'))
SKINS = ['toigo_light_skin_male_freckles', 'jartur69_middleage_slavic_male_with_genitals_and_beard', 'mindfront_skin_male_african_middleage']
for s in SKINS:
    d = info.get(s, {}); rows.append(dict(id='skin', label='Skin detail', name=s.replace('_with_genitals', '').replace('_', ' '), by=d.get('author') or s.split('_')[0], lic=d.get('license') or 'CC0', url=d.get('source') or 'http://www.makehumancommunity.org/'))
rows.append(dict(id='skin', label='Skins, eyes and body', name='MakeHuman system assets', by='MakeHuman team', lic='CC0', url='http://www.makehumancommunity.org/'))
rows.append(dict(id='shape', label='Finer shape sliders', name='nose, cheek, hand and ear shapes', by='Elvaerwyn, jujube and Mindfront', lic='CC0', url='https://static.makehumancommunity.org/assets/assetpacks.html'))
json.dump(rows, open(f'{repo}/assets/people/credits.json', 'w'), ensure_ascii=False, separators=(',', ':'))
by = {}
for r in rows: by.setdefault((r['lic'], r['by']), []).append(r)
out = ['# Hair, clothes, skins and accessories: credits', '', 'These pieces were made by members of the [MakeHuman community](http://www.makehumancommunity.org/) and shared under free licences. They come from the',
       '[MakeHuman asset packs](https://static.makehumancommunity.org/assets/assetpacks.html). For this game they were refitted to its own body, thinned, recoloured and given', 'smaller textures; some were trimmed. They keep their own licences: **CC0** (public domain) or **CC-BY** (free to use with credit, which is given here;', 'see https://creativecommons.org/licenses/by/4.0/).', '']
for lic in ('CC-BY', 'CC0', 'Made for this game'):
    out += [f'## {lic}', '']
    for (l, a), rs in sorted(by.items(), key=lambda kv: (-len(kv[1]), kv[0][1].lower())):
        if l == lic: out += [f'- **{a}**: ' + ', '.join(f"[{r['name']}]({r['url']}) ({r['label']})" for r in rs)]
    out += ['']
open(f'{repo}/CREDITS-PEOPLE.md', 'w').write('\n'.join(out)); print(len(rows), 'credits', len(by), 'makers', os.path.getsize(f'{repo}/assets/people/credits.json') // 1024, 'KB')

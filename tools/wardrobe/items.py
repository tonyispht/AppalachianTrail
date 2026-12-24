# What the game takes from the packs, and what it does with each piece.
#   id      file name; the part after the dash is the key used in a hiker's look
#   src     asset folder in the packs
#   parts   keep only these connected pieces (0 = the biggest; list them with parts.py)
#   zone    colour zones: 0 main colour (default), 1 second colour, 2 as made, 3 glass
#   tris    thin to about this many triangles
#   discs   buttons to remake as flat rounds
#   close   a collar above this height that stands off is laid against the cloth behind it
#   look    'photo' keep the original colours as an option; 'cloth' light and dark only; 'plain' ignore the original picture (logos, near-black)
#   o       extra facts the game needs (see wear.js: like, tuck, tall, open ...)
def hair(id, src, label, **k): return dict(id='h-' + id, slot='hair', src=src, label=label, **k)
def beard(id, src, label, **k): return dict(id='b-' + id, slot='beard', src=src, label=label, size=512, **k)
def top(id, src, label, **k): return dict(id='t-' + id, slot='top', src=src, label=label, **k)
def bottom(id, src, label, **k): return dict(id='p-' + id, slot='bottom', src=src, label=label, **k)
def shoes(id, src, label, **k): return dict(id='s-' + id, slot='shoes', src=src, label=label, **k)
def hat(id, src, label, **k): return dict(id='c-' + id, slot='hat', src=src, label=label, **k)
def specs(id, src, label, **k): return dict(id='g-' + id, slot='glasses', src=src, label=label, lens='alpha', **k)
def extra(id, slot, src, label, **k): return dict(id='j-' + id, slot=slot, src=src, label=label, **k)

ITEMS = [
    # ---- hair: short
    hair('crop', 'short01', 'Short crop'), hair('swept', 'short02', 'Swept forward'), hair('sidefringe', 'short03', 'Side fringe', size=512), hair('combed', 'short04', 'Combed back'),
    hair('quiff', 'culturalibre_hair_02', 'Quiff'), hair('messy', 'cortu_short_messy_hair', 'Bed head', size=512), hair('spikes', 'elvs_maxwell_hair', 'Short spikes', size=512),
    hair('ridges', 'elvs_grump_hair', 'Swept-back waves', tris=9000), hair('shortafro', 'afro01', 'Short afro'), hair('puffs', 'elvs_micky_afro', 'Afro puffs', size=512),
    hair('cornrows', 'elvs_braided_rows', 'Cornrows and beads', tris=11000, size=512),
    # ---- hair: medium
    hair('bluntbob', 'toigo_blunt_bob', 'Sleek bob'), hair('bangsbob', 'toigo_blunt_bob_with_bangs', 'Bob with bangs'), hair('anglebob', 'toigo_inverted_bob', 'Angled bob'),
    hair('sidebob', 'bob01', 'Side-swept bob', size=512), hair('chopbob', 'elvs_inverted_curly_bob', 'Choppy bob'), hair('wavybob', 'elvs_wavy_bob', 'Wavy bob', size=512),
    hair('lob', 'elvs_short_daisy_hair', 'Collarbone cut'), hair('curlylob', 'elvs_that_80s_babe_hair', 'Loose curls'), hair('grunge', 'cortu_shaggy_green_hair', 'Grown-out shag', size=512),
    # ---- hair: long
    hair('straight', 'long01', 'Long and straight', size=512), hair('sideparted', 'culturalibre_hair_01', 'Long, side part'), hair('layers', 'elvs_daisy_hair', 'Long layers'),
    hair('flowing', 'elvs_ashley_may_hair', 'Layered curls', tris=7000), hair('wispy', 'elvs_hazel_hair', 'Long and wispy'), hair('longbangs', 'sonntag78_junglebook_hair', 'Long with bangs', tris=6500),
    hair('longcurls', 'punkduck_alpha7_curly', 'Long tight curls', tris=9000), hair('bigcurls', 'punkduck_alpha7_curly2', 'Big loose curls'), hair('frontlocks', 'punkduck_alpha7_long', 'Long front locks'),
    hair('rocker', 'punkduck_alpha7_long2', 'Rocker shag'), hair('wild', 'o4saken_long01', 'Wild and long', tris=9000),
    # ---- hair: tied back
    hair('tail', 'ponytail01', 'Ponytail'), hair('halfup', 'elvs_lady_hippy_hair', 'Half up'), hair('sidetail', 'elvs_keylth_hair', 'Swept ponytail'), hair('lowbun', 'rehmanpolanski_hair_bun_brown', 'Bun'),
    hair('sidebraid', 'braid01', 'Side braid', size=512), hair('twobraids', 'elvs_double_mh_braid', 'Two braids', tris=8000), hair('loosebraid', 'elvs_unkempt_french_braid', 'Loose French braid', tris=7500),
    hair('braidbun', 'elvs_reverse_french_braid_bun', 'Braided bun', tris=7000), hair('longbraid', 'elvs_lara_hair', 'Trail braid', tris=11000),
    # ---- beards
    beard('trimmed', 'grinsegold_beard_sigmund_wip', 'Trimmed beard'), beard('viking', 'rehmanpolanski_beard_viking', 'Viking beard'), beard('scruffy', 'elvs_scruffy_beard1', 'Scruffy beard'),
    beard('chin', 'grinsegold_full_beard', 'Chin curtain'), beard('walrus', 'rehmanpolanski_moustache_viking', 'Walrus moustache'),
    beard('chevron', 'grinsegold_moustache', 'Moustache'), beard('dali', 'culturalibre_dal_moustache', 'Waxed moustache'),
    # ---- tops
    top('tee', 'male_casualsuit06', 'T-shirt', parts=[0], look='plain', o=dict(like='tee')),
    top('long', 'male_casualsuit02', 'Long-sleeve tee', parts=[0], look='plain', o=dict(like='longsleeve')),
    top('camp', 'male_casualsuit03', 'Camp shirt', parts=[0], look='photo', o=dict(like='buttonup')),
    top('work', 'elvs_male_shirt_untucked_bd1', 'Work shirt', parts=[0, *range(3, 19)], discs=range(3, 19), zone={1: range(3, 19)}, look='cloth', o=dict(like='buttonup')),
    top('polo', 'namuhekam_male_polo_shirt', 'Trail polo', parts=[0, 1, 2], look='cloth', o=dict(like='tee')),
    top('field', 'male_casualsuit05', 'Field jacket', parts=[0, 2, 3], look='photo', zone={1: [2]}, o=dict(like='shell', thick=1, fold=0.1)),
    top('rain', 'elvs_emt_uniform_jacket_male', 'Rain jacket', parts=[0], close=0.5, tris=8000, look='plain', o=dict(like='shell', thick=1, fold=0.1)),
    top('hoodie', 'elvs_hooded_sweat_jacket1', 'Hoodie', tris=11000, look='plain', zone={2: [1]}, o=dict(like='hoody', thick=1)),
    top('sweat', 'janexx_old_female_sweater', 'Sweatshirt', look='plain', o=dict(like='fleece')),
    top('cable', 'mindfront_knitted_sweater_02', 'Cable-knit sweater', look='cloth', o=dict(like='fleece')),
    top('rib', 'mindfront_knitted_sweater_01', 'Ribbed wool sweater', look='cloth', o=dict(like='fleece')),
    top('fisher', 'toigo_fisherman_sweater', 'Fisherman sweater', look='cloth', o=dict(like='fleece')),
    top('norse', 'mindfront_lusekofta', 'Norwegian cardigan', look='photo', zone={2: [1, 2, 3, 4, 5, 6]}, o=dict(like='fleece')),
    top('tank', 'mindfront_tank_top_01', 'Tank top', look='cloth', o=dict(like='tank')),
    top('gym', 'elvs_male_tankshirt1', 'Cut-off tee', tris=3600, look='cloth', o=dict(like='tank')),
    top('singlet', 'elvs_lara_tank1', 'Scoop tank', look='cloth', o=dict(like='tank')),
    top('boho', 'elvs_male_boho_top1', 'Embroidered tunic', parts=[0], look='photo', o=dict(like='longsleeve')),
    top('blouse', 'punkduck_lace_up_blouse', 'Lace-up blouse', look='cloth', zone={2: [1]}, o=dict(like='longsleeve')),
    top('ruffle', 'elvs_ruffle_sleeve_peasant_blouse_1', 'Ruffle-sleeve top', look='photo', o=dict(like='tee')),
    top('paisley', 'toigo_camisole_top', 'Paisley sleeveless', tris=5000, look='photo', o=dict(like='tank')),
    top('tunic', 'drednicolson_asymmetric_tunic_and_sash', 'Floral tunic', look='photo', o=dict(like='tank')),
    # ---- trousers, shorts
    bottom('trek', 'mindfront_male_trousers_2', 'Trekking pants', tris=6000, look='plain', o=dict(like='pants')),
    bottom('utility', 'elvs_emt_uniform_pants_male', 'Cargo pants', look='plain', o=dict(like='pants')),
    bottom('rugged', 'mindfront_male_trousers_1', 'Rugged pants', look='cloth', o=dict(like='pants')),
    bottom('jeans', 'punkduck_male_classic_jeans', 'Jeans', look='cloth', zone={2: [2, 10, 11, 12, 13, 14, 15, 16]}, o=dict(like='pants')),
    bottom('faded', 'male_casualsuit06', 'Faded jeans', parts=[1], look='photo', o=dict(like='pants')),
    bottom('skinny', 'punkduck_female_tight_jeans', 'Slim jeans', look='photo', zone={2: [2]}, o=dict(like='leggings')),
    bottom('wool', 'toigo_wool_pants', 'Wool pants', look='cloth', o=dict(like='pants')),
    bottom('harem', 'toigo_harem_pants', 'Harem pants', tris=6000, look='photo', o=dict(like='pants')),
    bottom('tights', 'elvs_disco_pants_skinny', 'Trail tights', tris=4200, look='plain', o=dict(like='leggings')),
    bottom('trail', 'mindfront_male_swimming_trunks_01', 'Trail shorts', look='cloth', o=dict(like='shorts')),
    bottom('run', 'mindfront_male_swimming_trunks_02', 'Running shorts', look='photo', zone={2: [1, 2]}, o=dict(like='runshorts')),
    bottom('board', 'elvs_male_swim_shorts1', 'Board shorts', look='photo', o=dict(like='baggy')),
    bottom('walk', 'elvs_male_trouser_short_2', 'Belted shorts', parts=[0, 1, 2, 3, 4], look='cloth', zone={2: [1, 2, 3, 4]}, o=dict(like='baggy')),
    bottom('denim', 'punkduck_female_short_jeans', 'Denim shorts', look='photo', zone={2: [2]}, o=dict(like='shorts')),
    bottom('overalls', 'male_worksuit01', 'Overalls', parts=[0, 5], look='photo', o=dict(like='pants', bib=1)),
    # ---- shoes
    shoes('road', 'punkduck_running_shoes_01', 'Road runners', look='photo', o=dict(like='runners')),
    shoes('white', 'punkduck_tennis_shoes', 'Canvas sneakers', look='photo', o=dict(like='runners', high=1)),
    shoes('mesh', 'punkduck_comfortable_sneakers', 'Mesh slip-ons', look='photo', o=dict(like='runners', bare=1)),
    shoes('sandal', 'elvs_male_flip_flop_sandals1', 'Camp sandals', tris=6000, look='photo', o=dict(like='runners', bare=1)),
    shoes('moc', 'punkduck_medieval_boots', 'Moccasin boots', look='photo', o=dict(like='boots', tall=1)),
    shoes('biker', 'mindfront_shoes_biker_boots_male', 'Tall leather boots', tris=6500, look='photo', o=dict(like='boots', tall=1)),
    shoes('winter', 'punkduck_winter_boots', 'Winter boots', look='photo', o=dict(like='boots', tall=1)),
    # ---- hats
    hat('ball', 'toigo_maga_hat', 'Ball cap', credit='toigo baseball cap', tris=3600, look='plain', o=dict(like='cap')),
    hat('patrol', 'mindfront_patrol_cap', 'Patrol cap', look='photo', o=dict(like='cap')),
    hat('visor', 'punkduck_sun_visor_sports_visor', 'Sun visor', look='cloth', o=dict(like='headband', open=1)),
    hat('watch', 'mindfront_knitted_hat_01', 'Knit watch cap', look='cloth', o=dict(like='beanie')),
    hat('slouch', 'elvs_slouchy_beanie1', 'Slouchy beanie', look='photo', o=dict(like='beanie')),
    hat('sherpa', 'mindfront_sherpa_hat', 'Earflap hat', look='photo', o=dict(like='beanie')),
    hat('ranger', 'mindfront_fishing_hat_01', 'Wide-brim hat', look='photo', zone={1: [1]}, o=dict(like='bucket')),
    hat('cloche', 'aethelraed_unraed_cloche_hat', 'Soft bucket hat', look='photo', zone={1: [1]}, o=dict(like='bucket')),
    hat('trilby', 'elvs_male_trilby_hat', 'Explorer hat', tris=4500, look='photo', zone={1: [4]}, o=dict(like='bucket')),
    hat('fedora', 'fedora01', 'Fedora', look='photo', o=dict(like='bucket')),
    hat('flat', 'elvs_male_flat_cap1', 'Flat cap', look='photo', o=dict(like='cap')),
    hat('bowler', 'culturalibre_cl_bowler_hat', 'Bowler', look='cloth', zone={1: [1]}, o=dict(like='bucket')),
    hat('tophat', 'elvs_tophat1', 'Top hat', look='photo', zone={1: [1], 2: [2]}, o=dict(like='bucket')),
    hat('santa', 'elvs_santa_hat', 'Santa hat', look='photo', o=dict(like='beanie')),
    hat('wizard', 'maciekg_wizard_hat', 'Wizard hat', look='photo', o=dict(like='bucket')),
    # ---- glasses
    specs('thick', 'spamrakuen_tbm_glasses_frames_01', 'Thick frames'), specs('wire', 'kwnet_at_optical_glasses', 'Wire frames', tris=3200), specs('slim', 'spamrakuen_sagerfrogs_glasses_02', 'Slim frames'),
    specs('browline', 'spamrakuen_sagerfrogs_glasses_03', 'Browline'), specs('hex', 'spamrakuen_sagerfrogs_glasses_01', 'Angular frames'),
    specs('classic', 'punkduck_glasses_modern_form', 'Classic sunglasses', tris=3000), specs('aviator', 'elvs_ladies_sunglass1', 'Aviators', tris=5000), specs('roundgold', 'toigo_round_glasses_leopard', 'Round gold', tris=3200),
    specs('sporty', 'punkduck_sport-sunglasses', 'Sport shield'),
    # ---- from the owner's Born To Live character game (made by borntolive.py and cowgirl.py, in a pack folder of their own)
    shoes('cowgirl', 'born_cowgirl_boots', 'Cowgirl boots', tris=6000, by='Born To Live', lic='Made for this game', o=dict(like='boots', tall=1)),
    extra('hipband', 'hip', 'born_hip_bandana', 'Hip bandana', tris=2200, by='Born To Live', lic='Made for this game', look='cloth', size=512, o=dict(print=1)),
    # ---- jewellery and other extras
    extra('pearls', 'ears', 'toigo_pearl_earrings', 'Pearls', tris=700, look='flat'), extra('ring', 'ears', 'ews_hoop_earrings', 'Big hoops', look='flat'), extra('twist', 'ears', 'elvs_twisty_hoops1', 'Twisted hoops', look='flat'),
    extra('septum', 'pierce', 'ews_septum_ring', 'Septum ring', look='flat'), extra('bar', 'pierce', 'ews_industrial_piercing_left_ear_', 'Ear bar', look='flat'),
    extra('beads', 'neck', 'punkduck_twisted_pearl_necklace', 'Trail beads', tris=6000, look='photo', size=512), extra('ankh', 'neck', 'jaldmic_ankh_collar', 'Pendant on a cord', look='flat'),
    extra('leather', 'wrist', 'culturalibre_leather_bracelet', 'Braided leather', tris=3000, look='photo', size=256), extra('spiral', 'wrist', 'culturalibre_cl_spiral_bracelets', 'Bronze spiral', tris=2400, look='flat'), extra('bangles', 'wrist', 'elvs_multi_bangle_bracelet1', 'Bangles', tris=5000, look='photo', size=256),
    extra('mask', 'mask', 'culturalibre_bandana_mask', 'Bandana over the face', look='photo', size=512),
]
BROWS = ['Natural', 'Angled', 'Tapered', 'Defined', 'Soft arch', 'Thin arch', 'Slim', 'Full', 'Bushy', 'Feathered', 'Soft', 'Straight']
for i, n in enumerate(BROWS, 1): ITEMS.append(dict(id=f'e-{i}', slot='brows', src=f'eyebrow{i:03d}', label=n))
for i, n in enumerate(['Natural lashes', 'Fine lashes', 'Full lashes', 'Long lashes'], 1): ITEMS.append(dict(id=f'l-{i}', slot='lashes', src=f'eyelashes{i:02d}', label=n))

for n, l in ((1, 'Thin arch'), (3, 'Natural'), (5, 'Straight'), (6, 'Bold'), (10, 'Angled')): ITEMS.append(dict(id=f'e-s{n}', slot='fbrows', src=f'mindfront_eyebrows_{n:02d}', label=l + ' (strands)', look='flat'))

# ---- everything else from Born To Live. Pieces of the packs that only that game used, kept as they were made
P = dict(look='photo', size=1024); FIRST = len(ITEMS)
ITEMS += [
    hair('waves', 'elvs_adrienne_hair', 'Long waves', tris=9000), hair('layeredbob', 'bob02', 'Layered bob', size=512),
    beard('scruff', 'wdg_scruffy_beard', 'Short scruff'), beard('goatee', 'culturalibre_faun_beard', 'Goatee'),
    top('basic', 'toigo_basic_tucked_t-shirt', 'Fitted tee', **P, o=dict(like='tee')), top('keyhole', 'toigo_keyhole_tank_top', 'Keyhole tank', **P, o=dict(like='tank')),
    top('bodice', 'toigo_bodice-style_top', 'Bodice', **P, o=dict(like='tank')), top('mail', 'rehmanpolanski_viking_tunic', 'Mail tunic', tris=9000, **P, o=dict(like='tee', thick=1)),
    bottom('cargos', 'cortu_cargo_pants', 'Loose cargos', tris=9000, **P, o=dict(like='pants')), bottom('jeanshort', 'cortu_jeans_shorts', 'Jean shorts', tris=7000, **P, o=dict(like='shorts')), bottom('breeches', 'rehmanpolanski_viking_pants', 'Leather breeches', tris=7000, **P, o=dict(like='pants')),
    shoes('oxford', 'shoes01', 'Leather shoes', **P, o=dict(like='runners')), shoes('loafer', 'shoes03', 'Loafers', **P, o=dict(like='runners', bare=1)), shoes('sneaker', 'shoes05', 'Sneakers', **P, o=dict(like='runners')), shoes('trainer', 'shoes06', 'Trainers', **P, o=dict(like='runners')),
    shoes('ankle', 'toigo_ankle_boots_male', 'Ankle boots', tris=7000, **P, o=dict(like='boots')), shoes('viking', 'rehmanpolanski_viking_boots', 'Viking boots', tris=7000, **P, o=dict(like='boots', tall=1)), shoes('heroine', 'culturalibre_heroine_boots_4', 'Tall boots', tris=7000, look='cloth', size=512, o=dict(like='boots', tall=1)),
    shoes('hero', 'culturalibre_hero_boots_1', 'Cuffed boots', tris=7000, look='cloth', size=512, o=dict(like='boots', tall=1)), shoes('ballet', 'toigo_ballet_flats', 'Ballet flats', **P, o=dict(like='runners', bare=1)), shoes('platform', 'scailman_gogo_platform_boots', 'Platform boots', tris=7000, **P, o=dict(like='boots', tall=1)),
    hat('newsboy', 'jujube_newsboy_cap', 'Newsboy cap', tris=6000, **P, o=dict(like='cap')), hat('xmas', 'joepal_xmas_cap', 'Christmas hat', tris=5000, **P, o=dict(like='beanie')),
    hat('helm', 'javherre_casco_caballero_templario_templar_knight_helmet', 'Knight helm', tris=9000, **P, o=dict(like='beanie', cover=2, metal=1)), hat('hood', 'donitz_monk_robe_hood', 'Hood', tris=7000, **P, o=dict(like='beanie', cover=1)),
    specs('library', 'frankyaye_glasses_library_male', 'Library glasses', tris=5000),
    dict(id='x-teeth', slot='teeth', src='teeth_base', label='Teeth', size=512, look='photo'), dict(id='x-tongue', slot='tongue', src='cut_tongue', label='Tongue', look='flat', by='MakeHuman team', lic='CC0'),
]
for i, n in enumerate(('short', 'medium', 'long'), 1): ITEMS.append(dict(id=f'n-{n}', slot='nails', src=f'mindfront_nails_{i:02d}_{n}', label=n.capitalize(), look='flat'))
for i, n in ((1, 'Fine strands'), (5, 'Dramatic')): ITEMS.append(dict(id=f'l-s{i}', slot='lashes', src=f'mindfront_eyelashes_{i:02d}', label=n, look='flat', o=dict(strand=1)))
def worn(id, a, b, label, cat, **k):
    if a: ITEMS.append(top(id, a, label, look='photo', size=512, lining=0, **k, o=dict(like='crop', cat=cat, under=1, tight=1)))
    if b: ITEMS.append(bottom(id, b, label, look='photo', size=512, lining=0, **k, o=dict(like='shorts', cat=cat, under=1, tight=1)))
worn('sporty', 'punkduck_sport_bra', 'punkduck_sport_briefs', 'Sports set', 'Underwear'); worn('lace', 'punkduck_french_lingerie_bra', 'punkduck_french_lingerie_mini_briefs', 'Lace set', 'Underwear', tris=9000)
worn('brazil', 'punkduck_brazilian_bikini_bra', 'punkduck_brazilian_bikini_slip', 'Brazilian bikini', 'Swim'); worn('bandeau', 'punkduck_bandeau_bikini_bra', 'punkduck_bandeau_bikini_slip', 'Bandeau bikini', 'Swim')
worn('frill', 'punkduck_frill_bikini_top', 'punkduck_frill_bikini_bottom', 'Frill bikini', 'Swim', tris=9000); worn('polka', 'wolgade_female_top_01', 'wolgade_female_panties_01', 'Polka two-piece', 'Swim')
def whole(id, src, label, tris=14000, **k): o = dict(like='shell', cat='Outfits', whole=1, thick=1, **k); ITEMS.append(top(id, src, label, look='photo', size=1024, tris=tris, lining=0, o=o))
whole('shirtjeans', 'male_casualsuit01', 'Shirt and jeans'); whole('jacketjeans', 'male_casualsuit05', 'Jacket and jeans'); whole('dungarees', 'male_worksuit01', 'Dungarees'); whole('teejeans', 'female_casualsuit01', 'Tee and jeans'); whole('active', 'female_sportsuit01', 'Activewear'); whole('blouseskirt', 'female_elegantsuit01', 'Blouse and skirt', skirt=1)
whole('suit', 'toigo_male_suit_3', 'Suit and tie'); whole('dinner', 'toigo_suit_with_dinner_jacket', 'Dinner jacket'); whole('ladysuit', 'toigo_female_suit_2', 'Tailored suit'); whole('shift', 'toigo_shift_dress', 'Shift dress', skirt=1); whole('fulldress', 'toigo_camisole_dress_with_full_skirt', 'Full-skirt dress', skirt=1)
whole('gown', 'toigo_halter_dress_midi', 'Halter gown', skirt=1); whole('kimono', 'mindfront_kimono', 'Kimono', skirt=1); whole('robe', 'donitz_monk_robe', 'Monk robe', skirt=1); whole('cyborg', 'joachip_cyborg_suit', 'Cyborg suit', cover=1, orm=1); whole('skinsuit', 'matcreator_mc-skinsuit_2022', 'Skinsuit', orm=1); whole('armor', 'matcreator_mc-scifi-armor_jupiter7', 'Sci-fi armor', metal=1)
# ---- and the clothes it cuts from the body itself (cutset.py): drawn by a shader, so there is no picture. `cut` holds the pattern's own settings
for i in ITEMS[FIRST:]:                                               # drawn with that game's cloth too (borncloth.js)
    if i['slot'] in ('top', 'bottom', 'shoes', 'hat'): i.setdefault('o', {})['fine'] = 1
import json, os
for id, slot, label, cat, cut in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cuts.json'))):
    a = slot == 'top'; full = cut.get('full'); tight = cat or label in ('Leggings', 'Capri leggings', 'Bike shorts', 'Crop top', 'Ribbed tank', 'Tube top', 'Compression top', 'Turtleneck', 'Off-shoulder top')
    like = ('crop' if cat and not full else 'tank' if 'ank' in label or full else 'longsleeve' if cut.get('cuff') else 'tee') if a else 'leggings' if label in ('Leggings', 'Capri leggings') else 'shorts' if 'horts' in label or cat else 'pants'
    if id == 'rider': like = 'shell'
    o = dict(like=like, born=cut, tone=cut['col']); o.update({k: 1 for k, v in dict(under=cat, tight=tight, whole=full, thick=id == 'rider').items() if v}); o.update(dict(cat=cat) if cat else {}); o.update(dict(tex={'g': 'born-bike-c.webp'}) if cut.get('gfx') else {})
    ITEMS.append(dict(id=('t-' if a else 'p-') + id, slot=slot, src='cut_' + ''.join(c for c in label.lower() if c.isalnum()), label=label, tris=12000 if id in ('rider', 'wetsuit') else 9500 if a else 7000, err=0.008, look='flat', by='Born To Live', lic='Made for this game', lining=0, o=o))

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
    top('bike', 'born_bike_tee', 'Dirt bike tee', tris=9000, size=2048, by='Born To Live', lic='Made for this game', lining=0, o=dict(like='tee', print=1, fold=0.3)),
    top('rider', 'born_riding_jacket', 'Riding jacket', tris=12000, size=2048, by='Born To Live', lic='Made for this game', lining=0, o=dict(like='shell', thick=1, fold=0.1)),
    bottom('frayed', 'born_cutoffs', 'Frayed cutoffs', tris=8000, size=2048, by='Born To Live', lic='Made for this game', lining=0, o=dict(like='shorts')),
    shoes('cowgirl', 'born_cowgirl_boots', 'Cowgirl boots', tris=6000, by='Born To Live', lic='Made for this game', o=dict(like='boots', tall=1)),
    extra('hipband', 'hip', 'born_hip_bandana', 'Hip bandana', tris=2200, by='Born To Live', lic='Made for this game', look='cloth', size=512),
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

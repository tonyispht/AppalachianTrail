// Section-by-section ecology of the real trail, keyed by published mile (game miles from Springer).
// Each entry holds from its start mile to the next entry. Optional fields:
//   trees / shrubs / cover : replacement species lists [[name, weight], ...] used in forest biomes
//   moss  : added to the moss level of the ground (+/-), rock : added to the rock factor (boulders, ledges)
//   bloom : [r,g,b] tint for flowering herbs (wildflowers, azalea, laurel and rhododendron seasons)
//   note  : what it is based on (kept for the next person to edit)
const HEM = [['hemlock', 0.34], ['oak', 0.14], ['maple', 0.12], ['beech', 0.12], ['sapling', 0.14]];
export const SECTIONS = [
  { m: 0, trees: [['oak', 0.34], ['maple', 0.2], ['hemlock', 0.1], ['beech', 0.12], ['sapling', 0.18]], moss: 0.12, note: 'Georgia: oak-hickory-poplar slopes, laurel and rhododendron' },
  { m: 8, trees: HEM, moss: 0.3, cover: [['fern', 0.4], ['galax', 0.16], ['herb', 0.2], ['grass', 0.1]], note: 'Georgia hemlock and rhododendron coves (Long Creek Falls): ferns and moss' },
  { m: 24, trees: [['oak', 0.4], ['pole', 0.1], ['sapling', 0.26], ['maple', 0.12]], rock: 0.35, moss: -0.05, note: 'Blood Mountain: stunted oaks, boulder fields, quartzite' },
  { m: 33, trees: HEM, moss: 0.28, rock: 0.05, note: 'Georgia Blue Ridge: hemlock coves and laurel' },
  { m: 52, trees: [['oak', 0.36], ['pole', 0.14], ['sapling', 0.24], ['maple', 0.1]], rock: 0.22, moss: 0.05, note: 'Tray and Kelly Knob ridges: open rocky oak woods' },
  { m: 66, trees: [['oak', 0.3], ['pitchpine', 0.1], ['sapling', 0.24], ['maple', 0.16]], moss: 0.1, rock: 0.08, note: 'Southern Nantahala oak and laurel' },
  { m: 100, trees: HEM, moss: 0.3, bloom: [1.25, 0.7, 0.4], note: 'Nantahala: hemlock and rhododendron; flame azalea on the balds' },
  { m: 125, trees: [['hemlock', 0.42], ['maple', 0.14], ['oak', 0.1], ['sapling', 0.14]], moss: 0.42, cover: [['fern', 0.46], ['galax', 0.1], ['herb', 0.16]], note: 'Nantahala River gorge: deep hemlock-rhododendron, mossy' },
  { m: 140, trees: [['oak', 0.38], ['pole', 0.1], ['pitchpine', 0.06], ['maple', 0.16], ['sapling', 0.2]], rock: 0.12, moss: 0.04, note: 'Cheoah and Yellow Creek: dry oak-hickory ridges, laurel' },
  { m: 166, trees: [['beech', 0.3], ['maple', 0.24], ['birch', 0.2], ['hemlock', 0.1], ['sapling', 0.14]], moss: 0.22, cover: [['fern', 0.4], ['herb', 0.3], ['grass', 0.1]], note: 'Smokies: cove hardwoods (yellow birch, beech, buckeye) before the spruce-fir' },
  { m: 215, trees: [['oak', 0.3], ['beech', 0.22], ['maple', 0.18], ['birch', 0.12], ['sapling', 0.14]], moss: 0.14, note: 'Eastern Smokies and Standing Bear: oak, beech and laurel' },
  { m: 262, trees: [['oak', 0.34], ['pitchpine', 0.14], ['pole', 0.12], ['sapling', 0.2], ['maple', 0.1]], rock: 0.1, moss: -0.04, note: 'Hot Springs to Erwin: dry pine-oak ridges and laurel' },
  { m: 335, trees: [['maple', 0.26], ['birch', 0.22], ['beech', 0.2], ['oak', 0.14], ['sapling', 0.14]], moss: 0.12, bloom: [1.25, 0.9, 0.55], note: 'Roan Highlands: northern hardwoods, balds, spruce-fir, Catawba rhododendron' },
  { m: 405, trees: HEM, moss: 0.36, rock: 0.1, note: 'Laurel Fork and Watauga: hemlock gorges and rhododendron' },
  { m: 440, trees: [['oak', 0.3], ['maple', 0.2], ['hemlock', 0.12], ['pitchpine', 0.06], ['sapling', 0.2]], moss: 0.12, note: 'Pond Mountain to Damascus: oak and laurel' },
  { m: 480, trees: [['oak', 0.3], ['maple', 0.2], ['beech', 0.2], ['sapling', 0.2]], rock: 0.18, moss: 0.1, bloom: [1.15, 0.8, 0.95], note: 'Grayson: rocky balds, rhododendron heath, spruce-fir on the tops' },
  { m: 560, trees: [['oak', 0.38], ['pitchpine', 0.1], ['pole', 0.12], ['sapling', 0.24], ['maple', 0.1]], rock: 0.12, moss: -0.04, note: 'Southwest Virginia: dry oak-hickory ridges' },
  { m: 700, trees: [['oak', 0.38], ['pitchpine', 0.1], ['pole', 0.12], ['sapling', 0.24], ['maple', 0.08]], rock: 0.34, moss: -0.06, note: 'McAfee Knob, Tinker Cliffs, Dragons Tooth: sandstone ledges' },
  { m: 740, trees: [['oak', 0.4], ['maple', 0.16], ['whitepine', 0.08], ['sapling', 0.24]], rock: 0.1, moss: 0.02, note: 'Central Virginia Blue Ridge: oak, white pine, laurel' },
  { m: 900, trees: [['oak', 0.38], ['maple', 0.2], ['sapling', 0.24], ['pole', 0.06]], rock: 0.06, moss: 0.02, cover: [['fern', 0.42], ['herb', 0.24], ['grass', 0.14]], note: 'Shenandoah: oak woods, ferns, well-graded trail' },
  { m: 1000, trees: [['oak', 0.34], ['maple', 0.2], ['beech', 0.14], ['sapling', 0.24]], rock: 0.16, moss: 0.04, cover: [['fern', 0.4], ['herb', 0.26], ['grass', 0.12]], note: 'Roller Coaster and Blue Ridge ridge, with fern floor' },
  { m: 1030, trees: [['maple', 0.3], ['oak', 0.26], ['beech', 0.12], ['sapling', 0.2]], moss: 0.05, cover: [['fern', 0.56], ['herb', 0.2], ['grass', 0.1]], note: 'Maryland: tall canopy, gentle trail, fields of ferns' },
  { m: 1068, trees: [['oak', 0.3], ['maple', 0.22], ['sapling', 0.24], ['pole', 0.06]], rock: 0.08, moss: -0.02, cover: [['grass', 0.4], ['herb', 0.3], ['fern', 0.14]], note: 'South-central Pennsylvania: farm margins, oak woods, easy ridge' },
  { m: 1190, trees: [['oak', 0.36], ['pitchpine', 0.1], ['pole', 0.1], ['sapling', 0.26], ['maple', 0.08]], rock: 0.28, moss: -0.12, cover: [['drygrass', 0.12], ['herb', 0.2], ['fern', 0.12]], note: 'Rocksylvania: pale angular sandstone, lichened boulder fields, dry oak' },
  { m: 1262, trees: [['oak', 0.34], ['pitchpine', 0.14], ['sapling', 0.24], ['pole', 0.06]], rock: 0.2, moss: -0.1, note: 'Lehigh Gap and Blue Mountain: sparse, rocky, scrubby oak' },
  { m: 1298, trees: [['hemlock', 0.22], ['oak', 0.28], ['pitchpine', 0.14], ['maple', 0.1], ['sapling', 0.18]], rock: 0.22, moss: 0.12, note: 'New Jersey: hemlock-oak woods, pitch pine outcrops, glacial boulders' },
  { m: 1343, trees: [['oak', 0.34], ['hemlock', 0.14], ['pitchpine', 0.12], ['maple', 0.14], ['sapling', 0.16]], rock: 0.32, moss: 0.08, note: 'New York Harriman and Hudson Highlands: granite ledges, oak, hemlock' },
  { m: 1462, trees: [['hemlock', 0.28], ['whitepine', 0.14], ['oak', 0.16], ['maple', 0.14], ['sapling', 0.12]], rock: 0.14, moss: 0.3, cover: [['fern', 0.36], ['herb', 0.22], ['grass', 0.1]], note: 'Connecticut: hemlock and pine needle path, lush hardwoods, mossy ledges' },
  { m: 1513, trees: [['hemlock', 0.32], ['whitepine', 0.1], ['maple', 0.18], ['birch', 0.12], ['sapling', 0.12]], rock: 0.2, moss: 0.34, note: 'Massachusetts: dark hemlock stands, bare bedrock on Mount Race' },
  { m: 1604, trees: [['birch', 0.28], ['maple', 0.2], ['beech', 0.16], ['spruce', 0.14], ['sapling', 0.1]], moss: 0.5, cover: [['fern', 0.5], ['herb', 0.2], ['grass', 0.06]], note: 'Vermont: mud, spruce-fir and birch green tunnel, mossy' },
  { m: 1755, trees: [['birch', 0.24], ['maple', 0.2], ['beech', 0.16], ['spruce', 0.16], ['sapling', 0.1]], moss: 0.48, rock: 0.14, cover: [['fern', 0.46], ['herb', 0.18], ['grass', 0.06]], note: 'New Hampshire hardwoods below the Whites: northern hardwood, moss' },
  { m: 1925, trees: [['birch', 0.2], ['maple', 0.16], ['spruce', 0.2], ['fir', 0.14], ['sapling', 0.1]], moss: 0.55, rock: 0.5, note: 'Mahoosuc Notch and Old Speck: house-sized boulders, roots, moss' },
  { m: 1950, trees: [['birch', 0.24], ['maple', 0.16], ['spruce', 0.16], ['fir', 0.12], ['sapling', 0.1]], moss: 0.52, rock: 0.2, cover: [['fern', 0.46], ['herb', 0.2], ['grass', 0.06]], note: 'Western Maine: Saddleback, Bigelow, Crocker; birch and fir' },
  { m: 2060, trees: [['spruce', 0.28], ['fir', 0.28], ['birch', 0.2], ['maple', 0.08], ['sapling', 0.1]], moss: 0.62, rock: 0.06, cover: [['fern', 0.5], ['herb', 0.18], ['grass', 0.04]], note: '100-Mile Wilderness: roots, bogs and mud under spruce-fir' },
  { m: 2185, rock: 0.6, moss: 0.1, note: 'Katahdin: granite boulders and the Hunt Spur' }
];
export function sectionAt(mi) {
  let r = SECTIONS[0];
  for (const s of SECTIONS) { if (s.m <= mi) r = s; else break; }
  return r;
}

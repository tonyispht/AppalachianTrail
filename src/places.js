// Stretches of trail matched to reference photos of real places. Miles come from snapping their coordinates to the route.
import { smooth } from './util.js';

export const ZONES = [
  { id: 'kuwohi', m0: 199.7, m1: 200.3, bio: 'sprucefir' },                                             // spruce-fir with grey snags
  { id: 'maxpatch', m0: 255.1, m1: 255.85, bio: 'bald', straw: 1 },                                     // tall golden meadow, grass path
  { id: 'beauty', m0: 354.95, m1: 355.75, bio: 'bald', straw: 1, green: 1 },                           // Beauty Spot: lush green grass bald, mown path, far blue ridges
  { id: 'mcafee', m0: 714.2, m1: 714.65, bio: 'hardwood', rock: [1.5, 1.48, 1.42] },                    // pale layered sandstone
  { id: 'pinnacle', m0: 1229.85, m1: 1230.4, bio: 'hardwood', rock: [1.35, 1.36, 1.38], sharp: true },  // stacked grey ledges
  { id: 'killington', m0: 1701.45, m1: 1702.15, bio: 'ledge', rock: [1.3, 1.27, 1.16], slab: 1 },       // bedrock and stunted fir
  { id: 'moosilauke', m0: 1803.65, m1: 1804.55, bio: 'snow', rock: [0.75, 0.73, 0.72], snow: 1 },       // wind-scoured winter summit
  { id: 'baldpate', m0: 1933.75, m1: 1934.55, bio: 'ledge', rock: [1.35, 1.35, 1.33], slab: 1, vein: 1 }, // bare granite dome,
  { id: 'hunt', m0: 2195.3, m1: 2197.76, bio: 'alpine', rock: [0.74, 0.76, 0.78], hunt: 1 },             // Katahdin's boulder ridge, sandy tread, green mats
  { id: 'baxter', m0: 2197.76, m1: 2197.9, bio: 'alpine', rock: [1.02, 0.88, 0.82], hunt: 1 }             // pink-grey granite around the summit sign
];
export function zoneAt(mi) {
  for (const z of ZONES) if (mi >= z.m0 && mi <= z.m1) return z;
  return null;
}
export const zoneFade = (z, mi) => smooth(z.m0, z.m0 + 0.08, mi) * (1 - smooth(z.m1 - 0.08, z.m1, mi));

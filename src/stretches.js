// The sections of this trail: [name, from mile, to mile, a good day to start (MM-DD), words, and names for the ends where the nearest town will not do]. Ends are road crossings, towns or the ends of the trail.
// TILES cover the whole trail without a gap, south to north: walk them all and the whole trail is done. FAMOUS may overlap them.
export const TILES = [
  ['Georgia', 0, 69, '05-01', 'Springer Mountain, Blood Mountain and the first real climbs.'],
  ['The Nantahalas', 69, 164, '05-05', 'Over the North Carolina line, high balds, and the long climb out of the Nantahala gorge.'],
  ['Great Smoky Mountains', 164, 242, '05-15', 'Fontana Dam, the highest ground on the whole trail, and mossy spruce woods.'],
  ['Max Patch to Erwin', 242, 344, '05-20', 'A famous grassy bald, Hot Springs, and the state line ridge.'],
  ['Roan Highlands', 344, 396, '06-10', 'Roan High Knob and mile after mile of open grass.'],
  ['Laurel Fork and Watauga Lake', 396, 471, '05-20', 'Waterfalls, a big lake, and the last of Tennessee, into Damascus.'],
  ['Grayson Highlands', 471, 535, '06-01', 'The high country of Virginia, open and rocky.'],
  ['Southwest Virginia', 535, 636, '05-20', 'Farm valleys and long, quiet ridges.'],
  ['McAfee Knob and the Triple Crown', 636, 731, '05-20', 'Dragon’s Tooth, McAfee Knob and Tinker Cliffs.'],
  ['Central Blue Ridge', 731, 865, '05-20', 'The James River, big climbs and wide views.'],
  ['Shenandoah', 865, 973, '05-25', 'Steady grades, black bears and a camp store every day or two.'],
  ['The Roller Coaster', 973, 1027, '05-25', 'Up, down, up, down, all the way to Harpers Ferry.'],
  ['Maryland', 1027, 1071, '05-25', 'Easy ridge walking and Civil War history.'],
  ['Cumberland Valley', 1071, 1150, '05-25', 'Pine Grove Furnace, the farm valley, and the Susquehanna.'],
  ['Rocksylvania', 1150, 1298, '05-25', 'Pennsylvania’s ridge tops, where boots go to die.'],
  ['New Jersey', 1298, 1374, '05-25', 'Sunfish Pond, Kittatinny Ridge, High Point and plenty of bears.'],
  ['New York and the Hudson', 1374, 1473, '05-25', 'Short, steep rock scrambles and Bear Mountain.'],
  ['Connecticut and the Berkshires', 1473, 1600, '06-01', 'The Housatonic, small towns, and Mount Greylock.'],
  ['Vermont', 1600, 1755, '06-20', 'The Green Mountains: mud, spruce and ponds.'],
  ['Mount Moosilauke', 1755, 1808, '07-01', 'Out of Hanover and up to the first alpine summit.'],
  ['The White Mountains', 1808, 1878, '07-05', 'Franconia Ridge, Mount Washington and the hardest miles so far.'],
  ['The Mahoosucs and western Maine', 1878, 1977, '07-10', 'Mahoosuc Notch, the slowest mile on the trail, then summit after summit.'],
  ['The Bigelows and the Kennebec', 1977, 2083, '07-15', 'Saddleback, the Bigelow Range and the canoe across the Kennebec.'],
  ['Hundred Mile Wilderness and Katahdin', 2083, 2197.9, '08-01', 'No towns, lakes and moose, and the great mountain at the end.']
];
export const FAMOUS = [
  ['First steps: Springer to Neel Gap', 0, 31, '05-01', 'How nearly every thru-hike begins. Blood Mountain is the last climb.'],
  ['Max Patch to Hot Springs', 242, 275, '05-25', 'A long weekend over the bald and down to a trail town on the French Broad River.'],
  ['McAfee Knob', 705, 731, '05-20', 'McAfee Knob and Tinker Cliffs in two or three days.'],
  ['The Four State Challenge', 1023.5, 1067.8, '05-25', 'Virginia, West Virginia, Maryland and Pennsylvania. Some try it in one day.', 'the Virginia line', 'the Pennsylvania line'],
  ['The Mahoosucs', 1878, 1951, '07-10', 'Gorham to Andover through Mahoosuc Notch.'],
  ['Hundred Mile Wilderness', 2083, 2183, '08-01', 'Monson to Abol Bridge. Carry enough food.'],
  ['Katahdin', 2183, 2197.9, '08-01', 'Abol Bridge to the northern end of the trail.']
];

// Shelters with somewhere to put food out of reach of bears, from the ATC/NPS official facilities inventory (tools/fetch_bearboxes.py): shelter miles.
// Shelters the inventory says nothing about have none here.
const BOX = new Set([919.1, 930.6, 945.9, 959.0, 1082.5, 1088.1, 1154.5, 1161.2, 1235.4, 1329.0, 1334.8, 1337.4, 1342.0, 1354.4, 1365.9, 1511.7, 1520.0, 1520.1, 1534.4, 1555.7, 1564.5, 1573.3, 1590.0, 1834.4, 1839.9, 1848.9, 1890.9, 1910.7, 1916.0, 1920.5, 1925.4]);
const CABLES = new Set([0.2, 2.8, 8.1, 15.7, 27.7, 38.0, 43.0, 50.3, 58.4, 65.8, 73.9, 93.7, 113.3, 131.2, 178.0, 181.1, 184.0, 190.1, 195.8, 197.5, 203.1, 211.1, 218.5, 223.7, 231.4, 249.0, 257.3, 262.1, 272.0, 286.2, 294.8, 302.1, 308.8, 317.6, 327.7, 1062.7]);
const POLE = new Set([843.8, 859.8, 872.3, 885.3, 898.5, 906.7, 941.5, 983.1, 987.6, 996.0, 1013.9, 1017.1, 1037.1, 1042.1, 1049.6, 1057.8, 1075.9, 1095.5, 1101.7]);
export const bearStore = (m) => (BOX.has(m) ? 'box' : CABLES.has(m) ? 'cables' : POLE.has(m) ? 'pole' : '');
export const bearSafe = () => false;                  // nowhere on this trail is your food safe by itself

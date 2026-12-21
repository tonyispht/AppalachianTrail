// Real road crossings, towns, hostels, grocery stores and outfitters along the A.T.
// Keys are the town miles in data/logistics.json (northbound miles from Springer Mountain).
// Sources: The Trek's hostel, outfitter and resupply guides, the A.T. Conservancy and hostel listings.
// Prices are rough and for the game. Hostels open and close often: verify before a real hike.
//   cross: the road crossing where you leave the trail      to: miles from the crossing to the town
//   how:   'trail' = the trail goes into town, 'walk' = a reasonable road walk, 'hitch' = ride or long road walk
//   janet: Erwin only: Miss Janet's house (trail angel) is a stop in the town menu
//   groc:  real grocery stores   hostels: [name, $ bunk]   outfit: [shop name, notes]   shuttle: a hostel will fetch you
const T = (cross, to, how, groc, hostels, outfit = null, extra = {}) => ({ cross, to, how, groc, hostels, outfit, ...extra });

export const TOWNS = {
  31: T('Neels Gap, US 19/129', 0, 'trail', ['Mountain Crossings resupply'], [['Mountain Crossings Hostel', 28]], ['Mountain Crossings at Walasi-Yi', 'the famous pack shakedown'], { name: 'Mountain Crossings' }),
  52: T('Unicoi Gap, GA 75', 12, 'hitch', ['Ingles', 'Dollar General'], [['The Green Dragon Hostel', 30]], ['Trailful Outdoor Co.', 'on Main Street, Hiawassee'], { shuttle: true }),
  69: T('Dicks Creek Gap, US 76', 11, 'hitch', ['Ingles', 'Dollar General'], [['Stanimal’s Around the Bend Hostel', 30], ['Budget Inn Hiawassee', 60]], ['Trailful Outdoor Co.', 'on Main Street, Hiawassee'], { shuttle: true }),
  109: T('Winding Stair Gap, US 64', 11, 'hitch', ['Ingles', 'Dollar General'], [['Gooder Grove Hiker Hostel', 32], ['Baltimore Jack’s Place', 30], ['Rock House Lodge', 65]], ['Outdoor 76', 'also Three Eagles Outfitters'], { shuttle: true }),
  137: T('US 19/74 at the Nantahala River', 0, 'trail', ['NOC Outfitters store'], [['NOC Basecamp and Cabins', 30]], ['Nantahala Outdoor Center', 'on the trail']),
  164: T('Fontana Dam, NC 28', 2, 'walk', ['Fontana General Store'], [['Fontana Village Resort', 70], ['The Hike Inn', 40]], null),
  208: T('Newfound Gap, US 441', 15, 'hitch', ['Food City', 'small Gatlinburg groceries'], [['A motel in Gatlinburg', 70]], ['NOC Great Outpost', 'in Gatlinburg'], { shuttle: true }),
  242: T('Green Corner Road, near I-40', 0.2, 'walk', ['Standing Bear Farm store (partial)'], [['Standing Bear Farm Hostel', 25]], null),
  275: T('US 25/70 in Hot Springs', 0, 'trail', ['Dollar General', 'Hot Springs small groceries'], [['Elmer’s Sunnybank Inn', 40], ['Laughing Heart Hostel', 30], ['Blue Ridge Hiking Co. and Bunkhouse', 30]], ['Bluff Mountain Outfitters', 'on the trail']),
  344: T('River Road, Erwin', 0, 'trail', ['Grocery and dollar stores in Erwin (free shuttle with a stay)'], [['Uncle Johnny’s Nolichucky Hostel', 25]], ['Uncle Johnny’s Outfitters', 'at the hostel'], { shuttle: true, name: 'Erwin', janet: true }),
  396: T('US 19E, Roan Mountain', 0.4, 'walk', ['hostel resupply (limited)'], [['The Appalachian Station at 19E', 35], ['Mountain Harbour Hiker Hostel', 35]], null),
  423: T('Dennis Cove Road, Hampton', 3.7, 'hitch', ['Dollar General', 'Brown’s Grocery'], [['Boots Off Hostel', 30], ['Kincora Hiking Hostel', 6], ['Black Bear Resort', 30]], null, { shuttle: true, name: 'Hampton' }),
  471: T('Laurel Avenue, Damascus', 0, 'trail', ['Dollar General', 'Damascus grocers'], [['The Place Hostel', 10], ['Woodchuck Hostel', 25], ['The Broken Fiddle Hostel', 25], ['Lady Di’s B&B', 70]], ['Mount Rogers Outfitters', 'also Sundog Outfitter and Adventure Damascus']),
  520: T('Dickey Gap, VA 603', 2.6, 'hitch', ['Troutdale Depot (resupply store)', 'Dollar General'], [['Troutdale Depot hostel, on the hill above the store', 25], ['Troutdale Church Hostel', 0]], null, { shuttle: true, name: 'Troutdale', depot: true }),
  535: T('VA 16, near Marion', 6, 'hitch', ['Food City', 'Walmart'], [['The Merry Inn Hiker Hostel', 30]], ['Marion Outdoors', 'in town'], { shuttle: true }),
  556: T('VA 610, Ceres', 0.3, 'walk', ['Quarter Way Inn resupply (full)'], [['Quarter Way Inn', 35]], null),
  592: T('VA 42, Bland', 3, 'hitch', ['Supermarket', 'Dollar General'], [['Big Walker Motel', 70]], null),
  610: T('VA 606', 0.5, 'walk', ['Trent’s Grocery (small resupply)'], [['Weary Feet Hostel', 25]], null),
  636: T('US 460, Pearisburg', 0.9, 'walk', ['Food Lion', 'Dollar General'], [['Angels Rest Hiker’s Haven', 28], ['Holy Family Hostel', 0], ['Plaza Motel', 60]], null),
  705: T('VA 624, Catawba', 0.4, 'walk', ['Catawba Grocery'], [['Four Pines Hostel', 0]], null),
  731: T('US 220, Daleville', 0.3, 'walk', ['Kroger'], [['BeeCh Hill Hostel', 25], ['Howard Johnson Daleville', 85]], ['Outdoor Trails', 'a mile from the trail']),
  788: T('US 501, James River', 6, 'hitch', ['small Glasgow grocers'], [['Stanimal’s 328 Hostel', 30]], null, { shuttle: true }),
  810: T('US 60, Buena Vista', 9, 'hitch', ['Food Lion'], [['A motel in Buena Vista', 70]], null),
  865: T('Rockfish Gap, US 250', 4.5, 'hitch', ['Kroger', 'Walmart'], [['Grace Hiker Hostel', 30], ['The Bowman House', 35]], ['Rockfish Gap Outfitters', 'in Waynesboro'], { shuttle: true }),
  894: T('Loft Mountain Wayside', 0.3, 'walk', ['Loft Mountain camp store'], [['Loft Mountain Campground', 20]], null),
  919: T('Lewis Mountain', 0.1, 'walk', ['Lewis Mountain camp store'], [['Lewis Mountain Campground and Cabins', 120]], null),
  927: T('Big Meadows Wayside', 0.4, 'walk', ['Big Meadows camp store'], [['Big Meadows Lodge', 150]], null),
  935: T('Skyland', 0.1, 'walk', ['Skyland gift shop (basics)'], [['Skyland Resort', 160]], null),
  945: T('US 211, Thornton Gap', 9.4, 'hitch', ['Food Lion', 'Walmart'], [['Open Arms Hostel and Inn', 40]], ['Appalachian Outdoor Adventures', 'in Luray'], { name: 'Luray' }),
  954: T('Elkwallow Wayside', 0.1, 'walk', ['Elkwallow wayside store'], [], null),
  973: T('US 522, Front Royal', 1.5, 'hitch', ['Walmart', 'Giant'], [['Mountain Home Hostel', 30]], ['Mountain Trails', 'in Front Royal'], { shuttle: true }),
  1027: T('Shenandoah Street, Harpers Ferry', 0, 'trail', ['small stores (limited)'], [['The Town’s Inn', 130], ['Halfway Hideaway Hostel', 35]], ['The Outfitter at Harpers Ferry', 'also River and Trail Outfitters']),
  1058: T('MD 491 near Smithsburg', 1.5, 'walk', ['Martin’s Food Store', 'Dollar General'], [], null),
  1071: T('Old Pen Mar Road, Waynesboro, PA', 4.6, 'hitch', ['Walmart'], [['Sunflower Cottage', 40]], null),
  1086: T('US 30, Fayetteville', 3.2, 'hitch', ['Walmart in Chambersburg', 'small markets'], [['Thru It All Ministries', 0]], null),
  1106: T('Pine Grove Furnace State Park', 0, 'trail', ['Pine Grove Furnace General Store'], [['Ironmasters Mansion Hostel', 35]], null, { treat: 'half-gallon' }),
  1125: T('Boiling Springs', 0, 'trail', ['small food marts'], [['Lisa’s Hostel', 25]], null),
  1133: T('PA 641, Carlisle', 0.5, 'walk', ['Walmart', 'Wegmans (Mechanicsburg)'], [['A motel in Carlisle', 80]], ['REI Mechanicsburg', 'five miles east']),
  1150: T('Market Street, Duncannon', 0, 'trail', ['convenience stores'], [['The Doyle Hotel', 40], ['Kind of Outdoorsy Hostel', 30]], null),
  1195: T('PA 443, Pine Grove', 3.4, 'hitch', ['Dollar General', 'BG’s Market'], [['The 501 Shelter', 0]], null),
  1221: T('PA 61, Port Clinton', 4, 'hitch', ['Walmart in Hamburg'], [['Port Clinton pavilion (free camping)', 0]], ['Cabela’s', 'in Hamburg'], { name: 'Port Clinton and Hamburg' }),
  1262: T('Lehigh Gap, PA 873', 1.5, 'walk', ['Palmerton groceries'], [['Bert’s Restaurant and Hostel', 25]], null),
  1282: T('PA 33, Wind Gap', 1, 'walk', ['two food stores'], [['A motel in Wind Gap', 75]], null),
  1298: T('Delaware Avenue, Delaware Water Gap', 0, 'trail', ['small grocers'], [['Church of the Mountain Hostel', 0], ['Deer Head Inn', 110]], ['Edge of the Woods Outfitters', 'two blocks from the trail']),
  1341: T('NJ 23 / US 6, Port Jervis side', 4.4, 'hitch', ['Price Chopper', 'ShopRite'], [['A motel in Port Jervis', 85]], null),
  1350: T('Unionville, NY', 0.5, 'walk', ['Unionville general store'], [['Sola Appalachian Christian Retreat', 0]], null),
  1362: T('NJ 94, Vernon', 2.4, 'hitch', ['ACME'], [['A motel in Vernon', 80]], null),
  1374: T('NY 17A, Greenwood Lake', 0.8, 'walk', ['Greenwood Lake delis', 'small resupply'], [['A hostel across the street from the deli', 30]], null),
  1410: T('US 9W, Fort Montgomery', 1.8, 'walk', ['Food Mart', 'Chestnut Mart'], [['A motel near Bear Mountain', 100]], null),
  1416: T('NY 9D, Appalachian Market', 0, 'trail', ['Appalachian Market (open 24/7)', 'Peekskill supermarkets'], [], null),
  1452: T('NY 22, Pawling', 3.1, 'hitch', ['CVS', 'Hannaford'], [['Free camping in Pawling', 0]], null),
  1473: T('US 7, Kent', 0.8, 'walk', ['Kent small resupply'], [['Kingsley Tavern', 120]], ['Backcountry Outfitters', 'in Kent']),
  1508: T('US 44, Salisbury', 0.8, 'walk', ['LaBonne’s Market'], [['Maria McCabe’s House', 35]], null),
  1528: T('US 7, Great Barrington', 3, 'hitch', ['Price Chopper', 'Dollar Tree'], [['A motel in Great Barrington', 100]], null),
  1558: T('US 20, Lee', 5, 'hitch', ['Big Y'], [['A motel in Lee', 90]], null),
  1577: T('MA 8 / Crown Street, Dalton', 0, 'trail', ['Walmart in Pittsfield'], [['A motel in Dalton', 90]], null),
  1585: T('MA 8, Cheshire', 0, 'trail', ['convenience stores', 'Dollar General'], [['A motel in Cheshire', 80]], null),
  1600: T('MA 2, North Adams', 2, 'hitch', ['Big Y', 'Stop and Shop'], [['A motel in North Adams', 85]], ['Nature’s Closet', 'in Williamstown'], { name: 'North Adams and Williamstown' }),
  1618: T('VT 9, Bennington', 5.2, 'hitch', ['Walmart', 'Aldi', 'Price Chopper'], [['A motel in Bennington', 90]], null),
  1658: T('VT 11/30, Manchester Center', 5, 'hitch', ['Price Chopper'], [['Green Mountain House Hostel', 40]], ['Eastern Mountain Sports', 'also The Mountain Goat'], { shuttle: true }),
  1708: T('US 4, Rutland', 8, 'hitch', ['Walmart', 'Price Chopper'], [['Hikers Hostel at the Yellow Deli', 0]], null),
  1712: T('VT 100, Killington', 0.6, 'walk', ['Killington small deli'], [['The Inn at Long Trail', 110]], ['Base Camp Outfitters', 'in Killington']),
  1755: T('Main Street, Hanover', 0, 'trail', ['Co-op Food Store'], [['Free camping (Hanover)', 0]], ['The North Face', 'on the trail']),
  1808: T('NH 112, Kinsman Notch', 4.8, 'hitch', ['Price Chopper'], [['The Notch Hostel', 30], ['Chet’s Place', 35]], ['Lahout’s', 'in Lincoln'], { shuttle: true, name: 'North Woodstock and Lincoln' }),
  1878: T('NH 16, Pinkham Notch', 10.7, 'hitch', ['Walmart in Gorham'], [['Joe Dodge Lodge', 50], ['White Birches Camping Park', 20]], null, { name: 'Gorham' }),
  1951: T('East B Hill Road, Andover', 8, 'hitch', ['Andover general stores'], [['Pine Ellis Hiker Lodging', 40]], null, { shuttle: true }),
  1977: T('ME 4, Rangeley', 9, 'hitch', ['IGA'], [['Sarge’s Pub (lodging nearby)', 70]], ['Ecopelagicon', 'in Rangeley']),
  2009: T('ME 27, Stratton', 5, 'hitch', ['Stratton grocery'], [['Hostel of Maine', 30], ['White Wolf Inn', 80]], null, { shuttle: true }),
  2046: T('US 201, Caratunk', 0.3, 'walk', ['Sterling Inn resupply'], [['The Sterling Inn', 40], ['Northern Outdoors', 40]], null, { shuttle: true }),
  2083: T('ME 15, Monson', 3.6, 'hitch', ['Robinson’s', 'Monson General Store'], [['Shaw’s Hiker Hostel', 30], ['Lakeshore House Lodge and Pub', 70]], ['Shaw’s resupply', 'the last stop before the Hundred Mile Wilderness'], { shuttle: true }),
  2183: T('Abol Bridge, Baxter Park Road', 0.1, 'walk', ['Abol Bridge camp store', 'Hannaford in Millinocket (25 mi)'], [['Appalachian Trail Hostel and Outfitters', 35]], ['Appalachian Trail Hostel and Outfitters', 'shuttle from Millinocket'], { shuttle: true })
};

// what a visit costs and takes
export const PRICE = { food: 14, meal: 14, moleskin: 7, shuttleBase: 8, shuttlePerMi: 1.4, laundry: 6, shower: 6, pizza: 18, ice: 3 };
export const STORE_ITEMS = [   // outfitter shelf: [id, name, $, effect]
  ['moleskin', 'Moleskin and tape', 8], ['socks', 'Fresh wool socks', 22], ['shoes', 'New trail runners', 140], ['poles', 'Trekking poles', 90],
  ['rain', 'Rain jacket', 130], ['canister', 'Fuel canister and snacks', 12]
];
export const townAt = (m) => TOWNS[m] || null;

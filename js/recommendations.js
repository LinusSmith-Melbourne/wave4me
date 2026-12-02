/*
 * Phase 2a recommendation engine.
 * Real, curated Australian surf spots + live swell/wind/water-temp from
 * Open-Meteo (via js/liveData.js). Tide stays simulated — no free API
 * offers real tide predictions for arbitrary coordinates yet.
 *
 * coastBearing = compass degrees the break faces out to sea (approximate,
 * from known coastline orientation) — used to classify real wind direction
 * into offshore/cross/onshore.
 */
(function () {
  const SPOTS = [
    // NSW
    { name: 'Byron Bay (Main Beach)', state: 'NSW', lat: -28.6416, lon: 153.6207, coastBearing: 40, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Wategos Beach', state: 'NSW', lat: -28.6390, lon: 153.6274, coastBearing: 20, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Lennox Head', state: 'NSW', lat: -28.8089, lon: 153.6062, coastBearing: 100, difficulty: 'advanced', bestTimes: ['dawn', 'morning'], breakType: 'p' },
    { name: 'Angourie', state: 'NSW', lat: -29.4692, lon: 153.3419, coastBearing: 95, difficulty: 'advanced', bestTimes: ['dawn', 'morning'], breakType: 'p' },
    { name: 'Crescent Head', state: 'NSW', lat: -31.1931, lon: 152.9824, coastBearing: 100, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Nambucca Heads', state: 'NSW', lat: -30.6513, lon: 153.0117, coastBearing: 95, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Diggers Beach, Coffs Harbour', state: 'NSW', lat: -30.2795, lon: 153.1443, coastBearing: 90, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Crowdy Head', state: 'NSW', lat: -31.8385, lon: 152.7513, coastBearing: 95, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Boomerang Beach', state: 'NSW', lat: -32.3401, lon: 152.5436, coastBearing: 100, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Merewether Beach, Newcastle', state: 'NSW', lat: -32.9493, lon: 151.7572, coastBearing: 143, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Manly Beach', state: 'NSW', lat: -33.7968, lon: 151.2885, coastBearing: 80, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Bondi Beach', state: 'NSW', lat: -33.8925, lon: 151.2758, coastBearing: 110, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'North Cronulla', state: 'NSW', lat: -34.0522, lon: 151.1559, coastBearing: 110, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'City Beach, Wollongong', state: 'NSW', lat: -34.4264, lon: 150.9054, coastBearing: 100, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Seven Mile Beach', state: 'NSW', lat: -34.8371, lon: 150.7542, coastBearing: 110, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Mollymook Beach', state: 'NSW', lat: -35.3330, lon: 150.4752, coastBearing: 110, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Merimbula', state: 'NSW', lat: -36.9005, lon: 149.9128, coastBearing: 110, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Kingscliff', state: 'NSW', lat: -28.2506, lon: 153.5740, coastBearing: 85, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Shelly Beach, Ballina', state: 'NSW', lat: -28.8631, lon: 153.5953, coastBearing: 100, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Town Beach, Port Macquarie', state: 'NSW', lat: -31.4290, lon: 152.9193, coastBearing: 95, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'One Mile Beach, Forster', state: 'NSW', lat: -32.1898, lon: 152.5362, coastBearing: 100, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Avoca Beach', state: 'NSW', lat: -33.4669, lon: 151.4356, coastBearing: 100, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Kiama Surf Beach', state: 'NSW', lat: -34.6709, lon: 150.8659, coastBearing: 105, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Old Bar Beach', state: 'NSW', lat: -31.9722, lon: 152.5917, coastBearing: 100, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Currarong, Jervis Bay', state: 'NSW', lat: -34.9167, lon: 150.7657, coastBearing: 110, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Tathra Beach', state: 'NSW', lat: -36.7133, lon: 149.9789, coastBearing: 115, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Pambula Beach', state: 'NSW', lat: -36.9390, lon: 149.9087, coastBearing: 110, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },

    // NSW - North Coast
    { name: 'Yamba Main Beach', state: 'NSW', lat: -29.4352, lon: 153.3645, coastBearing: 90, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Sawtell', state: 'NSW', lat: -30.3732, lon: 153.1068, coastBearing: 90, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Emerald Beach', state: 'NSW', lat: -30.1688, lon: 153.1915, coastBearing: 90, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Valla Beach', state: 'NSW', lat: -30.6172, lon: 153.0105, coastBearing: 95, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },

    // NSW - Sydney
    { name: 'Narrabeen', state: 'NSW', lat: -33.7167, lon: 151.3002, coastBearing: 90, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Dee Why', state: 'NSW', lat: -33.7542, lon: 151.2970, coastBearing: 85, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Curl Curl', state: 'NSW', lat: -33.7808, lon: 151.2917, coastBearing: 85, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Maroubra', state: 'NSW', lat: -33.9498, lon: 151.2570, coastBearing: 105, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Shark Island, Cronulla', state: 'NSW', lat: -34.0572, lon: 151.1576, coastBearing: 105, difficulty: 'advanced', bestTimes: ['dawn', 'morning'], breakType: 'r' },

    // NSW - Central Coast
    { name: 'Umina Beach', state: 'NSW', lat: -33.5307, lon: 151.3122, coastBearing: 100, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Forresters Beach', state: 'NSW', lat: -33.4124, lon: 151.4660, coastBearing: 134, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Copacabana', state: 'NSW', lat: -33.4785, lon: 151.4435, coastBearing: 95, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },

    // NSW - Illawarra
    { name: 'Thirroul Beach', state: 'NSW', lat: -34.3156, lon: 150.9287, coastBearing: 95, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Sandon Point', state: 'NSW', lat: -34.3346, lon: 150.9253, coastBearing: 95, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Port Kembla Beach', state: 'NSW', lat: -34.4836, lon: 150.9155, coastBearing: 100, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Windang Island', state: 'NSW', lat: -34.5342, lon: 150.8749, coastBearing: 100, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Black Rock (Aussie Pipe)', state: 'NSW', lat: -34.5522, lon: 150.8690, coastBearing: 100, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: "Killalea (The Farm)", state: 'NSW', lat: -34.6167, lon: 150.8500, coastBearing: 105, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Minnamurra (Mystics)', state: 'NSW', lat: -34.6214, lon: 150.8567, coastBearing: 105, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },

    // NSW - Far South Coast
    { name: 'Wreck Bay', state: 'NSW', lat: -35.1656, lon: 150.6391, coastBearing: 168, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Ulladulla Bombie', state: 'NSW', lat: -35.3559, lon: 150.4790, coastBearing: 110, difficulty: 'advanced', bestTimes: ['dawn', 'morning'], breakType: 'r' },
    { name: 'Merimbula Bar', state: 'NSW', lat: -36.9012, lon: 149.9121, coastBearing: 110, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },

    // QLD - Gold Coast
    { name: 'Snapper Rocks', state: 'QLD', lat: -28.1655, lon: 153.5515, coastBearing: 75, difficulty: 'advanced', bestTimes: ['dawn', 'morning'], breakType: 'p' },
    { name: 'Rainbow Bay', state: 'QLD', lat: -28.1673, lon: 153.5520, coastBearing: 78, difficulty: 'advanced', bestTimes: ['dawn', 'morning'], breakType: 'p' },
    { name: 'Greenmount Point', state: 'QLD', lat: -28.1661, lon: 153.5418, coastBearing: 80, difficulty: 'advanced', bestTimes: ['dawn', 'morning'], breakType: 'p' },
    { name: 'Kirra', state: 'QLD', lat: -28.1646, lon: 153.5370, coastBearing: 60, difficulty: 'advanced', bestTimes: ['dawn', 'morning'], breakType: 'p' },
    { name: 'Duranbah', state: 'NSW', lat: -28.1675, lon: 153.5521, coastBearing: 75, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Burleigh Heads', state: 'QLD', lat: -28.0938, lon: 153.4610, coastBearing: 80, difficulty: 'advanced', bestTimes: ['dawn', 'morning'], breakType: 'p' },
    { name: 'Currumbin Alley', state: 'QLD', lat: -28.1318, lon: 153.4899, coastBearing: 78, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Palm Beach', state: 'QLD', lat: -28.1215, lon: 153.4751, coastBearing: 49, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Mermaid Beach', state: 'QLD', lat: -28.0430, lon: 153.4389, coastBearing: 88, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Surfers Paradise', state: 'QLD', lat: -28.0023, lon: 153.4321, coastBearing: 90, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'The Spit, Main Beach', state: 'QLD', lat: -27.9600, lon: 153.4294, coastBearing: 90, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Narrowneck', state: 'QLD', lat: -27.9851, lon: 153.4307, coastBearing: 90, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'South Stradbroke Island', state: 'QLD', lat: -27.8668, lon: 153.4162, coastBearing: 90, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Cylinder Beach, North Stradbroke Island', state: 'QLD', lat: -27.4308, lon: 153.5429, coastBearing: 60, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Point Lookout, North Stradbroke Island', state: 'QLD', lat: -27.4313, lon: 153.5433, coastBearing: 90, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Noosa First Point', state: 'QLD', lat: -26.3994, lon: 153.1145, coastBearing: 70, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'p' },
    { name: 'Coolum Beach', state: 'QLD', lat: -26.5346, lon: 153.0944, coastBearing: 95, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Peregian Beach', state: 'QLD', lat: -26.4770, lon: 153.0989, coastBearing: 92, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Maroochydore (Pincushion)', state: 'QLD', lat: -26.6499, lon: 153.1034, coastBearing: 95, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Mooloolaba', state: 'QLD', lat: -26.6812, lon: 153.1223, coastBearing: 95, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Alexandra Headland', state: 'QLD', lat: -26.6703, lon: 153.1089, coastBearing: 57, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Kings Beach, Caloundra', state: 'QLD', lat: -26.8037, lon: 153.1421, coastBearing: 90, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Fingal Head', state: 'NSW', lat: -28.1984, lon: 153.5690, coastBearing: 90, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Double Island Point', state: 'QLD', lat: -25.9331, lon: 153.1815, coastBearing: 80, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Agnes Water / 1770', state: 'QLD', lat: -24.2086, lon: 151.9067, coastBearing: 58, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Lammermoor Beach, Yeppoon', state: 'QLD', lat: -23.1606, lon: 150.7705, coastBearing: 75, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Bargara', state: 'QLD', lat: -24.8162, lon: 152.4684, coastBearing: 53, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },

    // NT
    { name: 'Nightcliff Beach, Darwin', state: 'NT', lat: -12.3781, lon: 130.8467, coastBearing: 330, difficulty: 'beginner', bestTimes: ['dawn', 'morning'] },

    // VIC - Surf Coast (Torquay to Aireys Inlet)
    { name: 'Bells Beach', state: 'VIC', lat: -38.3721, lon: 144.2799, coastBearing: 133, difficulty: 'advanced', bestTimes: ['dawn', 'morning'], breakType: 'p' },
    { name: 'Jan Juc', state: 'VIC', lat: -38.3477, lon: 144.3063, coastBearing: 143, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Winkipop', state: 'VIC', lat: -38.3728, lon: 144.2787, coastBearing: 135, difficulty: 'advanced', bestTimes: ['dawn', 'morning'], breakType: 'p' },
    { name: 'Torquay Front Beach', state: 'VIC', lat: -38.3296, lon: 144.3280, coastBearing: 127, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Cosy Corner, Torquay', state: 'VIC', lat: -38.3357, lon: 144.3261, coastBearing: 126, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Anglesea', state: 'VIC', lat: -38.4153, lon: 144.1861, coastBearing: 149, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Guvvos Beach, Aireys Inlet', state: 'VIC', lat: -38.4685, lon: 144.0947, coastBearing: 180, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Lorne', state: 'VIC', lat: -38.5415, lon: 143.9769, coastBearing: 89, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Point Lonsdale', state: 'VIC', lat: -38.2895, lon: 144.6057, coastBearing: 180, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: '13th Beach, Barwon Heads', state: 'VIC', lat: -38.2893, lon: 144.4901, coastBearing: 178, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Ocean Grove', state: 'VIC', lat: -38.2723, lon: 144.5187, coastBearing: 175, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },

    // VIC - further west Great Ocean Road / Warrnambool / Portland
    { name: 'Apollo Bay', state: 'VIC', lat: -38.7501, lon: 143.6708, coastBearing: 119, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Johanna Beach', state: 'VIC', lat: -38.7590, lon: 143.3702, coastBearing: 185, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: "Logans Beach, Warrnambool", state: 'VIC', lat: -38.4000, lon: 142.5100, coastBearing: 180, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'The Flume, Warrnambool', state: 'VIC', lat: -38.3936, lon: 142.4895, coastBearing: 180, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: "Levys Beach, Warrnambool", state: 'VIC', lat: -38.3800, lon: 142.4800, coastBearing: 180, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Yellow Rock, Portland', state: 'VIC', lat: -38.3881, lon: 141.5815, coastBearing: 195, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Shelley Beach, Portland', state: 'VIC', lat: -38.3610, lon: 141.4303, coastBearing: 168, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Crumpets, Portland', state: 'VIC', lat: -38.3283, lon: 141.6046, coastBearing: 200, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Cape Bridgewater', state: 'VIC', lat: -38.3951, lon: 141.4136, coastBearing: 210, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },

    // VIC - Mornington Peninsula
    { name: 'Sorrento Back Beach', state: 'VIC', lat: -38.3460, lon: 144.7245, coastBearing: 214, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Portsea Back Beach', state: 'VIC', lat: -38.3363, lon: 144.7064, coastBearing: 214, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Rye Ocean Beach', state: 'VIC', lat: -38.4158, lon: 144.8188, coastBearing: 226, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'St Andrews Beach', state: 'VIC', lat: -38.3884, lon: 144.7819, coastBearing: 175, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Gunnamatta Beach', state: 'VIC', lat: -38.4534, lon: 144.8648, coastBearing: 230, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Point Leo', state: 'VIC', lat: -38.4333, lon: 145.0497, coastBearing: 170, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Flinders Ocean Beach', state: 'VIC', lat: -38.4840, lon: 144.9990, coastBearing: 175, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },

    // VIC - Phillip Island
    { name: 'Woolamai Beach, Phillip Island', state: 'VIC', lat: -38.5269, lon: 145.3183, coastBearing: 223, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Smiths Beach, Phillip Island', state: 'VIC', lat: -38.5166, lon: 145.2330, coastBearing: 175, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Summerlands Beach, Phillip Island', state: 'VIC', lat: -38.5103, lon: 145.1581, coastBearing: 180, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Cat Bay, Phillip Island', state: 'VIC', lat: -38.5159, lon: 145.1915, coastBearing: 170, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Shelly Beach, Phillip Island', state: 'VIC', lat: -38.4900, lon: 145.2500, coastBearing: 165, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'YCW Beach, Phillip Island', state: 'VIC', lat: -38.5000, lon: 145.2200, coastBearing: 175, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },

    // VIC - Gippsland
    { name: 'Kilcunda', state: 'VIC', lat: -38.5732, lon: 145.5020, coastBearing: 235, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'The Oaks, Cape Paterson', state: 'VIC', lat: -38.6728, lon: 145.6403, coastBearing: 175, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Sandy Point, Inverloch', state: 'VIC', lat: -38.6396, lon: 145.7207, coastBearing: 175, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Venus Bay', state: 'VIC', lat: -38.6558, lon: 145.6855, coastBearing: 165, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Pearl Point, Venus Bay', state: 'VIC', lat: -38.6830, lon: 145.7856, coastBearing: 227, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Bastion Point, Mallacoota', state: 'VIC', lat: -37.5684, lon: 149.7620, coastBearing: 150, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },

    // SA - Adelaide metro
    { name: 'Glenelg', state: 'SA', lat: -34.9801, lon: 138.5093, coastBearing: 260, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Christies Beach', state: 'SA', lat: -35.1337, lon: 138.4695, coastBearing: 260, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Moana', state: 'SA', lat: -35.2173, lon: 138.4685, coastBearing: 250, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Sellicks Beach', state: 'SA', lat: -35.3313, lon: 138.4471, coastBearing: 279, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },

    // SA - Fleurieu Peninsula
    { name: 'Middleton Point', state: 'SA', lat: -35.5216, lon: 138.7652, coastBearing: 190, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Waitpinga Beach', state: 'SA', lat: -35.6363, lon: 138.5048, coastBearing: 195, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Chiton Rocks, Victor Harbor', state: 'SA', lat: -35.5654, lon: 138.6133, coastBearing: 185, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Horseshoe Bay, Port Elliot', state: 'SA', lat: -35.5340, lon: 138.6846, coastBearing: 180, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Goolwa Beach', state: 'SA', lat: -35.5206, lon: 138.7603, coastBearing: 190, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },

    // SA - Kangaroo Island
    { name: 'Vivonne Bay', state: 'SA', lat: -35.9746, lon: 137.2030, coastBearing: 180, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Pennington Bay', state: 'SA', lat: -35.8536, lon: 137.7398, coastBearing: 170, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Stokes Bay', state: 'SA', lat: -35.6240, lon: 137.2006, coastBearing: 350, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Hanson Bay', state: 'SA', lat: -36.0170, lon: 136.8534, coastBearing: 220, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },

    // SA - Yorke Peninsula
    { name: 'Chinamans Beach, Yorke Peninsula', state: 'SA', lat: -35.0000, lon: 136.9167, coastBearing: 200, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Corny Point', state: 'SA', lat: -34.8989, lon: 137.0190, coastBearing: 260, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'West Cape', state: 'SA', lat: -35.1667, lon: 136.8000, coastBearing: 240, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Pondalowie Bay, Innes NP', state: 'SA', lat: -35.2298, lon: 136.8333, coastBearing: 210, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Trespassers, Point Margaret', state: 'SA', lat: -35.3667, lon: 136.9667, coastBearing: 210, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },

    // SA - Eyre Peninsula & far west
    { name: 'Venus Bay, Eyre Peninsula', state: 'SA', lat: -33.2495, lon: 134.6835, coastBearing: 200, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Blackfellows Beach, Elliston', state: 'SA', lat: -33.6449, lon: 134.8859, coastBearing: 200, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Cactus Beach, Penong', state: 'SA', lat: -31.9333, lon: 133.2833, coastBearing: 190, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Fowlers Bay', state: 'SA', lat: -32.0056, lon: 132.4454, coastBearing: 190, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },

    // WA - Margaret River region
    { name: 'Margaret River (Main Break)', state: 'WA', lat: -33.9669, lon: 114.9825, coastBearing: 260, difficulty: 'advanced', bestTimes: ['dawn', 'morning'], breakType: 'r' },
    { name: 'Rivermouth, Margaret River', state: 'WA', lat: -33.9781, lon: 114.9885, coastBearing: 260, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'The Box, Cape Mentelle', state: 'WA', lat: -33.9550, lon: 114.9911, coastBearing: 260, difficulty: 'advanced', bestTimes: ['dawn', 'morning'], breakType: 'r' },
    { name: 'Yallingup', state: 'WA', lat: -33.6515, lon: 115.0214, coastBearing: 265, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Gracetown', state: 'WA', lat: -33.8619, lon: 114.9885, coastBearing: 262, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Boranup Beach', state: 'WA', lat: -34.1906, lon: 115.0369, coastBearing: 250, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },

    // WA - Perth metro
    { name: 'Trigg Beach', state: 'WA', lat: -31.8784, lon: 115.7515, coastBearing: 260, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Scarborough Beach', state: 'WA', lat: -31.8946, lon: 115.7546, coastBearing: 260, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Leighton Beach', state: 'WA', lat: -32.0240, lon: 115.7505, coastBearing: 258, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Cottesloe Beach', state: 'WA', lat: -31.9956, lon: 115.7511, coastBearing: 258, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Swanbourne', state: 'WA', lat: -31.9749, lon: 115.7540, coastBearing: 258, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'City Beach', state: 'WA', lat: -31.9295, lon: 115.7547, coastBearing: 258, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Secret Harbour', state: 'WA', lat: -32.4128, lon: 115.7458, coastBearing: 250, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },

    // WA - north of Perth
    { name: 'The Spot, Two Rocks', state: 'WA', lat: -31.4960, lon: 115.5798, coastBearing: 260, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Black Beach, Lancelin', state: 'WA', lat: -31.0239, lon: 115.3284, coastBearing: 260, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },

    // WA - South Coast & far south
    { name: 'Ocean Beach, Denmark', state: 'WA', lat: -35.0429, lon: 117.3167, coastBearing: 180, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: "Parrys Beach, Nullaki", state: 'WA', lat: -35.0333, lon: 117.1667, coastBearing: 185, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Middleton Beach, Albany', state: 'WA', lat: -35.0175, lon: 117.9187, coastBearing: 107, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Twilight Beach, Esperance', state: 'WA', lat: -33.8913, lon: 121.8249, coastBearing: 180, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },

    // WA - Coral Coast & far north
    { name: 'Kalbarri', state: 'WA', lat: -27.7097, lon: 114.1611, coastBearing: 260, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Gnaraloo (Tombstones)', state: 'WA', lat: -23.7666, lon: 113.5397, coastBearing: 330, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Red Bluff, Quobba Station', state: 'WA', lat: -24.4167, lon: 113.4167, coastBearing: 260, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Dunes Surf Beach, Ningaloo', state: 'WA', lat: -21.7833, lon: 114.1333, coastBearing: 280, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Wobiri Beach, Exmouth', state: 'WA', lat: -22.0332, lon: 114.1156, coastBearing: 275, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },

    // TAS - Hobart area & Tasman Peninsula
    { name: 'Clifton Beach', state: 'TAS', lat: -42.9895, lon: 147.5307, coastBearing: 150, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Park Beach, Dodges Ferry', state: 'TAS', lat: -42.8152, lon: 147.5145, coastBearing: 150, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Eaglehawk Neck', state: 'TAS', lat: -43.0158, lon: 147.9269, coastBearing: 130, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Shipstern Bluff', state: 'TAS', lat: -43.2091, lon: 147.7526, coastBearing: 170, difficulty: 'advanced', bestTimes: ['dawn', 'morning'], breakType: 'r' },
    { name: 'Marion Bay (The Boneyard)', state: 'TAS', lat: -42.8023, lon: 147.8692, coastBearing: 93, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Cloudy Bay, Bruny Island', state: 'TAS', lat: -43.4166, lon: 147.2344, coastBearing: 170, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },

    // TAS - East Coast
    { name: 'Bicheno', state: 'TAS', lat: -41.8684, lon: 148.2962, coastBearing: 95, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Scamander', state: 'TAS', lat: -41.4664, lon: 148.2662, coastBearing: 95, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Four Mile Creek', state: 'TAS', lat: -41.6167, lon: 148.2833, coastBearing: 95, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Beaumaris', state: 'TAS', lat: -41.6333, lon: 148.2667, coastBearing: 95, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },

    // TAS - North & West Coast
    { name: 'Devonport (Mersey Bluff)', state: 'TAS', lat: -41.1583, lon: 146.3554, coastBearing: 10, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Martha Lavinia, King Island', state: 'TAS', lat: -39.6667, lon: 143.8667, coastBearing: 350, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Ann Bay, Marrawah', state: 'TAS', lat: -40.8894, lon: 144.6976, coastBearing: 280, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: "Green Point, Marrawah", state: 'TAS', lat: -40.9000, lon: 144.7000, coastBearing: 280, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },

    // ---- Additional breaks (Dec 2026 data expansion): positions verified against OpenStreetMap, bearings measured from the real coastline ----
    // NSW - additional breaks
    { name: 'Cabarita Beach', state: 'NSW', lat: -28.3372, lon: 153.5754, coastBearing: 87, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Hastings Point', state: 'NSW', lat: -28.3662, lon: 153.5764, coastBearing: 95, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'p' },
    { name: 'Pottsville Beach', state: 'NSW', lat: -28.3993, lon: 153.5663, coastBearing: 102, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'], breakType: 'b' },
    { name: 'Brunswick Heads', state: 'NSW', lat: -28.5365, lon: 153.5554, coastBearing: 80, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'm' },
    { name: 'The Pass, Byron Bay', state: 'NSW', lat: -28.6392, lon: 153.6273, coastBearing: 20, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'p' },
    { name: 'Broken Head', state: 'NSW', lat: -28.7051, lon: 153.6180, coastBearing: 97, difficulty: 'intermediate', bestTimes: ['dawn', 'morning'], breakType: 'p' },
    { name: 'Suffolk Park', state: 'NSW', lat: -28.6833, lon: 153.6168, coastBearing: 103, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Lighthouse Beach, Ballina', state: 'NSW', lat: -28.8651, lon: 153.5942, coastBearing: 118, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Evans Head', state: 'NSW', lat: -29.1127, lon: 153.4379, coastBearing: 54, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Brooms Head', state: 'NSW', lat: -29.6050, lon: 153.3349, coastBearing: 98, difficulty: 'intermediate', bestTimes: ['dawn', 'morning'], breakType: 'b' },
    { name: 'Wooli', state: 'NSW', lat: -29.8697, lon: 153.2672, coastBearing: 97, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Woolgoolga Beach', state: 'NSW', lat: -30.1078, lon: 153.2009, coastBearing: 80, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Macauleys Headland, Coffs Harbour', state: 'NSW', lat: -30.3111, lon: 153.1475, coastBearing: 105, difficulty: 'intermediate', bestTimes: ['dawn', 'morning'], breakType: 'p' },
    { name: 'Park Beach, Coffs Harbour', state: 'NSW', lat: -30.2946, lon: 153.1402, coastBearing: 90, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'], breakType: 'b' },
    { name: 'Scotts Head', state: 'NSW', lat: -30.7509, lon: 152.9999, coastBearing: 82, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Back Beach, South West Rocks', state: 'NSW', lat: -30.8826, lon: 153.0371, coastBearing: 25, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Hat Head', state: 'NSW', lat: -31.0534, lon: 153.0644, coastBearing: 65, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Point Plomer', state: 'NSW', lat: -31.3148, lon: 152.9755, coastBearing: 102, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'p' },
    { name: 'Lighthouse Beach, Port Macquarie', state: 'NSW', lat: -31.4777, lon: 152.9313, coastBearing: 121, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Flynns Beach, Port Macquarie', state: 'NSW', lat: -31.4413, lon: 152.9261, coastBearing: 66, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'], breakType: 'b' },
    { name: 'Hallidays Point', state: 'NSW', lat: -32.0541, lon: 152.5460, coastBearing: 89, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Seal Rocks Lighthouse Beach', state: 'NSW', lat: -32.4303, lon: 152.5264, coastBearing: 70, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Bar Beach, Newcastle', state: 'NSW', lat: -32.9398, lon: 151.7714, coastBearing: 143, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Nobbys Beach, Newcastle', state: 'NSW', lat: -32.9250, lon: 151.7930, coastBearing: 103, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Redhead Beach', state: 'NSW', lat: -33.0152, lon: 151.7190, coastBearing: 142, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Catherine Hill Bay', state: 'NSW', lat: -33.1525, lon: 151.6307, coastBearing: 101, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Soldiers Beach', state: 'NSW', lat: -33.2928, lon: 151.5630, coastBearing: 143, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'The Entrance Ocean Beach', state: 'NSW', lat: -33.3418, lon: 151.5041, coastBearing: 106, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Bateau Bay', state: 'NSW', lat: -33.3790, lon: 151.4860, coastBearing: 105, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Wamberal Beach', state: 'NSW', lat: -33.4310, lon: 151.4477, coastBearing: 118, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Terrigal Beach', state: 'NSW', lat: -33.4508, lon: 151.4502, coastBearing: 100, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'MacMasters Beach', state: 'NSW', lat: -33.5000, lon: 151.4252, coastBearing: 100, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Putty Beach, Killcare', state: 'NSW', lat: -33.5303, lon: 151.3654, coastBearing: 168, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Palm Beach, Sydney', state: 'NSW', lat: -33.5987, lon: 151.3254, coastBearing: 90, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Whale Beach', state: 'NSW', lat: -33.6121, lon: 151.3315, coastBearing: 95, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Newport Beach', state: 'NSW', lat: -33.6544, lon: 151.3234, coastBearing: 124, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'], breakType: 'b' },
    { name: 'Mona Vale', state: 'NSW', lat: -33.6813, lon: 151.3127, coastBearing: 101, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Collaroy', state: 'NSW', lat: -33.7317, lon: 151.3016, coastBearing: 67, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Long Reef', state: 'NSW', lat: -33.7384, lon: 151.3123, coastBearing: 89, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'p' },
    { name: 'Freshwater', state: 'NSW', lat: -33.7808, lon: 151.2917, coastBearing: 108, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'], breakType: 'b' },
    { name: 'Queenscliff', state: 'NSW', lat: -33.7864, lon: 151.2910, coastBearing: 92, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Tamarama', state: 'NSW', lat: -33.8995, lon: 151.2733, coastBearing: 118, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Bronte', state: 'NSW', lat: -33.9043, lon: 151.2687, coastBearing: 114, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Coogee', state: 'NSW', lat: -33.9210, lon: 151.2582, coastBearing: 112, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'], breakType: 'b' },
    { name: 'Malabar', state: 'NSW', lat: -33.9671, lon: 151.2538, coastBearing: 102, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Garie Beach', state: 'NSW', lat: -34.1719, lon: 151.0664, coastBearing: 148, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Stanwell Park', state: 'NSW', lat: -34.2291, lon: 150.9917, coastBearing: 133, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Austinmer', state: 'NSW', lat: -34.3059, lon: 150.9362, coastBearing: 121, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Bulli Beach', state: 'NSW', lat: -34.3429, lon: 150.9236, coastBearing: 103, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Bellambi', state: 'NSW', lat: -34.3770, lon: 150.9220, coastBearing: 107, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Towradgi', state: 'NSW', lat: -34.3869, lon: 150.9137, coastBearing: 125, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Shellharbour', state: 'NSW', lat: -34.5834, lon: 150.8734, coastBearing: 62, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Warilla Beach', state: 'NSW', lat: -34.5565, lon: 150.8683, coastBearing: 111, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Bombo Beach', state: 'NSW', lat: -34.6593, lon: 150.8547, coastBearing: 81, difficulty: 'intermediate', bestTimes: ['dawn', 'morning'], breakType: 'r' },
    { name: 'Werri Beach', state: 'NSW', lat: -34.7362, lon: 150.8345, coastBearing: 112, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Gerroa', state: 'NSW', lat: -34.7640, lon: 150.8267, coastBearing: 117, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Shoalhaven Heads', state: 'NSW', lat: -34.8537, lon: 150.7504, coastBearing: 97, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Culburra Beach', state: 'NSW', lat: -34.9179, lon: 150.7658, coastBearing: 83, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'], breakType: 'b' },
    { name: 'Narrawallee', state: 'NSW', lat: -35.3161, lon: 150.4714, coastBearing: 82, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Bawley Point', state: 'NSW', lat: -35.5067, lon: 150.4016, coastBearing: 72, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Broulee', state: 'NSW', lat: -35.8506, lon: 150.1778, coastBearing: 110, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'], breakType: 'b' },
    { name: 'Moruya Heads', state: 'NSW', lat: -35.9076, lon: 150.1519, coastBearing: 79, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Bermagui', state: 'NSW', lat: -36.4258, lon: 150.0838, coastBearing: 72, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    // QLD - additional breaks
    { name: 'Tugun', state: 'QLD', lat: -28.1436, lon: 153.4981, coastBearing: 53, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Bilinga', state: 'QLD', lat: -28.1572, lon: 153.5111, coastBearing: 45, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Tallebudgera Creek Mouth', state: 'QLD', lat: -28.0971, lon: 153.4626, coastBearing: 59, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'm' },
    { name: 'Miami Beach', state: 'QLD', lat: -28.0686, lon: 153.4453, coastBearing: 75, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Nobbys Beach, Gold Coast', state: 'QLD', lat: -28.0467, lon: 153.4397, coastBearing: 79, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Broadbeach', state: 'QLD', lat: -28.0294, lon: 153.4361, coastBearing: 81, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Sunshine Beach', state: 'QLD', lat: -26.4287, lon: 153.1084, coastBearing: 101, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'], breakType: 'b' },
    { name: 'Tea Tree Bay, Noosa', state: 'QLD', lat: -26.3795, lon: 153.1040, coastBearing: 5, difficulty: 'intermediate', bestTimes: ['dawn', 'morning'], breakType: 'p' },
    { name: 'Marcus Beach', state: 'QLD', lat: -26.4351, lon: 153.1070, coastBearing: 101, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'], breakType: 'b' },
    { name: 'Mudjimba', state: 'QLD', lat: -26.6168, lon: 153.1024, coastBearing: 85, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Point Cartwright', state: 'QLD', lat: -26.6749, lon: 153.1157, coastBearing: 46, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'p' },
    { name: 'Dicky Beach', state: 'QLD', lat: -26.7720, lon: 153.1373, coastBearing: 83, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'], breakType: 'b' },
    { name: 'Woorim, Bribie Island', state: 'QLD', lat: -27.0752, lon: 153.2064, coastBearing: 81, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Rainbow Beach', state: 'QLD', lat: -25.9039, lon: 153.0957, coastBearing: 59, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    // VIC - additional breaks
    { name: 'Cyrils, Flinders', state: 'VIC', lat: -38.4834, lon: 145.0173, coastBearing: 185, difficulty: 'intermediate', bestTimes: ['dawn', 'morning'], breakType: 'r' },
    { name: 'Big Left, Flinders', state: 'VIC', lat: -38.4832, lon: 145.0011, coastBearing: 177, difficulty: 'advanced', bestTimes: ['dawn', 'morning'], breakType: 'r' },
    { name: 'Gunnery, Flinders', state: 'VIC', lat: -38.4839, lon: 145.0197, coastBearing: 190, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'r' },
    { name: 'The Farm, Flinders', state: 'VIC', lat: -38.4847, lon: 145.0292, coastBearing: 140, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'r' },
    { name: 'Meanos, Flinders', state: 'VIC', lat: -38.4845, lon: 145.0331, coastBearing: 129, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'r' },
    { name: 'Cape Schanck', state: 'VIC', lat: -38.4927, lon: 144.8931, coastBearing: 206, difficulty: 'advanced', bestTimes: ['dawn', 'morning'], breakType: 'r' },
    { name: 'Fishermans Beach, Torquay', state: 'VIC', lat: -38.3310, lon: 144.3287, coastBearing: 126, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'], breakType: 'b' },
    { name: 'Point Impossible', state: 'VIC', lat: -38.3054, lon: 144.3781, coastBearing: 145, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'r' },
    { name: 'Point Addis', state: 'VIC', lat: -38.3953, lon: 144.2541, coastBearing: 148, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'p' },
    { name: 'Urquharts Bluff', state: 'VIC', lat: -38.4376, lon: 144.1308, coastBearing: 138, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Fairhaven', state: 'VIC', lat: -38.4734, lon: 144.0425, coastBearing: 145, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Wye River', state: 'VIC', lat: -38.6415, lon: 143.8943, coastBearing: 131, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Killarney Beach', state: 'VIC', lat: -38.3574, lon: 142.3066, coastBearing: 173, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'East Beach, Port Fairy', state: 'VIC', lat: -38.3910, lon: 142.2548, coastBearing: 120, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Barwon Heads Bluff Beach', state: 'VIC', lat: -38.2894, lon: 144.4913, coastBearing: 165, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Lakes Entrance Ocean Beach', state: 'VIC', lat: -37.8870, lon: 147.9857, coastBearing: 160, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Cape Conran', state: 'VIC', lat: -37.8065, lon: 148.7410, coastBearing: 147, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    // SA - additional breaks
    { name: 'Boomer Beach, Port Elliot', state: 'SA', lat: -35.5429, lon: 138.6356, coastBearing: 144, difficulty: 'advanced', bestTimes: ['dawn', 'morning'], breakType: 'r' },
    { name: 'Aldinga Beach', state: 'SA', lat: -35.2807, lon: 138.4429, coastBearing: 281, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Port Noarlunga Reef', state: 'SA', lat: -35.1498, lon: 138.4679, coastBearing: 269, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'r' },
    { name: 'Fishery Bay, Port Lincoln', state: 'SA', lat: -34.9472, lon: 135.6704, coastBearing: 195, difficulty: 'intermediate', bestTimes: ['dawn', 'morning'], breakType: 'r' },
    // WA - additional breaks
    { name: 'Cowaramup Bay', state: 'WA', lat: -33.8655, lon: 114.9827, coastBearing: 282, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Smiths Beach, Yallingup', state: 'WA', lat: -33.6604, lon: 115.0142, coastBearing: 311, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Injidup Beach', state: 'WA', lat: -33.6971, lon: 114.9897, coastBearing: 300, difficulty: 'intermediate', bestTimes: ['dawn', 'morning'], breakType: 'b' },
    { name: 'Floreat Beach', state: 'WA', lat: -31.9250, lon: 115.7547, coastBearing: 272, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'North Beach, Perth', state: 'WA', lat: -31.8669, lon: 115.7523, coastBearing: 269, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Burns Beach', state: 'WA', lat: -31.7190, lon: 115.7098, coastBearing: 247, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Yanchep Lagoon', state: 'WA', lat: -31.5478, lon: 115.6224, coastBearing: 238, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Port Beach, Fremantle', state: 'WA', lat: -32.0157, lon: 115.7512, coastBearing: 278, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Bunbury Back Beach', state: 'WA', lat: -33.3107, lon: 115.6358, coastBearing: 300, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    // TAS - additional breaks
    { name: 'Pirates Bay, Eaglehawk Neck', state: 'TAS', lat: -43.0313, lon: 147.9311, coastBearing: 44, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Seven Mile Beach, Hobart', state: 'TAS', lat: -42.8525, lon: 147.5196, coastBearing: 142, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
    { name: 'Boat Harbour Beach', state: 'TAS', lat: -40.9294, lon: 145.6186, coastBearing: 16, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'afternoon'], breakType: 'b' },
  ];

  // User skill has finer-grained tiers than spot difficulty (beginner/intermediate/advanced
  // only, since that's the wave's difficulty, not the surfer's). SKILL_RANK maps each user
  // tier onto the same 0-2 scale as DIFFICULTY_RANK so they stay directly comparable.
  const SKILL_RANK = {
    'first-timer': 0,
    'beginner': 0,
    'competent-chilla': 0.5,
    'intermediate': 1,
    'advanced': 2,
    'expert': 2.5
  };
  const DIFFICULTY_RANK = { beginner: 0, intermediate: 1, advanced: 2 };
  const SKILL_LABELS = {
    'first-timer': 'First-timer',
    'beginner': 'Beginner',
    'competent-chilla': 'Competent Chilla',
    'intermediate': 'Intermediate',
    'advanced': 'Advanced',
    'expert': 'Expert'
  };

  function skillLabel(skill) {
    return SKILL_LABELS[skill] || skill;
  }

  function isNoviceSkill(skill) {
    return skill === 'first-timer' || skill === 'beginner' || skill === 'competent-chilla' || skill === 'intermediate';
  }

  function hashSeed(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
    return h;
  }

  function skillGapPenalty(userSkill, spotDifficulty) {
    const gap = DIFFICULTY_RANK[spotDifficulty] - SKILL_RANK[userSkill];
    if (gap <= 0) return Math.abs(gap) * 6;
    return gap * 30;
  }

  // Wave-size choices are multi-select: a spot matches if its swell fits ANY chosen band.
  // Bands deliberately overlap (e.g. "small" includes "tiny") so ticking either works.
  const WAVE_BANDS = {
    tiny: function (h) { return h <= 0.5; },
    small: function (h) { return h <= 1.0; },
    'chest-head': function (h) { return h >= 1.0 && h <= 1.4; },
    intermediate: function (h) { return h > 1.0 && h <= 1.6; },
    large: function (h) { return h > 1.6; }
  };

  function normalizeWaveTypes(input) {
    const raw = Array.isArray(input.waveTypes) ? input.waveTypes : String(input.waveType || '').split(',');
    return raw.map(function (t) { return String(t).trim(); }).filter(function (t) { return WAVE_BANDS[t]; });
  }

  function waveTypeMatches(waveTypes, swellHeight) {
    if (!waveTypes || !waveTypes.length) return null;
    return waveTypes.some(function (t) { return WAVE_BANDS[t](swellHeight); });
  }

  // Swell-height range (m) each board type is happiest in. A rider can bring several
  // boards, so a spot scores well if at least one of them suits its swell.
  const BOARD_SWELL_RANGE = {
    softboard: [0.2, 1.2],
    longboard: [0.3, 1.3],
    funboard: [0.4, 1.5],
    fish: [0.5, 1.5],
    shortboard: [0.8, 3.0]
  };
  const BOARD_LABELS = { softboard: 'soft-top', longboard: 'longboard', funboard: 'funboard / mid-length', fish: 'fish', shortboard: 'shortboard' };

  function boardFitDistance(board, height) {
    const r = BOARD_SWELL_RANGE[board];
    if (!r) return null;
    if (height < r[0]) return r[0] - height;
    if (height > r[1]) return height - r[1];
    return 0;
  }

  function bestBoardFor(boards, height) {
    let best = null;
    (boards || []).forEach(function (b) {
      const d = boardFitDistance(b, height);
      if (d == null) return;
      if (!best || d < best.distance) best = { board: b, distance: d };
    });
    return best;
  }

  // Clean = light wind (any direction) or a not-too-strong offshore.
  function isClean(spot) {
    return spot.wind.kmh <= 10 || (spot.wind.quality === 'offshore' && spot.wind.kmh <= 37);
  }

  function scoreSpot(spot, input, seed) {
    let score = 100;
    score -= skillGapPenalty(input.skill, spot.difficulty);
    if (spot.bestTimes.indexOf(input.preferredTime) !== -1) score += 18;
    if (spot.wind.quality === 'offshore') score += 12;
    if (spot.wind.quality === 'onshore') score -= 14;
    const wantsMatch = waveTypeMatches(input.waveTypes, spot.swell.height);
    if (wantsMatch === true) score += 22;
    if (wantsMatch === false) score -= 18;
    const boardFit = bestBoardFor(input.boards, spot.swell.height);
    if (boardFit) score += boardFit.distance === 0 ? 10 : -Math.min(14, Math.round(boardFit.distance * 14));
    score += (seed % 9) - 4;
    return score;
  }

  const STINGER_SEASON_MONTHS = [10, 11, 0, 1, 2, 3, 4]; // Nov–May (0-indexed)
  const STINGER_STATES = ['QLD', 'NT'];

  function buildWarnings(spot, input) {
    const warnings = [];
    const gap = DIFFICULTY_RANK[spot.difficulty] - SKILL_RANK[input.skill];
    if (gap >= 2) {
      warnings.push(`${spot.name} typically suits ${spot.difficulty} surfers. Conditions may be more powerful than you're used to — consider going with someone experienced or choosing a mellower alternate below.`);
    }
    if (spot.swell.height >= 1.8 && isNoviceSkill(input.skill)) {
      warnings.push(`Swell is running around ${spot.swell.height}m today — bigger than average. Sit further inside and give right of way to more experienced surfers.`);
    }
    if (spot.wind.quality === 'onshore') {
      warnings.push('Wind is onshore right now, so it will be choppier than the forecast swell suggests. Best before midday if it swings offshore later.');
    }
    if (spot.wind.speed >= 48) {
      warnings.push(`Wind is ${spot.wind.kmh} km/h — storm-force (BOM Storm Warning range, 48+ knots). These are dangerous, unsurfable conditions regardless of swell or direction. Do not paddle out.`);
    } else if (spot.wind.speed >= 34) {
      warnings.push(`Wind is ${spot.wind.kmh} km/h — gale-force (BOM Gale Warning range, 34+ knots). Conditions will be genuinely dangerous and extremely rough no matter which way the wind is blowing. Strongly reconsider surfing.`);
    } else if (spot.wind.speed >= 25) {
      warnings.push(`Wind is ${spot.wind.kmh} km/h — Strong Wind Warning range for coastal waters (25+ knots). Expect rough, blown-out conditions and real difficulty paddling, even if the direction looks favourable.`);
    }
    if ((input.waveTypes || []).indexOf('large') !== -1 && isNoviceSkill(input.skill)) {
      warnings.push(`You've asked for large, advanced waves, but you're at ${skillLabel(input.skill)} level. Barrels and bigger swell take a lot of experience to surf safely — build up gradually or go with someone advanced who can help you judge it.`);
    }
    if (spot.swell.period <= 8 && spot.swell.height >= 1.0) {
      warnings.push(`This swell has a short period (${spot.swell.period}s) — expect a punchier, dumping shore break rather than a rolling wave. Time your entry and exit carefully.`);
    }
    if (spot.tideDirection === 'falling' && spot.swell.height >= 1.2) {
      warnings.push('Tide is going out with decent swell running — rip currents commonly strengthen on an outgoing tide, especially near rocks, points, or channels. Know how to spot and escape a rip before heading out.');
    }
    if (STINGER_STATES.indexOf(spot.state) !== -1) {
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + input.dayOffset);
      if (STINGER_SEASON_MONTHS.indexOf(targetDate.getMonth()) !== -1) {
        warnings.push(`${spot.state} coastal waters are in marine stinger season (November–May) — a stinger suit is strongly recommended.`);
      }
    }
    if (spot.swell.height >= 2.5) {
      warnings.push(`Swell is running around ${spot.swell.height}m — genuinely large for any level. Only paddle out if you're confident handling size, and never surf alone in big swell.`);
    }
    if (spot.waterTemp < 15) {
      warnings.push(`Water is ${spot.waterTemp}°C — cold enough that fatigue and reduced grip strength set in faster than expected. Dress appropriately and keep an eye on session length.`);
    }
    return warnings;
  }

  function buildMatchReasons(spot, input) {
    return {
      skillMatch: DIFFICULTY_RANK[spot.difficulty] - SKILL_RANK[input.skill] <= 0,
      windOffshore: spot.wind.quality === 'offshore',
      waveTypeMatch: waveTypeMatches(input.waveTypes, spot.swell.height) === true,
      bestTimeMatch: spot.bestTimes.indexOf(input.preferredTime) !== -1
    };
  }

  function recommendBoard(input, top) {
    const BOARD_BY_SKILL = {
      'first-timer': { lengthFt: 8.0, type: 'Soft-top longboard' },
      'beginner': { lengthFt: 7.5, type: 'Longboard or soft-top funboard' },
      'competent-chilla': { lengthFt: 7.0, type: 'Funboard or mid-length' },
      'intermediate': { lengthFt: 6.5, type: 'Mid-length or fish' },
      'advanced': { lengthFt: 6.0, type: 'Shortboard' },
      'expert': { lengthFt: 5.8, type: 'Performance shortboard' }
    };
    const pick = BOARD_BY_SKILL[input.skill] || BOARD_BY_SKILL.intermediate;
    const lengthFt = pick.lengthFt;
    const type = pick.type;
    const owns = input.boards || [];
    const swell = top && top.swell ? top.swell.height : null;

    let note;
    if (!owns.length) {
      note = `You haven't picked a board — a ${type.toLowerCase()} suits your level and these conditions.`;
    } else {
      const fit = swell != null ? bestBoardFor(owns, swell) : null;
      if (fit && fit.distance === 0) {
        note = `Take your ${BOARD_LABELS[fit.board]} — it suits today's ${swell}m swell best of the boards you picked.`;
      } else if (fit) {
        note = `Your ${BOARD_LABELS[fit.board]} is the closest fit of the boards you picked, but it isn't ideal for ${swell}m swell — a ${type.toLowerCase()} would be better if you can borrow or rent one.`;
      } else {
        note = `Take the board you're most comfortable on — a ${type.toLowerCase()} suits your level.`;
      }
    }

    return { lengthFt: lengthFt, type: type, note: note };
  }

  function recommendWax(waterTemp) {
    if (waterTemp >= 25) return { band: 'Tropical', note: 'Hard wax, minimal tack needed.' };
    if (waterTemp >= 20) return { band: 'Warm', note: 'Standard warm-water wax.' };
    if (waterTemp >= 16) return { band: 'Cool', note: 'Cool-water wax for extra grip.' };
    return { band: 'Cold', note: 'Cold-water wax — softer, tackier for numb-finger days.' };
  }

  function recommendWetsuit(waterTemp) {
    if (waterTemp >= 24) return { suit: 'Boardshorts / rash vest', note: 'No suit needed — sun protection is the main concern.' };
    if (waterTemp >= 20) return { suit: 'Springsuit or 3/2mm steamer', note: 'Light coverage is enough for most sessions.' };
    if (waterTemp >= 17) return { suit: '3/2mm or 4/3mm steamer', note: 'Add boots if you run cold.' };
    if (waterTemp >= 14) return { suit: '4/3mm steamer + boots', note: 'Consider a hood for long sessions.' };
    return { suit: '5/4mm steamer + boots, gloves, hood', note: 'Full winter coverage — limit sessions to avoid getting chilled.' };
  }

  function simulateTide(spotName, dayOffset, hour) {
    const seed = hashSeed(spotName);
    const hoursFromToday = dayOffset * 24 + hour;
    const phaseOffsetHours = (seed % 745) / 100;
    const cyclePos = ((hoursFromToday + phaseOffsetHours) % 12.42) / 12.42;
    const heightFraction = (1 - Math.cos(cyclePos * 2 * Math.PI)) / 2;
    const rising = cyclePos < 0.5;
    let phase = 'mid';
    if (heightFraction < 0.3) phase = 'low';
    else if (heightFraction > 0.7) phase = 'high';
    const hoursUntilTurn = rising ? (0.5 - cyclePos) * 12.42 : (1 - cyclePos) * 12.42;
    const targetBase = new Date();
    targetBase.setDate(targetBase.getDate() + dayOffset);
    targetBase.setHours(hour, 0, 0, 0);
    const turnTime = new Date(targetBase.getTime() + hoursUntilTurn * 3600000);
    const tideTime = turnTime.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', hour12: true }).replace(' ', '').toLowerCase();
    return { phase: phase, direction: rising ? 'rising' : 'falling', tideTime: tideTime };
  }

  // Many breaks sit within a few km of each other (e.g. the Flinders reefs, the
  // Snapper-to-Kirra run). Allow at most two per ~3 km cluster so the top 5 shows
  // a spread of locations, then backfill if that leaves fewer than 5.
  const CLUSTER_KM = 3;
  const MAX_PER_CLUSTER = 2;

  function pickDiverse(ranked, count) {
    const chosen = [];
    ranked.forEach(function (spot) {
      if (chosen.length >= count) return;
      const nearby = chosen.filter(function (c) {
        return window.Wave4Me.haversineKm(c.lat, c.lon, spot.lat, spot.lon) <= CLUSTER_KM;
      }).length;
      if (nearby < MAX_PER_CLUSTER) chosen.push(spot);
    });
    ranked.forEach(function (spot) {
      if (chosen.length < count && chosen.indexOf(spot) === -1) chosen.push(spot);
    });
    return chosen;
  }

  async function recommend(rawInput) {
    const input = Object.assign({}, rawInput, { waveTypes: normalizeWaveTypes(rawInput) });
    let userCoords = input.userCoords || null;
    let usedFallbackLocation = false;
    if (!userCoords) {
      userCoords = await window.Wave4Me.geocodeLocation(input.location);
    }
    if (!userCoords) usedFallbackLocation = true;

    const candidates = SPOTS.map(function (spot, i) {
      const minutes = userCoords
        ? window.Wave4Me.estimateMinutes(window.Wave4Me.haversineKm(userCoords.lat, userCoords.lon, spot.lat, spot.lon))
        : 15 + i * 5;
      return Object.assign({}, spot, { minutes: minutes });
    });

    const inRange = candidates.filter(function (s) { return s.minutes <= input.maxTravel; });
    const pool = inRange.length ? inRange : candidates.slice().sort(function (a, b) { return a.minutes - b.minutes; }).slice(0, 5);

    const liveResult = await window.Wave4Me.fetchLiveConditions(pool, input.dayOffset, input.preferredHour);
    pool.forEach(function (spot) {
      const conditions = liveResult.data.get(spot.name);
      spot.swell = conditions.swell;
      spot.wind = conditions.wind;
      spot.waterTemp = conditions.waterTemp;
      spot.buoyVerified = conditions.buoyVerified || null;
      const tide = simulateTide(spot.name, input.dayOffset, input.preferredHour);
      spot.tide = tide.phase;
      spot.tideDirection = tide.direction;
      spot.tideTime = tide.tideTime;
    });

    // "Only clean conditions": keep spots with light or offshore wind. If none qualify,
    // fall back to everything and tell the user, rather than returning nothing.
    let scoringPool = pool;
    let cleanFallback = false;
    if (input.cleanOnly) {
      const clean = pool.filter(isClean);
      if (clean.length) scoringPool = clean;
      else cleanFallback = true;
    }

    const seedBase = hashSeed((input.location || '') + input.preferredTime + input.skill);
    const scored = scoringPool.map(function (spot, i) {
      return { spot: spot, score: scoreSpot(spot, input, seedBase + i * 7) };
    }).sort(function (a, b) { return b.score - a.score; });

    const entryBySpot = new Map(scored.map(function (entry) { return [entry.spot, entry]; }));
    let diverseSpots = pickDiverse(scored.map(function (entry) { return entry.spot; }), scored.length);

    // The range filter above uses straight-line distance, which badly underestimates
    // drives that go around water (e.g. Flinders to Phillip Island). Check real driving
    // times for the strongest candidates and drop any that are actually out of range.
    let usedRealRouting = false;
    const routeCandidates = diverseSpots.slice(0, 12);
    const realMinutes = await window.Wave4Me.fetchRealMinutes(userCoords, routeCandidates);
    if (realMinutes) {
      routeCandidates.forEach(function (spot) {
        const m = realMinutes.get(spot.name);
        if (m != null) {
          spot.minutes = m;
          usedRealRouting = true;
        }
      });
      if (inRange.length) {
        const withinReach = diverseSpots.filter(function (spot) {
          return routeCandidates.indexOf(spot) === -1 || spot.minutes <= input.maxTravel * 1.1;
        });
        if (withinReach.length) diverseSpots = withinReach;
      }
    }

    const diverse = diverseSpots.map(function (spot) { return entryBySpot.get(spot); });
    const top = diverseSpots[0];

    let usedRealTide = false;
    const realTide = await window.Wave4Me.fetchRealTide(top, input.dayOffset, input.preferredHour);
    if (realTide) {
      top.tide = realTide.phase;
      top.tideDirection = realTide.direction;
      top.tideTime = realTide.tideTime;
      usedRealTide = true;
    }

    return {
      filteredOutCount: candidates.length - pool.length,
      usedFallback: inRange.length === 0,
      usedLiveData: liveResult.usedLiveData,
      usedFallbackLocation: usedFallbackLocation,
      usedRealTide: usedRealTide,
      usedRealRouting: usedRealRouting,
      cleanOnly: !!input.cleanOnly,
      cleanFallback: cleanFallback,
      ranked: diverse,
      top: top,
      matchReasons: buildMatchReasons(top, input),
      warnings: buildWarnings(top, input),
      board: recommendBoard(input, top),
      wax: recommendWax(top.waterTemp),
      wetsuit: recommendWetsuit(top.waterTemp)
    };
  }

  function getSpotByNames(names) {
    const wanted = names || [];
    return SPOTS.filter(function (spot) { return wanted.indexOf(spot.name) !== -1; });
  }

  function getAllSpots() {
    return SPOTS.slice();
  }

  /*
   * Spot descriptions are generated entirely from data already in SPOTS
   * (coastBearing, difficulty, bestTimes, state) — no invented local
   * knowledge. A per-name seed picks between honest phrasing variants so
   * hundreds of spots don't all read identically, without any two spots' facts
   * getting mixed up.
   */
  function hashSeed(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) { h = (h * 31 + str.charCodeAt(i)) >>> 0; }
    return h;
  }

  function degToCompassWord(deg) {
    const dirs = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
    return dirs[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
  }

  const BREAK_WORDS = { b: 'beach break', r: 'reef break', p: 'point break', m: 'river-mouth or bar break' };

  const OPENERS = [
    function (name, state, facing, kind) { return `${name} is a ${facing}-facing ${kind} on the ${state} coast.`; },
    function (name, state, facing, kind) { return `On the ${state} coast, ${name} is a ${facing}-facing ${kind}.`; },
    function (name, state, facing, kind) { return `${name} sits on the ${state} coast, a ${kind} facing out to the ${facing}.`; },
    function (name, state, facing, kind) { return `Facing ${facing}, ${name} is a ${kind} on the ${state} coast.`; }
  ];

  const DIFFICULTY_SENTENCES = {
    beginner: [
      "It's an easygoing, forgiving wave that suits newer surfers.",
      "It's a friendly, low-pressure spot for building confidence.",
      "It's a gentle, welcoming break for surfers still finding their feet."
    ],
    intermediate: [
      "It's a step up that rewards a bit of experience.",
      "It's punchier than a beginner beach break — worth having a few sessions under your belt first.",
      "It's a solid test for an intermediate surfer, without being intimidating."
    ],
    advanced: [
      "It's a serious wave, best left to experienced surfers.",
      "It's a heavier, more technical break — not the place to be learning.",
      "It demands respect and rewards experience over enthusiasm."
    ]
  };

  function timeSentence(bestTimes, offshore) {
    const key = bestTimes.slice().join(',');
    if (key === 'dawn,morning') {
      return `Look for a light ${offshore} wind and get there early — it tends to fade once the wind swings onshore later in the day.`;
    }
    if (key === 'dawn,morning,afternoon') {
      return `A light ${offshore} wind keeps it clean for most of the day, aside from the usual midday lull.`;
    }
    if (key === 'dawn,morning,midday,afternoon') {
      return `With a light ${offshore} wind it holds its shape from dawn right through the afternoon — one of the more consistent options nearby.`;
    }
    return `A light ${offshore} wind is the ideal, so check conditions before you head out.`;
  }

  function describeSpot(spot) {
    const seed = hashSeed(spot.name);
    const facing = degToCompassWord(spot.coastBearing);
    const offshore = degToCompassWord((spot.coastBearing + 180) % 360);
    const kind = BREAK_WORDS[spot.breakType] || 'break';
    const opener = OPENERS[seed % OPENERS.length](spot.name, spot.state, facing, kind);
    const diffOptions = DIFFICULTY_SENTENCES[spot.difficulty] || DIFFICULTY_SENTENCES.intermediate;
    const diffLine = diffOptions[Math.floor(seed / OPENERS.length) % diffOptions.length];
    const timeLine = timeSentence(spot.bestTimes, offshore);
    const hardBottom = (spot.breakType === 'r' || spot.breakType === 'p')
      ? ' Reef and rock bottoms are unforgiving — stay within your ability and check the swell size first.'
      : '';
    return `${opener} ${diffLine} ${timeLine}${hardBottom}`;
  }

  window.Wave4Me = window.Wave4Me || {};
  window.Wave4Me.recommend = recommend;
  window.Wave4Me.simulateTide = simulateTide;
  window.Wave4Me.getSpotByNames = getSpotByNames;
  window.Wave4Me.getAllSpots = getAllSpots;
  window.Wave4Me.describeSpot = describeSpot;
})();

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
    { name: 'Byron Bay (Main Beach)', state: 'NSW', lat: -28.6474, lon: 153.6020, coastBearing: 40, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Wategos Beach', state: 'NSW', lat: -28.6389, lon: 153.6273, coastBearing: 20, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Lennox Head', state: 'NSW', lat: -28.7897, lon: 153.5964, coastBearing: 100, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Angourie', state: 'NSW', lat: -29.4692, lon: 153.3419, coastBearing: 95, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Crescent Head', state: 'NSW', lat: -31.1953, lon: 152.9836, coastBearing: 100, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Nambucca Heads', state: 'NSW', lat: -30.6431, lon: 153.0053, coastBearing: 95, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Diggers Beach, Coffs Harbour', state: 'NSW', lat: -30.2795, lon: 153.1436, coastBearing: 90, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Crowdy Head', state: 'NSW', lat: -31.8371, lon: 152.7508, coastBearing: 95, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Boomerang Beach', state: 'NSW', lat: -32.3600, lon: 152.5400, coastBearing: 100, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Merewether Beach, Newcastle', state: 'NSW', lat: -32.9436, lon: 151.7802, coastBearing: 95, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Manly Beach', state: 'NSW', lat: -33.7969, lon: 151.2882, coastBearing: 80, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Bondi Beach', state: 'NSW', lat: -33.8908, lon: 151.2743, coastBearing: 110, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'North Cronulla', state: 'NSW', lat: -34.0522, lon: 151.1544, coastBearing: 110, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'City Beach, Wollongong', state: 'NSW', lat: -34.4278, lon: 150.8931, coastBearing: 100, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Seven Mile Beach', state: 'NSW', lat: -34.8000, lon: 150.7500, coastBearing: 110, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Mollymook Beach', state: 'NSW', lat: -35.3500, lon: 150.4750, coastBearing: 110, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Merimbula', state: 'NSW', lat: -36.8970, lon: 149.9070, coastBearing: 110, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Kingscliff', state: 'NSW', lat: -28.2500, lon: 153.5750, coastBearing: 85, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Shelly Beach, Ballina', state: 'NSW', lat: -28.8833, lon: 153.5833, coastBearing: 100, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Town Beach, Port Macquarie', state: 'NSW', lat: -31.4333, lon: 152.9167, coastBearing: 95, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'One Mile Beach, Forster', state: 'NSW', lat: -32.1833, lon: 152.5167, coastBearing: 100, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Avoca Beach', state: 'NSW', lat: -33.4667, lon: 151.4333, coastBearing: 100, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Kiama Surf Beach', state: 'NSW', lat: -34.6667, lon: 150.8667, coastBearing: 105, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Old Bar Beach', state: 'NSW', lat: -31.9833, lon: 152.6167, coastBearing: 100, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Currarong, Jervis Bay', state: 'NSW', lat: -34.9167, lon: 150.7667, coastBearing: 110, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Tathra Beach', state: 'NSW', lat: -36.7333, lon: 149.9833, coastBearing: 115, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Pambula Beach', state: 'NSW', lat: -36.9500, lon: 149.9000, coastBearing: 110, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },

    // NSW - North Coast
    { name: 'Yamba Main Beach', state: 'NSW', lat: -29.4333, lon: 153.3500, coastBearing: 90, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Sawtell', state: 'NSW', lat: -30.3717, lon: 153.1067, coastBearing: 90, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Emerald Beach', state: 'NSW', lat: -30.2350, lon: 153.1650, coastBearing: 90, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Valla Beach', state: 'NSW', lat: -30.6167, lon: 153.0167, coastBearing: 95, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },

    // NSW - Sydney
    { name: 'Narrabeen', state: 'NSW', lat: -33.7167, lon: 151.3000, coastBearing: 90, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Dee Why', state: 'NSW', lat: -33.7550, lon: 151.2917, coastBearing: 85, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Curl Curl', state: 'NSW', lat: -33.7783, lon: 151.2900, coastBearing: 85, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Maroubra', state: 'NSW', lat: -33.9500, lon: 151.2583, coastBearing: 105, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Shark Island, Cronulla', state: 'NSW', lat: -34.0550, lon: 151.1600, coastBearing: 105, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },

    // NSW - Central Coast
    { name: 'Umina Beach', state: 'NSW', lat: -33.5500, lon: 151.3167, coastBearing: 100, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Forresters Beach', state: 'NSW', lat: -33.4500, lon: 151.4500, coastBearing: 95, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Copacabana', state: 'NSW', lat: -33.4767, lon: 151.4467, coastBearing: 95, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },

    // NSW - Illawarra
    { name: 'Thirroul Beach', state: 'NSW', lat: -34.3167, lon: 150.9167, coastBearing: 95, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Sandon Point', state: 'NSW', lat: -34.3583, lon: 150.9083, coastBearing: 95, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Port Kembla Beach', state: 'NSW', lat: -34.4833, lon: 150.9167, coastBearing: 100, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Windang Island', state: 'NSW', lat: -34.5333, lon: 150.8667, coastBearing: 100, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Black Rock (Aussie Pipe)', state: 'NSW', lat: -34.5500, lon: 150.8600, coastBearing: 100, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: "Killalea (The Farm)", state: 'NSW', lat: -34.6167, lon: 150.8500, coastBearing: 105, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Minnamurra (Mystics)', state: 'NSW', lat: -34.6333, lon: 150.8433, coastBearing: 105, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },

    // NSW - Far South Coast
    { name: 'Wreck Bay', state: 'NSW', lat: -35.1667, lon: 150.6833, coastBearing: 110, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Ulladulla Bombie', state: 'NSW', lat: -35.3550, lon: 150.4800, coastBearing: 110, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Merimbula Bar', state: 'NSW', lat: -36.9000, lon: 149.9100, coastBearing: 110, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },

    // QLD - Gold Coast
    { name: 'Snapper Rocks', state: 'QLD', lat: -28.1656, lon: 153.5502, coastBearing: 75, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Rainbow Bay', state: 'QLD', lat: -28.1683, lon: 153.5483, coastBearing: 78, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Greenmount Point', state: 'QLD', lat: -28.1683, lon: 153.5417, coastBearing: 80, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Kirra', state: 'QLD', lat: -28.1611, lon: 153.5347, coastBearing: 80, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Duranbah', state: 'QLD', lat: -28.1697, lon: 153.5476, coastBearing: 75, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Burleigh Heads', state: 'QLD', lat: -28.0967, lon: 153.4548, coastBearing: 80, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Currumbin Alley', state: 'QLD', lat: -28.1339, lon: 153.4869, coastBearing: 78, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Palm Beach', state: 'QLD', lat: -28.1117, lon: 153.4633, coastBearing: 85, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Mermaid Beach', state: 'QLD', lat: -28.0433, lon: 153.4367, coastBearing: 88, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Surfers Paradise', state: 'QLD', lat: -28.0023, lon: 153.4310, coastBearing: 90, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'The Spit, Main Beach', state: 'QLD', lat: -27.9600, lon: 153.4283, coastBearing: 90, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Narrowneck', state: 'QLD', lat: -27.9767, lon: 153.4267, coastBearing: 90, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'South Stradbroke Island', state: 'QLD', lat: -27.8667, lon: 153.4167, coastBearing: 90, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Cylinder Beach, North Stradbroke Island', state: 'QLD', lat: -27.4308, lon: 153.5378, coastBearing: 60, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Point Lookout, North Stradbroke Island', state: 'QLD', lat: -27.4324, lon: 153.5423, coastBearing: 90, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Noosa First Point', state: 'QLD', lat: -26.3979, lon: 153.1042, coastBearing: 70, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Coolum Beach', state: 'QLD', lat: -26.5333, lon: 153.0967, coastBearing: 95, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Peregian Beach', state: 'QLD', lat: -26.4767, lon: 153.0967, coastBearing: 92, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Maroochydore (Pincushion)', state: 'QLD', lat: -26.6500, lon: 153.1067, coastBearing: 95, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Mooloolaba', state: 'QLD', lat: -26.6833, lon: 153.1200, coastBearing: 95, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Alexandra Headland', state: 'QLD', lat: -26.6725, lon: 153.1042, coastBearing: 95, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Kings Beach, Caloundra', state: 'QLD', lat: -26.8007, lon: 153.1391, coastBearing: 90, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Fingal Head', state: 'QLD', lat: -28.2000, lon: 153.5667, coastBearing: 90, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Double Island Point', state: 'QLD', lat: -25.9333, lon: 153.1833, coastBearing: 80, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Agnes Water / 1770', state: 'QLD', lat: -24.2167, lon: 151.9000, coastBearing: 95, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Lammermoor Beach, Yeppoon', state: 'QLD', lat: -23.1167, lon: 150.7333, coastBearing: 75, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Bargara', state: 'QLD', lat: -24.8167, lon: 152.4667, coastBearing: 90, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },

    // NT
    { name: 'Nightcliff Beach, Darwin', state: 'NT', lat: -12.3833, lon: 130.8333, coastBearing: 330, difficulty: 'beginner', bestTimes: ['dawn', 'morning'] },

    // VIC - Surf Coast (Torquay to Aireys Inlet)
    { name: 'Bells Beach', state: 'VIC', lat: -38.3730, lon: 144.2810, coastBearing: 190, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Jan Juc', state: 'VIC', lat: -38.3390, lon: 144.3011, coastBearing: 185, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Winkipop', state: 'VIC', lat: -38.3746, lon: 144.2789, coastBearing: 190, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Torquay Front Beach', state: 'VIC', lat: -38.3300, lon: 144.3250, coastBearing: 175, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Cosy Corner, Torquay', state: 'VIC', lat: -38.3350, lon: 144.3200, coastBearing: 180, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Anglesea', state: 'VIC', lat: -38.4000, lon: 144.1833, coastBearing: 185, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Guvvos Beach, Aireys Inlet', state: 'VIC', lat: -38.4583, lon: 144.0958, coastBearing: 180, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Lorne', state: 'VIC', lat: -38.5417, lon: 143.9750, coastBearing: 175, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Point Lonsdale', state: 'VIC', lat: -38.2867, lon: 144.6083, coastBearing: 180, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: '13th Beach, Barwon Heads', state: 'VIC', lat: -38.2944, lon: 144.4889, coastBearing: 178, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Ocean Grove', state: 'VIC', lat: -38.2667, lon: 144.5167, coastBearing: 175, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },

    // VIC - further west Great Ocean Road / Warrnambool / Portland
    { name: 'Apollo Bay', state: 'VIC', lat: -38.7500, lon: 143.6700, coastBearing: 170, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Johanna Beach', state: 'VIC', lat: -38.7667, lon: 143.3667, coastBearing: 185, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: "Logans Beach, Warrnambool", state: 'VIC', lat: -38.4000, lon: 142.5100, coastBearing: 180, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'The Flume, Warrnambool', state: 'VIC', lat: -38.3900, lon: 142.4900, coastBearing: 180, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: "Levys Beach, Warrnambool", state: 'VIC', lat: -38.3800, lon: 142.4800, coastBearing: 180, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Yellow Rock, Portland', state: 'VIC', lat: -38.3200, lon: 141.5500, coastBearing: 195, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Shelley Beach, Portland', state: 'VIC', lat: -38.3600, lon: 141.4300, coastBearing: 205, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Crumpets, Portland', state: 'VIC', lat: -38.3333, lon: 141.6000, coastBearing: 200, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Cape Bridgewater', state: 'VIC', lat: -38.3833, lon: 141.4167, coastBearing: 210, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },

    // VIC - Mornington Peninsula
    { name: 'Sorrento Back Beach', state: 'VIC', lat: -38.3400, lon: 144.7500, coastBearing: 170, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Portsea Back Beach', state: 'VIC', lat: -38.3167, lon: 144.7167, coastBearing: 170, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Rye Ocean Beach', state: 'VIC', lat: -38.3833, lon: 144.8167, coastBearing: 175, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'St Andrews Beach', state: 'VIC', lat: -38.4000, lon: 144.8667, coastBearing: 175, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Gunnamatta Beach', state: 'VIC', lat: -38.3833, lon: 144.9500, coastBearing: 175, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Point Leo', state: 'VIC', lat: -38.4333, lon: 145.0500, coastBearing: 170, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Flinders Ocean Beach', state: 'VIC', lat: -38.4667, lon: 145.0333, coastBearing: 175, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },

    // VIC - Phillip Island
    { name: 'Woolamai Beach, Phillip Island', state: 'VIC', lat: -38.5273, lon: 145.3178, coastBearing: 170, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Smiths Beach, Phillip Island', state: 'VIC', lat: -38.5167, lon: 145.2333, coastBearing: 175, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Summerlands Beach, Phillip Island', state: 'VIC', lat: -38.5083, lon: 145.1583, coastBearing: 180, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Cat Bay, Phillip Island', state: 'VIC', lat: -38.5167, lon: 145.1917, coastBearing: 170, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Shelly Beach, Phillip Island', state: 'VIC', lat: -38.4900, lon: 145.2500, coastBearing: 165, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'YCW Beach, Phillip Island', state: 'VIC', lat: -38.5000, lon: 145.2200, coastBearing: 175, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },

    // VIC - Gippsland
    { name: 'Kilcunda', state: 'VIC', lat: -38.5667, lon: 145.5167, coastBearing: 175, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'The Oaks, Cape Paterson', state: 'VIC', lat: -38.6767, lon: 145.6117, coastBearing: 175, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Sandy Point, Inverloch', state: 'VIC', lat: -38.6333, lon: 145.7167, coastBearing: 175, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Venus Bay', state: 'VIC', lat: -38.6667, lon: 145.7833, coastBearing: 165, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Pearl Point, Venus Bay', state: 'VIC', lat: -38.6800, lon: 145.7900, coastBearing: 170, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Bastion Point, Mallacoota', state: 'VIC', lat: -37.5667, lon: 149.7500, coastBearing: 150, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },

    // SA - Adelaide metro
    { name: 'Glenelg', state: 'SA', lat: -34.9800, lon: 138.5117, coastBearing: 260, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Christies Beach', state: 'SA', lat: -35.1333, lon: 138.4667, coastBearing: 260, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Moana', state: 'SA', lat: -35.2167, lon: 138.4667, coastBearing: 250, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Sellicks Beach', state: 'SA', lat: -35.3167, lon: 138.4667, coastBearing: 240, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },

    // SA - Fleurieu Peninsula
    { name: 'Middleton Point', state: 'SA', lat: -35.5167, lon: 138.7667, coastBearing: 190, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Waitpinga Beach', state: 'SA', lat: -35.6167, lon: 138.4833, coastBearing: 195, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Chiton Rocks, Victor Harbor', state: 'SA', lat: -35.5667, lon: 138.6167, coastBearing: 185, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Horseshoe Bay, Port Elliot', state: 'SA', lat: -35.5333, lon: 138.6833, coastBearing: 180, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Goolwa Beach', state: 'SA', lat: -35.5000, lon: 138.7833, coastBearing: 190, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },

    // SA - Kangaroo Island
    { name: 'Vivonne Bay', state: 'SA', lat: -35.9833, lon: 137.1667, coastBearing: 180, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Pennington Bay', state: 'SA', lat: -35.8167, lon: 137.8167, coastBearing: 170, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Stokes Bay', state: 'SA', lat: -35.7167, lon: 137.2167, coastBearing: 350, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Hanson Bay', state: 'SA', lat: -35.9500, lon: 136.8167, coastBearing: 220, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },

    // SA - Yorke Peninsula
    { name: 'Chinamans Beach, Yorke Peninsula', state: 'SA', lat: -35.0000, lon: 136.9167, coastBearing: 200, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Corny Point', state: 'SA', lat: -34.9000, lon: 137.0167, coastBearing: 260, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'West Cape', state: 'SA', lat: -35.1667, lon: 136.8000, coastBearing: 240, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Pondalowie Bay, Innes NP', state: 'SA', lat: -35.3667, lon: 136.9333, coastBearing: 210, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Trespassers, Point Margaret', state: 'SA', lat: -35.3667, lon: 136.9667, coastBearing: 210, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },

    // SA - Eyre Peninsula & far west
    { name: 'Venus Bay, Eyre Peninsula', state: 'SA', lat: -33.2500, lon: 134.6833, coastBearing: 200, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Blackfellows Beach, Elliston', state: 'SA', lat: -33.6500, lon: 134.9000, coastBearing: 200, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Cactus Beach, Penong', state: 'SA', lat: -31.9333, lon: 133.2833, coastBearing: 190, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Fowlers Bay', state: 'SA', lat: -31.9833, lon: 132.4667, coastBearing: 190, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },

    // WA - Margaret River region
    { name: 'Margaret River (Main Break)', state: 'WA', lat: -33.9667, lon: 114.9833, coastBearing: 260, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Rivermouth, Margaret River', state: 'WA', lat: -33.9750, lon: 114.9917, coastBearing: 260, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'The Box, Cape Mentelle', state: 'WA', lat: -33.9583, lon: 114.9950, coastBearing: 260, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Yallingup', state: 'WA', lat: -33.6500, lon: 115.0167, coastBearing: 265, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Gracetown', state: 'WA', lat: -33.8667, lon: 115.0000, coastBearing: 262, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Boranup Beach', state: 'WA', lat: -34.0333, lon: 115.0333, coastBearing: 250, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },

    // WA - Perth metro
    { name: 'Trigg Beach', state: 'WA', lat: -31.8783, lon: 115.7519, coastBearing: 260, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Scarborough Beach', state: 'WA', lat: -31.8944, lon: 115.7569, coastBearing: 260, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Leighton Beach', state: 'WA', lat: -31.9550, lon: 115.7517, coastBearing: 258, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Cottesloe Beach', state: 'WA', lat: -31.9956, lon: 115.7514, coastBearing: 258, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Swanbourne', state: 'WA', lat: -31.9750, lon: 115.7550, coastBearing: 258, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'City Beach', state: 'WA', lat: -31.9394, lon: 115.7561, coastBearing: 258, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Secret Harbour', state: 'WA', lat: -32.5667, lon: 115.6967, coastBearing: 250, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },

    // WA - north of Perth
    { name: 'The Spot, Two Rocks', state: 'WA', lat: -31.5000, lon: 115.5667, coastBearing: 260, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Black Beach, Lancelin', state: 'WA', lat: -31.0233, lon: 115.3267, coastBearing: 260, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },

    // WA - South Coast & far south
    { name: 'Ocean Beach, Denmark', state: 'WA', lat: -35.0500, lon: 117.3167, coastBearing: 180, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: "Parrys Beach, Nullaki", state: 'WA', lat: -35.0333, lon: 117.1667, coastBearing: 185, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Middleton Beach, Albany', state: 'WA', lat: -35.0167, lon: 117.9167, coastBearing: 175, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Twilight Beach, Esperance', state: 'WA', lat: -33.8833, lon: 121.8500, coastBearing: 180, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },

    // WA - Coral Coast & far north
    { name: 'Kalbarri', state: 'WA', lat: -27.7167, lon: 114.1667, coastBearing: 260, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Gnaraloo (Tombstones)', state: 'WA', lat: -23.7667, lon: 113.5333, coastBearing: 260, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Red Bluff, Quobba Station', state: 'WA', lat: -24.4167, lon: 113.4167, coastBearing: 260, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Dunes Surf Beach, Ningaloo', state: 'WA', lat: -21.7833, lon: 114.1333, coastBearing: 280, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Wobiri Beach, Exmouth', state: 'WA', lat: -22.0333, lon: 114.1167, coastBearing: 275, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },

    // TAS - Hobart area & Tasman Peninsula
    { name: 'Clifton Beach', state: 'TAS', lat: -42.9833, lon: 147.5000, coastBearing: 150, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Park Beach, Dodges Ferry', state: 'TAS', lat: -42.8167, lon: 147.5167, coastBearing: 150, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },
    { name: 'Eaglehawk Neck', state: 'TAS', lat: -43.0167, lon: 147.9333, coastBearing: 130, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Shipstern Bluff', state: 'TAS', lat: -43.1667, lon: 147.9167, coastBearing: 170, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Marion Bay (The Boneyard)', state: 'TAS', lat: -42.8333, lon: 147.9167, coastBearing: 140, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Cloudy Bay, Bruny Island', state: 'TAS', lat: -43.4167, lon: 147.2333, coastBearing: 170, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },

    // TAS - East Coast
    { name: 'Bicheno', state: 'TAS', lat: -41.8667, lon: 148.3000, coastBearing: 95, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Scamander', state: 'TAS', lat: -41.4667, lon: 148.2500, coastBearing: 95, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Four Mile Creek', state: 'TAS', lat: -41.6167, lon: 148.2833, coastBearing: 95, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Beaumaris', state: 'TAS', lat: -41.6333, lon: 148.2667, coastBearing: 95, difficulty: 'beginner', bestTimes: ['dawn', 'morning', 'midday', 'afternoon'] },

    // TAS - North & West Coast
    { name: 'Devonport (Mersey Bluff)', state: 'TAS', lat: -41.1833, lon: 146.3667, coastBearing: 10, difficulty: 'intermediate', bestTimes: ['dawn', 'morning', 'afternoon'] },
    { name: 'Martha Lavinia, King Island', state: 'TAS', lat: -39.6667, lon: 143.8667, coastBearing: 350, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: 'Ann Bay, Marrawah', state: 'TAS', lat: -40.9167, lon: 144.7167, coastBearing: 280, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] },
    { name: "Green Point, Marrawah", state: 'TAS', lat: -40.9000, lon: 144.7000, coastBearing: 280, difficulty: 'advanced', bestTimes: ['dawn', 'morning'] }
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

  function waveTypeMatches(waveType, swellHeight) {
    if (waveType === 'small') return swellHeight <= 1.0;
    if (waveType === 'intermediate') return swellHeight > 1.0 && swellHeight <= 1.6;
    if (waveType === 'large') return swellHeight > 1.6;
    return null;
  }

  function scoreSpot(spot, input, seed) {
    let score = 100;
    score -= skillGapPenalty(input.skill, spot.difficulty);
    if (spot.bestTimes.indexOf(input.preferredTime) !== -1) score += 18;
    if (spot.wind.quality === 'offshore') score += 12;
    if (spot.wind.quality === 'onshore') score -= 14;
    const wantsMatch = waveTypeMatches(input.waveType, spot.swell.height);
    if (wantsMatch === true) score += 22;
    if (wantsMatch === false) score -= 18;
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
      warnings.push(`Wind is ${spot.wind.speed}kn — storm-force (BOM Storm Warning range). These are dangerous, unsurfable conditions regardless of swell or direction. Do not paddle out.`);
    } else if (spot.wind.speed >= 34) {
      warnings.push(`Wind is ${spot.wind.speed}kn — gale-force (BOM Gale Warning range). Conditions will be genuinely dangerous and extremely rough no matter which way the wind is blowing. Strongly reconsider surfing.`);
    } else if (spot.wind.speed >= 25) {
      warnings.push(`Wind is ${spot.wind.speed}kn — Strong Wind Warning range for coastal waters. Expect rough, blown-out conditions and real difficulty paddling, even if the direction looks favourable.`);
    }
    if (input.waveType === 'large' && isNoviceSkill(input.skill)) {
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
      waveTypeMatch: waveTypeMatches(input.waveType, spot.swell.height) === true,
      bestTimeMatch: spot.bestTimes.indexOf(input.preferredTime) !== -1
    };
  }

  function recommendBoard(input) {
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
    const ownsMatch = owns.some(function (b) {
      if (type.toLowerCase().indexOf('longboard') !== -1) return b === 'longboard' || b === 'funboard';
      if (type.toLowerCase().indexOf('mid-length') !== -1 || type.toLowerCase().indexOf('fish') !== -1) return b === 'funboard' || b === 'fish';
      return b === 'shortboard';
    });

    return {
      lengthFt: lengthFt,
      type: type,
      note: ownsMatch
        ? `Grab the board you've already got that's closest to ${lengthFt}' — good match for today.`
        : `You don't have a ${type.toLowerCase()} listed — worth renting or borrowing one for these conditions.`
    };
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

  async function recommend(input) {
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

    const seedBase = hashSeed((input.location || '') + input.preferredTime + input.skill);
    const scored = pool.map(function (spot, i) {
      return { spot: spot, score: scoreSpot(spot, input, seedBase + i * 7) };
    }).sort(function (a, b) { return b.score - a.score; });

    const top = scored[0].spot;
    const shown = scored.slice(0, 5).map(function (entry) { return entry.spot; });

    let usedRealTide = false;
    const realTide = await window.Wave4Me.fetchRealTide(top, input.dayOffset, input.preferredHour);
    if (realTide) {
      top.tide = realTide.phase;
      top.tideDirection = realTide.direction;
      top.tideTime = realTide.tideTime;
      usedRealTide = true;
    }

    let usedRealRouting = false;
    const realMinutes = await window.Wave4Me.fetchRealMinutes(userCoords, shown);
    if (realMinutes) {
      shown.forEach(function (spot) {
        const m = realMinutes.get(spot.name);
        if (m != null) {
          spot.minutes = m;
          usedRealRouting = true;
        }
      });
    }

    return {
      filteredOutCount: candidates.length - pool.length,
      usedFallback: inRange.length === 0,
      usedLiveData: liveResult.usedLiveData,
      usedFallbackLocation: usedFallbackLocation,
      usedRealTide: usedRealTide,
      usedRealRouting: usedRealRouting,
      ranked: scored,
      top: top,
      matchReasons: buildMatchReasons(top, input),
      warnings: buildWarnings(top, input),
      board: recommendBoard(input),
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
   * 176 spots don't all read identically, without any two spots' facts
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

  const OPENERS = [
    function (name, state, facing) { return `${name} is a ${facing}-facing break on the ${state} coast.`; },
    function (name, state, facing) { return `On the ${state} coast, ${name} faces ${facing}.`; },
    function (name, state, facing) { return `${name} sits on the ${state} coast, facing out to the ${facing}.`; },
    function (name, state, facing) { return `Facing ${facing}, ${name} is one of the spots dotted along the ${state} coast.`; }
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
    const opener = OPENERS[seed % OPENERS.length](spot.name, spot.state, facing);
    const diffOptions = DIFFICULTY_SENTENCES[spot.difficulty] || DIFFICULTY_SENTENCES.intermediate;
    const diffLine = diffOptions[Math.floor(seed / OPENERS.length) % diffOptions.length];
    const timeLine = timeSentence(spot.bestTimes, offshore);
    return `${opener} ${diffLine} ${timeLine}`;
  }

  window.Wave4Me = window.Wave4Me || {};
  window.Wave4Me.recommend = recommend;
  window.Wave4Me.simulateTide = simulateTide;
  window.Wave4Me.getSpotByNames = getSpotByNames;
  window.Wave4Me.getAllSpots = getAllSpots;
  window.Wave4Me.describeSpot = describeSpot;
})();

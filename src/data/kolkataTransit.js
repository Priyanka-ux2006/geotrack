export const KOLKATA_RAILWAY_STATIONS = [
  { id: 'HWH', code: 'HWH', name: 'Howrah Junction', zone: 'Eastern / South Eastern', lat: 22.5839, lon: 88.3426, note: 'Major intercity terminus serving Eastern & South Eastern lines.' },
  { id: 'SDAH', code: 'SDAH', name: 'Sealdah Railway Station', zone: 'Eastern Railway', lat: 22.5675, lon: 88.3712, note: 'High-frequency suburban & express hub.' },
  { id: 'KOAA', code: 'KOAA', name: 'Kolkata Railway Station (Chitpur)', zone: 'Eastern Railway', lat: 22.6015, lon: 88.3849, note: 'Terminal for north-bound express & international services.' },
  { id: 'SHM', code: 'SHM', name: 'Shalimar Railway Station', zone: 'South Eastern Railway', lat: 22.5567, lon: 88.3168, note: 'Key terminal for south- & west-bound trains.' },
  { id: 'BDC', code: 'BDC', name: 'Bidhan Nagar Road', zone: 'Eastern Railway', lat: 22.5896, lon: 88.3939, note: 'Suburban station near Salt Lake & Ultadanga.' },
  { id: 'DDJ', code: 'DDJ', name: 'Dum Dum Junction', zone: 'Eastern Railway', lat: 22.6213, lon: 88.3932, note: 'Major suburban & Metro interchange.' },
];

export const KOLKATA_AIRPORTS = [
  {
    id: 'CCU',
    code: 'CCU',
    name: 'Netaji Subhas Chandra Bose International Airport',
    city: 'Kolkata',
    terminals: 'Integrated Terminal (Domestic & International)',
    lat: 22.6547,
    lon: 88.4467,
    note: 'Live flight status, gates, and aircraft positions require an aviation API feed (e.g. AviationStack / OpenSky).',
  },
];

export const KOLKATA_METRO_LINES = [
  {
    id: 'blue',
    name: 'Blue Line (Line 1)',
    color: '#2563eb',
    route: 'Dakshineswar – Kavi Subhash (New Garia)',
    stations: [
      { name: 'Dakshineswar', lat: 22.6549, lon: 88.3575 },
      { name: 'Dum Dum', lat: 22.6213, lon: 88.3932, interchange: 'Suburban Rail' },
      { name: 'Shyambazar', lat: 22.6017, lon: 88.3736 },
      { name: 'Esplanade', lat: 22.5649, lon: 88.3512, interchange: 'Green Line / Bus Hub' },
      { name: 'Park Street', lat: 22.5553, lon: 88.3504 },
      { name: 'Kalighat', lat: 22.5177, lon: 88.3458 },
      { name: 'Tollygunge (Mahanayak Uttam Kumar)', lat: 22.4951, lon: 88.3456 },
      { name: 'Kavi Subhash (New Garia)', lat: 22.4735, lon: 88.3982, interchange: 'Orange Line / Suburban Rail' },
    ],
  },
  {
    id: 'green',
    name: 'Green Line (Line 2)',
    color: '#16a34a',
    route: 'Howrah Maidan – Salt Lake Sector V',
    stations: [
      { name: 'Howrah Maidan', lat: 22.5829, lon: 88.3292 },
      { name: 'Howrah', lat: 22.5839, lon: 88.3426, interchange: 'Railway Junction' },
      { name: 'Esplanade', lat: 22.5649, lon: 88.3512, interchange: 'Blue Line' },
      { name: 'Sealdah', lat: 22.5675, lon: 88.3712, interchange: 'Railway Station' },
      { name: 'Karunamoyee', lat: 22.5861, lon: 88.4216, interchange: 'Bus Terminus' },
      { name: 'Salt Lake Sector V', lat: 22.5735, lon: 88.4331, interchange: 'IT Hub / Orange Line' },
    ],
  },
  {
    id: 'purple',
    name: 'Purple Line (Line 3)',
    color: '#9333ea',
    route: 'Joka – Majerhat',
    stations: [
      { name: 'Joka', lat: 22.4518, lon: 88.3029 },
      { name: 'Thakurpukur', lat: 22.4638, lon: 88.3075 },
      { name: 'Taratala', lat: 22.5076, lon: 88.3168 },
      { name: 'Majerhat', lat: 22.5177, lon: 88.3257, interchange: 'Suburban Rail' },
    ],
  },
  {
    id: 'orange',
    name: 'Orange Line (Line 6)',
    color: '#f97316',
    route: 'Kavi Subhash – Hemanta Mukhopadhyay (Ruby)',
    stations: [
      { name: 'Kavi Subhash', lat: 22.4735, lon: 88.3982, interchange: 'Blue Line' },
      { name: 'Satyajit Ray', lat: 22.4876, lon: 88.4041 },
      { name: 'Jyotirindra Nandi', lat: 22.4979, lon: 88.4036 },
      { name: 'Hemanta Mukhopadhyay (Ruby)', lat: 22.5137, lon: 88.4015 },
    ],
  },
];

export const KOLKATA_BUS_TERMINALS = [
  { id: 'esplanade', name: 'Esplanade Bus Terminus', area: 'Central Kolkata', lat: 22.5646, lon: 88.3522, operator: 'WBTC / Private Operators', note: 'Major hub connecting North, South, Howrah, and Salt Lake corridors.' },
  { id: 'karunamoyee', name: 'Karunamoyee Bus Terminus', area: 'Salt Lake', lat: 22.5861, lon: 88.4216, operator: 'WBTC / CSTC', note: 'Primary bus terminus serving Salt Lake, New Town, and airport routes.' },
  { id: 'howrah-bus', name: 'Howrah Station Bus Terminus', area: 'Howrah', lat: 22.5831, lon: 88.3421, operator: 'WBTC / SBSTC / Private', note: 'Adjacent to Howrah Junction railway station.' },
  { id: 'babughat', name: 'Babughat Bus Terminus', area: 'Strand Road', lat: 22.5679, lon: 88.3413, operator: 'Long-distance & City Operators', note: 'Regional and intercity bus departure hub.' },
  { id: 'garia', name: 'Garia (Kavi Subhash) Bus Stand', area: 'South Kolkata', lat: 22.4734, lon: 88.3976, operator: 'WBTC / Private', note: 'Connects EM Bypass, Jadavpur, and southern suburbs.' },
];

export const KOLKATA_AUTO_STANDS = [
  { id: 'newtown-gate', name: 'Newtown Gate Auto Stand', category: 'Main Stand', lat: 22.5768, lon: 88.4317, routes: 'Salt Lake Sector V, Karunamoyee, Biswa Bangla Gate' },
  { id: 'ultima', name: 'Ultadanga Auto Stand', category: 'Railway / Metro', lat: 22.5922, lon: 88.3917, routes: 'Salt Lake, Karunamoyee, Shyambazar' },
  { id: 'sealdah-auto', name: 'Sealdah Station Auto Stand', category: 'Railway', lat: 22.5679, lon: 88.3719, routes: 'College Street, Esplanade, Park Circus' },
  { id: 'esplanade-auto', name: 'Esplanade Metro Auto Stand', category: 'Metro / Bus', lat: 22.5648, lon: 88.3516, routes: 'Park Street, Sealdah, Babughat' },
  { id: 'ccu-auto', name: 'Airport Gate 2 / 3 Auto Stand', category: 'Airport', lat: 22.6486, lon: 88.4388, routes: 'Kaikhali, Chinar Park, Dum Dum' },
];

// Download hero and food photos for the destination guides from Wikimedia Commons
// (replacing the retired S3 bucket) and save them as optimized WebP in
// images/destinations/, with attribution in images/destinations/credits.json.
//
// Only freely licensed files are used (CC0, CC BY, CC BY-SA, public domain), and
// curated categories are searched first: Featured pictures, then Quality images.
// Existing images are kept; delete a file (and its credits entry) to re-fetch it,
// or set ONLY=slug-kind[,slug-kind] to re-fetch specific ones.
// Run by .github/workflows/fetch-destination-images.yml (needs `sharp`).
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const OUT = path.join(__dirname, '..', 'site', 'images', 'destinations');
const CREDITS = path.join(OUT, 'credits.json');
const API = 'https://commons.wikimedia.org/w/api.php';
const UA = 'LoveAndLayoversSite/1.0 (https://www.loveandlayover.in; theloveandlayover@gmail.com)';

// Search terms per image, best first
const WANT = {
  'canada-hero': ["Moraine Lake", "Lake Louise", "Peyto Lake", "Banff National Park"],
  'canada-food': ["Food Poutine Closeup", "Poutine - 2017-10"],
  'jordan-hero': ["Al-Khazneh", "Petra Treasury", "Wadi Rum", "Ad Deir Petra"],
  'jordan-food': ["Hummus etc"],
  'south-africa-hero': ["Camps Bay", "Cape Point", "Boulders Beach penguins", "Cape Town waterfront"],
  'south-africa-food': ["Bunny chow", "Bobotie", "Malva pudding"],
  'kenya-hero': ["Maasai Mara wildebeest migration", "Masai Mara", "Amboseli elephants"],
  'kenya-food': ["Kenyan chapati", "Ugali sukuma wiki", "Mandazi", "Pilau Kenya"],
  'brunei-hero': ["Omar Ali Saifuddien Mosque", "Kampong Ayer", "Jame' Asr Hassanil Bolkiah Mosque"],
  'brunei-food': ["Ambuyat", "Bruneian cuisine", "Gadong night market"],
  'laos-hero': ["Kuang Si Falls", "Luang Prabang Mekong", "Wat Xieng Thong"],
  'laos-food': ["Luang Prabang morning market", "Tam mak hoong", "Khao niao Laos", "Lao cuisine dishes"],
  'armenia-hero': ["Khor Virap Ararat", "Tatev Monastery", "Geghard monastery"],
  'armenia-food': ["Lavash", "Armenian lavash", "Dolma Armenia", "Gata Armenian"],
  'kyrgyzstan-hero': ["Issyk-Kul lake mountains", "Ala Archa National Park", "Song-Kul yurt"],
  'kyrgyzstan-food': ["Ashlan-fu in Karakol", "Kymyz"],
  'fiji-hero': ["Mamanuca Islands", "Yasawa Islands", "Fiji beach"],
  'seychelles-hero': ["Anse Source d'Argent", "La Digue", "Anse Lazio"],
  'seychelles-food': ["Sir Selwyn Selwyn-Clarke Market", "Victoria market Seychelles", "Coco de mer"],
  'new-zealand-hero': ["Milford Sound", "Lake Wakatipu", "Mitre Peak"],
  'new-zealand-food': ["Pavlova with fruit", "Pavlova meringue dessert", "Hokey pokey ice cream"],
  'mauritius-hero': ["Le Morne Brabant", "Mauritius beach", "Chamarel waterfall"],
  'mauritius-food': ["Dholl puri", "Mauritian cuisine", "Gateau piment"],
  'austria-hero': ["Hallstatt", "Schönbrunn Palace", "Vienna State Opera"],
  'austria-food': ["Apfelstrudel", "Sachertorte", "Wiener Schnitzel"],
  'netherlands-hero': ["Kinderdijk", "Amsterdam canal", "Keukenhof", "Zaanse Schans"],
  'netherlands-food': ["Poffertjes", "Gouda cheese", "Dutch cheese market"],
  'united-kingdom-hero': ["Tower Bridge", "Palace of Westminster", "Big Ben"],
  'united-kingdom-food': ["Fish and chips", "Full breakfast", "Scone"],
  'switzerland-hero': ["Lauterbrunnen valley", "Matterhorn", "Lake Lucerne", "Oeschinensee"],
  'switzerland-food': ["Cheese fondue", "Fondue", "Raclette", "Rösti"],
  'singapore-hero': ['Marina Bay Sands skyline', 'Singapore skyline night', 'Gardens by the Bay'],
  'singapore-food': ['Laksa', 'Hainanese chicken rice', 'Chilli crab', 'Satay'],
  'japan-hero': ['Chureito Pagoda', 'Kiyomizu-dera', 'Fushimi Inari', 'Mount Fuji'],
  'thailand-hero': ['Wat Arun', 'Phi Phi islands', 'Bangkok temple'],
  'vietnam-hero': ['Ha Long Bay', 'Halong Bay', 'Hoi An'],
  'south-korea-hero': ['Gyeongbokgung', 'Seoul skyline', 'Bukchon Hanok Village'],
  'india-hero': ['Taj Mahal', 'Hawa Mahal', 'Jaipur'],
  'india-food': ['Thali', 'Indian cuisine', 'Masala dosa'],
  'indonesia-hero': ['Borobudur', 'Mount Bromo', 'Prambanan'],
  'indonesia-food': ['Nasi goreng', 'Rendang', 'Gado-gado'],
  'bintan-hero': ['Bintan Island beach', 'Lagoi Bintan', 'Bintan Island', 'Bintan Resorts'],
  'buddha-tooth-relic-hero': ['Buddha Tooth Relic Temple Singapore', 'Buddha Tooth Relic Temple and Museum', 'Chinatown Singapore temple'],
  'sultan-mosque-hero': ['Sultan Mosque Singapore', 'Masjid Sultan Singapore', 'Sultan Mosque Kampong Glam', 'Kampong Glam Singapore'],
  'chinatown-cny-hero': ['Chinatown Singapore Chinese New Year', 'Chinese New Year Chinatown Singapore', 'Chinatown Singapore lanterns', 'Chinatown Singapore'],
  'bali-hero': ['Tegallalang rice terrace', 'Pura Ulun Danu Bratan', 'Bali rice terraces'],
  'bali-food': ['Babi guling', 'Balinese cuisine', 'Nasi campur'],
  'turkey-hero': ['Göreme', 'Cappadocia', 'Hagia Sophia'],
  'turkey-food': ['Baklava', 'Turkish breakfast', 'Kebab'],
  'italy-hero': ['Colosseum Rome', 'Venice Grand Canal', 'Florence cathedral'],
  'italy-food': ['Pizza Margherita', 'Pizza', 'Spaghetti', 'Gelato'],
  'greece-hero': ['Oia Santorini', 'Acropolis of Athens', 'Santorini'],
  'greece-food': ['Greek salad', 'Souvlaki', 'Moussaka'],
  'france-hero': ['Eiffel Tower', 'Paris skyline', 'Mont Saint-Michel'],
  'france-food': ['Croissant', 'Macarons', 'Crêpe'],
  'spain-hero': ['Alhambra', 'Plaza de España', 'Park Güell'],
  'spain-food': ['Paella', 'Tapas', 'Churros'],
  'portugal-hero': ['Lisbon tram', 'Porto Ribeira', 'Belém Tower'],
  'portugal-food': ['Pastéis de nata', 'Pastel de nata', 'Francesinha', 'Bacalhau'],
  'germany-hero': ['Neuschwanstein Castle', 'Brandenburg Gate', 'Rothenburg ob der Tauber'],
  'germany-food': ['Currywurst', 'Schweinshaxe', 'Laugenbrezel', 'Bratwurst'],
  'iceland-hero': ['Skógafoss', 'Seljalandsfoss', 'Kirkjufell'],
  'iceland-food': ['Plokkfiskur', 'Kjötsúpa', 'Pylsur', 'Hákarl', 'Skyr'],
  'mexico-hero': ['Chichen Itza', 'Teotihuacan', 'Mexico City Zocalo'],
  'mexico-food': ['Tacos al pastor', 'Tacos', 'Guacamole'],
  'peru-hero': ['Machu Picchu', 'Rainbow Mountain Peru', 'Cusco'],
  'peru-food': ['Ceviche', 'Peruvian cuisine', 'Lomo saltado'],
  'egypt-hero': ['Giza pyramids', 'Pyramids of Giza', 'Abu Simbel'],
  'egypt-food': ['Koshary', 'Egyptian cuisine', 'Ful medames'],
  'malaysia-hero': ['Petronas Twin Towers', 'Petronas Towers', 'Kuala Lumpur skyline', 'Batu Caves'],
  'malaysia-food': ['Nasi lemak', 'Roti canai', 'Char kway teow'],
  'australia-hero': ['Sydney Opera House', 'Uluru', 'Twelve Apostles'],
  // Singapore blog posts
  'pongal-hero': ['Pongal pot', 'Pongal pots', 'Thai Pongal', 'Pongal cooking', 'Pongal kolam', 'Sugarcane Pongal'],
  'little-india-hero': ['Sri Veeramakaliamman', 'Little India Arcade', 'Deepavali Little India', 'Tekka Centre'],
  'universal-studios-singapore-hero': ['Universal Globe', 'Universal Studios Singapore globe', 'Universal Studios Singapore entrance', 'Resorts World Sentosa'],
  'sentosa-hero': ['Palawan Beach', 'Siloso Beach', 'Tanjong Beach', 'Sentosa Island'],
  'gardens-by-the-bay-hero': ['Supertree Grove', 'Gardens by the Bay'],
  'jewel-changi-hero': ['Jewel Changi Airport', 'Rain Vortex', 'Changi Airport'],
  'merlion-hero': ['Merlion Park', 'Merlion Singapore', 'Merlion'],
  'singapore-zoo-hero': ['Singapore Zoo', 'River Wonders', 'Night Safari Singapore', 'S.E.A. Aquarium'],
  'johor-causeway-hero': ['Johor–Singapore Causeway', 'Johor-Singapore Causeway', 'Woodlands Checkpoint', 'Johor Bahru skyline'],
  'batam-hero': ['Barelang', 'Tengku Fisabilillah', 'Batam Centre', 'Batam harbour', 'Batam ferry', 'Masjid Raya Batam', 'Nongsa', 'Duta Maitreya'],
  'singapore-cbd-hero': ['Marina Bay Financial Centre', 'Raffles Place skyline', 'Singapore financial district', 'Singapore CBD', 'Central Business District Singapore', 'Raffles Place'],
  'singapore-port-hero': ['Port of Singapore', 'Tanjong Pagar Container Terminal', 'Keppel Harbour', 'Pasir Panjang Terminal'],
  'one-north-hero': ['Fusionopolis', 'One-north', 'Biopolis Singapore', 'Mapletree Business City'],
  'singapore-hospital-hero': ['Khoo Teck Puat Hospital', 'Tan Tock Seng Hospital', 'Changi General Hospital', 'Ng Teng Fong', 'National University Hospital', 'Sengkang General Hospital', 'Bowyer Block'],
  'singapore-hdb-hero': ['HDB flats', 'HDB estate', 'Pinnacle@Duxton', 'Tiong Bahru'],
  'clarke-quay-hero': ['Boat Quay', 'Clarke Quay at night', 'Singapore River', 'Clarke Quay'],
  'sri-lanka-hero': ['Nine Arch Bridge', 'Sigiriya Rock', 'Galle Fort lighthouse', 'Sigiriya'],
  'sri-lanka-food': ['Sri Lankan rice and curry', 'Rice and curry', 'Egg hopper', 'Hoppers', 'Kottu'],
  'maldives-hero': ['Maldives water villa', 'Maldives island', 'Maldives resort', 'Maldives beach'],
  'maldives-food': ['Mas huni', 'Garudhiya', 'Maldivian cuisine', 'Maldivian food'],
  'dubai-hero': ['Dubai Marina', 'Dubai skyline', 'Downtown Dubai', 'Burj Khalifa'],
  'dubai-food': ['Luqaimat', 'Machboos', 'Emirati cuisine', 'Arabic coffee', 'Shawarma'],
  'nepal-hero': ['Boudhanath', 'Phewa Lake', 'Swayambhunath', 'Annapurna'],
  'nepal-food': ['Dal bhat', 'Momo (food)', 'Momos', 'Newari cuisine'],
  'bhutan-hero': ['Paro Taktsang', 'Tiger\'s Nest', 'Punakha Dzong'],
  'bhutan-food': ['Ema datshi', 'Bhutanese cuisine', 'Bhutanese red rice'],
  'hong-kong-hero': ['Victoria Harbour', 'Hong Kong skyline', 'Victoria Peak'],
  'hong-kong-food': ['Dim sum', 'Har gow', 'Egg tart'],
  'philippines-hero': ['Chocolate Hills', 'Kayangan Lake', 'Bacuit Bay', 'El Nido, Palawan'],
  'philippines-food': ['Halo-halo', 'Chicken adobo', 'Sinigang', 'Lechon'],
  'australia-food': ['Pavlova dessert', 'Pavlova (food)', 'Meat pie', 'Lamington'],
  // Central Asia, Caucasus, Gulf and more of East/Southeast Asia
  'azerbaijan-hero': ['Flame Towers', 'Baku skyline', 'Baku Old City', 'Heydar Aliyev Center'],
  'azerbaijan-food': ['Azerbaijani plov', 'Shah plov', 'Azerbaijani cuisine', 'Azerbaijani dolma', 'Pakhlava'],
  'georgia-hero': ['Gergeti Trinity Church', 'Tbilisi Old Town', 'Ananuri', 'Tbilisi skyline'],
  'georgia-food': ['Khachapuri', 'Adjarian khachapuri', 'Khinkali', 'Georgian cuisine'],
  'kazakhstan-hero': ['Big Almaty Lake', 'Kaindy Lake', 'Charyn Canyon', 'Almaty skyline'],
  'kazakhstan-food': ['Baursak', 'Kazakh cuisine', 'Beshbarmak dish', 'Lagman', 'Manti dumplings', 'Samsa'],
  'uzbekistan-hero': ['Registan', 'Samarkand Registan', 'Bukhara Kalyan', 'Khiva Itchan Kala'],
  'uzbekistan-food': ['Plov Uzbek', 'Uzbek plov', 'Samsa', 'Uzbek bread'],
  'cambodia-hero': ['Angkor Wat', 'Angkor Wat sunrise', 'Bayon', 'Ta Prohm'],
  'cambodia-food': ['Fish amok', 'Amok trey', 'Cambodian cuisine', 'Lok lak'],
  'taiwan-hero': ['Taipei 101', 'Jiufen', 'Sun Moon Lake', 'Taroko Gorge'],
  'taiwan-food': ['Taiwanese beef noodle soup', 'Taiwan beef noodle', 'Xiaolongbao', 'Taiwanese cuisine', 'Bubble tea'],
  'qatar-hero': ['Doha skyline', 'Doha skyline at night', 'West Bay, Doha', 'Doha West Bay', 'Museum of Islamic Art, Doha', 'Katara Cultural Village', 'Doha Corniche'],
  'qatar-food': ['Machboos', 'Luqaimat', 'Karak tea', 'Qatari cuisine'],
  'oman-hero': ['Sultan Qaboos Grand Mosque', 'Wadi Shab', 'Nizwa Fort', 'Muttrah Corniche'],
  'oman-food': ['Omani halwa', 'Omani cuisine', 'Omani food', 'Arabic coffee and dates', 'Dates (fruit)', 'Kahwa'],
  'macau-hero': ['Ruins of St. Paul', 'Senado Square', 'Macau Tower', 'Macau skyline'],
  'macau-food': ['Portuguese egg tart', 'Pork chop bun', 'Macanese cuisine', 'Egg tart'],
};

const CATEGORIES = ['Featured_pictures_on_Wikimedia_Commons', 'Quality_images', null];
const FREE = /^(CC0( 1\.0)?|CC BY(-SA)?( \d\.\d)?( [a-z]{2,3})?|Public domain|PD\b.*)$/i;

// Titles that make poor hero/food shots
const SKIP = /interior|ceiling|nave|vault|inflating|aircraft|grumman|hawkeye|portrait|map\b|diagram|logo|stamp|coin|sorrir|smil|geniet|journalist|restaurant|häusle|portland|löwen|relief|facade|takeout|shop|store|juice|mrt|station|philippines|box|van\b|armored|truck|bus\b|minar|delhi|nigeria|mariupol|paris|sichuan|szechuan|\brock\b|beshbarmag|mountain|wedding|marriage/i;

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const stripHtml = (s = '') => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

async function api(params) {
  const url = `${API}?${new URLSearchParams({ format: 'json', origin: '*', ...params })}`;
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`Commons API ${res.status}`);
  return res.json();
}

async function search(term, category, kind) {
  // Match the file title, not just its description text
  const q = `intitle:"${term}"` + (category ? ` incategory:${category}` : '');
  const data = await api({
    action: 'query', generator: 'search', gsrnamespace: '6', gsrsearch: q, gsrlimit: '25',
    prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: kind === 'hero' ? '2000' : '1200',
  });
  const pages = Object.values((data.query && data.query.pages) || {}).sort((a, b) => a.index - b.index);
  for (const p of pages) {
    const ii = p.imageinfo && p.imageinfo[0];
    if (!ii || !/image\/(jpeg|png)/.test(ii.mime)) continue;
    if (SKIP.test(p.title)) continue;
    const meta = ii.extmetadata || {};
    const license = (meta.LicenseShortName && meta.LicenseShortName.value) || '';
    if (!FREE.test(license.trim()) || /NC|ND/.test(license)) continue;
    const ratio = ii.width / ii.height;
    if (kind === 'hero' && (ratio < 1.3 || ratio > 2.2 || ii.width < 1800)) continue;
    if (kind === 'food' && (ratio < 1.0 || ratio > 2 || ii.width < 900)) continue;
    return {
      title: p.title.replace(/^File:/, ''),
      thumb: ii.thumburl || ii.url,
      page: ii.descriptionurl,
      artist: stripHtml(meta.Artist && meta.Artist.value) || 'Unknown',
      license,
      licenseUrl: (meta.LicenseUrl && meta.LicenseUrl.value) || '',
      query: q,
    };
  }
  return null;
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const credits = fs.existsSync(CREDITS) ? JSON.parse(fs.readFileSync(CREDITS, 'utf8')) : {};
  const only = process.env.ONLY ? process.env.ONLY.split(',').map(s => s.trim()) : null;
  const missing = [];

  for (const [key, terms] of Object.entries(WANT)) {
    const file = path.join(OUT, `${key}.webp`);
    if (only ? !only.includes(key) : fs.existsSync(file)) continue;
    const kind = key.endsWith('-hero') ? 'hero' : 'food';

    let pick = null;
    outer: for (const cat of CATEGORIES) {
      for (const term of terms) {
        pick = await search(term, cat, kind);
        await sleep(300);
        if (pick) break outer;
      }
    }
    if (!pick) { missing.push(key); console.log(`✗ ${key}: nothing suitable`); continue; }

    const res = await fetch(pick.thumb, { headers: { 'User-Agent': UA } });
    if (!res.ok) { missing.push(key); console.log(`✗ ${key}: download ${res.status}`); continue; }
    const buf = Buffer.from(await res.arrayBuffer());
    await sharp(buf)
      .rotate()
      .resize({ width: kind === 'hero' ? 1800 : 1000, withoutEnlargement: true })
      .webp({ quality: kind === 'hero' ? 72 : 75 })
      .toFile(file);
    // 640px copies for cards, listings and the credits page
    fs.mkdirSync(path.join(OUT, 'thumbs'), { recursive: true });
    await sharp(file).resize({ width: 640 }).webp({ quality: 70 }).toFile(path.join(OUT, 'thumbs', `${key}.webp`));

    // An older phone copy would show the previous photo: remove it so it's made again below
    fs.rmSync(path.join(OUT, 'm', `${key}.webp`), { force: true });

    const { thumb, ...credit } = pick;
    credits[key] = credit;
    console.log(`✓ ${key}: ${pick.title} — ${pick.artist} (${pick.license})`);
    await sleep(500);
  }

  fs.writeFileSync(CREDITS, JSON.stringify(credits, null, 2) + '\n');
  if (missing.length) console.log(`Missing: ${missing.join(', ')}`);
}

main().then(() => require('./make-mobile-heroes.cjs')()).catch(err => { console.error(err); process.exit(1); });

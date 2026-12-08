import * as Astronomy from 'astronomy-engine';
import { nowInIst } from '../utils/time.js';

const DAY_MS = 86400000;
const NAKSHATRA_SPAN = 360 / 27;

export const PANCHANG_CITIES = {
  varanasi: { name: 'Varanasi', hi: 'वाराणसी', lat: 25.3176, lon: 82.9739 },
  delhi: { name: 'New Delhi', hi: 'नई दिल्ली', lat: 28.6139, lon: 77.209 },
  mumbai: { name: 'Mumbai', hi: 'मुंबई', lat: 19.076, lon: 72.8777 },
  kolkata: { name: 'Kolkata', hi: 'कोलकाता', lat: 22.5726, lon: 88.3639 },
  chennai: { name: 'Chennai', hi: 'चेन्नई', lat: 13.0827, lon: 80.2707 },
  bengaluru: { name: 'Bengaluru', hi: 'बेंगलुरु', lat: 12.9716, lon: 77.5946 },
  hyderabad: { name: 'Hyderabad', hi: 'हैदराबाद', lat: 17.385, lon: 78.4867 },
  pune: { name: 'Pune', hi: 'पुणे', lat: 18.5204, lon: 73.8567 },
  ahmedabad: { name: 'Ahmedabad', hi: 'अहमदाबाद', lat: 23.0225, lon: 72.5714 },
  jaipur: { name: 'Jaipur', hi: 'जयपुर', lat: 26.9124, lon: 75.7873 },
  lucknow: { name: 'Lucknow', hi: 'लखनऊ', lat: 26.8467, lon: 80.9462 },
  prayagraj: { name: 'Prayagraj', hi: 'प्रयागराज', lat: 25.4358, lon: 81.8463 },
  ayodhya: { name: 'Ayodhya', hi: 'अयोध्या', lat: 26.7922, lon: 82.1998 },
  patna: { name: 'Patna', hi: 'पटना', lat: 25.5941, lon: 85.1376 },
  bhopal: { name: 'Bhopal', hi: 'भोपाल', lat: 23.2599, lon: 77.4126 },
  indore: { name: 'Indore', hi: 'इंदौर', lat: 22.7196, lon: 75.8577 },
  ujjain: { name: 'Ujjain', hi: 'उज्जैन', lat: 23.1793, lon: 75.7849 },
  haridwar: { name: 'Haridwar', hi: 'हरिद्वार', lat: 29.9457, lon: 78.1642 },
};

const TITHI = [
  ['प्रतिपदा', 'Pratipada'], ['द्वितीया', 'Dwitiya'], ['तृतीया', 'Tritiya'], ['चतुर्थी', 'Chaturthi'], ['पंचमी', 'Panchami'],
  ['षष्ठी', 'Shashthi'], ['सप्तमी', 'Saptami'], ['अष्टमी', 'Ashtami'], ['नवमी', 'Navami'], ['दशमी', 'Dashami'],
  ['एकादशी', 'Ekadashi'], ['द्वादशी', 'Dwadashi'], ['त्रयोदशी', 'Trayodashi'], ['चतुर्दशी', 'Chaturdashi'],
];
const PURNIMA = ['पूर्णिमा', 'Purnima'];
const AMAVASYA = ['अमावस्या', 'Amavasya'];

const NAKSHATRA = [
  ['अश्विनी', 'Ashwini'], ['भरणी', 'Bharani'], ['कृत्तिका', 'Krittika'], ['रोहिणी', 'Rohini'], ['मृगशिरा', 'Mrigashira'], ['आर्द्रा', 'Ardra'],
  ['पुनर्वसु', 'Punarvasu'], ['पुष्य', 'Pushya'], ['आश्लेषा', 'Ashlesha'], ['मघा', 'Magha'], ['पूर्वा फाल्गुनी', 'Purva Phalguni'],
  ['उत्तरा फाल्गुनी', 'Uttara Phalguni'], ['हस्त', 'Hasta'], ['चित्रा', 'Chitra'], ['स्वाति', 'Swati'], ['विशाखा', 'Vishakha'], ['अनुराधा', 'Anuradha'],
  ['ज्येष्ठा', 'Jyeshtha'], ['मूल', 'Mula'], ['पूर्वाषाढ़ा', 'Purva Ashadha'], ['उत्तराषाढ़ा', 'Uttara Ashadha'], ['श्रवण', 'Shravana'],
  ['धनिष्ठा', 'Dhanishta'], ['शतभिषा', 'Shatabhisha'], ['पूर्वा भाद्रपद', 'Purva Bhadrapada'], ['उत्तरा भाद्रपद', 'Uttara Bhadrapada'], ['रेवती', 'Revati'],
];

const YOGA = [
  ['विष्कम्भ', 'Vishkambha'], ['प्रीति', 'Priti'], ['आयुष्मान', 'Ayushman'], ['सौभाग्य', 'Saubhagya'], ['शोभन', 'Shobhana'], ['अतिगण्ड', 'Atiganda'],
  ['सुकर्मा', 'Sukarma'], ['धृति', 'Dhriti'], ['शूल', 'Shula'], ['गण्ड', 'Ganda'], ['वृद्धि', 'Vriddhi'], ['ध्रुव', 'Dhruva'], ['व्याघात', 'Vyaghata'],
  ['हर्षण', 'Harshana'], ['वज्र', 'Vajra'], ['सिद्धि', 'Siddhi'], ['व्यतीपात', 'Vyatipata'], ['वरीयान', 'Variyana'], ['परिघ', 'Parigha'],
  ['शिव', 'Shiva'], ['सिद्ध', 'Siddha'], ['साध्य', 'Sadhya'], ['शुभ', 'Shubha'], ['शुक्ल', 'Shukla'], ['ब्रह्म', 'Brahma'], ['इन्द्र', 'Indra'], ['वैधृति', 'Vaidhriti'],
];

const MOVABLE_KARANA = [['बव', 'Bava'], ['बालव', 'Balava'], ['कौलव', 'Kaulava'], ['तैतिल', 'Taitila'], ['गर', 'Gara'], ['वणिज', 'Vanija'], ['विष्टि (भद्रा)', 'Vishti (Bhadra)']];
const FIXED_KARANA = [['शकुनि', 'Shakuni'], ['चतुष्पद', 'Chatushpada'], ['नाग', 'Naga']];

const MONTH = [
  ['चैत्र', 'Chaitra'], ['वैशाख', 'Vaishakha'], ['ज्येष्ठ', 'Jyeshtha'], ['आषाढ़', 'Ashadha'], ['श्रावण', 'Shravana'], ['भाद्रपद', 'Bhadrapada'],
  ['आश्विन', 'Ashwin'], ['कार्तिक', 'Kartik'], ['मार्गशीर्ष', 'Margashirsha'], ['पौष', 'Pausha'], ['माघ', 'Magha'], ['फाल्गुन', 'Phalguna'],
];

const EKADASHI = {
  shukla: [
    ['कामदा', 'Kamada'], ['मोहिनी', 'Mohini'], ['निर्जला', 'Nirjala'], ['देवशयनी', 'Devshayani'], ['श्रावण पुत्रदा', 'Shravana Putrada'], ['परिवर्तिनी', 'Parivartini'],
    ['पापांकुशा', 'Papankusha'], ['देवउठनी', 'Devutthani'], ['मोक्षदा', 'Mokshada'], ['पौष पुत्रदा', 'Pausha Putrada'], ['जया', 'Jaya'], ['आमलकी', 'Amalaki'],
  ],
  krishna: [
    ['पापमोचनी', 'Papmochani'], ['वरुथिनी', 'Varuthini'], ['अपरा', 'Apara'], ['योगिनी', 'Yogini'], ['कामिका', 'Kamika'], ['अजा', 'Aja'],
    ['इन्दिरा', 'Indira'], ['रमा', 'Rama'], ['उत्पन्ना', 'Utpanna'], ['सफला', 'Saphala'], ['षटतिला', 'Shattila'], ['विजया', 'Vijaya'],
  ],
};

const CHOGHADIYA = [
  ['उद्वेग', 'Udveg', false], ['चर', 'Char', true], ['लाभ', 'Labh', true], ['अमृत', 'Amrit', true], ['काल', 'Kaal', false], ['शुभ', 'Shubh', true], ['रोग', 'Rog', false],
];

const mod = (value) => ((value % 360) + 360) % 360;
const ayanamsa = (date) => 23.8531 + 1.39697 * ((date.getTime() - Date.UTC(2000, 0, 1, 12)) / (36525 * DAY_MS));

const sunLongitude = (date) => Astronomy.SunPosition(date).elon;
const moonLongitude = (date) => {
  const time = Astronomy.MakeTime(date);
  return Astronomy.Ecliptic(Astronomy.GeoVector(Astronomy.Body.Moon, time, true)).elon;
};

const elongation = (date) => mod(moonLongitude(date) - sunLongitude(date));
const moonSidereal = (date) => mod(moonLongitude(date) - ayanamsa(date));
const yogaAngle = (date) => mod(moonLongitude(date) + sunLongitude(date) - 2 * ayanamsa(date));

const tithiIndex = (date) => Math.floor(elongation(date) / 12);

const endOf = (date, angle, span) => {
  const current = Math.floor(angle(date) / span);
  let low = date.getTime();
  let high = low;
  do {
    low = high;
    high += 3 * 3600000;
  } while (Math.floor(angle(new Date(high)) / span) === current);
  while (high - low > 30000) {
    const middle = (low + high) / 2;
    if (Math.floor(angle(new Date(middle)) / span) === current) low = middle;
    else high = middle;
  }
  return new Date(high);
};

const istMidnight = (isoDate) => new Date(`${isoDate}T00:00:00+05:30`);
const addDays = (isoDate, days) => new Date(Date.parse(`${isoDate}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

const clock = (date) => {
  const local = new Date(date.getTime() + 330 * 60000);
  const hours = local.getUTCHours();
  return `${String(hours % 12 || 12).padStart(2, '0')}:${String(local.getUTCMinutes()).padStart(2, '0')} ${hours >= 12 ? 'PM' : 'AM'}`;
};

const clockOn = (date, isoDate) => {
  const local = new Date(date.getTime() + 330 * 60000).toISOString().slice(0, 10);
  return local === isoDate ? clock(date) : `${clock(date)}, ${new Date(`${local}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })}`;
};

const riseSet = (body, direction, observer, from) => Astronomy.SearchRiseSet(body, observer, direction, from, 2)?.date ?? null;

const dayFrame = (isoDate, city) => {
  const observer = new Astronomy.Observer(city.lat, city.lon, 0);
  const midnight = istMidnight(isoDate);
  const sunrise = riseSet(Astronomy.Body.Sun, 1, observer, midnight);
  const sunset = riseSet(Astronomy.Body.Sun, -1, observer, sunrise);
  return { observer, midnight, sunrise, sunset };
};

const tithiName = (index) => (index === 14 ? PURNIMA : index === 29 ? AMAVASYA : TITHI[index % 15]);

const lunarMonth = (date) => {
  const previous = Astronomy.SearchMoonPhase(0, new Date(date.getTime() - 31 * DAY_MS), 32).date;
  let newMoon = previous;
  const later = Astronomy.SearchMoonPhase(0, new Date(newMoon.getTime() + DAY_MS), 32).date;
  if (later <= date) newMoon = later;
  const next = Astronomy.SearchMoonPhase(0, new Date(newMoon.getTime() + DAY_MS), 32).date;
  const sign = (moment) => Math.floor(mod(sunLongitude(moment) - ayanamsa(moment)) / 30);
  return { amanta: (sign(newMoon) + 1) % 12, adhik: sign(newMoon) === sign(next) };
};

const monthFor = (date, index) => {
  const { amanta, adhik } = lunarMonth(date);
  const purnimanta = index >= 15 && !adhik ? (amanta + 1) % 12 : amanta;
  return { index: purnimanta, amanta, adhik };
};

export const computePanchang = (isoDate = nowInIst().date, cityKey = 'varanasi') => {
  const key = PANCHANG_CITIES[cityKey] ? cityKey : 'varanasi';
  const city = PANCHANG_CITIES[key];
  const { observer, midnight, sunrise, sunset } = dayFrame(isoDate, city);
  const dayLength = sunset - sunrise;
  const weekday = new Date(`${isoDate}T00:00:00Z`).getUTCDay();

  const tithi = tithiIndex(sunrise);
  const nakshatra = Math.floor(moonSidereal(sunrise) / NAKSHATRA_SPAN);
  const yoga = Math.floor(yogaAngle(sunrise) / NAKSHATRA_SPAN);
  const half = Math.floor(elongation(sunrise) / 6);
  const karana = half === 0 ? ['किंस्तुघ्न', 'Kimstughna'] : half >= 57 ? FIXED_KARANA[half - 57] : MOVABLE_KARANA[(half - 1) % 7];

  const rahuSlot = [8, 2, 7, 5, 6, 4, 3][weekday] - 1;
  const rahuStart = new Date(sunrise.getTime() + (dayLength / 8) * rahuSlot);
  const noon = sunrise.getTime() + dayLength / 2;
  const abhijit = weekday === 3 ? '' : `${clock(new Date(noon - dayLength / 30))} - ${clock(new Date(noon + dayLength / 30))}`;
  const moonrise = riseSet(Astronomy.Body.Moon, 1, observer, sunrise);

  const paksha = tithi < 15 ? ['शुक्ल पक्ष', 'Shukla Paksha'] : ['कृष्ण पक्ष', 'Krishna Paksha'];
  const month = monthFor(sunrise, tithi);

  const first = [0, 3, 6, 2, 5, 1, 4][weekday];
  const choghadiya = Array.from({ length: 8 }, (_, i) => {
    const [name, english, good] = CHOGHADIYA[(first + i) % 7];
    const start = new Date(sunrise.getTime() + (dayLength / 8) * i);
    return { name, english, good, time: `${clock(start)} - ${clock(new Date(start.getTime() + dayLength / 8))}` };
  });

  const side = (i) => ({
    city: i === 0 ? city.hi : city.name,
    month: `${month.adhik ? (i === 0 ? 'अधिक ' : 'Adhik ') : ''}${MONTH[month.index][i]}`,
    paksha: paksha[i],
    tithi: tithiName(tithi)[i],
    nakshatra: NAKSHATRA[nakshatra][i],
    yoga: YOGA[yoga][i],
    karana: karana[i],
  });

  return {
    date: isoDate,
    cityKey: key,
    ...side(0),
    en: side(1),
    tithiEnds: clockOn(endOf(sunrise, elongation, 12), isoDate),
    nakshatraEnds: clockOn(endOf(sunrise, moonSidereal, NAKSHATRA_SPAN), isoDate),
    yogaEnds: clockOn(endOf(sunrise, yogaAngle, NAKSHATRA_SPAN), isoDate),
    sunrise: clock(sunrise),
    sunset: clock(sunset),
    moonrise: moonrise && moonrise - sunrise < DAY_MS ? clockOn(moonrise, isoDate) : '',
    rahuKaal: `${clock(rahuStart)} - ${clock(new Date(rahuStart.getTime() + dayLength / 8))}`,
    abhijitMuhurat: abhijit,
    choghadiya,
    note: '',
  };
};

const OVERRIDABLE = ['paksha', 'tithi', 'nakshatra', 'yoga', 'abhijitMuhurat', 'rahuKaal', 'sunrise', 'sunset', 'note'];

export const todaysPanchang = (settings) => {
  const computed = computePanchang(nowInIst().date, settings.panchangCity);
  const manual = settings.home?.panchang;
  if (!manual || manual.date !== computed.date) return computed;
  const merged = { ...computed, en: { ...computed.en } };
  for (const field of OVERRIDABLE) {
    if (!manual[field]) continue;
    merged[field] = manual[field];
    if (field in merged.en) merged.en[field] = manual[field];
    if (field === 'tithi') merged.tithiEnds = '';
    if (field === 'nakshatra') merged.nakshatraEnds = '';
    if (field === 'yoga') merged.yogaEnds = '';
  }
  return merged;
};

const observances = [
  { id: 'purnima', tithis: [14], at: (f) => new Date((f.sunrise.getTime() + f.sunset.getTime()) / 2) },
  { id: 'amavasya', tithis: [29], at: (f) => new Date((f.sunrise.getTime() + f.sunset.getTime()) / 2) },
  { id: 'pradosh', tithis: [12, 27], at: (f) => new Date(f.sunset.getTime() + 45 * 60000) },
  { id: 'sankashti', tithis: [18], at: (f) => riseSet(Astronomy.Body.Moon, 1, f.observer, f.midnight) },
  { id: 'vinayaka', tithis: [3], at: (f) => new Date((f.sunrise.getTime() + f.sunset.getTime()) / 2) },
  { id: 'shivratri', tithis: [28], at: (f) => new Date(f.midnight.getTime() + DAY_MS) },
];

const label = (id, tithi, month) => {
  const shukla = tithi < 15;
  if (id === 'ekadashi') {
    const name = month.adhik ? (shukla ? ['पद्मिनी', 'Padmini'] : ['परमा', 'Parama']) : EKADASHI[shukla ? 'shukla' : 'krishna'][month.index];
    return [`${name[0]} एकादशी`, `${name[1]} Ekadashi`];
  }
  const names = {
    purnima: [`${MONTH[month.index][0]} पूर्णिमा`, `${MONTH[month.index][1]} Purnima`],
    amavasya: [`${MONTH[month.index][0]} अमावस्या`, `${MONTH[month.index][1]} Amavasya`],
    pradosh: ['प्रदोष व्रत', 'Pradosh Vrat'],
    sankashti: ['संकष्टी चतुर्थी', 'Sankashti Chaturthi'],
    vinayaka: ['विनायक चतुर्थी', 'Vinayaka Chaturthi'],
    shivratri: month.amanta === 10 ? ['महाशिवरात्रि', 'Maha Shivratri'] : ['मासिक शिवरात्रि', 'Masik Shivratri'],
  };
  return names[id];
};

const ekadashiDates = (today, days, city) => {
  const frames = [];
  for (let offset = -1; offset <= days + 2; offset += 1) {
    const { sunrise } = dayFrame(addDays(today, offset), city);
    frames.push({ offset, sunrise, tithi: tithiIndex(sunrise) });
  }
  const found = [];
  for (let i = 1; i < frames.length - 1; i += 1) {
    const previous = frames[i - 1];
    const current = frames[i];
    const next = frames[i + 1];
    for (const target of [10, 25]) {
      let chosen = null;
      let sample = null;
      if (current.tithi === target && next.tithi !== target) {
        chosen = next.tithi === (target + 2) % 30 ? previous : current;
        sample = current;
      } else if (current.tithi === target - 1 && next.tithi === target + 1) {
        chosen = current;
        sample = next;
      }
      if (chosen && chosen.offset >= 0 && chosen.offset <= days) found.push({ offset: chosen.offset, tithi: target, moment: sample.sunrise });
    }
  }
  return found;
};

let cache = { key: '', list: [] };

export const upcomingVrats = (cityKey = 'varanasi', days = 45) => {
  const today = nowInIst().date;
  const city = PANCHANG_CITIES[cityKey] || PANCHANG_CITIES.varanasi;
  const key = `${today}|${city.name}|${days}`;
  if (cache.key === key) return cache.list;

  const list = [];
  const lastSeen = {};
  for (let offset = -1; offset <= days; offset += 1) {
    const date = addDays(today, offset);
    const frame = dayFrame(date, city);
    for (const rule of observances) {
      const moment = rule.at(frame);
      if (!moment) continue;
      const tithi = tithiIndex(moment);
      if (!rule.tithis.includes(tithi)) continue;
      const mark = `${rule.id}-${tithi}`;
      const repeated = lastSeen[mark] !== undefined && offset - lastSeen[mark] <= 2;
      lastSeen[mark] = offset;
      if (repeated || offset < 0) continue;
      const [nameHindi, name] = label(rule.id, tithi, monthFor(moment, tithi));
      list.push({ id: `${rule.id}-${date}`, date, name, nameHindi, pujaSlug: '' });
    }
  }
  for (const item of ekadashiDates(today, days, city)) {
    const date = addDays(today, item.offset);
    const [nameHindi, name] = label('ekadashi', item.tithi, monthFor(item.moment, item.tithi));
    list.push({ id: `ekadashi-${date}`, date, name, nameHindi, pujaSlug: '' });
  }
  list.sort((a, b) => a.date.localeCompare(b.date));
  cache = { key, list };
  return list;
};

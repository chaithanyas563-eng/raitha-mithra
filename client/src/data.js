// Crops, units, languages and voice parsers for Raitha Mitra.
export const API = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

// Order matters: every name array below follows this order.
export const LANGS = [
  { code: 'en', speech: 'en-IN', native: 'English', color: '#2563eb' },
  { code: 'kn', speech: 'kn-IN', native: 'ಕನ್ನಡ', color: '#dc2626' },
  { code: 'hi', speech: 'hi-IN', native: 'हिन्दी', color: '#ea580c' },
  { code: 'te', speech: 'te-IN', native: 'తెలుగు', color: '#7c3aed' },
  { code: 'ta', speech: 'ta-IN', native: 'தமிழ்', color: '#0d9488' },
  { code: 'ml', speech: 'ml-IN', native: 'മലയാളം', color: '#16a34a' },
  { code: 'mr', speech: 'mr-IN', native: 'मराठी', color: '#c026d3' },
  { code: 'bn', speech: 'bn-IN', native: 'বাংলা', color: '#0891b2' },
  { code: 'gu', speech: 'gu-IN', native: 'ગુજરાતી', color: '#ca8a04' },
];
const idx = (code) => LANGS.findIndex((l) => l.code === code);
export const langOf = (code) => LANGS[idx(code)] || LANGS[0];

export const CATS = [
  { key: 'Vegetables', em: '🥦', hex: '1f966', bg: ['#d9f7be', '#95de64'], n: ['Vegetables', 'ತರಕಾರಿ', 'सब्जियां', 'కూరగాయలు', 'காய்கறிகள்', 'പച്ചക്കറികൾ', 'भाज्या', 'সবজি', 'શાકભાજી'] },
  { key: 'Fruits', em: '🍎', hex: '1f34e', bg: ['#ffe0e0', '#ff9c9c'], n: ['Fruits', 'ಹಣ್ಣುಗಳು', 'फल', 'పండ్లు', 'பழங்கள்', 'പഴങ്ങൾ', 'फळे', 'ফল', 'ફળો'] },
  { key: 'Grains', em: '🌾', hex: '1f33e', bg: ['#fff1c2', '#ffd666'], n: ['Grains', 'ಧಾನ್ಯಗಳು', 'अनाज', 'ధాన్యాలు', 'தானியங்கள்', 'ധാന്യങ്ങൾ', 'धान्य', 'শস্য', 'અનાજ'] },
  { key: 'Dairy & Eggs', em: '🥛', hex: '1f95b', bg: ['#dff1ff', '#91caff'], n: ['Milk & Eggs', 'ಹಾಲು ಮೊಟ್ಟೆ', 'दूध और अंडे', 'పాలు గుడ్లు', 'பால் முட்டை', 'പാൽ മുട്ട', 'दूध अंडी', 'দুধ ডিম', 'દૂધ ઈંડા'] },
];
export const catOf = (k) => CATS.find((c) => c.key === k) || CATS[0];

// key unit: server stores this exact English key in `unit`.
export const UNITS = {
  kg: { step: 5, quick: [5, 10, 25, 50, 100], n: ['kg', 'ಕೆಜಿ', 'किलो', 'కిలో', 'கிலோ', 'കിലോ', 'किलो', 'কেজি', 'કિલો'], al: ['kg', 'kgs', 'kilo', 'kilos', 'kilogram', 'ಕೆಜಿ', 'ಕಿಲೋ', 'किलो', 'కిలో', 'கிலோ', 'കിലോ', 'কেজি', 'কিলো', 'કિલો'] },
  quintal: { step: 1, quick: [1, 2, 5, 10, 20], n: ['quintal', 'ಕ್ವಿಂಟಲ್', 'क्विंटल', 'క్వింటాల్', 'குவிண்டால்', 'ക്വിന്റൽ', 'क्विंटल', 'কুইন্টাল', 'ક્વિન્ટલ'], al: ['quintal', 'quintals', 'ಕ್ವಿಂಟಲ್', 'ಕ್ವಿಂಟಾಲ್', 'क्विंटल', 'క్వింటాల్', 'குவிண்டால்', 'ക്വിന്റൽ', 'কুইন্টাল', 'ક્વિન્ટલ'] },
  piece: { step: 10, quick: [10, 50, 100, 200, 500], n: ['piece', 'ಎಣಿಕೆ', 'नग', 'సంఖ్య', 'எண்ணிக்கை', 'എണ്ണം', 'नग', 'টি', 'નંગ'], al: ['piece', 'pieces', 'nos', 'ಎಣಿಕೆ', 'ಸಂಖ್ಯೆ', 'नग', 'సంఖ్య', 'எண்ணிக்கை', 'എണ്ണം', 'টি', 'નંગ'] },
  dozen: { step: 1, quick: [1, 2, 5, 10, 20], n: ['dozen', 'ಡಜನ್', 'दर्जन', 'డజను', 'டஜன்', 'ഡസൻ', 'डझन', 'ডজন', 'ડઝન'], al: ['dozen', 'dozens', 'ಡಜನ್', 'दर्जन', 'డజను', 'டஜன்', 'ഡസൻ', 'डझन', 'ডজন', 'ડઝન'] },
  litre: { step: 5, quick: [5, 10, 20, 50, 100], n: ['litre', 'ಲೀಟರ್', 'लीटर', 'లీటర్', 'லிட்டர்', 'ലിറ്റർ', 'लिटर', 'লিটার', 'લિટર'], al: ['litre', 'litres', 'liter', 'liters', 'ltr', 'ಲೀಟರ್', 'लीटर', 'లీటర్', 'லிட்டர்', 'ലിറ്റർ', 'लिटर', 'লিটার', 'લિટર'] },
  crate: { step: 1, quick: [1, 2, 5, 10, 20], n: ['crate', 'ಕ್ರೇಟ್', 'क्रेट', 'క్రేట్', 'கிரேட்', 'ക്രേറ്റ്', 'क्रेट', 'ক্রেট', 'ક્રેટ'], al: ['crate', 'crates', 'ಕ್ರೇಟ್', 'क्रेट', 'క్రేట్', 'கிரேட்', 'ക്രേറ്റ്', 'ক্রেট', 'ક્રેટ'] },
};
export const unitName = (u, lang) => (UNITS[u] ? UNITS[u].n[idx(lang)] : u);

// hex = Twemoji file name; shelf = days it stays fresh; price = usual mandi price per default unit (sample)
const C = (key, em, hex, cat, shelf, unit, price, n, x = []) => ({ key, em, hex, cat, shelf, unit, price, n, x });
export const CROPS = [
  C('tomato', '🍅', '1f345', 'Vegetables', 6, 'kg', 30, ['Tomato', 'ಟೊಮೆಟೊ', 'टमाटर', 'టమాటా', 'தக்காளி', 'തക്കാളി', 'टोमॅटो', 'টমেটো', 'ટામેટા'], ['tamatar', 'ಟೊಮ್ಯಾಟೊ', 'ಟೊಮೇಟೊ', 'టొమాటో']),
  C('potato', '🥔', '1f954', 'Vegetables', 21, 'kg', 32, ['Potato', 'ಆಲೂಗಡ್ಡೆ', 'आलू', 'బంగాళదుంప', 'உருளைக்கிழங்கு', 'ഉരുളക്കിഴങ്ങ്', 'बटाटा', 'আলু', 'બટાકા'], ['aloo', 'ಆಲೂ', 'ఆలుగడ్డ']),
  C('onion', '🧅', '1f9c5', 'Vegetables', 30, 'kg', 28, ['Onion', 'ಈರುಳ್ಳಿ', 'प्याज', 'ఉల్లిపాయ', 'வெங்காயம்', 'ഉള്ളി', 'कांदा', 'পেঁয়াজ', 'ડુંગળી'], ['pyaz', 'ಉಳ್ಳಾಗಡ್ಡೆ', 'ಈರುಳ್ಳಿ', 'ఉల్లిగడ్డ', 'प्याज़']),
  C('chilli', '🌶️', '1f336', 'Vegetables', 7, 'kg', 60, ['Chilli', 'ಮೆಣಸಿನಕಾಯಿ', 'मिर्च', 'మిర్చి', 'மிளகாய்', 'മുളക്', 'मिरची', 'লঙ্কা', 'મરચું'], ['chili', 'mirchi', 'ಮೆಣಸು', 'ಹಸಿಮೆಣಸಿನಕಾಯಿ', 'మిరపకాయ']),
  C('brinjal', '🍆', '1f346', 'Vegetables', 5, 'kg', 35, ['Brinjal', 'ಬದನೆಕಾಯಿ', 'बैंगन', 'వంకాయ', 'கத்தரிக்காய்', 'വഴുതന', 'वांगी', 'বেগুন', 'રીંગણ'], ['eggplant', 'baingan']),
  C('carrot', '🥕', '1f955', 'Vegetables', 14, 'kg', 45, ['Carrot', 'ಕ್ಯಾರೆಟ್', 'गाजर', 'క్యారెట్', 'கேரட்', 'കാരറ്റ്', 'गाजर', 'গাজর', 'ગાજર'], ['gajar']),
  C('cabbage', '🥬', '1f96c', 'Vegetables', 10, 'kg', 22, ['Cabbage', 'ಎಲೆಕೋಸು', 'पत्ता गोभी', 'క్యాబేజీ', 'முட்டைகோஸ்', 'കാബേജ്', 'कोबी', 'বাঁধাকপি', 'કોબી'], ['ಕ್ಯಾಬೇಜ್', 'ಕ್ಯಾಬೇಜು']),
  C('cauliflower', '🥦', '1f966', 'Vegetables', 5, 'kg', 40, ['Cauliflower', 'ಹೂಕೋಸು', 'फूलगोभी', 'కాలీఫ్లవర్', 'காலிஃபிளவர்', 'കോളിഫ്ലവർ', 'फ्लॉवर', 'ফুলকপি', 'ફ્લાવર'], ['gobi', 'ಹೂಕೋಸು']),
  C('okra', '🫑', '1fad1', 'Vegetables', 4, 'kg', 50, ['Okra', 'ಬೆಂಡೆಕಾಯಿ', 'भिंडी', 'బెండకాయ', 'வெண்டைக்காய்', 'വെണ്ടയ്ക്ക', 'भेंडी', 'ঢেঁড়স', 'ભીંડા'], ['ladies finger', 'bhindi']),
  C('cucumber', '🥒', '1f952', 'Vegetables', 5, 'kg', 30, ['Cucumber', 'ಸೌತೆಕಾಯಿ', 'खीरा', 'దోసకాయ', 'வெள்ளரிக்காய்', 'വെള്ളരി', 'काकडी', 'শসা', 'કાકડી'], ['kheera']),
  C('greens', '🌿', '1f33f', 'Vegetables', 2, 'kg', 30, ['Leafy greens', 'ಸೊಪ್ಪು', 'साग', 'ఆకుకూరలు', 'கீரை', 'ഇലക്കറി', 'पालेभाजी', 'শাক', 'ભાજી'], ['greens', 'spinach', 'palak', 'पालक', 'ಪಾಲಕ್']),
  C('banana', '🍌', '1f34c', 'Fruits', 6, 'kg', 40, ['Banana', 'ಬಾಳೆಹಣ್ಣು', 'केला', 'అరటిపండు', 'வாழைப்பழம்', 'വാഴപ്പഴം', 'केळी', 'কলা', 'કેળા'], ['bananas', 'ಬಾಳೆ']),
  C('mango', '🥭', '1f96d', 'Fruits', 5, 'kg', 80, ['Mango', 'ಮಾವಿನಹಣ್ಣು', 'आम', 'మామిడి', 'மாம்பழம்', 'മാമ്പഴം', 'आंबा', 'আম', 'કેરી'], ['mangoes', 'ಮಾವು']),
  C('apple', '🍎', '1f34e', 'Fruits', 21, 'kg', 120, ['Apple', 'ಸೇಬು', 'सेब', 'ఆపిల్', 'ஆப்பிள்', 'ആപ്പിൾ', 'सफरचंद', 'আপেল', 'સફરજન'], ['apples']),
  C('orange', '🍊', '1f34a', 'Fruits', 14, 'kg', 60, ['Orange', 'ಕಿತ್ತಳೆ', 'संतरा', 'నారింజ', 'ஆரஞ்சு', 'ഓറഞ്ച്', 'संत्रे', 'কমলা', 'નારંગી'], ['oranges']),
  C('grapes', '🍇', '1f347', 'Fruits', 7, 'kg', 70, ['Grapes', 'ದ್ರಾಕ್ಷಿ', 'अंगूर', 'ద్రాక్ష', 'திராட்சை', 'മുന്തിരി', 'द्राक्षे', 'আঙুর', 'દ્રાક્ષ'], ['grape']),
  C('coconut', '🥥', '1f965', 'Fruits', 30, 'piece', 28, ['Coconut', 'ತೆಂಗಿನಕಾಯಿ', 'नारियल', 'కొబ్బరికాయ', 'தேங்காய்', 'തേങ്ങ', 'नारळ', 'নারকেল', 'નારિયેળ'], ['ತೆಂಗು']),
  C('papaya', '🍈', '1f348', 'Fruits', 5, 'kg', 35, ['Papaya', 'ಪಪ್ಪಾಯ', 'पपीता', 'బొప్పాయి', 'பப்பாளி', 'പപ്പായ', 'पपई', 'পেঁপে', 'પપૈયું'], ['ಪಪಾಯ']),
  C('watermelon', '🍉', '1f349', 'Fruits', 7, 'kg', 20, ['Watermelon', 'ಕಲ್ಲಂಗಡಿ', 'तरबूज', 'పుచ్చకాయ', 'தர்பூசணி', 'തണ്ണിമത്തൻ', 'कलिंगड', 'তরমুজ', 'તરબૂચ'], []),
  C('lemon', '🍋', '1f34b', 'Fruits', 14, 'kg', 80, ['Lemon', 'ನಿಂಬೆಹಣ್ಣು', 'नींबू', 'నిమ్మకాయ', 'எலுமிச்சை', 'നാരങ്ങ', 'लिंबू', 'লেবু', 'લીંબુ'], ['ನಿಂಬೆ', 'lime']),
  C('rice', '🍚', '1f35a', 'Grains', 180, 'quintal', 4800, ['Rice', 'ಅಕ್ಕಿ', 'चावल', 'బియ్యం', 'அரிசி', 'അരി', 'तांदूळ', 'চাল', 'ચોખા'], ['paddy', 'ಭತ್ತ']),
  C('wheat', '🌾', '1f33e', 'Grains', 180, 'quintal', 2600, ['Wheat', 'ಗೋಧಿ', 'गेहूं', 'గోధుమ', 'கோதுமை', 'ഗോതമ്പ്', 'गहू', 'গম', 'ઘઉં'], ['गेहूँ']),
  C('ragi', '🥣', '1f963', 'Grains', 240, 'quintal', 3600, ['Ragi', 'ರಾಗಿ', 'रागी', 'రాగులు', 'கேழ்வரகு', 'റാഗി', 'नाचणी', 'রাগি', 'રાગી'], ['raagi', 'finger millet']),
  C('maize', '🌽', '1f33d', 'Grains', 120, 'quintal', 2200, ['Maize', 'ಮೆಕ್ಕೆಜೋಳ', 'मक्का', 'మొక్కజొన్న', 'மக்காச்சோளம்', 'ചോളം', 'मका', 'ভুট্টা', 'મકાઈ'], ['corn', 'ಜೋಳ']),
  C('groundnut', '🥜', '1f95c', 'Grains', 120, 'quintal', 6000, ['Groundnut', 'ಕಡಲೆಕಾಯಿ', 'मूंगफली', 'వేరుశెనగ', 'நிலக்கடலை', 'നിലക്കടല', 'शेंगदाणे', 'চিনাবাদাম', 'મગફળી'], ['peanut', 'peanuts']),
  C('toor', '🫘', '1fad8', 'Grains', 180, 'quintal', 7500, ['Toor dal', 'ತೊಗರಿ', 'अरहर', 'కందులు', 'துவரை', 'തുവര', 'तूर', 'অড়হর', 'તુવેર'], ['tur', 'toor', 'arhar', 'red gram']),
  C('milk', '🥛', '1f95b', 'Dairy & Eggs', 2, 'litre', 48, ['Milk', 'ಹಾಲು', 'दूध', 'పాలు', 'பால்', 'പാൽ', 'दूध', 'দুধ', 'દૂધ'], []),
  C('eggs', '🥚', '1f95a', 'Dairy & Eggs', 21, 'dozen', 84, ['Eggs', 'ಮೊಟ್ಟೆ', 'अंडे', 'గుడ్లు', 'முட்டை', 'മുട്ട', 'अंडी', 'ডিম', 'ઈંડા'], ['egg', 'अंडा']),
];
export const CROP_BY_KEY = Object.fromEntries(CROPS.map((c) => [c.key, c]));
export const cropName = (c, lang) => c.n[idx(lang)] || c.n[0];

// ---------- speech parsing ----------
const hit = (text, alias) => {
  const a = alias.toLowerCase();
  if (/^[a-z ]+$/.test(a)) return new RegExp(`\\b${a}\\b`).test(text);
  return text.includes(a);
};
export function findCrop(raw) {
  const text = String(raw || '').toLowerCase();
  let best = null;
  let len = 0;
  for (const c of CROPS) {
    for (const a of [...c.n, ...c.x]) {
      if (a.length > len && hit(text, a)) { best = c; len = a.length; }
    }
  }
  return best;
}
export function findUnit(raw) {
  const text = String(raw || '').toLowerCase();
  let best = null;
  let len = 0;
  for (const [k, u] of Object.entries(UNITS)) {
    for (const a of u.al) {
      if (a.length > len && hit(text, a)) { best = k; len = a.length; }
    }
  }
  return best;
}
// Western, Devanagari, Bengali, Gujarati, Tamil, Telugu, Kannada, Malayalam digits -> 0-9
export const latinDigits = (s) =>
  String(s || '').replace(/[०-९০-৯૦-૯௦-௯౦-౯೦-೯൦-൯]/g, (d) => String((d.charCodeAt(0) & 0xf) - 6));

const WORDS = [
  ['thousand', 1000], ['hundred', 100], ['ninety', 90], ['eighty', 80], ['seventy', 70], ['sixty', 60], ['fifty', 50], ['forty', 40], ['thirty', 30], ['twenty', 20],
  ['nineteen', 19], ['eighteen', 18], ['seventeen', 17], ['sixteen', 16], ['fifteen', 15], ['fourteen', 14], ['thirteen', 13], ['twelve', 12], ['eleven', 11], ['ten', 10],
  ['nine', 9], ['eight', 8], ['seven', 7], ['six', 6], ['five', 5], ['four', 4], ['three', 3], ['two', 2], ['one', 1],
  ['हज़ार', 1000], ['हजार', 1000], ['सौ', 100], ['नब्बे', 90], ['अस्सी', 80], ['सत्तर', 70], ['साठ', 60], ['पचास', 50], ['पैंतालीस', 45], ['चालीस', 40], ['पैंतीस', 35], ['तीस', 30], ['पच्चीस', 25], ['बीस', 20], ['पंद्रह', 15], ['दस', 10], ['नौ', 9], ['आठ', 8], ['सात', 7], ['छह', 6], ['पांच', 5], ['पाँच', 5], ['चार', 4], ['तीन', 3], ['दो', 2], ['एक', 1],
  ['ಸಾವಿರ', 1000], ['ಇನ್ನೂರು', 200], ['ಐನೂರು', 500], ['ನೂರು', 100], ['ತೊಂಬತ್ತು', 90], ['ಎಂಬತ್ತು', 80], ['ಎಪ್ಪತ್ತು', 70], ['ಅರವತ್ತು', 60], ['ಐವತ್ತು', 50], ['ನಲವತ್ತು', 40], ['ಮೂವತ್ತು', 30], ['ಇಪ್ಪತ್ತೈದು', 25], ['ಇಪ್ಪತ್ತು', 20], ['ಹದಿನೈದು', 15], ['ಹತ್ತು', 10], ['ಒಂಬತ್ತು', 9], ['ಎಂಟು', 8], ['ಏಳು', 7], ['ಆರು', 6], ['ಐದು', 5], ['ನಾಲ್ಕು', 4], ['ಮೂರು', 3], ['ಎರಡು', 2], ['ಒಂದು', 1],
];
export function parseNumber(raw) {
  const text = latinDigits(String(raw || '').toLowerCase()).replace(/(\d),(\d)/g, '$1$2');
  const m = text.match(/\d+(?:\.\d+)?/);
  if (m) return parseFloat(m[0]);
  // number words: sum small words, multiply by hundred/thousand
  let total = 0;
  let cur = 0;
  let found = false;
  let rest = text;
  for (const [w, v] of WORDS) {
    const re = /^[a-z]+$/.test(w) ? new RegExp(`\\b${w}\\b`, 'g') : new RegExp(w, 'g');
    const times = (rest.match(re) || []).length;
    if (!times) continue;
    found = true;
    rest = rest.replace(re, ' ');
    if (v >= 1000) total += (cur || 1) * v * times, (cur = 0);
    else if (v === 100) cur = (cur || 1) * 100 * times;
    else cur += v * times;
  }
  return found ? total + cur : null;
}

const YES = ['yes', 'yeah', 'yep', 'ok', 'okay', 'sure', 'correct', 'right', 'हाँ', 'हां', 'जी', 'ठीक', 'सही', 'ಹೌದು', 'ಸರಿ', 'ಓಕೆ', 'అవును', 'సరే', 'ஆம்', 'சரி', 'അതെ', 'ശരി', 'हो', 'होय', 'बरोबर', 'হ্যাঁ', 'ঠিক', 'હા', 'ઠીક', 'બરાબર'];
const NO = ['no', 'nope', 'cancel', 'wrong', 'नहीं', 'नही', 'ना', 'ಇಲ್ಲ', 'ಬೇಡ', 'లేదు', 'వద్దు', 'இல்லை', 'வேண்டாம்', 'ഇല്ല', 'വേണ്ട', 'नाही', 'नको', 'না', 'নয়', 'ના', 'નહીં'];
export function parseYesNo(alts) {
  for (const a of alts) {
    const t = String(a || '').toLowerCase();
    if (NO.some((w) => hit(t, w))) return 'no';
    if (YES.some((w) => hit(t, w))) return 'yes';
  }
  return null;
}
export const digitsOnly = (s) => latinDigits(s).replace(/\D/g, '');
export const cleanText = (s) =>
  String(s || '').replace(/[.,!?;:"]/g, '').trim().replace(/^./, (c) => c.toUpperCase()).slice(0, 60);

// ---------- freshness ----------
export const productCrop = (p) => findCrop(p.cropName);
export function freshness(p, now) {
  const days = Number(p.shelfLifeDays) || 7;
  const harvested = new Date(p.harvestedAt || p.createdAt || now).getTime();
  const left = days - Math.max(0, now - harvested) / 86400000;
  const pct = Math.max(0, Math.min(1, left / days));
  const level = left <= 0 ? 'expired' : pct > 0.5 ? 'fresh' : pct > 0.2 ? 'soon' : 'critical';
  return { left: Math.max(0, left), pct, level };
}
export const LEVEL_COLOR = { fresh: '#22a447', soon: '#f59e0b', critical: '#e03131', expired: '#9ca3af' };
export const twemoji = (hex) => `https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg/${hex}.svg`;
export const defaultPrice = (crop, unit) => (unit === crop.unit ? crop.price : unit === 'quintal' && crop.unit === 'kg' ? crop.price * 100 : unit === 'kg' && crop.unit === 'quintal' ? Math.round(crop.price / 100) : crop.price);

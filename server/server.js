const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = Number(process.env.PORT || 5000);
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'market.json');
app.use(cors({ origin: true }));
app.use(express.json({ limit: '2mb' }));

/* ------------------------------------------------------------------ storage */
const EMPTY = { products: [], orders: [], users: [], sessions: {} };
function readStore() {
  try { return { ...EMPTY, ...JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) }; }
  catch { return { products: [], orders: [], users: [], sessions: {} }; }
}
function writeStore(data) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const temp = `${DATA_FILE}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(data, null, 2));
  fs.renameSync(temp, DATA_FILE);
}
const id = () => crypto.randomUUID();
const text = (v, max = 120) => String(v ?? '').trim().slice(0, max);
const fail = (res, status, error, code) => res.status(status).json({ error, code: code || String(status) });
const priceFor = (p) => (p.flashSale?.active && new Date(p.flashSale.expiresAt) > new Date() ? p.flashSale.salePrice : p.pricePerUnit);

/* ------------------------------------------------------------ market prices */
// Indicative daily prices. To use real mandi data, replace dailyPrice() with a call to
// the Agmarknet / data.gov.in API (needs a free API key) - the rest of the app stays the same.
const CROP_TABLE = [
  ['tomato', 'Tomato', 'kg', 30], ['potato', 'Potato', 'kg', 32], ['onion', 'Onion', 'kg', 28], ['chilli', 'Chilli', 'kg', 60],
  ['brinjal', 'Brinjal', 'kg', 35], ['carrot', 'Carrot', 'kg', 45], ['cabbage', 'Cabbage', 'kg', 22], ['cauliflower', 'Cauliflower', 'kg', 40],
  ['okra', 'Okra', 'kg', 50], ['cucumber', 'Cucumber', 'kg', 30], ['greens', 'Leafy greens', 'kg', 30], ['banana', 'Banana', 'kg', 40],
  ['mango', 'Mango', 'kg', 80], ['apple', 'Apple', 'kg', 120], ['orange', 'Orange', 'kg', 60], ['grapes', 'Grapes', 'kg', 70],
  ['coconut', 'Coconut', 'piece', 28], ['papaya', 'Papaya', 'kg', 35], ['watermelon', 'Watermelon', 'kg', 20], ['lemon', 'Lemon', 'kg', 80],
  ['rice', 'Rice', 'quintal', 4800], ['wheat', 'Wheat', 'quintal', 2600], ['ragi', 'Ragi', 'quintal', 3600], ['maize', 'Maize', 'quintal', 2200],
  ['groundnut', 'Groundnut', 'quintal', 6000], ['toor', 'Toor dal', 'quintal', 7500], ['milk', 'Milk', 'litre', 48], ['eggs', 'Eggs', 'dozen', 84],
].map(([key, name, unit, base]) => ({ key, name, unit, base }));

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hashStr = (s) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);
function dailyPrice(c, dayIndex) {
  const phase = (hashStr(c.key) % 100) / 10;
  const wave = 0.16 * Math.sin(dayIndex / 5 + phase) + 0.07 * Math.sin(dayIndex / 2.3 + phase * 2);
  const noise = (rng(hashStr(c.key) + dayIndex * 977)() - 0.5) * 0.05;
  const raw = c.base * (1 + wave + noise);
  const step = c.base >= 1000 ? 10 : 1;
  return Math.max(step, Math.round(raw / step) * step);
}
function priceBoard() {
  const day = Math.floor(Date.now() / 86400000);
  return CROP_TABLE.map((c) => {
    const series = Array.from({ length: 14 }, (_, i) => dailyPrice(c, day - 13 + i));
    const today = series[13]; const prev = series[12];
    const recent = (series[11] + series[12] + series[13]) / 3; const before = (series[8] + series[9] + series[10]) / 3;
    const drift = (recent - before) / before;
    return { key: c.key, name: c.name, unit: c.unit, today, prev, changePct: Number((((today - prev) / prev) * 100).toFixed(1)), trend: drift > 0.02 ? 'up' : drift < -0.02 ? 'down' : 'flat', min: Math.min(...series), max: Math.max(...series), series };
  });
}
const marketPriceFor = (cropName) => { const c = CROP_TABLE.find((x) => x.name.toLowerCase() === String(cropName).toLowerCase()); return c ? priceBoard().find((b) => b.key === c.key) : null; };
app.get('/api/prices', (_req, res) => res.json({ note: 'Indicative prices - connect Agmarknet for official data.', updatedAt: new Date().toISOString(), prices: priceBoard() }));

/* --------------------------------------------------------------------- auth */
const hashPin = (pin, salt) => crypto.scryptSync(String(pin), salt, 32).toString('hex');
const publicUser = (u) => ({ id: u.id, role: u.role, name: u.name, phone: u.phone, village: u.village, verified: true, createdAt: u.createdAt });
const pending = new Map(); // phone -> { code, data, expires, tries }
const loginFails = new Map(); // phone -> { n, until }
const validPhone = (p) => /^[6-9]\d{9}$/.test(p);

function authUser(req, db) {
  const m = /^Bearer (.+)$/.exec(req.headers.authorization || '');
  if (!m) return null;
  const uid = db.sessions[m[1]];
  return uid ? db.users.find((u) => u.id === uid) || null : null;
}
function needUser(req, res, db, role) {
  const u = authUser(req, db);
  if (!u) { fail(res, 401, 'Please log in.', 'login'); return null; }
  if (role && u.role !== role) { fail(res, 403, 'This action is not available for your account.', 'role'); return null; }
  return u;
}
function startSession(db, user) { const token = crypto.randomBytes(24).toString('hex'); db.sessions[token] = user.id; return token; }

// Step 1: details + send a phone code. No SMS gateway is configured, so the code is returned as `demoCode`.
// To go live, call your SMS provider (MSG91, Twilio, ...) here and stop returning demoCode.
app.post('/api/auth/register', (req, res) => {
  const b = req.body || {}; const db = readStore();
  const data = { role: b.role === 'customer' ? 'customer' : 'farmer', name: text(b.name, 60), phone: text(b.phone, 10).replace(/\D/g, ''), village: text(b.village, 60), pin: text(b.pin, 4) };
  if (data.name.length < 2) return fail(res, 400, 'Name is too short.', 'name');
  if (!validPhone(data.phone)) return fail(res, 400, 'Enter a valid 10-digit mobile number.', 'phone');
  if (!/^\d{4}$/.test(data.pin)) return fail(res, 400, 'PIN must be 4 digits.', 'pin');
  if (data.role === 'farmer' && data.village.length < 2) return fail(res, 400, 'Village is required for farmers.', 'village');
  if (db.users.some((u) => u.phone === data.phone)) return fail(res, 409, 'This phone number is already registered. Please log in.', 'exists');
  const code = String(crypto.randomInt(1000, 10000));
  pending.set(data.phone, { code, data, expires: Date.now() + 10 * 60000, tries: 0 });
  res.json({ ok: true, demoCode: code, message: 'Verification code sent.' });
});
// Step 2: confirm the code, create the account.
app.post('/api/auth/verify', (req, res) => {
  const phone = text(req.body?.phone, 10); const code = text(req.body?.code, 4);
  const p = pending.get(phone); const db = readStore();
  if (!p || p.expires < Date.now()) return fail(res, 400, 'Code expired. Register again.', 'expired');
  if (++p.tries > 5) { pending.delete(phone); return fail(res, 429, 'Too many wrong codes. Register again.', 'locked'); }
  if (p.code !== code) return fail(res, 400, 'Wrong code.', 'code');
  pending.delete(phone);
  const salt = crypto.randomBytes(8).toString('hex');
  const user = { id: id(), role: p.data.role, name: p.data.name, phone: phone, village: p.data.village, salt, pinHash: hashPin(p.data.pin, salt), createdAt: new Date().toISOString() };
  db.users.push(user); const token = startSession(db, user); writeStore(db);
  res.status(201).json({ token, user: publicUser(user) });
});
app.post('/api/auth/login', (req, res) => {
  const phone = text(req.body?.phone, 10); const pin = text(req.body?.pin, 4); const db = readStore();
  const lock = loginFails.get(phone);
  if (lock && lock.until > Date.now()) return fail(res, 429, 'Too many attempts. Try again in a few minutes.', 'locked');
  const u = db.users.find((x) => x.phone === phone);
  if (!u || hashPin(pin, u.salt) !== u.pinHash) {
    const n = (lock?.n || 0) + 1; loginFails.set(phone, { n, until: n >= 5 ? Date.now() + 5 * 60000 : 0 });
    return fail(res, 401, 'Phone or PIN is wrong.', 'login');
  }
  loginFails.delete(phone);
  const token = startSession(db, u); writeStore(db); res.json({ token, user: publicUser(u) });
});
app.get('/api/auth/me', (req, res) => { const u = needUser(req, res, readStore()); if (u) res.json({ user: publicUser(u) }); });
app.post('/api/auth/logout', (req, res) => { const db = readStore(); const m = /^Bearer (.+)$/.exec(req.headers.authorization || ''); if (m) { delete db.sessions[m[1]]; writeStore(db); } res.json({ ok: true }); });

/* ------------------------------------------------------------------ public */
app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'Raitha Mitra API' }));
app.get('/api/stats', (_req, res) => {
  const db = readStore();
  res.json({ farmers: db.users.filter((u) => u.role === 'farmer').length, buyers: db.users.filter((u) => u.role === 'customer').length, listings: db.products.filter((p) => p.status === 'Available').length, completed: db.orders.filter((o) => o.status === 'Completed').length });
});

/* ---------------------------------------------------------------- products */
// Runs automatically on every refresh. Keeps the market tidy without the farmer doing anything:
//  - stock at zero            -> Sold Out
//  - freshness time over      -> Expired (hidden from buyers)
//  - freshness <= 35% left    -> automatic 10% discount until the crop expires
//  - order not collected 24h  -> cancelled, stock goes back on sale
function sweep(db) {
  let changed = false; const now = Date.now();
  for (const o of db.orders) {
    if (o.status === 'Placed' && !o.handoverVerified && now - new Date(o.createdAt) > 24 * 3600000) {
      o.status = 'Cancelled'; o.cancelledAt = new Date().toISOString();
      const p = db.products.find((x) => x._id === o.productId);
      if (p) { p.quantityValue = Number((p.quantityValue + o.quantity).toFixed(3)); p.quantity = `${p.quantityValue} ${p.unit}`; if (p.status === 'Sold Out') { p.status = 'Available'; p.soldAt = null; } }
      changed = true;
    }
  }
  for (const p of db.products) {
    const shelf = Number(p.shelfLifeDays) || 7; const harvest = new Date(p.harvestedAt || p.createdAt).getTime();
    const left = shelf - (now - harvest) / 86400000;
    if (p.status === 'Available' && Number(p.quantityValue) <= 0) { p.status = 'Sold Out'; p.soldAt = p.soldAt || new Date().toISOString(); changed = true; }
    if (p.status === 'Available' && left <= 0) { p.status = 'Expired'; p.flashSale = { active: false }; changed = true; }
    else if (p.status === 'Available' && left / shelf <= 0.35 && !p.autoSaleDone && !p.flashSale?.active) {
      p.flashSale = { active: true, auto: true, discountPercent: 10, salePrice: Number((p.pricePerUnit * 0.9).toFixed(2)), minimumPrice: Number((p.pricePerUnit * 0.7).toFixed(2)), expiresAt: new Date(harvest + shelf * 86400000).toISOString(), approvedAt: new Date().toISOString() };
      p.autoSaleDone = true; changed = true;
    }
    if (p.flashSale?.active && new Date(p.flashSale.expiresAt) <= new Date()) { p.flashSale.active = false; changed = true; }
    p.currentPrice = priceFor(p);
  }
  if (changed) writeStore(db);
}
app.get('/api/products', (req, res) => {
  const db = readStore(); sweep(db); const u = authUser(req, db);
  res.json(db.products.filter((p) => p.status !== 'Under review' && !(p.status === 'Expired' && !(u && u.id === p.farmerId))).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
});

app.post('/api/products', (req, res) => {
  const db = readStore(); const u = needUser(req, res, db, 'farmer'); if (!u) return;
  const b = req.body || {};
  const quantityValue = Number(b.quantityValue); const unit = text(b.unit || 'kg', 20); const pricePerUnit = Number(b.pricePerUnit);
  if (!text(b.cropName) || !(quantityValue > 0) || !(pricePerUnit > 0)) return fail(res, 400, 'Please provide crop, a positive quantity and a valid price.', 'fields');
  if (db.products.filter((p) => p.farmerId === u.id && p.status === 'Available').length >= 15) return fail(res, 429, 'Too many active listings. Mark some as sold first.', 'limit');
  const dup = db.products.find((p) => p.farmerId === u.id && p.status === 'Available' && p.cropName.toLowerCase() === text(b.cropName).toLowerCase() && Date.now() - new Date(p.createdAt) < 10 * 60000);
  if (dup) return fail(res, 409, 'You already listed this crop a moment ago.', 'duplicate');
  const harvestedAt = b.harvestedAt ? new Date(b.harvestedAt) : new Date();
  if (Number.isNaN(harvestedAt.getTime())) return fail(res, 400, 'Invalid harvest date.', 'date');
  const mp = marketPriceFor(b.cropName);
  const ratio = mp && mp.unit === unit ? pricePerUnit / mp.today : null;
  const priceFlag = ratio === null ? null : ratio > 1.4 ? 'high' : ratio < 0.6 ? 'low' : null;
  const photo = typeof b.photo === 'string' && b.photo.startsWith('data:image/') && b.photo.length < 250000 ? b.photo : '';
  const p = {
    _id: id(), farmerId: u.id, farmerName: u.name, contactPhone: u.phone, farmerVerified: true, village: text(b.village) || u.village, category: text(b.category || 'Other'),
    cropName: text(b.cropName), quantityValue, quantityTotal: quantityValue, quantity: `${quantityValue} ${unit}`, unit, pricePerUnit, currentPrice: pricePerUnit,
    marketPrice: mp && mp.unit === unit ? mp.today : null, priceFlag, photo, reports: [], harvestedAt: harvestedAt.toISOString(),
    shelfLifeDays: Math.max(0.1, Number(b.shelfLifeDays || 7)), storage: text(b.storage || 'Room temperature'), notes: text(b.notes, 1000), status: 'Available',
    location: b.location && Number.isFinite(Number(b.location.lat)) && Number.isFinite(Number(b.location.lng)) ? { lat: Number(b.location.lat), lng: Number(b.location.lng) } : null,
    flashSale: { active: false }, createdAt: new Date().toISOString(), timestamp: new Date().toISOString(), updatedAt: new Date().toISOString(),
  };
  db.products.push(p); writeStore(db); res.status(201).json(p);
});

function ownProduct(req, res, db) {
  const u = needUser(req, res, db, 'farmer'); if (!u) return null;
  const p = db.products.find((x) => x._id === req.params.id);
  if (!p) { fail(res, 404, 'Listing not found.', 'missing'); return null; }
  if (p.farmerId !== u.id) { fail(res, 403, 'This is not your listing.', 'owner'); return null; }
  return p;
}
app.patch('/api/products/:id', (req, res) => {
  const db = readStore(); const p = ownProduct(req, res, db); if (!p) return;
  const b = req.body || {};
  if (b.status !== undefined) { p.status = b.status === 'Sold Out' ? 'Sold Out' : 'Available'; if (p.status === 'Sold Out') p.soldAt = new Date().toISOString(); }
  if (b.quantityValue !== undefined) { if (!(Number(b.quantityValue) >= 0)) return fail(res, 400, 'Quantity cannot be negative.'); p.quantityValue = Number(b.quantityValue); p.quantity = `${p.quantityValue} ${p.unit}`; if (p.quantityValue === 0) { p.status = 'Sold Out'; p.soldAt = new Date().toISOString(); } }
  if (b.pricePerUnit !== undefined && Number(b.pricePerUnit) > 0) p.pricePerUnit = Number(b.pricePerUnit);
  p.updatedAt = new Date().toISOString(); writeStore(db); res.json(p);
});
app.post('/api/products/:id/flash-sale', (req, res) => {
  const db = readStore(); const p = ownProduct(req, res, db); if (!p) return;
  if (p.status !== 'Available') return fail(res, 400, 'Only available produce can enter a flash sale.');
  const discount = Number(req.body.discountPercent), minimum = Number(req.body.minimumPrice), hours = Number(req.body.durationHours);
  if (!(discount > 0 && discount <= 80) || !(minimum >= 0) || !(hours >= 1 && hours <= 48)) return fail(res, 400, 'Invalid sale settings.');
  const salePrice = Number((p.pricePerUnit * (1 - discount / 100)).toFixed(2));
  if (salePrice < minimum) return fail(res, 400, 'Proposed price is below your minimum acceptable price.');
  p.flashSale = { active: true, discountPercent: discount, salePrice, minimumPrice: minimum, expiresAt: new Date(Date.now() + hours * 3600000).toISOString(), approvedAt: new Date().toISOString() };
  writeStore(db); res.json(p);
});
// Buyers can report a suspicious listing. Three different reports put it under review (hidden).
app.post('/api/products/:id/report', (req, res) => {
  const db = readStore(); const u = needUser(req, res, db); if (!u) return;
  const p = db.products.find((x) => x._id === req.params.id);
  if (!p) return fail(res, 404, 'Listing not found.');
  p.reports = p.reports || [];
  if (!p.reports.includes(u.id)) p.reports.push(u.id);
  if (p.reports.length >= 3) p.status = 'Under review';
  writeStore(db); res.json({ ok: true });
});

/* ------------------------------------------------------------------ orders */
app.get('/api/orders', (_req, res) => {
  const orders = readStore().orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(orders.map(({ customerOtp, ...safe }) => ({ ...safe, customerPhone: '', attempts: undefined })));
});
// Orders that belong to the logged-in person. Buyers also get their secret handover code.
app.get('/api/my/orders', (req, res) => {
  const db = readStore(); sweep(db); const u = needUser(req, res, db); if (!u) return;
  const list = db.orders.filter((o) => (u.role === 'farmer' ? o.farmerPhone === u.phone : o.customerPhone === u.phone)).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(list.map((o) => { const { customerOtp, attempts, ...safe } = o; return u.role === 'customer' && !o.handoverVerified ? { ...safe, customerOtp } : safe; }));
});
app.post('/api/orders', (req, res) => {
  const db = readStore(); const u = needUser(req, res, db); if (!u) return;
  const b = req.body || {}; const p = db.products.find((x) => x._id === b.productId);
  if (!p || p.status !== 'Available') return fail(res, 404, 'This listing is no longer available.', 'gone');
  if (p.contactPhone === u.phone) return fail(res, 400, 'You cannot buy your own produce.', 'own');
  const quantity = Number(b.quantity);
  if (!(quantity > 0) || quantity > Number(p.quantityValue)) return fail(res, 400, `Please enter a quantity up to ${p.quantityValue} ${p.unit}.`, 'qty');
  const unitPrice = priceFor(p); const customerOtp = String(crypto.randomInt(100000, 1000000));
  const order = { _id: id(), productId: p._id, cropName: p.cropName, farmerName: p.farmerName, farmerPhone: p.contactPhone || '', village: p.village, customerName: u.name, customerPhone: u.phone, quantity, unit: p.unit, unitPrice, totalAmount: Number((quantity * unitPrice).toFixed(2)), handoverVerified: false, paymentStatus: 'Pending', status: 'Placed', createdAt: new Date().toISOString() };
  db.orders.push({ ...order, customerOtp, attempts: 0 });
  p.quantityValue = Number((p.quantityValue - quantity).toFixed(3)); p.quantity = `${p.quantityValue} ${p.unit}`;
  if (p.quantityValue <= 0) { p.status = 'Sold Out'; p.soldAt = new Date().toISOString(); }
  writeStore(db); res.status(201).json({ order, customerOtp });
});
function ownOrder(req, res, db) {
  const u = needUser(req, res, db, 'farmer'); if (!u) return null;
  const o = db.orders.find((x) => x._id === req.params.id);
  if (!o) { fail(res, 404, 'Order not found.', 'missing'); return null; }
  if (o.farmerPhone !== u.phone) { fail(res, 403, 'This is not your order.', 'owner'); return null; }
  return o;
}
app.post('/api/orders/:id/verify-handover', (req, res) => {
  const db = readStore(); const o = ownOrder(req, res, db); if (!o) return;
  if (o.handoverVerified) return fail(res, 400, 'Handover is already verified.', 'done');
  if ((o.attempts || 0) >= 5) return fail(res, 429, 'Too many wrong codes.', 'locked');
  if (!/^\d{6}$/.test(String(req.body.otp || '')) || String(req.body.otp) !== o.customerOtp) { o.attempts = (o.attempts || 0) + 1; writeStore(db); return fail(res, 400, 'Code does not match.', 'otp'); }
  o.handoverVerified = true; o.handoverVerifiedAt = new Date().toISOString(); writeStore(db); res.json({ message: 'Handover verified.' });
});
app.post('/api/orders/:id/payment', (req, res) => {
  const db = readStore(); const o = ownOrder(req, res, db); if (!o) return;
  if (!o.handoverVerified) return fail(res, 400, 'Verify handover before confirming payment.', 'handover');
  if (req.body.confirmed !== true) return fail(res, 400, 'Explicit payment confirmation is required.');
  o.paymentStatus = 'Confirmed'; o.paymentConfirmedAt = new Date().toISOString(); o.status = 'Completed';
  const p = db.products.find((x) => x._id === o.productId); // nothing left to sell -> close the listing automatically
  if (p && Number(p.quantityValue) <= 0 && p.status !== 'Sold Out') { p.status = 'Sold Out'; p.soldAt = new Date().toISOString(); }
  writeStore(db); res.json({ message: 'Payment confirmation recorded.' });
});

/* ------------------------------------------------------------- demo helpers */
// One-tap demo accounts for presentations. Remove this block (and the demo buttons) for production.
const DEMO = {
  farmer: { name: 'Ram Gowda', phone: '9000000001', village: 'Mandya', role: 'farmer' },
  customer: { name: 'Ananya Rao', phone: '9000000002', village: 'Bengaluru', role: 'customer' },
};
const DEMO_FARMERS = [
  ['Lakshmi Devi', '9000000011', 'Hassan'], ['Mahesh Patil', '9000000012', 'Belagavi'], ['Suresh Naik', '9000000013', 'Mysuru'], ['Geeta Hegde', '9000000014', 'Sirsi'],
];
const DEMO_LISTINGS = [
  ['Tomato', 'Vegetables', 120, 'kg', 1, 0, 0], ['Onion', 'Vegetables', 300, 'kg', 2, 1, 0], ['Mango', 'Fruits', 80, 'kg', 3, 2, 2], ['Banana', 'Fruits', 150, 'kg', 0, 4, 3],
  ['Carrot', 'Vegetables', 60, 'kg', 1, 5, 1], ['Ragi', 'Grains', 12, 'quintal', 2, 20, 2], ['Milk', 'Dairy & Eggs', 40, 'litre', 3, 0, 1], ['Coconut', 'Fruits', 200, 'piece', 0, 6, 0],
];
function seedDemo(db) {
  if (db.products.length || db.users.some((u) => u.demoSeed)) return;
  const farmers = DEMO_FARMERS.map(([name, phone, village]) => { const salt = crypto.randomBytes(8).toString('hex'); const u = { id: id(), role: 'farmer', name, phone, village, salt, pinHash: hashPin(String(crypto.randomInt(1000, 9999)), salt), createdAt: new Date().toISOString(), demoSeed: true }; db.users.push(u); return u; });
  const board = priceBoard();
  DEMO_LISTINGS.forEach(([cropName, category, qty, unit, fi, ageDays, shelfIdx]) => {
    const f = farmers[fi]; const c = CROP_TABLE.find((x) => x.name === cropName); const mp = board.find((b) => b.key === c.key).today;
    const shelf = { Tomato: 6, Onion: 30, Mango: 5, Banana: 6, Carrot: 14, Ragi: 240, Milk: 2, Coconut: 30 }[cropName];
    const price = Math.round(mp * (0.92 + shelfIdx * 0.04));
    const at = new Date(Date.now() - ageDays * 86400000).toISOString();
    db.products.push({ _id: id(), farmerId: f.id, farmerName: f.name, contactPhone: f.phone, farmerVerified: true, village: f.village, category, cropName, quantityValue: qty, quantityTotal: qty, quantity: `${qty} ${unit}`, unit, pricePerUnit: price, currentPrice: price, marketPrice: mp, priceFlag: null, photo: '', reports: [], harvestedAt: at, shelfLifeDays: shelf, storage: 'Room temperature', notes: '', status: 'Available', location: null, flashSale: { active: false }, createdAt: at, timestamp: at, updatedAt: at });
  });
}
app.post('/api/auth/demo', (req, res) => {
  const d = DEMO[req.body?.role === 'customer' ? 'customer' : 'farmer']; const db = readStore();
  let u = db.users.find((x) => x.phone === d.phone);
  if (!u) { const salt = crypto.randomBytes(8).toString('hex'); u = { id: id(), ...d, salt, pinHash: hashPin('1234', salt), createdAt: new Date().toISOString() }; db.users.push(u); }
  seedDemo(db);
  const token = startSession(db, u); writeStore(db); res.json({ token, user: publicUser(u) });
});

app.use((err, _req, res, _next) => { console.error(err); res.status(500).json({ error: 'Server error', code: '500' }); });
app.listen(PORT, () => console.log(`Raitha Mitra API running at http://localhost:${PORT}`));

import { createHmac, randomBytes, randomInt } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, '');
const secretKey = process.env.SUPABASE_SECRET_KEY;
const pepper = process.env.INVITATION_PEPPER;
const baseUrl = (process.env.INVITATION_BASE_URL || 'https://alifewithmutia.vercel.app').replace(/\/$/, '');
if (!supabaseUrl || !secretKey || !pepper || pepper.length < 32) {
  throw new Error('Set SUPABASE_URL, SUPABASE_SECRET_KEY, and INVITATION_PEPPER in .env.local first.');
}

function hash(kind, value) {
  return createHmac('sha256', pepper).update(`${kind}:${value}`).digest('hex');
}

function csv(value) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

function parseCsv(text, delimiter) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') { field += '"'; index += 1; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === delimiter) { row.push(field); field = ''; }
    else if (char === '\n') { row.push(field.replace(/\r$/, '')); rows.push(row); row = []; field = ''; }
    else field += char;
  }
  if (field || row.length) { row.push(field.replace(/\r$/, '')); rows.push(row); }
  return rows;
}

function normalizePhone(value, guestName) {
  let phone = String(value || '').replace(/\D/g, '');
  if (phone.startsWith('0')) phone = `62${phone.slice(1)}`;
  else if (phone.startsWith('8')) phone = `62${phone}`;
  if (!/^62\d{8,13}$/.test(phone)) {
    throw new Error(`Nomor WhatsApp untuk ${guestName} belum valid. Isi nomor Indonesia, misalnya 081234567890 atau +6281234567890.`);
  }
  return phone;
}

function makeMessage(name, url, pin) {
  return `Dear ${name},\n\nDengan penuh sukacita, kami mengundang Anda untuk merayakan pernikahan Mutia & Alif.\n\nUndangan: ${url}\nPIN: ${pin}\n\nKami akan sangat berbahagia jika Anda dapat hadir.\nSalam hangat,\nMutia & Alif`;
}

function makeWhatsAppUrl(phone, message) {
  const query = new URLSearchParams({ phone, text: message, type: 'phone_number', app_absent: '0' });
  return `https://api.whatsapp.com/send/?${query.toString()}`;
}

const outputDelimiter = ';';
const csvHeaders = ['Guest', 'Private Link', 'PIN', 'Pesan WhatsApp', 'No Whatsapp', 'Link WhatsApp'];
function serializeCsv(records) {
  const outputRows = records.map((record) => [
    record.name,
    record.url,
    record.pin,
    record.message,
    record.phone,
    record.whatsAppUrl,
  ]);
  return `${[csvHeaders, ...outputRows].map((row) => row.map(csv).join(outputDelimiter)).join('\r\n')}\r\n`;
}

const guests = JSON.parse(await readFile(new URL('../guests.json', import.meta.url), 'utf8'));
if (!Array.isArray(guests) || guests.length === 0) throw new Error('guests.json must contain a non-empty array of { "name": "...", "phone": "..." } entries.');
const cleanGuests = guests.map((guest) => ({ name: String(guest?.name || '').trim(), phone: String(guest?.phone || '').trim() }));
if (cleanGuests.some((guest) => !guest.name)) throw new Error('Every guest needs a non-empty name.');

const outputFile = new URL('../generated-invitations.csv', import.meta.url);
let existingCsv = '';
try { existingCsv = await readFile(outputFile, 'utf8'); }
catch (error) { if (error.code !== 'ENOENT') throw error; }

const existingRows = existingCsv ? parseCsv(existingCsv, existingCsv.split(/\r?\n/, 1)[0].includes(';') ? ';' : ',') : [];
const existingHeaders = (existingRows[0] || []).map((header) => header.trim().toLocaleLowerCase());
const column = (names, fallback) => {
  const index = existingHeaders.findIndex((header) => names.includes(header));
  return index >= 0 ? index : fallback;
};
const existingRecords = existingRows.slice(1).filter((row) => row.some(Boolean)).map((row) => ({
  name: String(row[column(['guest', 'name'], 0)] || '').trim(),
  url: String(row[column(['private link', 'private link url', 'link undangan'], 1)] || '').trim(),
  pin: String(row[column(['pin', 'activation pin'], 2)] || '').trim(),
  message: String(row[column(['pesan whatsapp', 'whatsapp message'], 3)] || '').trim(),
  phone: String(row[column(['no whatsapp', 'phone', 'whatsapp number'], 4)] || '').trim(),
})).filter((record) => record.name);

const guestPhoneByName = new Map(cleanGuests.map(({ name, phone }) => [name.toLocaleLowerCase(), phone]));
for (const record of existingRecords) {
  record.phone = normalizePhone(guestPhoneByName.get(record.name.toLocaleLowerCase()) || record.phone, record.name);
  if (!record.url || !record.pin) throw new Error(`Link atau PIN untuk ${record.name} tidak ditemukan di generated-invitations.csv.`);
  if (process.argv.includes('--production-links')) {
    const oldUrl = new URL(record.url);
    record.url = `${baseUrl}${oldUrl.pathname}${oldUrl.search}`;
  }
  record.message = makeMessage(record.name, record.url, record.pin);
  record.whatsAppUrl = makeWhatsAppUrl(record.phone, record.message);
}

if (process.argv.includes('--refresh-whatsapp')) {
  if (!existingRecords.length) throw new Error('No existing invitation rows found in generated-invitations.csv.');
  await writeFile(outputFile, serializeCsv(existingRecords));
  console.log('Updated clickable WhatsApp links in generated-invitations.csv.');
  process.exit(0);
}

const issuedNames = new Set(existingRecords.map((record) => record.name.toLocaleLowerCase()));
const pendingGuests = [];
for (const guest of cleanGuests) {
  const key = guest.name.toLocaleLowerCase();
  if (!issuedNames.has(key)) { pendingGuests.push(guest); issuedNames.add(key); }
}
if (pendingGuests.length === 0) {
  if (existingRecords.length) {
    await writeFile(outputFile, serializeCsv(existingRecords));
    console.log('No new guests. Updated WhatsApp links for existing invitations in generated-invitations.csv.');
    process.exit(0);
  }
  throw new Error('No new guests found. Add names and WhatsApp numbers to guests.json first.');
}

const newRecords = pendingGuests.map(({ name, phone: rawPhone }) => {
  const phone = normalizePhone(rawPhone, name);
  const token = randomBytes(32).toString('base64url');
  const pin = String(randomInt(0, 1_000_000)).padStart(6, '0');
  const url = `${baseUrl}/?invite=${token}`;
  const message = makeMessage(name, url, pin);
  return {
    name,
    phone,
    url,
    pin,
    message,
    whatsAppUrl: makeWhatsAppUrl(phone, message),
    token_hash: hash('token', token),
    pin_hash: hash('pin', pin),
    guest_name: name,
  };
});

const response = await fetch(`${supabaseUrl}/rest/v1/guest_invitations`, {
  method: 'POST',
  headers: { apikey: secretKey, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
  body: JSON.stringify(newRecords.map(({ token_hash, pin_hash, guest_name }) => ({ token_hash, pin_hash, guest_name }))),
});
if (!response.ok) throw new Error(`Could not create invitations (${response.status}): ${(await response.text()).slice(0, 500)}`);

const allRecords = [...existingRecords, ...newRecords];
await writeFile(outputFile, serializeCsv(allRecords));
console.log(`Created ${newRecords.length} new invitation(s). WhatsApp links updated in generated-invitations.csv. Keep that file private.`);

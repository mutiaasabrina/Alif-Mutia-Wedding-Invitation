import { createHmac, randomBytes, randomInt } from 'node:crypto';
import { appendFile, readFile, writeFile } from 'node:fs/promises';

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

function parseCsv(text) {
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
    else if (char === ',') { row.push(field); field = ''; }
    else if (char === '\n') { row.push(field.replace(/\r$/, '')); rows.push(row); row = []; field = ''; }
    else field += char;
  }
  if (field || row.length) { row.push(field.replace(/\r$/, '')); rows.push(row); }
  return rows;
}

const guests = JSON.parse(await readFile(new URL('../guests.json', import.meta.url), 'utf8'));
if (!Array.isArray(guests) || guests.length === 0) throw new Error('guests.json must contain a non-empty array of { "name": "..." } entries.');
const cleanGuests = guests.map((guest) => String(guest?.name || '').trim()).filter(Boolean);
if (cleanGuests.length !== guests.length) throw new Error('Every guest needs a non-empty name.');
const outputFile = new URL('../generated-invitations.csv', import.meta.url);
let existingCsv = '';
try { existingCsv = await readFile(outputFile, 'utf8'); }
catch (error) { if (error.code !== 'ENOENT') throw error; }

const existingRows = existingCsv ? parseCsv(existingCsv) : [];
const issuedNames = new Set(existingRows.slice(1).map((row) => String(row[0] || '').trim().toLocaleLowerCase()).filter(Boolean));
const pendingNames = [];
for (const name of cleanGuests) {
  const key = name.toLocaleLowerCase();
  if (!issuedNames.has(key)) { pendingNames.push(name); issuedNames.add(key); }
}
if (pendingNames.length === 0) throw new Error('No new guests found. Add new names to guests.json first.');

const output = [];
const rows = pendingNames.map((name) => {
  const token = randomBytes(32).toString('base64url');
  const pin = String(randomInt(0, 1_000_000)).padStart(6, '0');
  const url = `${baseUrl}/?invite=${token}`;
  output.push([name.trim(), url, pin]);
  return { token_hash: hash('token', token), pin_hash: hash('pin', pin), guest_name: name.trim() };
});

const keyHeaders = { apikey: secretKey, 'Content-Type': 'application/json', Prefer: 'return=minimal' };
const response = await fetch(`${supabaseUrl}/rest/v1/guest_invitations`, {
  method: 'POST',
  headers: keyHeaders,
  body: JSON.stringify(rows),
});
if (!response.ok) throw new Error(`Could not create invitations (${response.status}): ${(await response.text()).slice(0, 500)}`);

const csvRows = output.map((row) => row.map(csv).join(',')).join('\r\n');
if (existingCsv) await appendFile(outputFile, `${existingCsv.endsWith('\n') ? '' : '\r\n'}${csvRows}\r\n`);
else await writeFile(outputFile, `Guest,Private link,Activation PIN\r\n${csvRows}\r\n`, { flag: 'wx' });
console.log(`Created ${output.length} new invitation(s). Added them to generated-invitations.csv. Keep that file private.`);

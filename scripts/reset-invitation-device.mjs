import { createHmac, randomInt } from 'node:crypto';

const inviteInput = process.argv[2];
const match = inviteInput?.match(/[?&]invite=([A-Za-z0-9_-]{40,60})/);
const token = match?.[1] || (inviteInput && /^[A-Za-z0-9_-]{40,60}$/.test(inviteInput) ? inviteInput : '');
const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, '');
const secretKey = process.env.SUPABASE_SECRET_KEY;
const pepper = process.env.INVITATION_PEPPER;
if (!token) throw new Error('Pass the invitation URL or token as the first argument.');
if (!supabaseUrl || !secretKey || !pepper || pepper.length < 32) throw new Error('Set SUPABASE_URL, SUPABASE_SECRET_KEY, and a 32+ character INVITATION_PEPPER in .env.local first.');

const pin = String(randomInt(0, 1_000_000)).padStart(6, '0');
const digest = (kind, value) => createHmac('sha256', pepper).update(`${kind}:${value}`).digest('hex');
const response = await fetch(`${supabaseUrl}/rest/v1/guest_invitations?token_hash=eq.${digest('token', token)}`, {
  method: 'PATCH',
  headers: {
    apikey: secretKey,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  },
  body: JSON.stringify({
    pin_hash: digest('pin', pin),
    device_hash: null,
    pin_attempts: 0,
    locked_until: null,
    activated_at: null,
  }),
});
if (!response.ok) throw new Error(`Could not reset invitation (${response.status}): ${(await response.text()).slice(0, 400)}`);
const rows = await response.json();
if (!rows.length) throw new Error('No invitation matched that URL/token.');
console.log(`Device activation reset for ${rows[0].guest_name}. New PIN: ${pin}`);
console.log('Send the new PIN privately to the invited guest. The link remains unchanged.');

import { createHmac, timingSafeEqual } from 'node:crypto';

const TABLE = 'guest_invitations';

function getConfig() {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const key = process.env.SUPABASE_SECRET_KEY;
  const pepper = process.env.INVITATION_PEPPER;
  if (!url || !key || !pepper || pepper.length < 32) throw new Error('Invitation service is not configured.');
  return { url, key, pepper };
}

export function hashValue(kind, value) {
  const { pepper } = getConfig();
  return createHmac('sha256', pepper).update(`${kind}:${value}`).digest('hex');
}

export function safeEqual(left, right) {
  const a = Buffer.from(left || '', 'hex');
  const b = Buffer.from(right || '', 'hex');
  return a.length === b.length && a.length > 0 && timingSafeEqual(a, b);
}

async function databaseRequest(path, options = {}) {
  const { url, key } = getConfig();
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: key,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    cache: 'no-store',
  });
  if (!response.ok) {
    const detail = await response.text();
    console.error('Invitation database request failed:', response.status, detail.slice(0, 300));
    throw new Error('Invitation database request failed.');
  }
  if (response.status === 204) return [];
  return response.json();
}

export async function findInvitation(tokenHash) {
  const query = new URLSearchParams({
    token_hash: `eq.${tokenHash}`,
    select: 'id,guest_name,pin_hash,device_hash,pin_attempts,locked_until',
    limit: '1',
  });
  const rows = await databaseRequest(`${TABLE}?${query}`);
  return rows[0] || null;
}

export async function updateInvitation(id, filters, fields) {
  const query = new URLSearchParams({ id: `eq.${id}`, ...filters, select: 'id,guest_name,device_hash' });
  return databaseRequest(`${TABLE}?${query}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify(fields),
  });
}

export function validRequestValues({ token, deviceId }) {
  return typeof token === 'string' && /^[A-Za-z0-9_-]{40,60}$/.test(token)
    && typeof deviceId === 'string' && /^[A-Za-z0-9-]{30,60}$/.test(deviceId);
}

export function getDeviceHash(deviceId) {
  return hashValue('device', deviceId);
}

export function getTokenHash(token) {
  return hashValue('token', token);
}

export function getPinHash(pin) {
  return hashValue('pin', pin);
}

export function setNoCache(res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
}

export function requirePost(req, res) {
  setNoCache(res);
  if (req.method === 'POST') return true;
  res.setHeader('Allow', 'POST');
  res.status(405).json({ status: 'method_not_allowed' });
  return false;
}

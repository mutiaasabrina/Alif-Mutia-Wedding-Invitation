import {
  findInvitation,
  getDeviceHash,
  getPinHash,
  getTokenHash,
  requirePost,
  safeEqual,
  updateInvitation,
  validRequestValues,
} from '../server/invitations.js';

const LOCK_MINUTES = 15;
const MAX_ATTEMPTS = 5;

export default async function handler(req, res) {
  if (!requirePost(req, res)) return;
  const { token, pin, deviceId } = req.body || {};
  if (!validRequestValues({ token, deviceId }) || typeof pin !== 'string' || !/^\d{6}$/.test(pin)) {
    return res.status(400).json({ status: 'invalid_request' });
  }

  try {
    const invitation = await findInvitation(getTokenHash(token));
    if (!invitation) return res.status(404).json({ status: 'invalid' });
    const deviceHash = getDeviceHash(deviceId);
    if (invitation.device_hash) {
      if (invitation.device_hash !== deviceHash) return res.status(403).json({ status: 'locked' });
      return res.status(200).json({ status: 'active', guestName: invitation.guest_name });
    }

    const now = Date.now();
    if (invitation.locked_until && new Date(invitation.locked_until).getTime() > now) {
      return res.status(429).json({ status: 'temporarily_locked' });
    }
    if (invitation.pin_attempts >= MAX_ATTEMPTS) {
      await updateInvitation(invitation.id, { device_hash: 'is.null' }, { pin_attempts: 0, locked_until: null });
      invitation.pin_attempts = 0;
    }

    if (!safeEqual(getPinHash(pin), invitation.pin_hash)) {
      const attempts = Number(invitation.pin_attempts || 0) + 1;
      const lockedUntil = attempts >= MAX_ATTEMPTS ? new Date(now + LOCK_MINUTES * 60_000).toISOString() : null;
      await updateInvitation(
        invitation.id,
        { device_hash: 'is.null', pin_attempts: `eq.${invitation.pin_attempts}` },
        { pin_attempts: attempts, locked_until: lockedUntil },
      );
      return res.status(attempts >= MAX_ATTEMPTS ? 429 : 401).json({
        status: attempts >= MAX_ATTEMPTS ? 'temporarily_locked' : 'wrong_pin',
        attemptsRemaining: Math.max(0, MAX_ATTEMPTS - attempts),
      });
    }

    const claimed = await updateInvitation(
      invitation.id,
      { device_hash: 'is.null' },
      { device_hash: deviceHash, activated_at: new Date().toISOString(), pin_attempts: 0, locked_until: null },
    );
    if (claimed.length) return res.status(200).json({ status: 'active', guestName: invitation.guest_name });

    const latest = await findInvitation(getTokenHash(token));
    if (latest?.device_hash === deviceHash) return res.status(200).json({ status: 'active', guestName: latest.guest_name });
    return res.status(403).json({ status: 'locked' });
  } catch (error) {
    console.error('Could not activate invitation:', error.message);
    return res.status(503).json({ status: 'service_unavailable' });
  }
}

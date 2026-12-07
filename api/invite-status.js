import { findInvitation, getDeviceHash, getTokenHash, requirePost, validRequestValues } from '../server/invitations.js';

export default async function handler(req, res) {
  if (!requirePost(req, res)) return;
  const { token, deviceId } = req.body || {};
  if (!validRequestValues({ token, deviceId })) return res.status(400).json({ status: 'invalid_request' });

  try {
    const invitation = await findInvitation(getTokenHash(token));
    if (!invitation) return res.status(404).json({ status: 'invalid' });
    if (!invitation.device_hash) return res.status(200).json({ status: 'needs_activation', guestName: invitation.guest_name });
    if (invitation.device_hash !== getDeviceHash(deviceId)) return res.status(403).json({ status: 'locked' });
    return res.status(200).json({ status: 'active', guestName: invitation.guest_name });
  } catch (error) {
    console.error('Could not check invitation:', error.message);
    return res.status(503).json({ status: 'service_unavailable' });
  }
}

export function verificarAdmin(req) {
  const pin = req.headers['x-admin-pin'] || req.body?.pin;
  const adminPin = process.env.ADMIN_PIN;

  if (!adminPin || !pin || String(pin) !== String(adminPin)) {
    return false;
  }
  return true;
}
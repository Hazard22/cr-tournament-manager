import { verificarAdmin } from '../_auth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' });
  }

  if (!verificarAdmin(req)) {
    return res.status(401).json({ ok: false, error: 'PIN incorrecto' });
  }

  return res.status(200).json({ ok: true });
}
import adminAuth from './_handlers/admin-auth.js';
import avanzarFase from './_handlers/avanzar-fase.js';
import crPerfil from './_handlers/cr-perfil.js';
import inscripcion from './_handlers/inscripcion.js';
import jugadoresAdmin from './_handlers/jugadores-admin.js';
import partidoBattlelog from './_handlers/partido-battlelog.js';
import partido from './_handlers/partido.js';
import torneo from './_handlers/torneo.js';
import torneosAdmin from './_handlers/torneos-admin.js';
import torneos from './_handlers/torneos.js';

const ROUTES = {
  'admin-auth': adminAuth,
  'avanzar-fase': avanzarFase,
  'cr-perfil': crPerfil,
  inscripcion,
  'jugadores-admin': jugadoresAdmin,
  'partido-battlelog': partidoBattlelog,
  partido,
  torneo,
  'torneos-admin': torneosAdmin,
  torneos
};

function extraerRuta(req) {
  const fromQuery = req.query?.__route;
  let ruta = Array.isArray(fromQuery) ? fromQuery.join('/') : (fromQuery || '');

  if (!ruta && req.url) {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    ruta = pathname.replace(/^\/api\/?/, '');
  }

  return String(ruta)
    .replace(/^\/+|\/+$/g, '')
    .replace(/\.js$/, '');
}

export default async function handler(req, res) {
  const ruta = extraerRuta(req);
  const routeHandler = ROUTES[ruta];

  if (!routeHandler) {
    return res.status(404).json({ error: `Ruta de API no encontrada: /api/${ruta}` });
  }

  return routeHandler(req, res);
}

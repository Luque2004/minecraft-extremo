// Leer y guardar datos.json. Se guarda en el propio repositorio de GitHub: cada cambio queda en su historial.

const casa = location.hostname, local = ['localhost', '127.0.0.1'].includes(casa);
const sitio = (() => {
  if (local) return { api: `${location.origin}/api`, dueno: 'prueba', repo: 'extremo' };
  if (!casa.endsWith('.github.io')) return null;
  const dueno = casa.split('.')[0];
  return { api: 'https://api.github.com', dueno, repo: location.pathname.split('/')[1] || casa };
})();
const RAMA = 'main', ARCHIVO = 'datos.json', LLAVE = 'extremo-clave';
// las estadísticas las sube el servidor cada pocos minutos a otra rama, para no volver a montar la web cada vez
const RAMA_ESTADISTICAS = 'datos', ESTADISTICAS = 'estadisticas.json';
const contenido = sitio && `${sitio.api}/repos/${sitio.dueno}/${sitio.repo}/contents`, direccion = sitio && `${contenido}/${ARCHIVO}`;
const publico = (rama, archivo) => `https://raw.githubusercontent.com/${sitio.dueno}/${sitio.repo}/${rama}/${archivo}`;

export const repo = sitio;
export const leerClave = () => { try { return localStorage.getItem(LLAVE) || ''; } catch { return ''; } };
export const ponerClave = c => { try { c ? localStorage.setItem(LLAVE, c) : localStorage.removeItem(LLAVE); return true; } catch { return false; } };

const aTexto = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0)));
const aBase64 = t => { let s = ''; for (const b of new TextEncoder().encode(t)) s += String.fromCharCode(b); return btoa(s); };
const espera = ms => new Promise(r => setTimeout(r, ms));

class Fallo extends Error { constructor(codigo, mensaje) { super(mensaje); this.codigo = codigo; } }
function explicar(estado) {
  if (estado === 401) return new Fallo('clave', 'GitHub no reconoce esa clave. Puede que esté mal copiada o caducada.');
  if (estado === 403 || estado === 404) return new Fallo('clave', 'Esa clave no tiene permiso para cambiar esta web.');
  return new Fallo('red', 'GitHub no ha contestado bien. Prueba otra vez en un momento.');
}
async function pedir(url, opciones = {}) {
  try { return await fetch(url, { cache: 'no-store', ...opciones, signal: AbortSignal.timeout(20000) }); }
  catch { throw new Fallo('red', 'No hay conexión con GitHub. Mira tu internet y prueba otra vez.'); }
}
const cabeceras = clave => ({ Authorization: `Bearer ${clave}`, Accept: 'application/vnd.github+json' });

async function leerConClave(clave) {
  const r = await pedir(`${direccion}?ref=${RAMA}`, { headers: cabeceras(clave) });
  if (!r.ok) throw explicar(r.status);
  const j = await r.json();
  return { datos: JSON.parse(aTexto(j.content)), sha: j.sha };
}

/** Quien tiene la clave lee lo último al momento; los demás, la copia pública (tarda un minuto o dos en cambiar). */
export async function leer() {
  const clave = leerClave();
  if (clave && direccion) return (await leerConClave(clave)).datos;
  const sitios = [`${ARCHIVO}?t=${Date.now()}`];
  if (sitio && !local) sitios.push(publico(RAMA, ARCHIVO));
  const copias = (await Promise.allSettled(sitios.map(async u => { const r = await pedir(u); if (!r.ok) throw explicar(500); return r.json(); })))
    .filter(x => x.status === 'fulfilled').map(x => x.value);
  if (!copias.length) throw new Fallo('red', 'Ahora mismo no se pueden leer las muertes.');
  return copias.sort((a, b) => (Date.parse(b.actualizado) || 0) - (Date.parse(a.actualizado) || 0))[0];
}

/** Lo que lleva cada uno en el intento actual. Devuelve null si el servidor aún no ha mandado nada, y undefined si no se ha podido leer. */
export async function leerEstadisticas() {
  if (!sitio) return null;
  const clave = leerClave();
  try {
    const r = clave ? await pedir(`${contenido}/${ESTADISTICAS}?ref=${RAMA_ESTADISTICAS}`, { headers: cabeceras(clave) })
      : await pedir(`${local ? ESTADISTICAS : publico(RAMA_ESTADISTICAS, ESTADISTICAS)}?t=${Date.now()}`);
    if (r.status === 404) return null;
    if (!r.ok) return undefined;
    const j = await r.json();
    return clave ? JSON.parse(aTexto(j.content)) : j;
  } catch { return undefined; }
}

/** Aplica el cambio sobre lo último que haya guardado, para no pisar lo que apunte el servidor a la vez. */
export async function guardar(mensaje, cambiar) {
  const clave = leerClave();
  if (!clave || !direccion) throw new Fallo('clave', 'Para apuntar hace falta la clave.');
  for (let vez = 0; ; vez++) {
    const { datos, sha } = await leerConClave(clave);
    cambiar(datos);
    datos.actualizado = new Date().toISOString();
    // el historial es público: se firma con la dirección anónima de GitHub, nunca con el correo de la cuenta
    const firma = { name: sitio.dueno, email: `${sitio.dueno}@users.noreply.github.com` };
    const r = await pedir(direccion, {
      method: 'PUT', headers: { ...cabeceras(clave), 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: mensaje, content: aBase64(JSON.stringify(datos, null, 1) + '\n'), sha, branch: RAMA, committer: firma, author: firma }),
    });
    if (r.ok) return datos;
    if (r.status !== 409 || vez >= 4) throw explicar(r.status);
    await espera(300 + Math.random() * 700);
  }
}

export async function probarClave(clave) { return (await leerConClave(clave)).datos; }

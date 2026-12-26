// Las cuentas: todo sale del historial de muertes, aquí no se guarda ningún total.
import { causaDe } from './causas.js';

const COLORES = ['#ff6f61', '#6cb8ff', '#ffd447', '#a5e05a', '#d9a3ff', '#ffa14d', '#7de3d2'];
const normal = s => String(s ?? '').trim().toLowerCase();

export function contar(datos) {
  const jugadores = (datos.jugadores || []).map(j => ({ nombre: String(j.nombre), juego: (j.juego || []).map(String), muertes: [], causas: new Map() }));
  const buscar = n => jugadores.find(j => normal(j.nombre) === normal(n) || j.juego.some(x => normal(x) === normal(n)));
  const intentos = new Map();
  const muertes = (datos.muertes || []).filter(m => m && Number.isInteger(m.intento) && m.intento > 0 && m.jugador);
  for (const m of muertes) if (!buscar(m.jugador)) jugadores.push({ nombre: String(m.jugador), juego: [], muertes: [], causas: new Map(), desconocido: true });
  jugadores.forEach((j, i) => { j.i = i; j.color = COLORES[i % COLORES.length]; });

  const causas = new Map();
  for (const m of muertes) {
    const j = buscar(m.jugador), c = causaDe(m, n => buscar(n)?.nombre || n);
    const una = { ...m, j, causa: c, cuando: Date.parse(m.fecha) || 0 };
    j.muertes.push(una);
    j.causas.set(c.texto, (j.causas.get(c.texto) || 0) + 1);
    if (!intentos.has(m.intento)) intentos.set(m.intento, { n: m.intento, muertes: [], segundos: null, cuando: 0 });
    const t = intentos.get(m.intento);
    t.muertes.push(una);
    if (Number.isFinite(m.segundos) && m.segundos >= 0) t.segundos = Math.max(t.segundos ?? 0, m.segundos);
    t.cuando = Math.max(t.cuando, una.cuando);
    const k = normal(c.texto);
    if (!causas.has(k)) causas.set(k, { ...c, total: 0, por: jugadores.map(() => 0) });
    causas.get(k).total++; causas.get(k).por[j.i]++;
  }
  for (const j of jugadores) {
    j.muertes.sort((a, b) => b.intento - a.intento || b.cuando - a.cuando);
    j.enemigo = [...j.causas].sort((a, b) => b[1] - a[1])[0] || null;
  }
  const lista = [...intentos.values()].sort((a, b) => b.n - a.n);
  for (const t of lista) t.muertes.sort((a, b) => a.cuando - b.cuando);
  const mejor = lista.filter(t => t.segundos != null).sort((a, b) => b.segundos - a.segundos || a.n - b.n)[0] || null;
  const actual = Math.max((lista[0]?.n || 0) + 1, Number.isInteger(datos.servidor?.intento) ? datos.servidor.intento : 1);
  return {
    jugadores, intentos: lista, mejor, actual, total: muertes.length,
    empezo: datos.servidor?.intento === actual ? Date.parse(datos.servidor.fecha) || 0 : 0,
    ultima: muertes.length ? lista[0].muertes.at(-1) : null,
    causas: [...causas.values()].sort((a, b) => b.total - a.total || a.texto.localeCompare(b.texto, 'es')),
    buscar,
  };
}

export const APARTADOS = ['segundos', 'mobs', 'bloques', 'objetos', 'recogidos', 'metros', 'hecho', 'recibido', 'saltos'];

const esObjeto = x => x !== null && typeof x === 'object' && !Array.isArray(x);

/** Una fila por jugador, a cero, y la manera de sumarle lo que apuntó el servidor con el nombre que usa en el juego. */
function filasDe(cuentas) {
  const nadie = () => Object.fromEntries(APARTADOS.map(a => [a, 0]));
  const filas = cuentas.jugadores.filter(j => !j.desconocido).map(j => ({ nombre: j.nombre, color: j.color, lleva: nadie() }));
  const de = nick => {
    const j = cuentas.buscar(nick);
    let f = filas.find(x => x.nombre === (j?.nombre ?? nick));
    if (!f) filas.push(f = { nombre: nick, color: j?.color || '#c9c4cf', lleva: nadie(), desconocido: true });
    return f;
  };
  const sumar = (f, suyo) => { for (const a of APARTADOS) if (f.lleva[a] !== null && Number.isFinite(suyo?.[a]) && suyo[a] > 0) f.lleva[a] += suyo[a]; }; // si uno juega con dos cuentas, se suman
  return { filas, de, sumar };
}

/** Lo que lleva cada uno en el intento actual. Si lo último que mandó el servidor es de un intento que ya acabó, todos a cero. */
export function estadisticas(cuentas, e) {
  if (!e || !Number.isInteger(e.intento) || !e.jugadores || typeof e.jugadores !== 'object') return null;
  const aTiempo = e.intento >= cuentas.actual, { filas, de, sumar } = filasDe(cuentas);
  if (aTiempo) for (const [nick, suyo] of Object.entries(e.jugadores)) {
    const f = de(nick);
    if (suyo && !('recogidos' in suyo)) f.lleva.recogidos = null; // lo apuntó una versión del mod que aún no los contaba
    sumar(f, suyo);
  }
  return { intento: Math.max(e.intento, cuentas.actual), aTiempo, conRecogidos: e.version >= 2, cuando: Date.parse(e.actualizado) || 0, filas };
}

/**
 * Todos los intentos sumados: los acabados, que el servidor guarda uno por uno, y lo que se lleva del actual.
 * Devuelve null si el servidor no ha mandado ninguno acabado: sería repetir la tabla del intento.
 */
export function totales(cuentas, e) {
  if (!esObjeto(e?.anteriores)) return null;
  // si se vuelve a contar desde 1, los de antes con un número más alto dejan de sumar
  const intentos = new Map(Object.entries(e.anteriores).map(([n, j]) => [Number(n), j]).filter(([n, j]) => Number.isInteger(n) && n > 0 && n < cuentas.actual && esObjeto(j)));
  if (!intentos.size) return null;
  // el que acaba de terminar puede no estar aún entre los acabados: vale lo último que se supo de él
  if (Number.isInteger(e.intento) && esObjeto(e.jugadores) && !intentos.has(e.intento)) intentos.set(e.intento, e.jugadores);
  const { filas, de, sumar } = filasDe(cuentas), sinRecogidos = new Set();
  for (const [n, jugadores] of intentos) for (const [nick, suyo] of Object.entries(jugadores)) {
    sumar(de(nick), suyo);
    if (suyo?.segundos > 0 && !('recogidos' in suyo)) sinRecogidos.add(n);
  }
  const acabados = [...intentos.keys()].filter(n => n < cuentas.actual), faltan = [];
  for (let n = 1; n < cuentas.actual; n++) if (!intentos.has(n)) faltan.push(n);
  const todos = Object.fromEntries(APARTADOS.map(a => [a, filas.reduce((s, f) => s + f.lleva[a], 0)]));
  return { filas, todos, acabados: acabados.length, faltan, conRecogidos: e.version >= 2, sinRecogidos: [...sinRecogidos].sort((a, b) => a - b) };
}

/** Los intentos del último al primero, juntando los que no tienen ninguna muerte apuntada. */
export function conHuecos(cuentas) {
  const filas = []; let espero = cuentas.actual - 1;
  const hueco = (de, a) => { if (de <= a) filas.push({ hueco: true, de, a }); };
  for (const t of cuentas.intentos) { hueco(t.n + 1, espero); filas.push(t); espero = t.n - 1; }
  hueco(1, espero);
  return filas;
}

export function duracion(s) {
  if (s == null) return '';
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  return h ? `${h} h${m ? ` ${m} min` : ''}` : m ? `${m} min` : `${Math.round(s)} s`;
}
export function fecha(ms) {
  if (!ms) return '';
  const d = new Date(ms), otro = d.getFullYear() !== new Date().getFullYear();
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', ...(otro && { year: 'numeric' }) });
}

const cifra = (n, decimales = 0) => n.toLocaleString('es-ES', { maximumFractionDigits: decimales });
export const distancia = m => m < 1000 ? `${cifra(m)} m` : `${cifra(m / 1000, m < 100000 ? 1 : 0)} km`;
export const corazones = n => n < 100 ? cifra(Math.round(n * 2) / 2, 1) : cifra(n); // de medio en medio, como en el juego
export const entero = n => cifra(n);
export function hace(ms, ahora = Date.now()) {
  const min = Math.floor((ahora - ms) / 60000);
  if (min < 1) return 'ahora mismo';
  if (min < 60) return `hace ${min} min`;
  if (min < 1440) return `hace ${Math.floor(min / 60)} h`;
  const d = Math.floor(min / 1440);
  return d < 30 ? `hace ${d} ${d === 1 ? 'día' : 'días'}` : `el ${fecha(ms)}`;
}

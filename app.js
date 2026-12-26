import { contar, conHuecos, estadisticas, totales, duracion, fecha, distancia, corazones, entero, hace } from './cuentas.js';
import { SUGERENCIAS } from './causas.js';
import { dibujo, flor, ponerTexturas, pintarCielo } from './dibujos.js';
import { leer, leerEstadisticas, guardar, probarClave, leerClave, ponerClave, repo } from './almacen.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const veces = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const juntos = new Intl.ListFormat('es');
const murieron = t => { const q = [...new Set(t.muertes.map(m => m.j.nombre))]; return `${q.length > 1 ? 'murieron' : 'murió'} ${esc(juntos.format(q))}`; };
const DE_GOLPE = 40, MAX_FLORES = 18;

let datos = null, c = null, enVivo = null, lleva = null, suma = null, filtro = null, todos = false, edita = !!leerClave(), huella = '', antes = null, tocando = null;

// ------------------------------------------------------------ pintar

function pintar() {
  c = contar(datos);
  document.documentElement.style.setProperty('--cuantos', Math.max(1, c.jugadores.length > 4 ? 3 : c.jugadores.length));
  if (filtro && !c.buscar(filtro)) filtro = null;

  $('tumbas').innerHTML = c.jugadores.map(j => {
    const n = j.muertes.length, brota = antes && n > (antes.get(j.nombre) ?? n);
    return `<div class="tumba${brota ? ' nueva' : ''}">
      <div class="losa"><span class="nombre">${esc(j.nombre)}</span><span class="n${n > 99 ? ' largo' : ''}">${n}</span><small>${n === 1 ? 'muerte' : 'muertes'}</small></div>
      <div class="flores">${`<i>${flor(j.color)}</i>`.repeat(Math.min(n, MAX_FLORES))}</div></div>`;
  }).join('');
  antes = new Map(c.jugadores.map(j => [j.nombre, j.muertes.length]));

  $('fichas').innerHTML = c.jugadores.map(j => {
    if (!j.enemigo) return '<p>Tumba sin estrenar</p>';
    const [que, n] = j.enemigo;
    return n > 1 ? `<p><span>Lo que más le mata</span><b>${esc(que)}, ${n} veces</b></p>` : `<p><span>Lo último</span><b>${esc(j.muertes[0].causa.texto)}</b></p>`;
  }).join('');

  const u = c.ultima, m = c.mejor;
  $('carteles').innerHTML = `
    <div class="cartel"><h2>Vamos por el</h2><span class="n">Intento ${c.actual}</span><p>${u ? c.intentos[0].n === c.actual - 1 ? `Empezó${u.cuando ? ` el ${fecha(u.cuando)}` : ''}, cuando ${murieron(c.intentos[0])}` : c.empezo ? `Empezó el ${fecha(c.empezo)}` : 'En marcha' : 'Y todavía no ha muerto nadie'}</p></div>
    <div class="cartel"><h2>Lo que más hemos durado</h2><span class="n">${m ? duracion(m.segundos) : 'Por ver'}</span><p>${m ? `En el intento ${m.n}, hasta que ${murieron(m)}` : 'Saldrá cuando acabe un intento'}</p></div>
    <div class="cartel"><h2>Entre todos</h2><span class="n">${veces(c.total, 'muerte', 'muertes')}</span><p>${c.total ? `En ${veces(c.intentos.length, 'intento', 'intentos')}` : 'A ver cuánto dura el cero'}</p></div>`;

  pintarLleva();
  pintarTotal();
  pintarDesconocidos();
  pintarFiltros();
  pintarIntentos();
  pintarCausas();
  for (const id of ['apuntar', 'abrir-nombres', 'salir']) $(id).hidden = !edita;
  $('abrir-clave').hidden = edita || !repo;
}

function pintarDesconocidos() {
  const raros = edita ? [...new Set([...c.jugadores, ...(lleva?.filas || []), ...(suma?.filas || [])].filter(j => j.desconocido).map(j => j.nombre))] : [];
  $('desconocidos').innerHTML = raros.map(r => `<div class="pregunta"><p>El servidor ha apuntado a <b>${esc(r)}</b>. ¿Quién es?</p>
    ${c.jugadores.filter(j => !j.desconocido).map(j => `<button class="boton" type="button" data-es="${esc(j.nombre)}" data-nick="${esc(r)}">${esc(j.nombre)}</button>`).join('')}
    <button class="boton" type="button" data-es="" data-nick="${esc(r)}">Otra persona</button></div>`).join('');
}

const LLEVA = [
  ['segundos', 'Tiempo jugado', 'reloj', duracion], ['mobs', 'Mobs matados', 'calavera', entero], ['bloques', 'Bloques picados', 'pico', entero], ['objetos', 'Objetos fabricados', 'martillo', entero], ['recogidos', 'Objetos recogidos', 'cofre', n => n === null ? '–' : entero(n)],
  ['metros', 'Distancia a pie', 'bota', distancia], ['hecho', 'Daño hecho', 'espada', corazones, true], ['recibido', 'Daño recibido', 'escudo', corazones, true], ['saltos', 'Saltos', 'salto', entero],
];
const pegado = t => t.replace(/(\d) (?=[a-z])/g, '$1\u00a0'); // si no cabe, que se parta «1 h / 23 min» y no «1 h 23 / min»
const CORAZON = `${dibujo('corazon')}<span class="oculto">corazones</span>`;

/** Una columna por jugador y, si se piden, la de todos juntos. */
function tabla({ filas, todos, conRecogidos }) {
  const columnas = [...filas, ...(todos ? [{ nombre: 'Todos', lleva: todos, junta: true }] : [])];
  return `<thead role="rowgroup"><tr role="row"><td role="cell"></td>${columnas.map(f => `<th scope="col" role="columnheader"${f.junta ? ' class="junta"' : ''} style="width:${72 / columnas.length}%">${f.junta ? '' : `<i class="punto" style="--c:${f.color}"></i>`}${esc(f.nombre)}</th>`).join('')}</tr></thead><tbody role="rowgroup">${
    LLEVA.filter(([que]) => que !== 'recogidos' || conRecogidos).map(([que, nombre, icono, decir, deVida]) => `<tr role="row"><th scope="row" role="rowheader"><span>${dibujo(icono)}${nombre}</span></th>${
      columnas.map(f => `<td role="cell" class="n${deVida ? ' vida' : ''}${f.lleva[que] ? '' : ' cero'}${f.junta ? ' junta' : ''}">${pegado(decir(f.lleva[que]))}${deVida ? CORAZON : ''}</td>`).join('')}</tr>`).join('')}</tbody>`;
}

function pintarLleva() {
  lleva = estadisticas(c, enVivo);
  $('s-lleva').hidden = !lleva;
  if (!lleva) return;
  $('h-lleva').textContent = `Qué llevamos en el intento ${lleva.intento}`;
  $('lleva').innerHTML = tabla(lleva);
  decirCuando();
}

const cuales = n => `${n.length === 1 ? 'del intento' : 'de los intentos'} ${juntos.format(n.map(String))}`;
function pintarTotal() {
  suma = totales(c, enVivo);
  $('s-total').hidden = !suma;
  if (!suma) return;
  $('total').innerHTML = tabla(suma);
  $('total').style.setProperty('--n', suma.filas.length);
  const { acabados: n, faltan, sinRecogidos } = suma;
  $('total-nota').textContent = [`${n === 1 ? 'El intento ya acabado' : `Los ${n} intentos acabados`} más lo que llevamos de este. Aquí nada vuelve a cero.`,
    faltan.length && (faltan.length > 5 ? `Faltan ${faltan.length} intentos que el servidor no ha mandado.` : `Falta lo ${cuales(faltan)}: el servidor no lo ha mandado.`),
    suma.conRecogidos && sinRecogidos.length && (sinRecogidos.length > 5 ? `De ${sinRecogidos.length} intentos no sabemos los objetos recogidos.` : `Los objetos recogidos ${cuales(sinRecogidos)} no se contaron.`)].filter(Boolean).join(' ');
}

function decirCuando() {
  if (lleva) $('lleva-cuando').textContent = `${!lleva.aTiempo ? 'El servidor aún no ha mandado nada de este intento.' : lleva.cuando ? `Actualizado ${hace(lleva.cuando)}.` : ''} Mientras jugamos llegan cada pocos minutos, y con cada mundo nuevo vuelven a cero.`;
}

function pintarFiltros() {
  $('filtros').hidden = !c.total;
  $('filtros').innerHTML = [`<button class="boton" type="button" data-ver="" aria-pressed="${!filtro}">Todos</button>`,
    ...c.jugadores.map(j => `<button class="boton" type="button" data-ver="${esc(j.nombre)}" aria-pressed="${filtro === j.nombre}"><i class="punto" style="--c:${j.color}"></i>${esc(j.nombre)}</button>`)].join('');
}

const muerteHTML = m => `<div class="muerte">${dibujo(m.causa.dibujo)}<span><b style="--c:${m.j.color}">${esc(m.j.nombre)}</b> · ${esc(m.causa.texto)}</span>${edita ? `
  <button class="mini" type="button" data-editar="${esc(m.id)}" aria-label="Corregir la muerte de ${esc(m.j.nombre)} en el intento ${m.intento}">${dibujo('lapiz')}</button>
  <button class="mini" type="button" data-borrar="${esc(m.id)}" aria-label="Borrar la muerte de ${esc(m.j.nombre)} en el intento ${m.intento}">${dibujo('basura')}</button>` : ''}</div>`;

function pintarIntentos() {
  let filas = conHuecos(c);
  if (filtro) filas = filas.filter(t => !t.hueco && t.muertes.some(m => m.j.nombre === filtro));
  const caben = todos ? filas : filas.slice(0, DE_GOLPE), faltan = filas.length - caben.length;
  $('intentos').innerHTML = caben.map(t => t.hueco
    ? `<li class="hueco">${t.de === t.a ? `Intento ${t.a}` : `Intentos ${t.de} a ${t.a}`}: sin ninguna muerte apuntada</li>`
    : `<li${t === c.mejor ? ' class="record"' : ''}><span class="num">Intento ${t.n}</span><div class="muertos">${t.muertes.map(muerteHTML).join('')}</div>
       <div class="cuanto">${duracion(t.segundos)}<span>${fecha(t.cuando)}</span></div></li>`).join('')
    || `<li class="vacio"><p>${filtro ? `${esc(filtro)} todavía no ha muerto.` : 'Aquí abajo no hay nadie enterrado todavía.'}</p>${filtro ? '' : '<p>En cuanto muera el primero, saldrá aquí.</p>'}</li>`;
  $('mas').hidden = !faltan;
  $('mas').textContent = faltan === 1 ? 'Ver 1 más' : `Ver los otros ${faltan}`;
}

function pintarCausas() {
  $('s-causas').hidden = !c.total;
  const max = c.causas[0]?.total || 1, resto = c.causas.slice(8), cuantas = resto.reduce((s, x) => s + x.total, 0);
  $('causas').innerHTML = c.causas.slice(0, 8).map(x => `<div class="barra">${dibujo(x.dibujo)}<span>${esc(x.texto)}</span>
      <div class="tira" aria-hidden="true">${x.por.map((n, i) => n ? `<i style="--c:${c.jugadores[i].color};width:${n / max * 100}%"></i>` : '').join('')}</div><span class="n">${x.total}</span></div>`).join('')
    + (resto.length ? `<p>Y ${veces(cuantas, 'muerte', 'muertes')} más por otras ${veces(resto.length, 'causa', 'causas')}.</p>` : '')
    + `<div class="leyenda">${c.jugadores.filter(j => j.muertes.length).map(j => `<span><i class="punto" style="--c:${j.color}"></i>${esc(j.nombre)}</span>`).join('')}</div>`;
}

function avisar(texto) { $('aviso').textContent = texto; $('aviso').hidden = !texto; }

// ------------------------------------------------------------ leer

async function refrescar() {
  try {
    const [d, e] = await Promise.all([leer(), leerEstadisticas()]);
    if (e !== undefined) enVivo = e; // si no se han podido leer, se queda lo que hubiera
    const h = JSON.stringify([d, enVivo]);
    avisar('');
    if (h === huella) return decirCuando();
    datos = d; huella = h;
    pintar();
  } catch (e) {
    if (e.codigo === 'clave') { ponerClave(''); edita = false; avisar('La clave ya no vale, así que aquí solo se puede mirar.'); return datos ? pintar() : setTimeout(refrescar, 1500); }
    avisar(`${e.message || 'No se pueden leer las muertes.'}${datos ? ' Lo que ves puede no ser lo último.' : ''}`);
    if (!datos) { datos = { jugadores: [], muertes: [] }; pintar(); huella = ''; }
  }
}

function recibir(d) { datos = d; huella = JSON.stringify([d, enVivo]); pintar(); }

// ------------------------------------------------------------ ventanas

const abrir = id => { const d = $(id); d.querySelector('.error').textContent = ''; d.showModal(); };
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', e => { if (e.target.closest('[data-cerrar]')) d.close(); });

/** Envía una ventana: bloquea el botón mientras guarda y, si falla, lo dice ahí mismo sin perder lo escrito. */
function alEnviar(id, hacer) {
  $(id).addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.currentTarget, boton = f.querySelector('[type=submit]'), texto = boton.textContent, error = f.querySelector('.error');
    if (boton.disabled) return;
    error.textContent = '';
    boton.disabled = true; boton.textContent = 'Guardando…';
    try { const mal = await hacer(); if (mal) error.textContent = mal; else f.closest('dialog').close(); }
    catch (x) { error.textContent = x.codigo ? x.message : 'Algo ha fallado y no se ha guardado.'; if (!x.codigo) console.error(x); }
    finally { boton.disabled = false; boton.textContent = texto; }
  });
}

const hoy = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const numero = id => { const t = $(id).value.trim(); return t === '' ? null : Number(t); };

function abrirMuerte(m) {
  tocando = m || null;
  $('t-muerte').textContent = m ? 'Corregir la muerte' : 'Apuntar una muerte';
  $('l-quien').textContent = m ? '¿Quién murió?' : '¿Quién ha muerto? (si fueron varios a la vez, márcalos)';
  $('quien').innerHTML = c.jugadores.map(j => `<label style="--c:${j.color}"><input type="${m ? 'radio' : 'checkbox'}" name="quien" value="${esc(j.nombre)}"${m && m.j === j ? ' checked' : ''}>${esc(j.nombre)}</label>`).join('');
  $('causa').value = m ? m.causa.texto : '';
  $('intento').value = m ? m.intento : c.actual;
  $('dia').value = m ? (m.cuando ? hoy(new Date(m.cuando)) : '') : hoy();
  const s = m ? c.intentos.find(t => t.n === m.intento).segundos : null;
  $('horas').value = s == null ? '' : Math.floor(s / 3600);
  $('minutos').value = s == null ? '' : Math.floor(s / 60) % 60;
  abrir('d-muerte');
}

alEnviar('f-muerte', async () => {
  const quienes = [...document.querySelectorAll('#quien :checked')].map(x => x.value), causa = $('causa').value.trim().replace(/\s+/g, ' ');
  const intento = numero('intento'), h = numero('horas'), min = numero('minutos'), dia = $('dia').value;
  if (!quienes.length) return 'Marca quién ha muerto.';
  if (!causa) return 'Pon de qué ha muerto.';
  if (!Number.isInteger(intento) || intento < 1 || intento > 99999) return 'El intento tiene que ser un número a partir de 1.';
  if ([h, min].some(x => x != null && (!Number.isInteger(x) || x < 0)) || h > 999 || min > 59) return 'Revisa la duración: horas enteras y minutos de 0 a 59.';
  const viejo = tocando, previo = viejo && c.intentos.find(t => t.n === viejo.intento).segundos;
  let segundos = h == null && min == null ? null : (h || 0) * 3600 + (min || 0) * 60;
  // si no ha tocado la duración, se respetan los segundos exactos que puso el servidor
  if (previo != null && segundos != null && Math.floor(previo / 60) === segundos / 60) segundos = previo;
  const ahora = new Date();
  const cuando = !dia ? null : viejo?.cuando && hoy(new Date(viejo.cuando)) === dia ? viejo.fecha : dia === hoy() ? ahora.toISOString() : new Date(`${dia}T12:00`).toISOString();
  recibir(await guardar(viejo ? `Corregida la muerte de ${quienes[0]} (intento ${intento})` : `${quienes.join(' y ')}: ${causa} (intento ${intento})`, d => {
    d.muertes ||= [];
    if (viejo) {
      const m = d.muertes.find(x => x.id === viejo.id);
      if (!m) throw Object.assign(new Error('Esa muerte ya no está: la han borrado desde otro sitio.'), { codigo: 'falta' });
      if (viejo.j.nombre !== quienes[0]) m.jugador = quienes[0];
      if (causa !== viejo.causa.texto) m.causa = causa;
      m.intento = intento; m.fecha = cuando;
    } else quienes.forEach((q, i) => d.muertes.push({ id: `m-${ahora.getTime()}-${i}`, intento, jugador: q, causa, segundos, fecha: cuando }));
    // la duración es del intento, así que vale para todos los que murieron en él
    for (const m of d.muertes) if (m.intento === intento && (segundos != null || viejo)) m.segundos = segundos;
  }));
});

function abrirBorrar(m) {
  tocando = m;
  $('que-borro').textContent = `${m.j.nombre}, intento ${m.intento}: ${m.causa.texto}. Las cuentas se rehacen solas.`;
  abrir('d-borrar');
}
alEnviar('f-borrar', async () => recibir(await guardar(`Borrada la muerte de ${tocando.j.nombre} (intento ${tocando.intento})`, d => { d.muertes = (d.muertes || []).filter(x => x.id !== tocando.id); })));

const filaNombre = (j = {}) => `<div class="dos"><input type="text" maxlength="20" aria-label="Nombre en la web" placeholder="En la web" autocomplete="off" data-era="${esc(j.nombre)}" value="${esc(j.nombre)}">
  <input type="text" maxlength="60" aria-label="Nombre en Minecraft" placeholder="En Minecraft" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc((j.juego || []).join(', '))}"></div>`;
$('abrir-nombres').addEventListener('click', () => { $('nombres').innerHTML = (datos.jugadores || []).map(filaNombre).join('') + filaNombre(); abrir('d-nombres'); });
alEnviar('f-nombres', async () => {
  const filas = [...$('nombres').children].map(f => { const [a, b] = f.querySelectorAll('input'); return { era: a.dataset.era, nombre: a.value.trim(), juego: b.value.split(',').map(x => x.trim()).filter(Boolean) }; });
  const buenas = filas.filter(f => f.nombre), usados = buenas.flatMap(f => [...new Set([f.nombre, ...f.juego].map(x => x.toLowerCase()))]);
  if (!buenas.length) return 'Tiene que haber al menos un nombre.';
  if (new Set(usados).size !== usados.length) return 'Hay un nombre repetido.';
  const vacia = filas.find(f => !f.nombre && f.era && c.buscar(f.era)?.muertes.length);
  if (vacia) return `${vacia.era} tiene muertes apuntadas: cámbiale el nombre, pero no lo dejes en blanco.`;
  recibir(await guardar('Cambiados los nombres', d => {
    for (const f of buenas) if (f.era && f.era !== f.nombre) for (const m of d.muertes || []) { if (m.jugador === f.era) m.jugador = f.nombre; }
    d.jugadores = buenas.map(({ nombre, juego }) => ({ nombre, juego }));
  }));
});

$('desconocidos').addEventListener('click', async e => {
  const b = e.target.closest('[data-nick]'); if (!b) return;
  const { nick, es } = b.dataset, botones = b.parentElement.querySelectorAll('button');
  botones.forEach(x => { x.disabled = true; });
  try {
    recibir(await guardar(`${nick} es ${es || 'otra persona'}`, d => {
      const j = d.jugadores.find(x => x.nombre === es);
      if (j) j.juego = [...new Set([...(j.juego || []), nick])]; else d.jugadores.push({ nombre: nick, juego: [] });
    }));
  } catch (x) { avisar(x.message); botones.forEach(y => { y.disabled = false; }); }
});

$('abrir-clave').addEventListener('click', () => { $('clave').value = ''; abrir('d-clave'); });
alEnviar('f-clave', async () => {
  const clave = $('clave').value.trim();
  if (!clave) return 'Pega la clave.';
  const d = await probarClave(clave);
  if (!ponerClave(clave)) return 'Este navegador no deja guardar la clave. Prueba fuera del modo incógnito.';
  $('clave').value = ''; edita = true; recibir(d);
});
$('salir').addEventListener('click', () => { ponerClave(''); edita = false; pintar(); });

$('apuntar').addEventListener('click', () => abrirMuerte());
$('intentos').addEventListener('click', e => {
  const b = e.target.closest('[data-editar],[data-borrar]'); if (!b) return;
  const id = b.dataset.editar ?? b.dataset.borrar, m = c.intentos.flatMap(t => t.muertes).find(x => String(x.id) === id);
  if (m) (b.dataset.editar ? abrirMuerte : abrirBorrar)(m);
});
$('filtros').addEventListener('click', e => {
  const b = e.target.closest('[data-ver]'); if (!b) return;
  filtro = b.dataset.ver || null; todos = false; pintarFiltros(); pintarIntentos();
  $('filtros').querySelector('[aria-pressed=true]').focus();
});
$('mas').addEventListener('click', () => { todos = true; pintarIntentos(); });

// ------------------------------------------------------------ arrancar

ponerTexturas();
$('sugerencias').innerHTML = SUGERENCIAS.map(s => `<option value="${esc(s)}">`).join('');
const alCambiarTamano = new ResizeObserver(() => pintarCielo($('cielo')));
alCambiarTamano.observe($('cielo'));
await refrescar();
setInterval(() => { if (!document.hidden && !document.querySelector('dialog[open]')) refrescar(); }, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && !document.querySelector('dialog[open]')) refrescar(); });

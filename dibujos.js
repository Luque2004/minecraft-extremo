// Todo lo que se ve dibujado está hecho aquí a base de cuadraditos: ni imágenes ni texturas del juego.

const PIXEL = {
  flor: ['.aa.aa.', 'aabbbaa', '.abbba.', 'aabbbaa', '.aacaa.', '...c...', '.d.c...', '.ddc.d.', '...cdd.', '...c...'],
  espada: ['......aa', '.....aba', '....aba.', 'c..aba..', '.caba...', '..ca....', '.c.cc...', 'c.......'],
  flecha: ['....aaaa', '.....aaa', '......aa', '.....c.a', '....c...', 'b..c....', 'bbc.....', 'bbbb....'],
  caida: ['...aa...', '...aa...', '...aa...', 'a..aa..a', 'aaaaaaaa', '.aaaaaa.', '..aaaa..', 'cccccccc'],
  fuego: ['...a....', '...aa...', '.a.aaa..', '.aaabaa.', 'aaabbaaa', 'aabbbbaa', '.abbbba.', '..abba..'],
  agua: ['...aa...', '...aa...', '..aaaa..', '..aaaa..', '.abaaaa.', '.abaaaa.', '.aabaaa.', '..aaaa..'],
  explosion: ['a..aa..a', '.a.aa.a.', '..abba..', 'aabbbbaa', 'aabbbbaa', '..abba..', '.a.aa.a.', 'a..aa..a'],
  calavera: ['.aaaaaa.', 'aaaaaaaa', 'a..aa..a', 'a..aa..a', 'aaa..aaa', '.aaaaaa.', '.a.aa.a.', '........'],
  jugador: ['..aaaa..', '..abba..', '..aaaa..', '...aa...', '.aaaaaa.', '.a.aa.a.', '...aa...', '..a..a..'],
  hambre: ['..aaa...', '.aabaa..', '.abaaa..', '.aaaaa..', '..aaac..', '.....cc.', '......cc', '.....cc.'],
  rayo: ['...aaaa.', '..aaaa..', '..aaa...', '.aaaaaa.', '....aa..', '...aa...', '...a....', '..a.....'],
  bloque: ['aaaaaaaa', 'abbbbbba', 'abaaaaba', 'ababbaba', 'ababbaba', 'abaaaaba', 'abbbbbba', 'aaaaaaaa'],
  pincho: ['...aa...', '.a.aa...', '.a.aa.a.', '.aaaa.a.', '...aaaa.', '...aa...', '...aa...', '..cccc..'],
  reloj: ['..aaaa..', '.abbbba.', 'abbcbbba', 'abbcbbba', 'abbcccba', 'abbbbbba', '.abbbba.', '..aaaa..'],
  pico: ['.aaaaa..', '....caa.', '...c.aa.', '..c...a.', '.c....a.', 'c.......', '........', '........'],
  martillo: ['.aaaaa..', '.aaaaaa.', '.aaaaa..', '...c....', '...c....', '...c....', '...c....', '...c....'],
  cofre: ['.aaaaaa.', 'aaaaaaaa', 'aaaaaaaa', 'bbbccbbb', 'aaaccaaa', 'aaaaaaaa', 'aaaaaaaa', 'bbbbbbbb'],
  bota: ['..aaa...', '..aaa...', '..bbb...', '..aaa...', '..aaaa..', '..aaaaaa', '..aaaaaa', '..cccccc'],
  corazon: ['.aa..aa.', 'abbaaaaa', 'abaaaaaa', 'aaaaaaaa', '.aaaaaa.', '..aaaa..', '...aa...', '........'],
  escudo: ['aaaaaaaa', 'abbccbba', 'abbccbba', 'acccccca', 'abbccbba', '.abccba.', '..acca..', '...aa...'],
  salto: ['...aa...', '..aaaa..', '.aaaaaa.', 'aaaaaaaa', '...aa...', '...aa...', '........', '.bb..bb.'],
  lapiz: ['.....aa.', '....abba', '...abbba', '..abbba.', '.abbba..', 'aabba...', 'aaaa....', 'aa......'],
  basura: ['..aaaa..', 'aaaaaaaa', '........', '.aaaaaa.', '.a.aa.a.', '.a.aa.a.', '.a.aa.a.', '.aaaaaa.'],
};
const TONOS = {
  espada: ['#e8edf0', '#9fb0b8', '#b98a55'], flecha: ['#d9dee0', '#e8e2d2', '#b98a55'], caida: ['#cfd8dc', '', '#8fbf52'],
  fuego: ['#ff7a33', '#ffd76a'], agua: ['#63b7f0', '#d3efff'], explosion: ['#ff8a3d', '#fff0b8'], calavera: ['#ece6d8'],
  jugador: ['#f0c9a0', '#7a4b2c'], hambre: ['#c9793c', '#eab07a', '#efe8da'], rayo: ['#ffe45c'], bloque: ['#8d8a90', '#5f5c63'],
  pincho: ['#8fbf52', '', '#d9c48a'], reloj: ['#e0b93c', '#f6efe2', '#3a2418'], pico: ['#7fd6cf', '', '#b98a55'], martillo: ['#c3bfca', '', '#b98a55'],
  cofre: ['#b9803f', '#5f3b20', '#e8edf0'], bota: ['#a8703f', '#e6c193', '#5f3b20'], corazon: ['#e8453c', '#ffb3a8'], escudo: ['#8b6338', '#c0905a', '#c3bfca'], salto: ['#a5e05a', '#8a6547'], lapiz: ['currentColor', 'currentColor'], basura: ['currentColor'],
};

export function dibujo(nombre, colores = TONOS[nombre], clase = '') {
  const f = PIXEL[nombre] || PIXEL.calavera, w = f[0].length;
  const trozos = { a: '', b: '', c: '', d: '' };
  f.forEach((fila, y) => fila.replace(/([a-d])\1*/g, (t, c, x) => { trozos[c] += `M${x} ${y}h${t.length}v1h-${t.length}z`; return t; }));
  const caminos = Object.entries(trozos).map(([c, d], i) => d && colores[i] ? `<path fill="${colores[i]}" d="${d}"/>` : '').join('');
  return `<svg class="px ${clase}" viewBox="0 0 ${w} ${f.length}" shape-rendering="crispEdges" aria-hidden="true">${caminos}</svg>`;
}

export const flor = color => dibujo('flor', [color, '#3a2418', '#4f8a2b', '#6fae3a'], 'flor');

const azar = s => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0), ((s ^ (s >>> 13)) >>> 0) / 4294967296);

/** Una baldosa de 16×16 con ruido, para la tierra, la piedra… */
function baldosa(colores, semilla, extra) {
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const g = c.getContext('2d'), r = azar(semilla);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.fillStyle = colores[Math.floor(r() ** 1.5 * colores.length)]; g.fillRect(x, y, 1, 1); }
  extra?.(g, r);
  return `url(${c.toDataURL()})`;
}
const manchas = (color, n, ancho) => (g, r) => { g.fillStyle = color; for (let i = 0; i < n; i++) g.fillRect(Math.floor(r() * 14), Math.floor(r() * 15), 1 + Math.floor(r() * ancho), 1); };

export function ponerTexturas(raiz = document.documentElement) {
  const t = {
    '--t-hierba': baldosa(['#66a83a', '#5a9a32', '#74b845', '#4f8a2b'], 11),
    '--t-tierra': baldosa(['#5a3b27', '#523523', '#634330', '#4a2f1e'], 23, manchas('#6f4d37', 6, 2)),
    '--t-piedra': baldosa(['#4b494f', '#47454b', '#514f55', '#434147'], 37, manchas('#3b393f', 7, 5)),
    '--t-honda': baldosa(['#2c2b32', '#292830', '#313038', '#26252c'], 41, manchas('#1f1e25', 9, 6)),
    '--t-fondo': baldosa(['#141318', '#0e0d11', '#201f25', '#2b2a31'], 53, manchas('#38363f', 6, 3)),
    '--t-tumba': baldosa(['#8f8c93', '#89868d', '#97949b', '#827f86'], 61, manchas('#74717a', 6, 3)),
  };
  for (const k in t) raiz.style.setProperty(k, t[k]);
}

/** El cielo rojo, el sol cuadrado, los montes y los árboles del fondo. */
export function pintarCielo(lienzo) {
  const ancho = lienzo.clientWidth, alto = lienzo.clientHeight;
  if (!ancho || !alto) return;
  const p = ancho < 640 ? 4 : 6, w = lienzo.width = Math.ceil(ancho / p), h = lienzo.height = Math.ceil(alto / p);
  const g = lienzo.getContext('2d'), caja = (c, x, y, a, b) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)); };
  const bandas = ['#4a0c18', '#5e101d', '#761622', '#931d27', '#b0272b', '#cb3a2f', '#e25537', '#f07745', '#f99c5b', '#ffc07c'];
  bandas.forEach((c, i) => { const y = (i / bandas.length) ** 1.15 * h; caja(c, 0, y, w, h - y); });
  const r = azar(7);
  // sol
  const s = Math.round(Math.min(w * .3, h * .5)), sx = Math.round(w * .5 - s / 2), sy = Math.round(h * .36);
  caja('#ff8f56', sx - 3, sy - 3, s + 6, s + 6); caja('#ffd9a0', sx, sy, s, s); caja('#fff1cf', sx + 3, sy + 3, s - 6, s - 6);
  // nubes
  for (let i = 0; i < 5; i++) { const x = (i * .23 + r() * .1) * w, y = h * (.33 + r() * .16), a = 14 + r() * 18; caja('#a3242b', x, y, a, 3); caja('#c5352f', x + 4, y - 2, a * .55, 2); }
  // montes, del más lejano al más cercano
  [['#a2282d', .60, 16, 5], ['#6d1a24', .70, 11, 4], ['#3a1119', .80, 8, 3]].forEach(([c, base, paso, sube], n) => {
    let y = h * base;
    for (let x = 0; x < w; x += paso) {
      y = Math.max(h * (base - .16), Math.min(h * (base + .1), y + Math.round((r() - .5) * 2.4) * sube));
      caja(c, x, y, paso, h);
      if (n === 2 && r() > .7) { caja('#260a11', x + 3, y - 9, 2, 9); caja('#2f0e16', x, y - 16, 8, 8); caja('#2f0e16', x + 2, y - 19, 4, 3); }
    }
  });
}

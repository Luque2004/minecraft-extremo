// De lo que manda el servidor («death.attack.arrow», «minecraft:skeleton») a algo que se lea bien.
// Si aparece un bicho nuevo, se añade aquí y ya está.

const BICHOS = {
  // Minecraft
  bee: 'Abeja', blaze: 'Blaze', bogged: 'Ciénago', breeze: 'Breeze', camel_husk: 'Camello disecado', cave_spider: 'Araña de cueva',
  creaking: 'Crepitante', creaking_transient: 'Crepitante', creeper: 'Creeper', dolphin: 'Delfín', drowned: 'Ahogado',
  elder_guardian: 'Guardián anciano', end_crystal: 'Cristal del End', ender_dragon: 'Dragón del End', enderman: 'Enderman',
  endermite: 'Endermite', evoker: 'Evocador', evoker_fangs: 'Evocador', fox: 'Zorro', frostbite: 'Escarchado', ghast: 'Ghast',
  giant: 'Zombi gigante', goat: 'Cabra', guardian: 'Guardián', hoglin: 'Hoglin', husk: 'Zombi disecado', illusioner: 'Ilusionista',
  iron_golem: 'Gólem de hierro', killer_bunny: 'Conejo asesino', llama: 'Llama', magma_cube: 'Cubo de magma', panda: 'Panda',
  parched: 'Momificado', phantom: 'Fantasma', piglin: 'Piglin', piglin_brute: 'Piglin bruto', pillager: 'Saqueador',
  polar_bear: 'Oso polar', pufferfish: 'Pez globo', rabbit: 'Conejo', ravager: 'Devastador', shulker: 'Shulker', silverfish: 'Lepisma',
  skeleton: 'Esqueleto', slime: 'Slime', snow_golem: 'Gólem de nieve', spider: 'Araña', stray: 'Esqueleto errante',
  sulfur_cube: 'Cubo de azufre', tnt: 'Dinamita', trader_llama: 'Llama', vex: 'Vex', villager: 'Aldeano', vindicator: 'Vindicador',
  wandering_trader: 'Vendedor ambulante', warden: 'Warden', witch: 'Bruja', wither: 'Wither', wither_skeleton: 'Esqueleto del Wither',
  wolf: 'Lobo', zoglin: 'Zoglin', zombie: 'Zombi', zombie_horse: 'Caballo zombi', zombie_nautilus: 'Nautilo zombi',
  zombie_villager: 'Aldeano zombi', zombified_piglin: 'Piglin zombificado',
  // Many Monsters
  altruist: 'Altruista', caved: 'Cavernario', chilled: 'Helado', eldritch_wraith: 'Espectro arcano', electrocuted: 'Electrocutado',
  evoker_highguard: 'Evocador de la guardia', excavated: 'Excavado', fragmented: 'Fragmentado', lost: 'Perdido', resurrected: 'Resucitado',
  skeleton_wolf: 'Lobo esqueleto', spire_cube: 'Cubo de la aguja', spire_skeleton: 'Esqueleto de la aguja', spire_wraith: 'Espectro de la aguja',
  spire_zombie: 'Zombi de la aguja', swept: 'Arrastrado', thorned: 'Espinoso', trial_guardian: 'Guardián de las pruebas',
  voidbound_wraith: 'Espectro del vacío', wave_spider: 'Araña de las olas', windborn: 'Zombi del viento',
  // Naturalist
  alligator: 'Caimán', anglerfish: 'Rape', ant: 'Hormiga', bear: 'Oso pardo', black_bear: 'Oso negro', boar: 'Jabalí', capybara: 'Capibara',
  crab: 'Cangrejo', deer: 'Ciervo', desert_scorpion: 'Escorpión del desierto', elephant: 'Elefante', giraffe: 'Jirafa',
  great_white_shark: 'Tiburón blanco', hedgehog: 'Erizo', hippo: 'Hipopótamo', jellyfish: 'Medusa', jungle_scorpion: 'Escorpión de la jungla',
  komodo_dragon: 'Dragón de Komodo', lion: 'León', mammoth: 'Mamut', mole: 'Topo', ostrich: 'Avestruz', piranha: 'Piraña', rat: 'Rata',
  ray: 'Raya', rhino: 'Rinoceronte', snake: 'Serpiente', tiger: 'Tigre', tortoise: 'Tortuga', turkey: 'Pavo', vulture: 'Buitre',
  whale: 'Ballena', zebra: 'Cebra',
};

// Muertes en las que no hay un bicho detrás (o da igual cuál)
const SOLAS = [
  [/^death\.fell/, 'Caída', 'caida'], [/\.fall($|\.)/, 'Caída', 'caida'], [/flyIntoWall/, 'Choque volando', 'caida'],
  [/\.lava/, 'Lava', 'fuego'], [/inFire|onFire/, 'Fuego', 'fuego'], [/hotFloor/, 'Bloque de magma', 'fuego'], [/sulfurCubeHot/, 'Azufre ardiendo', 'fuego'],
  [/lightningBolt/, 'Rayo', 'rayo'], [/electric/, 'Electricidad', 'rayo'],
  [/drown/, 'Ahogamiento', 'agua'], [/freeze/, 'Congelación', 'agua'], [/dryout/, 'Falta de agua', 'agua'],
  [/starve/, 'Hambre', 'hambre'], [/inWall/, 'Asfixia', 'bloque'], [/cramming/, 'Aplastamiento', 'bloque'],
  [/anvil/, 'Yunque', 'bloque'], [/fallingBlock/, 'Bloque encima', 'bloque'], [/fallingStalactite/, 'Estalactita', 'bloque'], [/stalagmite/, 'Estalagmita', 'caida'],
  [/cactus/, 'Cactus', 'pincho'], [/sweetBerryBush/, 'Arbusto de bayas', 'pincho'], [/thorns|thorned_prick/, 'Espinas', 'pincho'],
  [/badRespawnPoint/, 'Cama en el Nether o el End', 'explosion'], [/explosion/, 'Explosión', 'explosion'], [/fireworks/, 'Fuegos artificiales', 'explosion'],
  [/arrow/, 'Flecha', 'flecha'], [/trident/, 'Tridente', 'flecha'],
  [/outOfWorld/, 'El vacío', 'caida'], [/outsideBorder/, 'Borde del mundo', 'bloque'], [/genericKill/, 'Comando', 'calavera'],
  [/wither$/, 'Efecto Wither', 'calavera'], [/dragonBreath/, 'Aliento de dragón', 'calavera'], [/[mM]agic/, 'Magia', 'calavera'],
];

// Para adivinar el dibujo cuando la causa la ha escrito una persona
const PISTAS = [
  [/ca[ií]da|precipicio|altura|vac[ií]o|suelo/i, 'caida'], [/lava|fuego|quemad|magma|blaze/i, 'fuego'], [/ahog(?!ado$)|agua|congel|hielo/i, 'agua'],
  [/creeper|explo|tnt|dinamita|cama/i, 'explosion'], [/esqueleto|flecha|arco|saqueador|ballesta/i, 'flecha'], [/hambre/i, 'hambre'],
  [/rayo|electri/i, 'rayo'], [/cactus|baya|espina/i, 'pincho'], [/asfixi|yunque|aplast|bloque/i, 'bloque'],
  [/zombi|ara[ñn]a|enderman|ahogado|piglin|warden|bruja|oso|tigre|le[oó]n|lobo|g[oó]lem|espada/i, 'espada'],
];

export const SUGERENCIAS = ['Creeper', 'Zombi', 'Esqueleto', 'Araña', 'Enderman', 'Caída', 'Lava', 'Fuego', 'Ahogamiento', 'Bruja', 'Ahogado',
  'Cavernario', 'Electrocutado', 'Perdido', 'Oso pardo', 'Tigre', 'Avestruz', 'Jabalí', 'Dragón de Komodo', 'Warden', 'Piglin', 'Ghast',
  'Blaze', 'Esqueleto del Wither', 'Wither', 'Dragón del End', 'Hambre', 'Asfixia', 'Explosión', 'Rayo', 'El vacío', 'Gólem de hierro'];

const legible = id => { const s = String(id).split(':').pop().replaceAll('_', ' ').trim(); return s.charAt(0).toUpperCase() + s.slice(1); };

/** Devuelve { texto, dibujo }. `nombrar` traduce el nombre del juego al de la web. */
export function causaDe(m, nombrar = n => n) {
  if (m.causa) return { texto: String(m.causa), dibujo: (PISTAS.find(([r]) => r.test(m.causa)) || [, 'calavera'])[1] };
  const clave = String(m.clave || ''), quien = String(m.quien || '');
  if (quien === 'minecraft:player') return { texto: m.quienNombre ? `A manos de ${nombrar(String(m.quienNombre))}` : 'A manos de otro jugador', dibujo: 'jugador' };
  if (quien) {
    const id = quien.split(':').pop();
    const texto = Object.hasOwn(BICHOS, id) ? BICHOS[id] : String(m.quienNombre || legible(id));
    const dibujo = /creeper|tnt|crystal/.test(id) || /explosion/.test(clave) ? 'explosion' : /arrow|trident|thrown|spear/.test(clave) ? 'flecha' : /[fF]ire/.test(clave) ? 'fuego' : 'espada';
    return { texto, dibujo };
  }
  const s = SOLAS.find(([r]) => r.test(clave));
  if (s) return { texto: s[1], dibujo: s[2] };
  return { texto: m.texto ? String(m.texto) : 'No se sabe', dibujo: 'calavera' };
}

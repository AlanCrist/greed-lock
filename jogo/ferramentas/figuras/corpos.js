// Todos os corpos do jogo, esculpidos. De frente para +z; quem grava os vira para -z, que é a frente no jogo.
import { bloco, corta, dobra, elipse, espelha, infla, malha, naSuperficie, osso, tira, une } from './escultura.js';

const { sin, abs, exp, max, min } = Math;
/** Os ossos que movem o que está acima e abaixo da cintura. */
const CIMA = ['tronco', 'bracoE', 'bracoD', 'anteE', 'anteD'], BAIXO = ['quadril', 'coxaE', 'coxaD', 'canelaE', 'canelaD'];
const sino = (v, c, l) => exp(-(((v - c) / l) ** 2));

/** Mão com cinco dedos, a partir do pulso, apontada para baixo. `d`: lado. */
const mao = (d, [x, y, z], e = 1, fecha = 0.25) => {
  const p = (a, b, c) => [x + a * e * d, y - b * e, z + c * e];
  const dedos = [-0.034, -0.0115, 0.0115, 0.033].map((o, i) => { const l = [0.052, 0.062, 0.058, 0.044][i]; return une(0.006, osso(p(0, 0.075, -o * 0.9), p(-0.006, 0.088 + l * 0.6, -o), 0.0112 * e, 0.0108 * e), osso(p(-0.006, 0.088 + l * 0.6, -o), p(-0.006 - l * fecha * 1.6, 0.09 + l * 1.25, -o * 1.04), 0.0108 * e, 0.0088 * e)); });
  return une(0.012 * e, osso(p(0, -0.02, 0), p(0, 0.03, 0), 0.026 * e, 0.03 * e), osso(p(0, 0.035, 0.012), p(0, 0.075, -0.012), 0.027 * e, 0.027 * e), osso(p(0, 0.04, -0.01), p(0, 0.078, -0.024), 0.024 * e, 0.02 * e), une(0.004, osso(p(-0.004, 0.03, 0.026), p(-0.016, 0.066, 0.052), 0.016 * e, 0.0125 * e), osso(p(-0.016, 0.066, 0.052), p(-0.024, 0.1, 0.056), 0.0125 * e, 0.01 * e)), une(0.003, ...dedos));
};

/** Aumenta tudo o que se monta em volta de um ponto: a cabeça, um pouco maior que a real (D-156). */
const maior = (peca, traco, cy, s) => { const f2 = (f) => (x, y, z) => f(x / s, cy + (y - cy) / s, z / s) * s, v = ([x, y, z]) => [x * s, cy + (y - cy) * s, z * s]; return [(f, cor, a, b, c, o) => peca(f2(f), cor, v(a), v(b), c * s, o), (f, pts, r, cor) => traco(f2(f), pts.map(v), r * s, cor)]; };

export function catador({ peca: peca0, traco: traco0, em }) {
  let [peca, traco] = maior(peca0, traco0, 1.45, 1.17);
  const fino = true;
  em('cabeca');
  const pele = 0xd39a74, jaq = 0x4a6f8c, cal = 0x4a4038, couro = 0x6a3d22, lona = 0xb5743a, cab = 0x35201a, camisa = 0xe2d3b4;
  // cabeça
  const cabeca = une(0.03, elipse(0, 1.62, -0.005, 0.115, 0.132, 0.125), elipse(0, 1.555, 0.03, 0.082, 0.082, 0.09), espelha(elipse(0.055, 1.57, 0.062, 0.042, 0.036, 0.04)), osso([0, 1.505, 0.062], [0, 1.51, 0.075], 0.033, 0.03), osso([0, 1.4, -0.02], [0, 1.52, -0.01], 0.056, 0.058));
  const nariz = une(0.02, osso([0, 1.622, 0.116], [0, 1.578, 0.143], 0.012, 0.019), espelha(elipse(0.015, 1.573, 0.13, 0.012, 0.01, 0.013)));
  const orelhas = espelha(tira(0.01, elipse(0.119, 1.602, -0.005, 0.017, 0.036, 0.025), elipse(0.137, 1.606, 0.004, 0.01, 0.022, 0.013)));
  const orbita = espelha(elipse(0.044, 1.618, 0.142, 0.03, 0.021, 0.028));
  const rosto = tira(0.022, une(0.016, cabeca, nariz, orelhas), orbita);
  peca(rosto, pele, [-0.16, 1.36, -0.16], [0.16, 1.78, 0.19], 0.0065);
  for (const d of [-1, 1]) {
    peca(elipse(d * 0.044, 1.617, 0.097, 0.0285, 0.0215, 0.022), 0xf7f1e4, [d * 0.044 - 0.04, 1.58, 0.06], [d * 0.044 + 0.04, 1.65, 0.13], 0.004, { liso: true, contorno: 0.0016 });
    peca(elipse(d * 0.042, 1.616, 0.1155, 0.0135, 0.0145, 0.006), 0x4a2c18, [d * 0.044 - 0.02, 1.59, 0.1], [d * 0.044 + 0.02, 1.64, 0.13], 0.0025, { liso: true, contorno: 0 });
    peca(elipse(d * 0.042, 1.616, 0.12, 0.007, 0.0078, 0.004), 0x0c0806, [d * 0.044 - 0.02, 1.6, 0.11], [d * 0.044 + 0.02, 1.635, 0.13], 0.002, { liso: true, contorno: 0 });
    peca(elipse(d * 0.042 + 0.005, 1.622, 0.1235, 0.0035, 0.0035, 0.002), 0xffffff, [d * 0.044 - 0.02, 1.61, 0.115], [d * 0.044 + 0.02, 1.63, 0.13], 0.0013, { brilho: true, contorno: 0 });
    // pálpebra e sobrancelha
    peca(corta(elipse(d * 0.044, 1.6185, 0.0985, 0.0315, 0.0235, 0.0235), (x, y) => 1.627 - y - 0.12 * (0.02 - abs(x - d * 0.044))), pele, [d * 0.044 - 0.04, 1.6, 0.06], [d * 0.044 + 0.04, 1.65, 0.13], 0.004, { contorno: 0.0014 });
    peca(une(0.008, osso([d * 0.018, 1.652, 0.123], [d * 0.046, 1.664, 0.118], 0.007, 0.0085), osso([d * 0.046, 1.664, 0.118], [d * 0.074, 1.652, 0.1], 0.0085, 0.004)), cab, [d * 0.045 - 0.05, 1.63, 0.08], [d * 0.045 + 0.05, 1.68, 0.14], 0.004, { contorno: 0 });
  }
  traco(rosto, [[-0.034, 1.531, 0.13], [-0.012, 1.527, 0.14], [0.012, 1.528, 0.14], [0.038, 1.538, 0.128]], 0.0034, 0x4a1e18);
  if (fino) { traco(rosto, [[-0.012, 1.512, 0.13], [0.012, 1.512, 0.13]], 0.0018, 0x8a5238); for (const d of [-1, 1]) traco(rosto, [[d * 0.028, 1.572, 0.13], [d * 0.043, 1.55, 0.12]], 0.0016, 0x9a6040); }
  // cabelo em mechas
  const touca = corta(infla(cabeca, 0.014), (x, y, z) => 1.705 - y - max(0, -z) * 1.6 - max(0, abs(x) - 0.085) * 1.6);
  const mechas = [[-0.09, 1.72, 0.05, -0.122, 1.668, 0.06], [-0.045, 1.75, 0.06, -0.098, 1.7, 0.098], [0, 1.76, 0.06, -0.055, 1.703, 0.126], [0.05, 1.76, 0.055, 0.004, 1.71, 0.134], [0.085, 1.73, 0.05, 0.07, 1.7, 0.115], [0.07, 1.74, 0.03, 0.118, 1.69, 0.07], [0.1, 1.68, 0.02, 0.121, 1.62, 0.04], [-0.105, 1.68, 0.01, -0.122, 1.62, 0.035], [0.05, 1.765, -0.02, 0.1, 1.79, 0.01], [-0.02, 1.765, -0.03, 0.02, 1.805, 0.01], [-0.06, 1.75, -0.04, -0.11, 1.765, -0.02], [0.09, 1.6, -0.08, 0.09, 1.52, -0.09], [-0.09, 1.6, -0.08, -0.09, 1.52, -0.09], [0, 1.6, -0.12, 0, 1.5, -0.11], [0.05, 1.6, -0.11, 0.05, 1.505, -0.105], [-0.05, 1.6, -0.11, -0.05, 1.505, -0.105]];
  peca(une(0.02, touca, elipse(0, 1.7, -0.02, 0.118, 0.075, 0.118), ...mechas.map((m) => osso(m.slice(0, 3), m.slice(3), 0.032, 0.006))), cab, [-0.17, 1.47, -0.18], [0.17, 1.83, 0.17], 0.0075);
  [peca, traco] = [peca0, traco0];
  em('tronco');
  // camisa, jaqueta aberta no colarinho
  peca(une(0.03, elipse(0, 1.3, 0.01, 0.13, 0.14, 0.1), osso([0, 1.36, -0.01], [0, 1.43, -0.01], 0.075, 0.066)), camisa, [-0.17, 1.12, -0.13], [0.17, 1.52, 0.15], 0.01);
  const braco = (d) => { const o = [d * 0.19, 1.355, -0.01], c = [d * 0.262, 1.1, -0.03], p = [d * 0.285, 0.87, 0.045]; return [une(0.03, osso(o, c, 0.074, 0.058), osso(c, p, 0.06, 0.05)), o, c, p]; };
  const tronco = une(0.07, elipse(0, 1.29, -0.01, 0.195, 0.15, 0.125), elipse(0, 1.08, 0, 0.165, 0.17, 0.12), elipse(0, 0.95, 0, 0.17, 0.07, 0.125), espelha(osso([0.06, 1.38, -0.01], [0.18, 1.36, -0.01], 0.06, 0.066)));
  const veste = tira(0.012, une(0.045, tronco, braco(-1)[0], braco(1)[0]), elipse(0, 1.43, 0.12, 0.055, 0.17, 0.09), bloco(0, 0.86, 0, 1, 0.09, 1, 0.005));
  const rugas = (x, y, z) => { const a = max(0, abs(x) - 0.17) * 9; return Math.min(1, a) * (sin(y * 118 + x * 34 + z * 40) * (sino(y, 1.1, 0.075) + 0.9 * sino(y, 0.93, 0.05))) + (1 - Math.min(1, a)) * sin(y * 74 + abs(x) * 52) * sino(y, 0.985, 0.045) * 0.9; };
  const jaqueta = fino ? dobra(veste, 0.0058, rugas) : veste;
  em(...CIMA);
  peca(jaqueta, jaq, [-0.37, 0.8, -0.18], [0.37, 1.48, 0.18], 0.0095);
  for (const d of [-1, 1]) {
    // gola, punhos, bolsos
    em('tronco');
    peca(corta(infla(tronco, 0.013), (x, y, z) => max(elipse(0, 1.44, 0.12, 0.112, 0.185, 0.2)(x, y, z), -elipse(0, 1.43, 0.12, 0.054, 0.172, 0.2)(x, y, z), 1.335 - y - abs(x) * 0.4, 0.008 - x * d, -z)), 0x35536a, [d * 0.07 - 0.09, 1.28, -0.02], [d * 0.07 + 0.09, 1.5, 0.18], 0.0036);
    const p = braco(d)[3];
    em(d < 0 ? 'anteE' : 'anteD');
    peca(corta(osso([p[0] - d * 0.004, 0.91, 0.032], [p[0], 0.845, 0.053], 0.056, 0.056), (x, y) => abs(y - 0.875) - 0.024), 0x3a5a73, [p[0] - 0.08, 0.83, -0.04], [p[0] + 0.08, 0.92, 0.13], 0.007);
    peca(mao(d, [p[0], 0.84, 0.052], 1.12, d < 0 ? 1.05 : 0.35), pele, [p[0] - 0.09, 0.62, -0.05], [p[0] + 0.09, 0.88, 0.16], 0.006);
    em('tronco');
    peca(bloco(d * 0.088, 1.2, 0.112, 0.085, 0.085, 0.022, 0.01, [-0.08, d * 0.3, 0]), 0x436680, [d * 0.09 - 0.07, 1.13, 0.06], [d * 0.09 + 0.07, 1.27, 0.16], 0.006);
    peca(bloco(d * 0.088, 1.236, 0.118, 0.094, 0.032, 0.024, 0.009, [-0.08, d * 0.3, 0]), 0x3a5a73, [d * 0.09 - 0.07, 1.2, 0.06], [d * 0.09 + 0.07, 1.27, 0.16], 0.005);
    // alças da mochila
    peca(corta(infla(tronco, 0.02), (x, y, z) => max(abs(x - d * 0.128) - 0.021, 1.06 - y, -z - 0.09)), couro, [d * 0.13 - 0.05, 1.04, -0.12], [d * 0.13 + 0.05, 1.5, 0.18], 0.0045);
    peca(bloco(d * 0.128, 1.17, 0.134, 0.055, 0.04, 0.014, 0.006, [0, d * 0.35, 0]), 0xcaa04a, [d * 0.128 - 0.05, 1.14, 0.1], [d * 0.128 + 0.05, 1.2, 0.17], 0.005, { contorno: 0.002 });
  }
  // gola em pé, atrás do pescoço
  peca(corta(tira(0.004, osso([0, 1.38, -0.012], [0, 1.52, -0.02], 0.108, 0.084), osso([0, 1.36, -0.012], [0, 1.56, -0.022], 0.094, 0.068)), (x, y, z) => max(1.4 - y, y - 1.475 + max(0, z) * 0.35, z - 0.062)), 0x35536a, [-0.14, 1.38, -0.14], [0.14, 1.5, 0.08], 0.0042);
  traco(jaqueta, [[0.004, 1.25, 0.14], [0.004, 1.1, 0.14], [0.004, 0.92, 0.14]], 0.003, 0x1c2c38);
  for (const y of [1.2, 1.1, 1.0]) { const q = naSuperficie(jaqueta, [0.02, y, 0.14]); peca(elipse(...q, 0.0095, 0.0095, 0.006), 0xcaa04a, [q[0] - 0.02, y - 0.02, q[2] - 0.015], [q[0] + 0.02, y + 0.02, q[2] + 0.015], 0.003, { contorno: 0.0016 }); }
  if (fino) for (const d of [-1, 1]) { traco(jaqueta, [[d * 0.175, 1.42, 0.02], [d * 0.185, 1.36, 0.09], [d * 0.175, 1.28, 0.1]], 0.0018, 0x22384a); traco(jaqueta, [[d * 0.03, 0.935, 0.14], [d * 0.1, 0.935, 0.12], [d * 0.17, 0.935, 0.06]], 0.0016, 0x22384a); }
  em('quadril', 'tronco');
  // cinto, calça e botas
  peca(corta(elipse(0, 0.93, 0, 0.166, 0.2, 0.118), (x, y) => abs(y - 0.9) - 0.026), couro, [-0.19, 0.86, -0.14], [0.19, 0.94, 0.14], 0.008);
  peca(bloco(0, 0.9, 0.12, 0.05, 0.05, 0.014, 0.006), 0xcaa04a, [-0.04, 0.86, 0.1], [0.04, 0.94, 0.14], 0.004, { contorno: 0.002 });
  const perna = (d) => une(0.03, osso([d * 0.085, 0.82, 0], [d * 0.105, 0.48, 0.016], 0.088, 0.066), osso([d * 0.105, 0.48, 0.016], [d * 0.115, 0.2, -0.012], 0.066, 0.062));
  em(...BAIXO);
  const pernas = une(0.05, elipse(0, 0.86, 0, 0.158, 0.08, 0.112), perna(-1), perna(1));
  peca(fino ? dobra(pernas, 0.0055, (x, y, z) => sin(y * 104 + z * 44 + x * 22) * (sino(y, 0.49, 0.055) + sino(y, 0.22, 0.05) + 0.6 * sino(y, 0.79, 0.04))) : pernas, cal, [-0.22, 0.13, -0.13], [0.22, 0.94, 0.13], 0.0095);
  if (fino) for (const d of [-1, 1]) traco(pernas, [[d * 0.17, 0.78, 0.01], [d * 0.17, 0.5, 0.02], [d * 0.177, 0.24, 0]], 0.0017, 0x241c18);
  for (const d of [-1, 1]) {
    em(d < 0 ? 'canelaE' : 'canelaD');
    peca(une(0.03, osso([d * 0.115, 0.23, -0.012], [d * 0.115, 0.09, -0.014], 0.068, 0.056), osso([d * 0.117, 0.07, -0.02], [d * 0.13, 0.062, 0.11], 0.052, 0.05)), couro, [d * 0.12 - 0.1, 0.01, -0.1], [d * 0.12 + 0.1, 0.32, 0.19], 0.008);
    peca(une(0.01, bloco(d * 0.123, 0.02, 0.045, 0.108, 0.036, 0.235, 0.017, [0, d * 0.09, 0]), bloco(d * 0.115, 0.024, -0.045, 0.1, 0.048, 0.075, 0.012)), 0x2a1a12, [d * 0.12 - 0.1, -0.01, -0.1], [d * 0.12 + 0.1, 0.06, 0.19], 0.007);
    for (let i = 0; i < 4; i++) traco(une(0.03, osso([d * 0.115, 0.23, -0.012], [d * 0.115, 0.09, -0.014], 0.068, 0.056), osso([d * 0.117, 0.07, -0.02], [d * 0.13, 0.062, 0.11], 0.052, 0.05)), [[d * 0.1, 0.12 + i * 0.03, 0.09 - i * 0.012], [d * 0.14, 0.128 + i * 0.03, 0.09 - i * 0.012]], 0.0042, 0xd8c08a);
  }
  em('tronco');
  // mochila de lona, com aba, bolso, fivelas e manta enrolada
  const M = [0, 1.18, -0.245];
  peca(une(0.03, bloco(...M, 0.36, 0.42, 0.19, 0.055), bloco(0, 1.06, -0.25, 0.4, 0.2, 0.2, 0.06)), lona, [-0.24, 0.9, -0.4], [0.24, 1.44, -0.1], 0.0115);
  peca(bloco(0, 1.355, -0.25, 0.375, 0.13, 0.215, 0.05), couro, [-0.22, 1.26, -0.4], [0.22, 1.45, -0.1], 0.0105);
  peca(bloco(0, 1.08, -0.36, 0.24, 0.17, 0.08, 0.03), couro, [-0.16, 0.96, -0.43], [0.16, 1.2, -0.28], 0.009);
  peca(osso([-0.19, 1.465, -0.24], [0.19, 1.465, -0.24], 0.066, 0.066), 0x7a3b3b, [-0.28, 1.38, -0.33], [0.28, 1.55, -0.15], 0.0105);
  for (const d of [-1, 1]) peca(corta(osso([-0.3, 1.465, -0.24], [0.3, 1.465, -0.24], 0.071, 0.071), (x) => abs(x - d * 0.11) - 0.014), 0x2a1a12, [d * 0.11 - 0.04, 1.37, -0.34], [d * 0.11 + 0.04, 1.56, -0.14], 0.008);
}

export function mensageiro({ peca: peca0, traco: traco0, em }) {
  let [peca, traco] = maior(peca0, traco0, 1.62, 1.1);
  const fino = true;
  em('cabeca');
  const farda = 0x9a2832, escura = 0x6f1a24, ouro = 0xd8a840, pele = 0xe0c8b2, luva = 0xf2ece0, calca = 0x25202a;
  // a cabeça sem rosto: só a leve marca de onde ele estaria
  const cabeca = tira(0.03, une(0.035, elipse(0, 1.83, 0, 0.1, 0.128, 0.112), elipse(0, 1.755, 0.025, 0.072, 0.075, 0.078), osso([0, 1.58, -0.02], [0, 1.72, -0.01], 0.047, 0.05), espelha(elipse(0.102, 1.81, -0.008, 0.014, 0.032, 0.022))), espelha(elipse(0.037, 1.828, 0.135, 0.024, 0.02, 0.03)));
  peca(cabeca, pele, [-0.14, 1.54, -0.14], [0.14, 1.98, 0.15], 0.0068);
  // quepe redondo, com galão, jugular e costura
  const Q = (y0, y1, r) => corta(osso([0, 1.7, -0.012], [0, 2.2, -0.03], r, r * 1.06), (x, y, z) => max(y0 - y - z * 0.1, y + z * 0.1 - y1));
  peca(infla(Q(1.905, 2.015, 0.108), 0.006), farda, [-0.15, 1.86, -0.17], [0.15, 2.06, 0.13], 0.0045);
  peca(infla(Q(1.9, 1.925, 0.112), 0.004), ouro, [-0.15, 1.86, -0.17], [0.15, 1.97, 0.13], 0.0036);
  peca(elipse(0, 2.024, -0.022, 0.014, 0.011, 0.014), ouro, [-0.03, 2, -0.05], [0.03, 2.05, 0.01], 0.004);
  traco(infla(cabeca, 0.003), [[-0.106, 1.9, 0], [-0.1, 1.8, 0.03], [-0.06, 1.715, 0.07], [0, 1.688, 0.095], [0.06, 1.715, 0.07], [0.1, 1.8, 0.03], [0.106, 1.9, 0]], 0.0045, 0x2a1a12);
  [peca, traco] = [peca0, traco0];
  em(...CIMA);
  const braco = (d) => { const o = [d * 0.19, 1.51, -0.01], c = [d * 0.258, 1.13, -0.035], p = [d * 0.27, 0.76, 0.05]; return une(0.025, osso(o, c, 0.066, 0.049), osso(c, p, 0.051, 0.043)); };
  const tronco = une(0.06, elipse(0, 1.46, -0.01, 0.185, 0.14, 0.115), elipse(0, 1.24, 0, 0.142, 0.18, 0.103), elipse(0, 1.08, 0, 0.158, 0.09, 0.115), espelha(osso([0.05, 1.54, -0.01], [0.18, 1.515, -0.01], 0.055, 0.058)));
  const veste = corta(une(0.04, tronco, braco(-1), braco(1)), (x, y) => (abs(x) < 0.19 ? 1.02 - y : -1));
  const j = fino ? dobra(veste, 0.0048, (x, y, z) => { const a = Math.min(1, max(0, abs(x) - 0.165) * 9); return a * sin(y * 116 + x * 30 + z * 46) * (sino(y, 1.13, 0.075) + 0.8 * sino(y, 0.84, 0.05)) + (1 - a) * sin(y * 80 + abs(x) * 60) * sino(y, 1.2, 0.045) * 0.7; }) : veste;
  peca(j, farda, [-0.35, 0.68, -0.16], [0.35, 1.63, 0.16], 0.0095);
  em('tronco');
  // gola alta, com galão
  peca(corta(osso([0, 1.5, -0.016], [0, 1.72, -0.014], 0.078, 0.064), (x, y) => abs(y - 1.605) - 0.034), escura, [-0.1, 1.55, -0.11], [0.1, 1.65, 0.08], 0.007);
  peca(corta(osso([0, 1.5, -0.016], [0, 1.72, -0.014], 0.082, 0.068), (x, y) => abs(y - 1.637) - 0.007), ouro, [-0.1, 1.61, -0.11], [0.1, 1.66, 0.08], 0.005, { contorno: 0.0018 });
  // duas fileiras de botões, ligadas por cordões
  for (let i = 0; i < 5; i++) {
    const y = 1.5 - i * 0.085, l = 0.082 - i * 0.008;
    traco(j, [[-l, y, 0.13], [0, y - 0.012, 0.14], [l, y, 0.13]], 0.0048, ouro);
    for (const d of [-1, 1]) { const q = naSuperficie(j, [d * l, y, 0.13], 0.003); peca(elipse(...q, 0.013, 0.013, 0.01), ouro, [q[0] - 0.025, y - 0.025, q[2] - 0.02], [q[0] + 0.025, y + 0.025, q[2] + 0.02], 0.0036, { contorno: 0.002 }); }
  }
  traco(j, [[0.004, 1.56, 0.12], [0.004, 1.3, 0.14], [0.004, 1.04, 0.14]], 0.0028, 0x3a0c12);
  for (const d of [-1, 1]) {
    // dragonas com franja
    peca(elipse(d * 0.205, 1.578, -0.01, 0.066, 0.015, 0.058), ouro, [d * 0.2 - 0.09, 1.54, -0.09], [d * 0.2 + 0.09, 1.61, 0.07], 0.0062);
    for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI - Math.PI / 2, x = d * (0.21 + Math.cos(a) * 0.056), z = -0.01 + sin(a) * 0.052; peca(osso([x, 1.57, z], [x + d * 0.006, 1.535, z * 1.04], 0.0068, 0.0055), ouro, [x - 0.02, 1.52, z - 0.02], [x + 0.02, 1.59, z + 0.02], 0.004, { contorno: 0.0016 }); }
    em(d < 0 ? 'anteE' : 'anteD');
    const P = [d * 0.27, 0.735, 0.056];
    peca(corta(osso([d * 0.268, 0.85, 0.03], [d * 0.27, 0.74, 0.055], 0.052, 0.05), (x, y) => abs(y - 0.8) - 0.036), escura, [d * 0.27 - 0.07, 0.75, -0.04], [d * 0.27 + 0.07, 0.85, 0.12], 0.0065);
    for (const y of [0.835, 0.812]) peca(corta(osso([d * 0.268, 0.85, 0.03], [d * 0.27, 0.74, 0.055], 0.0545, 0.0525), (x, v) => abs(v - y) - 0.005), ouro, [d * 0.27 - 0.07, y - 0.015, -0.04], [d * 0.27 + 0.07, y + 0.015, 0.12], 0.0045, { contorno: 0.0014 });
    peca(mao(d, P, 1.3, d > 0 ? 0.95 : 0.3), luva, [P[0] - 0.12, 0.48, -0.06], [P[0] + 0.12, 0.79, 0.17], 0.0068);
    em('tronco');
    if (fino) traco(j, [[d * 0.168, 1.58, 0.02], [d * 0.178, 1.5, 0.085], [d * 0.165, 1.41, 0.09]], 0.0018, 0x4a0e16);
  }
  peca(corta(infla(tronco, 0.006), (x, y) => abs(y - 1.115) - 0.02), 0x1c1518, [-0.2, 1.08, -0.15], [0.2, 1.15, 0.15], 0.008);
  peca(bloco(0, 1.115, 0.118, 0.05, 0.048, 0.016, 0.006), ouro, [-0.04, 1.08, 0.1], [0.04, 1.15, 0.14], 0.0045, { contorno: 0.002 });
  em(...BAIXO);
  const perna = (d) => une(0.03, osso([d * 0.08, 0.98, 0], [d * 0.095, 0.54, 0.012], 0.078, 0.056), osso([d * 0.095, 0.54, 0.012], [d * 0.1, 0.1, -0.01], 0.056, 0.05));
  const pernas = une(0.05, elipse(0, 1.0, 0, 0.142, 0.07, 0.1), perna(-1), perna(1));
  const pp = fino ? dobra(pernas, 0.005, (x, y, z) => sin(y * 100 + z * 40) * (sino(y, 0.55, 0.05) + sino(y, 0.13, 0.04) + 0.5 * sino(y, 0.94, 0.03))) : pernas;
  peca(pp, calca, [-0.19, 0.07, -0.11], [0.19, 1.05, 0.11], 0.0095);
  for (const d of [-1, 1]) {
    em(...BAIXO);
    traco(pernas, [[d * 0.17, 0.95, 0], [d * 0.155, 0.55, 0.012], [d * 0.153, 0.1, -0.008]], 0.006, ouro);
    em(d < 0 ? 'canelaE' : 'canelaD');
    peca(une(0.025, osso([d * 0.1, 0.075, -0.035], [d * 0.115, 0.045, 0.115], 0.05, 0.04), elipse(d * 0.102, 0.06, -0.03, 0.05, 0.05, 0.055)), 0x151016, [d * 0.11 - 0.08, 0.0, -0.11], [d * 0.11 + 0.08, 0.14, 0.18], 0.0072, { lustro: true });
  }
}

/** Pousa o que foi feito para outra altura. */
const sobe = (kit, dy) => {
  const f2 = (f) => (x, y, z) => f(x, y - dy, z), v = ([x, y, z]) => [x, y + dy, z];
  return { ...kit, peca: (f, cor, a, b, c, o) => kit.peca(f2(f), cor, v(a), v(b), c, o), traco: (f, pts, r, cor) => kit.traco(f2(f), pts.map(v), r, cor) };
};
/** Vira para trás: a cabeça do Hóspede. */
const doAvesso = (kit) => {
  const f2 = (f) => (x, y, z) => f(-x, y, -z), v = ([x, y, z]) => [-x, y, -z], caixa = (a, b) => [[-b[0], a[1], -b[2]], [-a[0], b[1], -a[2]]];
  return { ...kit, peca: (f, cor, a, b, c, o) => kit.peca(f2(f), cor, ...caixa(a, b), c, o), traco: (f, pts, r, cor) => kit.traco(f2(f), pts.map(v), r, cor) };
};
const crescida = (kit, cy, s) => { const [peca, traco] = maior(kit.peca, kit.traco, cy, s); return { ...kit, peca, traco }; };

/** Cabeça com o centro em 1,62 e o queixo em 1,49. `fino`: rosto mais magro. */
const cranio = (fino = 1) => une(0.03, elipse(0, 1.62, -0.005, 0.115, 0.132, 0.125), elipse(0, 1.553, 0.03, 0.082 * fino, 0.086, 0.09), espelha(elipse(0.055, 1.57, 0.062, 0.042 * fino, 0.036, 0.04)), osso([0, 1.503, 0.062], [0, 1.508, 0.075], 0.033 * fino, 0.03), osso([0, 1.38, -0.02], [0, 1.52, -0.01], 0.052, 0.054));
/** O rosto comum aos vivos e aos quase vivos. */
function rosto({ peca, traco }, o) {
  const { pele, olho = 0xf7f1e4, iris = 0x4a2c18, sobrancelha = 0x35201a, magro = 1, aberto = 1, boca = 'seria', risco = 0x9a6040, nariz = 1 } = o;
  const cabeca = cranio(magro);
  const nar = une(0.02, osso([0, 1.622, 0.116], [0, 1.576, 0.12 + 0.024 * nariz], 0.011, 0.018), espelha(elipse(0.014, 1.572, 0.13, 0.0115, 0.01, 0.013)));
  const orelhas = espelha(tira(0.01, elipse(0.119, 1.602, -0.005, 0.017, 0.036, 0.025), elipse(0.137, 1.606, 0.004, 0.01, 0.022, 0.013)));
  const pele3 = tira(0.022, une(0.016, cabeca, nar, orelhas), espelha(elipse(0.044, 1.618, 0.142, 0.031, 0.022 * (0.6 + 0.4 * aberto), 0.029)));
  peca(pele3, pele, [-0.17, 1.34, -0.17], [0.17, 1.79, 0.2], 0.0065);
  for (const d of [-1, 1]) {
    const x = d * 0.044;
    if (aberto > 0.15) {
      peca(elipse(x, 1.617, 0.097, 0.0285, 0.0215 * Math.min(1.25, aberto), 0.022), olho, [x - 0.05, 1.57, 0.05], [x + 0.05, 1.66, 0.14], 0.004, { contorno: 0.4 });
      if (iris !== null) peca(elipse(d * 0.042, 1.616, 0.1165, 0.0125, 0.0135, 0.006), iris, [x - 0.03, 1.58, 0.09], [x + 0.03, 1.65, 0.14], 0.003, { contorno: 0 }), peca(elipse(d * 0.042, 1.616, 0.1212, 0.006, 0.0068, 0.0036), 0x0c0806, [x - 0.03, 1.6, 0.1], [x + 0.03, 1.635, 0.14], 0.002, { contorno: 0 });
    }
    const palpebra = 1.6 + 0.027 * aberto;
    peca(corta(elipse(x, 1.6185, 0.0985, 0.0315, 0.0235, 0.0235), (px, y) => palpebra - y - 0.12 * (0.02 - abs(px - x)), 0.002), pele, [x - 0.05, 1.58, 0.05], [x + 0.05, 1.66, 0.14], 0.004, { contorno: 0.35 });
    if (sobrancelha !== null) peca(une(0.008, osso([d * 0.018, 1.652, 0.123], [d * 0.046, 1.664, 0.118], 0.0065, 0.0078), osso([d * 0.046, 1.664, 0.118], [d * 0.074, 1.652, 0.1], 0.0078, 0.004)), sobrancelha, [x - 0.06, 1.62, 0.07], [x + 0.06, 1.69, 0.15], 0.004, { contorno: 0 });
    // olheiras e a prega do rosto
    traco(pele3, [[d * 0.022, 1.594, 0.13], [d * 0.044, 1.588, 0.13], [d * 0.066, 1.594, 0.12]], 0.0018, risco);
    traco(pele3, [[d * 0.028, 1.572, 0.13], [d * 0.043, 1.55, 0.12]], 0.0016, risco);
  }
  const linhas = { seria: [[-0.034, 1.531, 0.13], [-0.012, 1.527, 0.14], [0.012, 1.528, 0.14], [0.036, 1.534, 0.128]], sorriso: [[-0.058, 1.557, 0.11], [-0.03, 1.532, 0.13], [0, 1.525, 0.14], [0.03, 1.532, 0.13], [0.058, 1.557, 0.11]], fina: [[-0.02, 1.53, 0.13], [0, 1.528, 0.14], [0.02, 1.53, 0.13]] };
  if (linhas[boca]) traco(pele3, linhas[boca], boca === 'sorriso' ? 0.0042 : 0.0034, 0x3a1614);
  return { cabeca, pele3 };
}

/** O corpo comum aos que não são o Mensageiro: ombros em 1,5, quadril em 0,98. */
const junta = (d) => ({ o: [d * 0.186, 1.5, -0.01], c: [d * 0.248, 1.2, -0.03], p: [d * 0.264, 0.94, 0.045] });
const bracoComum = (d, r = 1) => { const { o, c, p } = junta(d); return une(0.028, osso(o, c, 0.069 * r, 0.054 * r), osso(c, p, 0.056 * r, 0.047 * r)); };
const troncoComum = (l = 1) => une(0.06, elipse(0, 1.44, -0.01, 0.186 * l, 0.145, 0.118 * l), elipse(0, 1.23, 0, 0.155 * l, 0.18, 0.112 * l), elipse(0, 1.07, 0, 0.165 * l, 0.09, 0.12 * l), espelha(osso([0.05, 1.53, -0.01], [0.176, 1.505, -0.01], 0.055, 0.06)));
const pernaComum = (d, r = 1) => une(0.03, osso([d * 0.082, 0.98, 0], [d * 0.098, 0.54, 0.012], 0.084 * r, 0.061 * r), osso([d * 0.098, 0.54, 0.012], [d * 0.104, 0.1, -0.01], 0.061 * r, 0.052 * r));
const quadrilComum = (r = 1) => elipse(0, 1.0, 0, 0.152 * r, 0.075, 0.108 * r);
const rugasDeBraco = (x, y, z) => { const a = min(1, max(0, abs(x) - 0.17) * 9); return a * sin(y * 116 + x * 30 + z * 46) * (sino(y, 1.2, 0.07) + 0.8 * sino(y, 1.0, 0.045)) + (1 - a) * sin(y * 78 + abs(x) * 56) * sino(y, 1.12, 0.05) * 0.8; };
const rugasDePerna = (x, y, z) => sin(y * 100 + z * 40) * (sino(y, 0.55, 0.05) + sino(y, 0.14, 0.05) + 0.5 * sino(y, 0.92, 0.03));
const maosComuns = ({ peca, em }, cor, e = 1.15, fecha = 0.3) => { for (const d of [-1, 1]) { em(d < 0 ? 'anteE' : 'anteD'); const { p } = junta(d); peca(mao(d, [p[0], p[1] - 0.025, p[2] + 0.005], e, fecha), cor, [p[0] - 0.13, 0.66, -0.08], [p[0] + 0.13, 0.98, 0.2], 0.0068); } };
const sapatos = ({ peca, em }, cor, sola) => { for (const d of [-1, 1]) { em(d < 0 ? 'canelaE' : 'canelaD'); peca(une(0.025, osso([d * 0.104, 0.075, -0.035], [d * 0.118, 0.05, 0.115], 0.052, 0.043), elipse(d * 0.105, 0.065, -0.03, 0.052, 0.055, 0.057)), cor, [d * 0.11 - 0.1, 0, -0.12], [d * 0.11 + 0.1, 0.15, 0.2], 0.0075); if (sola) peca(bloco(d * 0.112, 0.014, 0.035, 0.105, 0.026, 0.25, 0.012, [0, d * 0.09, 0]), sola, [d * 0.11 - 0.1, -0.01, -0.13], [d * 0.11 + 0.1, 0.05, 0.2], 0.008); } };
const descalco = ({ peca, em }, cor) => { for (const d of [-1, 1]) { em(d < 0 ? 'canelaE' : 'canelaD'); peca(une(0.016, osso([d * 0.104, 0.13, -0.012], [d * 0.105, 0.06, -0.03], 0.04, 0.042), osso([d * 0.106, 0.05, -0.02], [d * 0.12, 0.028, 0.09], 0.04, 0.03), une(0.003, ...[-0.03, -0.012, 0.004, 0.018, 0.031].map((u, i) => osso([d * 0.12 - d * u, 0.026, 0.09], [d * 0.124 - d * u * 1.15, 0.018, 0.128 + (i === 0 ? -0.004 : i * 0.004)], 0.012, 0.011)))), cor, [d * 0.11 - 0.1, -0.01, -0.12], [d * 0.11 + 0.1, 0.2, 0.2], 0.0065); } };

/** Alta demais (D-159): o jogo ainda a estica. Vestido preto, avental engomado, touca, e olhos que não piscam. */
export function camareira(kit) {
  const { peca, traco, em } = kit, pele = 0xd8bfae, preto = 0x2c2734, branco = 0xece7d8, cab = 0x4a3a30;
  em('cabeca');
  const c = crescida(sobe(kit, 0.2), 1.62, 1.06);
  const { cabeca } = rosto(c, { pele, iris: 0x1a1214, aberto: 1.2, magro: 0.84, sobrancelha: 0x3a2c26, boca: 'fina', risco: 0x9a7c70 });
  // cabelo repartido e preso em coque, touca de babado
  const touca = corta(infla(cabeca, 0.013), (x, y, z) => 1.69 - y - max(0, -z) * 1.9 - max(0, abs(x) - 0.03) * 0.62);
  c.peca(une(0.02, touca, elipse(0, 1.655, -0.135, 0.062, 0.058, 0.05)), cab, [-0.17, 1.46, -0.22], [0.17, 1.82, 0.18], 0.0075);
  const babado = (x, y, z) => { const a = Math.atan2(x, z + 0.01); return elipse(0, 1.735, -0.01, 0.128 + 0.006 * sin(a * 16), 0.05, 0.128 + 0.006 * sin(a * 16))(x, y, z); };
  c.peca(corta(babado, (x, y, z) => max(1.722 - y + max(0, -z) * 0.2, z * -1 - 0.12)), branco, [-0.18, 1.68, -0.18], [0.18, 1.82, 0.18], 0.0065);
  c.peca(corta(elipse(0, 1.75, -0.015, 0.105, 0.068, 0.108), (x, y) => 1.75 - y), branco, [-0.15, 1.72, -0.16], [0.15, 1.86, 0.14], 0.008);
  // vestido: mangas bufantes, cintura fina e saia até o tornozelo
  em(...CIMA);
  const tronco = troncoComum(0.94), corpo = une(0.035, tronco, bracoComum(-1), bracoComum(1), espelha(elipse(0.2, 1.47, -0.01, 0.078, 0.085, 0.082)));
  const vest = dobra(corta(corpo, (x, y) => (abs(x) < 0.2 ? 1.06 - y : -1)), 0.005, rugasDeBraco);
  peca(vest, preto, [-0.37, 0.88, -0.2], [0.37, 1.62, 0.2], 0.0098);
  em('quadril', 'coxaE', 'coxaD');
  const saia = (x, y, z) => { const t = max(0, (1.1 - y) / 0.98), a = Math.atan2(x, z), r = 0.145 + 0.2 * t ** 0.8 + 0.011 * t * sin(a * 11); return max((hypot3(x, z / 0.92) - r) * 0.82, 0.12 - y, y - 1.1); };
  peca(saia, preto, [-0.42, 0.08, -0.42], [0.42, 1.14, 0.42], 0.015);
  // avental com babado e laço nas costas
  peca(corta(infla(saia, 0.012), (x, y, z) => max(-z, abs(x) - 0.17 - (1.1 - y) * 0.07, 0.3 - y)), branco, [-0.32, 0.26, 0], [0.32, 1.13, 0.42], 0.0125);
  em('tronco', 'quadril');
  peca(corta(infla(tronco, 0.012), (x, y) => abs(y - 1.1) - 0.026), branco, [-0.22, 1.05, -0.17], [0.22, 1.15, 0.17], 0.008);
  for (const d of [-1, 1]) { peca(osso([d * 0.02, 1.1, -0.14], [d * 0.105, 1.13, -0.17], 0.018, 0.04, 0.5), branco, [d * 0.07 - 0.12, 1.05, -0.24], [d * 0.07 + 0.12, 1.2, -0.1], 0.007); peca(osso([d * 0.02, 1.09, -0.145], [d * 0.06, 0.84, -0.27], 0.016, 0.03, 0.4), branco, [d * 0.05 - 0.1, 0.78, -0.33], [d * 0.05 + 0.1, 1.12, -0.1], 0.008); }
  em('tronco');
  peca(corta(infla(tronco, 0.014), (x, y, z) => max(abs(x) - 0.088, abs(y - 1.27) - 0.15, -z)), branco, [-0.13, 1.08, 0], [0.13, 1.46, 0.18], 0.0075);
  for (const d of [-1, 1]) peca(corta(infla(tronco, 0.016), (x, y, z) => max(abs(x - d * 0.1) - 0.022, 1.36 - y)), branco, [d * 0.1 - 0.05, 1.33, -0.18], [d * 0.1 + 0.05, 1.62, 0.18], 0.0065);
  peca(corta(osso([0, 1.5, -0.016], [0, 1.72, -0.014], 0.082, 0.062), (x, y) => abs(y - 1.6) - 0.026), branco, [-0.12, 1.55, -0.13], [0.12, 1.65, 0.1], 0.0065);
  peca(elipse(0, 1.565, 0.093, 0.02, 0.026, 0.01), 0xb8892e, [-0.04, 1.52, 0.06], [0.04, 1.61, 0.12], 0.005, { contorno: 0.5 });
  for (const d of [-1, 1]) { em(d < 0 ? 'anteE' : 'anteD'); const { p } = junta(d); peca(corta(osso([d * 0.258, 1.02, 0.02], [d * 0.264, 0.94, 0.045], 0.053, 0.053), (x, y) => abs(y - 0.965) - 0.026), branco, [p[0] - 0.09, 0.9, -0.05], [p[0] + 0.09, 1.02, 0.13], 0.0068); }
  maosComuns(kit, pele, 1.18, 0.55);
  // o molho de chaves na cintura
  em('quadril');
  for (let i = 0; i < 4; i++) peca(une(0.004, tira(0.002, elipse(0.17 + i * 0.012, 1.0, 0.09 - i * 0.03, 0.006, 0.018, 0.018), elipse(0.17 + i * 0.012, 1.0, 0.09 - i * 0.03, 0.02, 0.01, 0.01)), osso([0.17 + i * 0.012, 0.985, 0.09 - i * 0.03], [0.178 + i * 0.012, 0.9, 0.092 - i * 0.03], 0.005, 0.005), bloco(0.178 + i * 0.012, 0.907, 0.1 - i * 0.03, 0.006, 0.02, 0.02, 0.002)), 0xc9a24a, [0.12 + i * 0.012, 0.87, 0.04 - i * 0.03], [0.22 + i * 0.012, 1.04, 0.13 - i * 0.03], 0.0045, { contorno: 0.4 });
  sapatos(kit, 0x17131a);
}
const hypot3 = (x, z) => Math.hypot(x, z);

/** A cabeça está virada para trás (D-159). Roupão, pijama listrado e pés descalços. */
export function hospede(kit) {
  const { peca, traco, em } = kit, pele = 0xd6b49c, azul = 0x46659a, gola = 0x334d7c, pij = 0xcfbd98, cab = 0x57432f;
  em('cabeca');
  const c = doAvesso(crescida(sobe(kit, 0.18), 1.62, 1.12));
  const { cabeca } = rosto(c, { pele, iris: 0x2a2020, aberto: 1.15, magro: 0.92, sobrancelha: cab, boca: 'sorriso', risco: 0x8a5e52 });
  const touca = corta(infla(cabeca, 0.013), (x, y, z) => 1.7 - y - max(0, -z) * 1.7 - max(0, abs(x) - 0.08) * 1.4);
  const tufos = [[-0.09, 1.72, 0.03, -0.15, 1.75, 0.05], [-0.05, 1.75, 0.05, -0.08, 1.81, 0.09], [0.01, 1.76, 0.05, 0.02, 1.83, 0.1], [0.06, 1.75, 0.04, 0.12, 1.8, 0.06], [0.09, 1.71, 0, 0.155, 1.73, -0.01], [0, 1.74, -0.06, -0.03, 1.82, -0.09], [0.06, 1.72, -0.07, 0.1, 1.78, -0.11], [-0.07, 1.71, -0.07, -0.12, 1.75, -0.12], [0, 1.6, -0.12, 0.01, 1.5, -0.13], [0.06, 1.6, -0.1, 0.08, 1.5, -0.1], [-0.06, 1.6, -0.1, -0.08, 1.51, -0.1]];
  c.peca(une(0.018, touca, elipse(0, 1.7, -0.02, 0.118, 0.07, 0.118), ...tufos.map((m) => osso(m.slice(0, 3), m.slice(3), 0.03, 0.004))), cab, [-0.2, 1.46, -0.2], [0.2, 1.86, 0.18], 0.0075);
  // o pescoço torcido
  for (const d of [-1, 1]) traco(osso([0, 1.56, -0.02], [0, 1.68, -0.01], 0.056, 0.058), [[d * 0.05, 1.58, 0.03], [d * 0.02, 1.61, 0.05], [-d * 0.02, 1.64, 0.05]], 0.0022, 0x8a5e52);
  em(...CIMA);
  const tronco = troncoComum(1.02);
  const robe = tira(0.014, une(0.04, tronco, bracoComum(-1, 1.12), bracoComum(1, 1.12)), elipse(0, 1.56, 0.13, 0.05, 0.3, 0.07));
  peca(dobra(corta(robe, (x, y) => (abs(x) < 0.21 ? 1.03 - y : -1)), 0.0055, rugasDeBraco), azul, [-0.38, 0.88, -0.2], [0.38, 1.62, 0.2], 0.0098);
  em('tronco');
  peca(elipse(0, 1.38, 0.035, 0.1, 0.2, 0.082), pij, [-0.13, 1.15, -0.02], [0.13, 1.62, 0.15], 0.009);
  for (const d of [-1, 1]) peca(corta(infla(tronco, 0.014), (x, y, z) => max(abs(x * d - 0.04 - max(0, y - 1.16) * 0.12) - 0.026, 1.12 - y, -z - 0.05)), gola, [d * 0.08 - 0.09, 1.09, -0.08], [d * 0.08 + 0.09, 1.62, 0.18], 0.0062);
  for (const y of [1.42, 1.34, 1.26]) peca(elipse(0, y, 0.118, 0.009, 0.009, 0.007), 0xf4efe0, [-0.03, y - 0.03, 0.09], [0.03, y + 0.03, 0.15], 0.0036, { contorno: 0.4 });
  em('quadril', 'coxaE', 'coxaD');
  const barra = (x, y, z) => { const t = (1.08 - y) / 0.5, a = Math.atan2(x, z), r = 0.158 + 0.055 * t + 0.006 * t * sin(a * 7); return max((Math.hypot(x, z / 0.86) - r) * 0.9, 0.55 - y, y - 1.08, 0.016 + 0.03 * t - hypot3(x, max(0, 0.13 - z))); };
  peca(barra, azul, [-0.27, 0.52, -0.25], [0.27, 1.11, 0.25], 0.0125);
  em('tronco', 'quadril');
  peca(corta(infla(tronco, 0.016), (x, y) => abs(y - 1.085) - 0.022), gola, [-0.23, 1.04, -0.18], [0.23, 1.13, 0.18], 0.008);
  for (const [a, b] of [[0.03, 0.8], [-0.02, 0.86]]) peca(osso([a * 0.5, 1.08, 0.142], [a * 2, b, 0.19], 0.014, 0.012, 0.6), gola, [-0.1, b - 0.04, 0.08], [0.1, 1.11, 0.24], 0.007);
  em(...BAIXO);
  const pernas = une(0.05, quadrilComum(0.96), pernaComum(-1), pernaComum(1));
  peca(dobra(pernas, 0.005, rugasDePerna), pij, [-0.21, 0.07, -0.13], [0.21, 1.08, 0.13], 0.0098);
  for (const d of [-1, 1]) for (const x of [0.045, 0.1, 0.155]) traco(pernas, [[d * x, 0.6, 0.1], [d * x, 0.35, 0.1], [d * x, 0.13, 0.08]], 0.0024, 0x8a7450);
  maosComuns(kit, pele, 1.12, 0.5);
  for (const d of [-1, 1]) { em(d < 0 ? 'anteE' : 'anteD'); const { p } = junta(d); peca(corta(osso([d * 0.255, 1.04, 0.012], [d * 0.264, 0.94, 0.045], 0.068, 0.066), (x, y) => abs(y - 0.985) - 0.026), gola, [p[0] - 0.1, 0.93, -0.07], [p[0] + 0.1, 1.04, 0.14], 0.0072); }
  descalco(kit, pele);
}

/** Quem compra: casaco até o chão, cachecol e chapéu. `velho`: o rosto do catador, muitos anos depois (D-160). */
const comprador = (velho) => (kit) => {
  const { peca, traco, em } = kit, pano = 0x2a2632, escuro = 0x1c1922, fita = 0x7a2b30;
  em('cabeca');
  const c = crescida(sobe(kit, 0.16), 1.62, 1.12);
  if (velho) {
    const branco = 0xd9d3c6, { cabeca, pele3 } = rosto(c, { pele: 0xc2946f, sobrancelha: branco, boca: 'seria', aberto: 0.8, risco: 0x7d5a46, nariz: 1.15 });
    for (const y of [1.682, 1.694]) c.traco(pele3, [[-0.05, y, 0.11], [0, y + 0.004, 0.125], [0.05, y, 0.11]], 0.0016, 0x7d5a46);
    c.peca(corta(infla(cabeca, 0.014), (x, y, z) => 1.7 - y - max(0, -z) * 1.7 - max(0, abs(x) - 0.085) * 1.7), branco, [-0.17, 1.46, -0.18], [0.17, 1.8, 0.17], 0.008);
    const barba = tira(0.012, une(0.02, corta(infla(cabeca, 0.016), (x, y, z) => max(y - 1.548 - max(0, abs(x) - 0.05) * 1.1, -z - 0.02)), osso([0, 1.5, 0.08], [0, 1.43, 0.085], 0.05, 0.02)), elipse(0, 1.531, 0.145, 0.034, 0.011, 0.03));
    c.peca(barba, branco, [-0.15, 1.38, -0.05], [0.15, 1.62, 0.18], 0.0065);
    for (const d of [-1, 1]) c.peca(osso([d * 0.008, 1.552, 0.137], [d * 0.05, 1.54, 0.118], 0.012, 0.005), branco, [d * 0.03 - 0.05, 1.52, 0.08], [d * 0.03 + 0.05, 1.58, 0.17], 0.005, { contorno: 0.4 });
  } else c.peca(une(0.03, elipse(0, 1.62, -0.005, 0.114, 0.132, 0.122), elipse(0, 1.55, 0.02, 0.08, 0.08, 0.085)), 0x0b0a0e, [-0.15, 1.42, -0.16], [0.15, 1.78, 0.16], 0.01);
  // chapéu de aba larga, um pouco caída na frente
  const aba = (x, y, z) => { const r = Math.hypot(x, z), q = 1.705 - r * r * 0.35 - max(0, z) * 0.1; return max(abs(y - q) - 0.007, r - 0.255) * 0.8; };
  c.peca(aba, pano, [-0.3, 1.62, -0.3], [0.3, 1.76, 0.3], 0.0085);
  c.peca(tira(0.03, corta(osso([0, 1.68, -0.005], [0, 1.83, -0.012], 0.132, 0.112), (x, y) => max(1.7 - y, y - 1.865), 0.02), osso([0, 1.885, -0.09], [0, 1.88, 0.09], 0.02, 0.02)), pano, [-0.16, 1.68, -0.17], [0.16, 1.9, 0.16], 0.0085);
  c.peca(corta(osso([0, 1.68, -0.005], [0, 1.83, -0.012], 0.137, 0.117), (x, y) => abs(y - 1.728) - 0.02), fita, [-0.17, 1.69, -0.18], [0.17, 1.77, 0.17], 0.0075);
  em('tronco');
  // cachecol em duas voltas
  peca(une(0.012, tira(0.01, elipse(0, 1.585, -0.005, 0.118, 0.046, 0.108), elipse(0, 1.6, -0.005, 0.06, 0.09, 0.06)), osso([-0.05, 1.56, 0.1], [-0.075, 1.28, 0.15], 0.036, 0.042, 0.45)), fita, [-0.16, 1.2, -0.14], [0.16, 1.66, 0.2], 0.0085);
  em(...CIMA);
  const tronco = troncoComum(1.12), casaco = une(0.045, tronco, bracoComum(-1, 1.18), bracoComum(1, 1.18));
  peca(dobra(corta(casaco, (x, y) => (abs(x) < 0.23 ? 1.03 - y : -1)), 0.006, rugasDeBraco), pano, [-0.4, 0.86, -0.22], [0.4, 1.64, 0.22], 0.0105);
  em('tronco');
  for (const d of [-1, 1]) peca(corta(infla(tronco, 0.018), (x, y, z) => max(abs(x * d - 0.075 - max(0, y - 1.2) * 0.22) - 0.045, 1.2 - y, -z)), escuro, [d * 0.12 - 0.12, 1.17, -0.02], [d * 0.12 + 0.12, 1.6, 0.2], 0.0072);
  for (const y of [1.14, 1.04]) for (const d of [-1, 1]) { const q = naSuperficie(tronco, [d * 0.055, y, 0.14], 0.006); peca(elipse(...q, 0.014, 0.014, 0.009), 0xa8843c, [q[0] - 0.03, y - 0.03, q[2] - 0.03], [q[0] + 0.03, y + 0.03, q[2] + 0.03], 0.0045, { contorno: 0.5 }); }
  em('quadril');
  const barra = (x, y, z) => { const t = (1.08 - y) / 0.95, a = Math.atan2(x, z), r = 0.18 + 0.12 * t + 0.01 * t * sin(a * 8); return max((Math.hypot(x, z / 0.9) - r) * 0.85, 0.1 - y, y - 1.08); };
  peca(barra, pano, [-0.36, 0.06, -0.34], [0.36, 1.12, 0.34], 0.0155);
  maosComuns(kit, 0x4a2c1a, 1.2, 0.5);
};
export const figura = comprador(false), figuraVelha = comprador(true);

/** O Maqueiro dobra os joelhos ao contrário (D-217): isso é com a animação. Uniforme verde, avental, touca e máscara. */
export function maqueiro(kit) {
  const { peca, traco, em } = kit, pele = 0xc9a48a, pano = 0x86a89a, claro = 0xdfe4d6, escuro = 0x5d8074;
  em('cabeca');
  const c = crescida(sobe(kit, 0.18), 1.62, 1.12);
  const { cabeca } = rosto(c, { pele, iris: 0x3a4038, aberto: 0.62, sobrancelha: 0x3a2f28, boca: '', risco: 0x7d5a4e });
  const mascara = corta(infla(une(0.02, cabeca, osso([0, 1.6, 0.11], [0, 1.575, 0.13], 0.014, 0.02)), 0.009), (x, y, z) => max(y - 1.592 + abs(x) * 0.12, 1.485 - y, 0.0 - z));
  c.peca(mascara, claro, [-0.14, 1.45, -0.02], [0.14, 1.63, 0.19], 0.0062);
  for (const y of [1.565, 1.545, 1.525]) c.traco(mascara, [[-0.07, y, 0.12], [0, y - 0.003, 0.16], [0.07, y, 0.12]], 0.0014, 0x8a9a8e);
  for (const d of [-1, 1]) c.traco(infla(cabeca, 0.004), [[d * 0.075, 1.575, 0.09], [d * 0.108, 1.6, 0.03], [d * 0.115, 1.63, -0.04]], 0.003, claro);
  c.peca(corta(infla(cabeca, 0.016), (x, y, z) => 1.678 - y - max(0, -z) * 0.55), pano, [-0.17, 1.6, -0.18], [0.17, 1.8, 0.17], 0.0078);
  c.peca(corta(infla(cabeca, 0.021), (x, y, z) => abs(y - 1.688 + max(0, -z) * 0.55) - 0.011), escuro, [-0.17, 1.58, -0.18], [0.17, 1.72, 0.17], 0.006);
  em(...CIMA);
  const tronco = troncoComum(1.04), blusa = tira(0.012, une(0.04, tronco, corta(une(0.02, bracoComum(-1, 1.12), bracoComum(1, 1.12)), (x, y) => 1.24 - y)), elipse(0, 1.575, 0.11, 0.05, 0.12, 0.07));
  peca(dobra(corta(blusa, (x, y) => 1.0 - y), 0.0055, rugasDeBraco), pano, [-0.36, 0.96, -0.2], [0.36, 1.62, 0.2], 0.0098);
  peca(une(0.02, bracoComum(-1, 0.8), bracoComum(1, 0.8)), pele, [-0.36, 0.9, -0.12], [0.36, 1.58, 0.12], 0.0098);
  for (const d of [-1, 1]) { em(d < 0 ? 'bracoE' : 'bracoD'); peca(corta(osso(junta(d).o, junta(d).c, 0.081, 0.064), (x, y) => abs(y - 1.252) - 0.014), escuro, [d * 0.24 - 0.12, 1.2, -0.13], [d * 0.24 + 0.12, 1.3, 0.1], 0.007); }
  // avental de borracha, com o crachá
  em('tronco');
  peca(corta(infla(tronco, 0.013), (x, y, z) => max(abs(x) - 0.12, y - 1.46, 1.05 - y, -z)), claro, [-0.16, 1.02, 0], [0.16, 1.5, 0.2], 0.0078);
  for (const d of [-1, 1]) traco(infla(tronco, 0.006), [[d * 0.105, 1.45, 0.11], [d * 0.085, 1.54, 0.05], [d * 0.05, 1.575, -0.03]], 0.006, claro);
  peca(bloco(0.075, 1.37, 0.135, 0.06, 0.085, 0.01, 0.006, [-0.1, 0.25, 0]), 0xf4efe0, [0.02, 1.3, 0.09], [0.13, 1.44, 0.18], 0.005); peca(bloco(0.076, 1.395, 0.141, 0.06, 0.02, 0.008, 0.003, [-0.1, 0.25, 0]), 0xb23a34, [0.02, 1.36, 0.1], [0.13, 1.43, 0.18], 0.0045, { contorno: 0 });
  em('quadril', 'coxaE', 'coxaD');
  peca((x, y, z) => { const t = (1.1 - y) / 0.6, r = 0.166 + 0.045 * t; const q = Math.hypot(x, z / 0.86) - r; return max(q * 0.9, -q - 0.034, 0.5 - y, y - 1.1, 0.02 - z, abs(x) - 0.15); }, claro, [-0.22, 0.46, 0], [0.22, 1.14, 0.24], 0.0098);
  em('tronco', 'quadril');
  peca(corta(infla(tronco, 0.018), (x, y) => abs(y - 1.09) - 0.012), escuro, [-0.23, 1.05, -0.18], [0.23, 1.13, 0.18], 0.007);
  em(...BAIXO);
  peca(dobra(une(0.05, quadrilComum(), pernaComum(-1, 1.06), pernaComum(1, 1.06)), 0.0055, rugasDePerna), pano, [-0.22, 0.07, -0.14], [0.22, 1.08, 0.14], 0.0098);
  maosComuns(kit, 0xe9e2cf, 1.2, 0.95);
  sapatos(kit, 0xe4dfd0, 0x5a5a52);
}

/** O Cirurgião tem mãos demais (D-217): seis. Avental longo, óculos de lupa e luvas compridas. */
export function cirurgiao(kit) {
  const { peca, traco, em } = kit, pano = 0x3f7a6c, escuro = 0x2c5a50, luva = 0xb5493f, claro = 0xd8ddcf, metal = 0x9aa3a8;
  em('cabeca');
  const c = crescida(sobe(kit, 0.2), 1.62, 1.1);
  const { cabeca } = rosto(c, { pele: 0xc7b39e, aberto: 0.1, iris: null, sobrancelha: null, magro: 0.88, boca: '', risco: 0x7d6a5e });
  c.peca(corta(infla(une(0.02, cabeca, osso([0, 1.6, 0.11], [0, 1.575, 0.13], 0.014, 0.02)), 0.011), (x, y, z) => max(y - 1.592 + abs(x) * 0.1, 1.44 - y, -0.02 - z)), claro, [-0.14, 1.41, -0.04], [0.14, 1.63, 0.19], 0.0065);
  c.peca(une(0.02, corta(infla(cabeca, 0.018), (x, y, z) => 1.668 - y - max(0, -z) * 1.1), elipse(0, 1.735, -0.03, 0.112, 0.068, 0.12)), pano, [-0.18, 1.5, -0.2], [0.18, 1.84, 0.18], 0.0078);
  // lupas acesas no lugar dos olhos
  for (const d of [-1, 1]) {
    c.peca(tira(0.003, osso([d * 0.045, 1.622, 0.095], [d * 0.043, 1.618, 0.165], 0.031, 0.026), osso([d * 0.043, 1.618, 0.15], [d * 0.043, 1.617, 0.2], 0.02, 0.022)), metal, [d * 0.045 - 0.06, 1.56, 0.05], [d * 0.045 + 0.06, 1.68, 0.22], 0.0055);
    c.peca(elipse(d * 0.043, 1.618, 0.168, 0.0205, 0.0205, 0.01), 0xffe9a0, [d * 0.043 - 0.04, 1.58, 0.14], [d * 0.043 + 0.04, 1.66, 0.2], 0.005, { contorno: 0, luz: true });
  }
  c.traco(infla(cabeca, 0.02), [[-0.075, 1.625, 0.1], [-0.12, 1.63, 0.02], [-0.1, 1.635, -0.08], [0, 1.64, -0.13], [0.1, 1.635, -0.08], [0.12, 1.63, 0.02], [0.075, 1.625, 0.1]], 0.007, 0x2a2420);
  em(...CIMA);
  const tronco = troncoComum(1.0), jaleco = une(0.04, tronco, bracoComum(-1, 1.06), bracoComum(1, 1.06));
  peca(dobra(corta(jaleco, (x, y) => (abs(x) < 0.2 ? 1.03 - y : -1)), 0.0055, rugasDeBraco), pano, [-0.38, 0.88, -0.2], [0.38, 1.62, 0.2], 0.0098);
  // os outros dois pares, que saem das costelas
  for (const [k, y, a] of [[2, 1.36, 0.1], [3, 1.22, -0.08]]) for (const d of [-1, 1]) {
    const n = d < 0 ? 'E' : 'D', o = [d * 0.15, y, 0.02], co = [d * 0.33, y - 0.17 + a, 0.05], pu = [d * 0.27, y - 0.2 + a * 1.4, 0.29];
    em('tronco', `braco${k}${n}`, `ante${k}${n}`);
    peca(une(0.03, osso(o, co, 0.052, 0.042), osso(co, pu, 0.043, 0.036)), pano, [d * 0.25 - 0.22, y - 0.42, -0.08], [d * 0.25 + 0.22, y + 0.14, 0.36], 0.0105);
    em(`ante${k}${n}`);
    // a mão segue o antebraço, para a frente
    const m = mao(d, [0, 0, 0], 1.12, 0.6), g = (x, py, z) => m(x - pu[0], -(z - pu[2]), py - pu[1]);
    peca(une(0.01, g, osso([(co[0] + pu[0]) / 2, (co[1] + pu[1]) / 2, (co[2] + pu[2]) / 2], pu, 0.046, 0.041)), luva, [pu[0] - 0.14, pu[1] - 0.14, 0.08], [pu[0] + 0.14, pu[1] + 0.16, 0.56], 0.0072);
    if (k === 2 && d > 0) peca(une(0.002, osso([pu[0], pu[1] + 0.01, 0.42], [pu[0], pu[1] + 0.09, 0.5], 0.006, 0.005), bloco(pu[0], pu[1] + 0.13, 0.54, 0.004, 0.09, 0.018, 0.001, [0.7, 0, 0])), metal, [pu[0] - 0.05, pu[1] - 0.03, 0.38], [pu[0] + 0.05, pu[1] + 0.22, 0.64], 0.005, { contorno: 0.5 });
  }
  for (const d of [-1, 1]) { em(d < 0 ? 'anteE' : 'anteD'); const { c: co, p } = junta(d); peca(corta(osso(co, p, 0.064, 0.054), (x, y) => y - 1.12), luva, [d * 0.26 - 0.1, 0.86, -0.12], [d * 0.26 + 0.1, 1.15, 0.13], 0.0078); }
  maosComuns(kit, luva, 1.28, 0.4);
  // avental longo, manchado
  em('quadril', 'coxaE', 'coxaD', 'tronco');
  const barra = (x, y, z) => { const t = (1.1 - y) / 0.8, a = Math.atan2(x, z), r = 0.162 + 0.07 * t + 0.008 * t * sin(a * 9); return max((Math.hypot(x, z / 0.88) - r) * 0.88, 0.3 - y, y - 1.1); };
  peca(barra, pano, [-0.28, 0.26, -0.26], [0.28, 1.14, 0.26], 0.0135);
  peca(corta(infla(barra, 0.011), (x, y, z) => max(abs(x) - 0.15, 0.36 - y, 0.02 - z)), claro, [-0.19, 0.33, 0], [0.19, 1.14, 0.28], 0.0105);
  em('tronco');
  peca(corta(infla(tronco, 0.014), (x, y, z) => max(abs(x) - 0.125, y - 1.5, 1.05 - y, 0.01 - z)), claro, [-0.16, 1.02, 0], [0.16, 1.54, 0.2], 0.0078);
  for (const [x, y, r] of [[-0.05, 1.2, 0.034], [0.03, 1.14, 0.022], [-0.02, 1.29, 0.016], [0.07, 1.26, 0.012]]) { const q = naSuperficie(infla(tronco, 0.014), [x, y, 0.15]); peca(elipse(q[0], q[1], q[2], r, r * 1.25, 0.004), 0x8a2f2c, [x - 0.06, y - 0.07, q[2] - 0.03], [x + 0.06, y + 0.07, q[2] + 0.03], 0.0055, { contorno: 0 }); }
  peca(corta(infla(tronco, 0.02), (x, y) => abs(y - 1.1) - 0.013), escuro, [-0.23, 1.06, -0.18], [0.23, 1.14, 0.18], 0.007);
  em(...BAIXO);
  peca(une(0.05, quadrilComum(0.95), pernaComum(-1), pernaComum(1)), escuro, [-0.21, 0.07, -0.13], [0.21, 1.08, 0.13], 0.0105);
  sapatos(kit, 0xd9d4c4, 0x5a5a52);
}

/** Preso pelo lugar (D-74). A boca nunca se abre: é uma linha costurada. Dorme de pé, com a cabeça caída. */
export function interno(kit) {
  const { peca, traco, em } = kit, pele = 0xc9b3a2, lona = 0xdcd3bb, correia = 0x7a5236, fivela = 0xb9a05a;
  em('cabeca');
  const c = crescida(sobe(kit, 0.18), 1.62, 1.12);
  const { pele3, cabeca } = rosto(c, { pele, iris: 0x2a2424, aberto: 0.42, magro: 0.86, sobrancelha: null, boca: '', risco: 0x74564e });
  // a boca costurada nunca se abre (D-217)
  c.traco(pele3, [[-0.046, 1.523, 0.12], [-0.02, 1.526, 0.135], [0.02, 1.526, 0.135], [0.046, 1.523, 0.12]], 0.0024, 0x4a201c);
  for (const x of [-0.034, -0.012, 0.012, 0.034]) c.traco(pele3, [[x - 0.003, 1.535, 0.13], [x + 0.003, 1.514, 0.13]], 0.0013, 0x54382f);
  // cabelo raspado, só a sombra dele
  c.peca(corta(infla(cabeca, 0.003), (x, y, z) => 1.688 - y - max(0, -z) * 1.5 - max(0, abs(x) - 0.085) * 1.4), 0x9a8678, [-0.15, 1.48, -0.16], [0.15, 1.79, 0.15], 0.008, { contorno: 0 });
  em('tronco');
  const tronco = troncoComum(1.04);
  // os braços cruzados dentro das mangas, presos nas costas
  const cruzado = (d) => une(0.03, osso([d * 0.186, 1.49, -0.01], [d * 0.235, 1.26, 0.03], 0.074, 0.066), osso([d * 0.235, 1.26, 0.03], [d * 0.03, 1.235 + d * 0.028, 0.165], 0.064, 0.056), osso([d * 0.03, 1.235 + d * 0.028, 0.165], [-d * 0.16, 1.22 + d * 0.028, 0.115], 0.056, 0.048), osso([-d * 0.16, 1.22 + d * 0.028, 0.115], [-d * 0.2, 1.2, -0.06], 0.046, 0.03));
  const corpo = une(0.03, tronco, cruzado(1), cruzado(-1));
  peca(dobra(corta(corpo, (x, y) => 0.98 - y), 0.0065, (x, y, z) => sin(y * 90 + x * 50 + z * 40) * sino(y, 1.24, 0.13) * 0.8 + sin(y * 80) * sino(y, 1.06, 0.03) * 0.5), lona, [-0.34, 0.94, -0.2], [0.34, 1.62, 0.26], 0.0095);
  peca(corta(osso([0, 1.5, -0.016], [0, 1.72, -0.014], 0.094, 0.07), (x, y) => abs(y - 1.6) - 0.032), lona, [-0.13, 1.54, -0.14], [0.13, 1.66, 0.12], 0.007);
  for (const y of [1.4, 1.09]) { peca(corta(infla(corpo, 0.007), (x, v) => abs(v - y) - 0.016), correia, [-0.32, y - 0.04, -0.24], [0.32, y + 0.04, 0.28], 0.0075); const q = naSuperficie(corpo, [0.02, y, 0.16], 0.01); peca(tira(0.002, bloco(...q, 0.05, 0.046, 0.012, 0.004), bloco(q[0], q[1], q[2], 0.026, 0.024, 0.05, 0.003)), fivela, [q[0] - 0.05, y - 0.05, q[2] - 0.04], [q[0] + 0.05, y + 0.05, q[2] + 0.04], 0.005, { contorno: 0.6 }); }
  em('tronco', 'quadril');
  peca(corta(infla(une(0.05, quadrilComum(1.08), tronco), 0.009), (x, y, z) => max(abs(x) - 0.018, abs(y - 0.98) - 0.13)), correia, [-0.04, 0.82, -0.18], [0.04, 1.13, 0.18], 0.0065);
  em(...BAIXO);
  peca(dobra(une(0.05, quadrilComum(1.02), pernaComum(-1, 1.08), pernaComum(1, 1.08)), 0.0065, rugasDePerna), 0xb9c0b4, [-0.22, 0.07, -0.14], [0.22, 1.08, 0.14], 0.0098);
  descalco(kit, pele);
}

/** A mala do Mensageiro, com o centro na origem e a alça para cima. */
export function mala({ peca, em }) {
  const ouro = 0xd8a840;
  em('raiz');
  peca(bloco(0, 0, 0, 0.17, 0.36, 0.54, 0.035), 0x7e4a2a, [-0.13, -0.22, -0.32], [0.13, 0.22, 0.32], 0.0115);
  for (const z of [-0.18, 0.18]) peca(bloco(0, 0, z, 0.182, 0.372, 0.042, 0.014), 0x4a2918, [-0.12, -0.21, z - 0.05], [0.12, 0.21, z + 0.05], 0.009);
  for (const y of [-0.17, 0.17]) for (const z of [-0.25, 0.25]) peca(bloco(0, y, z, 0.184, 0.058, 0.062, 0.022), ouro, [-0.12, y - 0.06, z - 0.06], [0.12, y + 0.06, z + 0.06], 0.008);
  peca(tira(0.01, bloco(0, 0.215, 0, 0.032, 0.085, 0.17, 0.016), bloco(0, 0.195, 0, 0.1, 0.07, 0.115, 0.02)), 0x4a2918, [-0.05, 0.15, -0.12], [0.05, 0.28, 0.12], 0.007);
}
/** O que o Maqueiro empurra: a maca com um volume coberto e os pertences de alguém. A frente dela é +z, e quem a empurra fica em z = 0. */
export function maca({ peca, traco, em }) {
  const metal = 0x9aa5a6, lencol = 0xdfe2d6;
  em('raiz');
  const meio = 1.18;
  for (const d of [-1, 1]) {
    peca(osso([d * 0.29, 0.72, meio - 0.86], [d * 0.29, 0.72, meio + 0.82], 0.017, 0.017), metal, [d * 0.29 - 0.05, 0.68, 0.24], [d * 0.29 + 0.05, 0.76, 2.08], 0.01);
    for (const z of [meio - 0.62, meio + 0.62]) { peca(une(0.01, osso([d * 0.27, 0.72, z], [d * 0.24, 0.1, z], 0.014, 0.014)), metal, [d * 0.27 - 0.07, 0.08, z - 0.04], [d * 0.27 + 0.07, 0.75, z + 0.04], 0.01); peca(elipse(d * 0.24, 0.065, z, 0.022, 0.065, 0.065), 0x2a2826, [d * 0.24 - 0.05, -0.01, z - 0.09], [d * 0.24 + 0.05, 0.15, z + 0.09], 0.011); }
  }
  peca(osso([-0.27, 0.98, 0.3], [0.27, 0.98, 0.3], 0.015, 0.015), metal, [-0.31, 0.95, 0.26], [0.31, 1.01, 0.34], 0.01);
  for (const d of [-1, 1]) peca(osso([d * 0.28, 0.72, 0.36], [d * 0.27, 0.98, 0.3], 0.014, 0.014), metal, [d * 0.28 - 0.04, 0.69, 0.26], [d * 0.28 + 0.04, 1.01, 0.4], 0.01);
  peca(bloco(0, 0.75, meio, 0.56, 0.08, 1.6, 0.03), 0x6a8078, [-0.31, 0.69, 0.34], [0.31, 0.81, 2.02], 0.02);
  // alguém, ou algo, debaixo do lençol
  const vulto = une(0.1, elipse(0, 0.86, meio + 0.6, 0.1, 0.12, 0.12), elipse(0, 0.83, meio + 0.22, 0.2, 0.12, 0.28), espelha(osso([0.08, 0.83, meio - 0.1], [0.09, 0.82, meio - 0.62], 0.08, 0.06)), espelha(osso([0.09, 0.82, meio - 0.66], [0.1, 0.9, meio - 0.66], 0.05, 0.04)));
  const pano = (x, y, z) => max(une(0.09, vulto, bloco(0, 0.78, meio, 0.6, 0.05, 1.62, 0.03))(x, y, z), -1);
  peca(dobra(une(0.03, pano, espelha(bloco(0.305, 0.66, meio, 0.02, 0.26, 1.5, 0.008))), 0.008, (x, y, z) => sin(z * 30 + y * 12) * (abs(x) > 0.27 ? 1 : 0.35)), lencol, [-0.35, 0.5, 0.3], [0.35, 1.06, 2.06], 0.018);
  peca(une(0.02, bloco(0.08, 0.98, meio - 0.28, 0.24, 0.17, 0.32, 0.04, [0, 0.4, 0])), 0x7a3b3b, [-0.14, 0.85, meio - 0.52], [0.3, 1.1, meio - 0.04], 0.012);
  peca(bloco(-0.12, 0.96, meio - 0.5, 0.18, 0.12, 0.2, 0.02, [0, -0.3, 0]), 0xb58a4e, [-0.28, 0.86, meio - 0.66], [0.04, 1.06, meio - 0.34], 0.01);
}

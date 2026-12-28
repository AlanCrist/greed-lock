// O catador (D-211) em três peças que se trocam: rosto (com as mãos), roupa e mochila, todas com o mesmo esqueleto. E o rosto de cada um, muitos anos depois (D-160).
import { bloco, corta, dobra, elipse, espelha, infla, naSuperficie, osso, tira, une } from './escultura.js';
import { BAIXO, CIMA, chapeu, mao, maior, rosto, sino } from './corpos.js';

const { sin, cos, abs, min, max, hypot, atan2 } = Math, OURO = 0xcaa04a;
const LADOS = [-1, 1], ante = (d) => (d < 0 ? 'anteE' : 'anteD'), canela = (d) => (d < 0 ? 'canelaE' : 'canelaD');
const cabecaMaior = (kit) => { const [peca, traco] = maior(kit.peca, kit.traco, 1.45, 1.17); return { ...kit, peca, traco }; };
/** As mãos têm a pele do rosto. A esquerda fica mais fechada. */
const maos = ({ peca, em }, pele) => { for (const d of LADOS) { const x = d * 0.285; em(ante(d)); peca(mao(d, [x, 0.84, 0.052], 1.12, d < 0 ? 1.05 : 0.35), pele, [x - 0.09, 0.62, -0.05], [x + 0.09, 0.88, 0.16], 0.006); } };

export function rosto1(kit) {
  const { peca, traco } = cabecaMaior(kit), pele = 0xd39a74, cab = 0x35201a;
  kit.em('cabeca');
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
  { traco(rosto, [[-0.012, 1.512, 0.13], [0.012, 1.512, 0.13]], 0.0018, 0x8a5238); for (const d of [-1, 1]) traco(rosto, [[d * 0.028, 1.572, 0.13], [d * 0.043, 1.55, 0.12]], 0.0016, 0x9a6040); }
  // cabelo em mechas
  const touca = corta(infla(cabeca, 0.014), (x, y, z) => 1.705 - y - max(0, -z) * 1.6 - max(0, abs(x) - 0.085) * 1.6);
  const mechas = [[-0.09, 1.72, 0.05, -0.122, 1.668, 0.06], [-0.045, 1.75, 0.06, -0.098, 1.7, 0.098], [0, 1.76, 0.06, -0.055, 1.703, 0.126], [0.05, 1.76, 0.055, 0.004, 1.71, 0.134], [0.085, 1.73, 0.05, 0.07, 1.7, 0.115], [0.07, 1.74, 0.03, 0.118, 1.69, 0.07], [0.1, 1.68, 0.02, 0.121, 1.62, 0.04], [-0.105, 1.68, 0.01, -0.122, 1.62, 0.035], [0.05, 1.765, -0.02, 0.1, 1.79, 0.01], [-0.02, 1.765, -0.03, 0.02, 1.805, 0.01], [-0.06, 1.75, -0.04, -0.11, 1.765, -0.02], [0.09, 1.6, -0.08, 0.09, 1.52, -0.09], [-0.09, 1.6, -0.08, -0.09, 1.52, -0.09], [0, 1.6, -0.12, 0, 1.5, -0.11], [0.05, 1.6, -0.11, 0.05, 1.505, -0.105], [-0.05, 1.6, -0.11, -0.05, 1.505, -0.105]];
  peca(une(0.02, touca, elipse(0, 1.7, -0.02, 0.118, 0.075, 0.118), ...mechas.map((m) => osso(m.slice(0, 3), m.slice(3), 0.032, 0.006))), cab, [-0.17, 1.47, -0.18], [0.17, 1.83, 0.17], 0.0075);
  maos(kit, pele);
}
/** Cabelo crespo e curto. */
const crespo = (f, altura = 0.006) => (x, y, z) => { const d = f(x, y, z); return d > 0.05 || d < -0.05 ? d : d - altura * sin(x * 165) * sin(y * 165) * sin(z * 165); };
export function rosto2(kit) {
  const c = cabecaMaior(kit), pele = 0x84502f, cab = 0x17100d;
  kit.em('cabeca');
  const { cabeca } = rosto(c, { pele, iris: 0x2a160c, sobrancelha: cab, boca: 'seria', risco: 0x5a321c, nariz: 0.85 });
  const corte = une(0.02, corta(infla(cabeca, 0.02), (x, y, z) => 1.692 - y - max(0, -z) * 1.7 - max(0, abs(x) - 0.088) * 1.6), corta(elipse(0, 1.7, -0.012, 0.126, 0.098, 0.128), (x, y) => 1.69 - y));
  c.peca(crespo(corte), cab, [-0.17, 1.48, -0.18], [0.17, 1.84, 0.17], 0.0062);
  // cavanhaque curto
  c.peca(corta(infla(cabeca, 0.007), (x, y, z) => max(y - 1.516, abs(x) - 0.036, -z)), cab, [-0.06, 1.44, 0], [0.06, 1.54, 0.16], 0.0055, { contorno: 0.3 });
  maos(kit, pele);
}
/** Cabelo comprido, solto nas costas. `y`: até onde desce. */
const comprido = (cabeca, y, topo = 1) => une(0.022,
  corta(infla(cabeca, 0.017), (x, yy, z) => 1.708 - yy - max(0, -z) * 2.2 - max(0, abs(x) - 0.07) * 2.2),
  topo ? elipse(0, 1.695, -0.022, 0.126, 0.082, 0.124) : elipse(0, 1.63, -0.03, 0.122, 0.075, 0.122),
  ...LADOS.flatMap((d) => [osso([d * 0.112, 1.69, 0.015], [d * 0.124, 1.56, -0.005], 0.026, 0.028, 0.9), osso([d * 0.124, 1.56, -0.005], [d * 0.105, y, -0.03], 0.028, 0.009), osso([d * 0.055, 1.66, -0.1], [d * 0.062, y - 0.02, -0.11], 0.05, 0.014), osso([d * 0.095, 1.62, -0.06], [d * 0.098, y - 0.01, -0.075], 0.042, 0.012)]),
  osso([0, 1.66, -0.105], [0, y - 0.035, -0.12], 0.054, 0.014), ...(topo ? [osso([0.02, 1.765, 0.05], [0.1, 1.7, 0.098], 0.026, 0.01), osso([0.01, 1.765, 0.05], [-0.075, 1.715, 0.105], 0.024, 0.009)] : []));
export function rosto3(kit) {
  const c = cabecaMaior(kit), pele = 0xf0c6a2, cab = 0xb2481c;
  kit.em('cabeca');
  const { cabeca, pele3 } = rosto(c, { pele, iris: 0x3f6b3a, sobrancelha: 0x8a3a18, magro: 0.88, aberto: 1.1, boca: 'seria', risco: 0xd8a080, nariz: 0.8, franze: 0 });
  for (const d of LADOS) c.traco(pele3, [[d * 0.014, 1.63, 0.13], [d * 0.044, 1.643, 0.13], [d * 0.078, 1.628, 0.1]], 0.0026, 0x4a2010);
  c.peca(comprido(cabeca, 1.45), cab, [-0.19, 1.36, -0.2], [0.19, 1.82, 0.17], 0.0072);
  maos(kit, pele);
}
const bigode = (c, cor, l = 1) => { for (const d of LADOS) c.peca(une(0.008, osso([d * 0.006, 1.553, 0.138], [d * 0.036, 1.546, 0.127], 0.0135, 0.0115), osso([d * 0.036, 1.546, 0.127], [d * 0.062 * l, 1.53 - 0.012 * (l - 1), 0.104], 0.0115, 0.004)), cor, [d * 0.036 - 0.06, 1.48, 0.06], [d * 0.036 + 0.06, 1.59, 0.17], 0.0048, { contorno: 0.4 }); };
const rugasDaTesta = (c, pele3, cor, n = 2) => { for (let i = 0; i < n; i++) { const y = 1.682 + i * 0.012; c.traco(pele3, [[-0.05, y, 0.11], [0, y + 0.004, 0.125], [0.05, y, 0.11]], 0.0016, cor); } };
export function rosto4(kit) {
  const c = cabecaMaior(kit), pele = 0xb87a50, cab = 0xaaa498;
  kit.em('cabeca');
  const { cabeca, pele3 } = rosto(c, { pele, iris: 0x33211a, sobrancelha: 0x8f897e, aberto: 0.88, magro: 1.06, boca: '', risco: 0x7e4c30, nariz: 1.2 });
  rugasDaTesta(c, pele3, 0x7e4c30);
  // o cabelo já recuou na testa e é penteado para trás
  const mechas = [[-0.07, 1.735, 0.045], [-0.035, 1.752, 0.05], [0, 1.757, 0.052], [0.035, 1.752, 0.05], [0.07, 1.735, 0.045]].map(([x, y, z]) => osso([x, y, z], [x * 0.95, 1.69, -0.095], 0.018, 0.024));
  c.peca(une(0.012, corta(infla(cabeca, 0.012), (x, y, z) => 1.722 - y - max(0, -z + 0.02) * 1.9 - max(0, abs(x) - 0.098) * 3), ...mechas), cab, [-0.17, 1.46, -0.19], [0.17, 1.83, 0.14], 0.007);
  bigode(c, cab, 1.12);
  maos(kit, pele);
}

// ---- quem compra, com o rosto do catador muitos anos depois
const velho = (k) => (kit) => {
  kit.em('cabeca');
  const c = chapeu(kit), branco = 0xd9d3c6;
  const o = [{ pele: 0xc2946f, risco: 0x7d5a46, aberto: 0.8, nariz: 1.15 }, { pele: 0x75482e, risco: 0x4a2a1a, aberto: 0.8, nariz: 0.95 }, { pele: 0xe2bd9e, risco: 0xa87a5e, aberto: 0.85, magro: 0.88, iris: 0x3f6b3a, nariz: 0.9, franze: 0 }, { pele: 0xa87048, risco: 0x6b4029, aberto: 0.72, magro: 1.02, nariz: 1.3, boca: '' }][k - 1];
  const { cabeca, pele3 } = rosto(c, { sobrancelha: branco, boca: 'seria', ...o });
  rugasDaTesta(c, pele3, o.risco, 2);
  if (k === 3) c.peca(corta(comprido(cabeca, 1.47, 0), (x, y) => y - 1.7), branco, [-0.19, 1.38, -0.2], [0.19, 1.79, 0.17], 0.0078);
  else { const lados = corta(infla(cabeca, 0.014), (x, y, z) => 1.7 - y - max(0, -z) * 1.7 - max(0, abs(x) - 0.085) * 1.7); c.peca(k === 2 ? crespo(lados, 0.005) : lados, branco, [-0.17, 1.46, -0.18], [0.17, 1.8, 0.17], 0.0075); }
  if (k < 3) {
    const barba = tira(0.012, une(0.02, corta(infla(cabeca, 0.016), (x, y, z) => max(y - 1.548 - max(0, abs(x) - 0.05) * 1.1, -z - 0.02)), osso([0, 1.5, 0.08], [0, k === 1 ? 1.43 : 1.47, 0.085], 0.05, 0.02)), elipse(0, 1.531, 0.145, 0.034, 0.011, 0.03));
    c.peca(k === 2 ? crespo(barba, 0.004) : barba, branco, [-0.15, 1.38, -0.05], [0.15, 1.62, 0.18], 0.0065);
  }
  if (k !== 3) bigode(c, branco, k === 4 ? 1.35 : 0.9);
};
export const velho1 = velho(1), velho2 = velho(2), velho3 = velho(3), velho4 = velho(4);

// ---- roupas
const PULSO = 0.285, junta = (d) => [[d * 0.19, 1.355, -0.01], [d * 0.262, 1.1, -0.03], [d * PULSO, 0.87, 0.045]];
const braco = (d, r = 1, ate = 1) => { const [o, c, p] = junta(d), f = c.map((v, i) => v + (p[i] - v) * ate); return une(0.03, osso(o, c, 0.074 * r, 0.058 * r), osso(c, f, 0.06 * r, (0.06 - 0.01 * ate) * r)); };
const TRONCO = une(0.07, elipse(0, 1.29, -0.01, 0.195, 0.15, 0.125), elipse(0, 1.08, 0, 0.165, 0.17, 0.12), elipse(0, 0.95, 0, 0.17, 0.07, 0.125), espelha(osso([0.06, 1.38, -0.01], [0.18, 1.36, -0.01], 0.06, 0.066)));
const perna = (d, r = 1) => une(0.03, osso([d * 0.085, 0.82, 0], [d * 0.105, 0.48, 0.016], 0.088 * r, 0.066 * r), osso([d * 0.105, 0.48, 0.016], [d * 0.115, 0.2, -0.012], 0.066 * r, 0.062 * r));
const pernas = (r = 1) => une(0.05, elipse(0, 0.86, 0, 0.158, 0.08, 0.112), perna(-1, r), perna(1, r));
const rugas = (x, y, z) => { const a = min(1, max(0, abs(x) - 0.17) * 9); return a * (sin(y * 118 + x * 34 + z * 40) * (sino(y, 1.1, 0.075) + 0.9 * sino(y, 0.93, 0.05))) + (1 - a) * sin(y * 74 + abs(x) * 52) * sino(y, 0.985, 0.045) * 0.9; };
const rugasDaCalca = (x, y, z) => sin(y * 104 + z * 44 + x * 22) * (sino(y, 0.49, 0.055) + sino(y, 0.22, 0.05) + 0.6 * sino(y, 0.79, 0.04));
/** O corpo da peça de cima, com o decote e a barra em `barra`. */
const veste = (r = 1, decote = elipse(0, 1.43, 0.12, 0.055, 0.17, 0.09), barra = 0.905) => corta(decote ? tira(0.012, une(0.045, TRONCO, braco(-1, r), braco(1, r)), decote) : une(0.045, TRONCO, braco(-1, r), braco(1, r)), (x, y) => (abs(x) < 0.215 ? barra - y : -1));
const CAIXA = [[-0.39, 0.78, -0.19], [0.39, 1.5, 0.19]];
const camisa = ({ peca, em }, cor) => { em('tronco'); peca(une(0.03, elipse(0, 1.3, 0.01, 0.13, 0.14, 0.1), osso([0, 1.36, -0.01], [0, 1.43, -0.01], 0.075, 0.066)), cor, [-0.17, 1.12, -0.13], [0.17, 1.52, 0.15], 0.01); };
/** Um anel de tecido em volta do pescoço. */
const golaEmPe = ({ peca, em }, cor, alto = 1.475, aberta = 0.062) => { em('tronco'); peca(corta(tira(0.004, osso([0, 1.38, -0.012], [0, 1.52, -0.02], 0.108, 0.084), osso([0, 1.36, -0.012], [0, 1.56, -0.022], 0.094, 0.068)), (x, y, z) => max(1.4 - y, y - alto + max(0, z) * 0.35, z - aberta)), cor, [-0.14, 1.38, -0.14], [0.14, 1.53, 0.12], 0.0042); };
const punhos = ({ peca, em }, cor, r = 0.056, alto = 0.024) => { for (const d of LADOS) { const x = d * PULSO; em(ante(d)); peca(corta(osso([x - d * 0.004, 0.91, 0.032], [x, 0.845, 0.053], r, r), (_, y) => abs(y - 0.875) - alto), cor, [x - 0.09, 0.875 - alto - 0.02, -0.05], [x + 0.09, 0.875 + alto + 0.02, 0.14], 0.007); } };
const botao = (peca, f, x, y, cor = OURO, r = 0.0095) => { const q = naSuperficie(f, [x, y, 0.15]); peca(elipse(...q, r, r, r * 0.65), cor, [q[0] - 0.02, y - 0.02, q[2] - 0.015], [q[0] + 0.02, y + 0.02, q[2] + 0.015], 0.003, { contorno: 0.35 }); };
const calca = (kit, cor, risco, r = 1) => {
  const { peca, traco, em } = kit, f = pernas(r);
  em(...BAIXO);
  peca(dobra(f, 0.0055, rugasDaCalca), cor, [-0.23, 0.13, -0.14], [0.23, 0.94, 0.14], 0.0095);
  for (const d of LADOS) traco(f, [[d * 0.17, 0.78, 0.01], [d * 0.17, 0.5, 0.02], [d * 0.177, 0.24, 0]], 0.0017, risco);
  return f;
};
const cinto = ({ peca, em }, couro, fivela = OURO) => {
  em('quadril', 'tronco');
  peca(corta(elipse(0, 0.93, 0, 0.166, 0.2, 0.118), (x, y) => abs(y - 0.9) - 0.026), couro, [-0.19, 0.86, -0.14], [0.19, 0.94, 0.14], 0.008);
  peca(bloco(0, 0.9, 0.12, 0.05, 0.05, 0.014, 0.006), fivela, [-0.04, 0.86, 0.1], [0.04, 0.94, 0.14], 0.004, { contorno: 0.45 });
};
const botas = ({ peca, traco, em }, couro, sola, cadarco = 0xd8c08a, cano = 0.23) => {
  for (const d of LADOS) {
    em(canela(d));
    const f = une(0.03, osso([d * 0.115, cano, -0.012], [d * 0.115, 0.09, -0.014], 0.068, 0.056), osso([d * 0.117, 0.07, -0.02], [d * 0.13, 0.062, 0.11], 0.052, 0.05));
    peca(f, couro, [d * 0.12 - 0.1, 0.01, -0.1], [d * 0.12 + 0.1, cano + 0.09, 0.19], 0.008);
    peca(une(0.01, bloco(d * 0.123, 0.02, 0.045, 0.108, 0.036, 0.235, 0.017, [0, d * 0.09, 0]), bloco(d * 0.115, 0.024, -0.045, 0.1, 0.048, 0.075, 0.012)), sola, [d * 0.12 - 0.1, -0.01, -0.1], [d * 0.12 + 0.1, 0.06, 0.19], 0.007);
    if (cadarco !== null) for (let i = 0; i < 4; i++) traco(f, [[d * 0.1, 0.12 + i * 0.03, 0.09 - i * 0.012], [d * 0.14, 0.128 + i * 0.03, 0.09 - i * 0.012]], 0.0042, cadarco);
  }
};
const bolsoDoPeito = (peca, d, cor, aba) => {
  peca(bloco(d * 0.088, 1.2, 0.112, 0.085, 0.085, 0.022, 0.01, [-0.08, d * 0.3, 0]), cor, [d * 0.09 - 0.07, 1.13, 0.06], [d * 0.09 + 0.07, 1.27, 0.16], 0.006);
  peca(bloco(d * 0.088, 1.236, 0.118, 0.094, 0.032, 0.024, 0.009, [-0.08, d * 0.3, 0]), aba, [d * 0.09 - 0.07, 1.2, 0.06], [d * 0.09 + 0.07, 1.27, 0.16], 0.005);
};
/** Gola virada para fora, aberta até `ate`. */
const lapela = ({ peca, em }, cor, ate = 1.335, larga = 0.112) => { em('tronco'); for (const d of LADOS) peca(corta(infla(TRONCO, 0.013), (x, y, z) => max(elipse(0, 1.44, 0.12, larga, 0.185 + (1.335 - ate), 0.2)(x, y, z), -elipse(0, 1.43, 0.12, 0.054, 0.172 + (1.335 - ate), 0.2)(x, y, z), ate - y - abs(x) * 0.4, 0.008 - x * d, -z)), cor, [d * 0.07 - 0.1, ate - 0.09, -0.02], [d * 0.07 + 0.1, 1.5, 0.18], 0.0036); };
/** Saia de casaco, aberta na frente, que acompanha as coxas. */
const aba = (kit, cor, ate, abre, r0 = 0.176) => {
  const { peca, em } = kit;
  em('quadril', 'coxaE', 'coxaD');
  const f = (x, y, z) => { const t = max(0, (0.96 - y) / 0.5), r = r0 + 0.052 * t + 0.007 * t * sin(atan2(x, z) * 9); return max((hypot(x, z / 0.82) - r) * 0.85, ate - y, y - 0.97, z > 0 ? (abre * (0.4 + t) - abs(x)) : -1); };
  peca(f, cor, [-0.29, ate - 0.03, -0.26], [0.29, 0.99, 0.26], 0.0115);
  return f;
};

export function roupaJaqueta(kit) {
  const { peca, traco, em } = kit, jaq = 0x4a6f8c, escura = 0x35536a, couro = 0x6a3d22;
  camisa(kit, 0xe2d3b4);
  const j = dobra(veste(), 0.0058, rugas);
  em(...CIMA);
  peca(j, jaq, ...CAIXA, 0.0095);
  lapela(kit, escura);
  punhos(kit, 0x3a5a73);
  em('tronco');
  for (const d of LADOS) bolsoDoPeito(peca, d, 0x436680, 0x3a5a73);
  golaEmPe(kit, escura);
  traco(j, [[0.004, 1.25, 0.14], [0.004, 1.1, 0.14], [0.004, 0.92, 0.14]], 0.003, 0x1c2c38);
  for (const y of [1.2, 1.1, 1.0]) botao(peca, j, 0.02, y);
  for (const d of LADOS) { traco(j, [[d * 0.175, 1.42, 0.02], [d * 0.185, 1.36, 0.09], [d * 0.175, 1.28, 0.1]], 0.0018, 0x22384a); traco(j, [[d * 0.03, 0.935, 0.14], [d * 0.1, 0.935, 0.12], [d * 0.17, 0.935, 0.06]], 0.0016, 0x22384a); }
  cinto(kit, couro);
  calca(kit, 0x4a4038, 0x241c18);
  botas(kit, couro, 0x2a1a12);
}
/** Macacão de oficina, com zíper, retalhos nos joelhos e um pano no bolso. */
export function roupaMacacao(kit) {
  const { peca, traco, em } = kit, cor = 0xc06a2c, escuro = 0x9a5020, risco = 0x5e2f12;
  camisa(kit, 0xe8e0cc);
  const j = dobra(veste(1.05, elipse(0, 1.44, 0.12, 0.048, 0.12, 0.09)), 0.0062, rugas);
  em(...CIMA);
  peca(j, cor, ...CAIXA, 0.0095);
  lapela(kit, escuro, 1.375, 0.105);
  em('tronco');
  traco(j, [[0, 1.33, 0.14], [0, 1.1, 0.14], [0, 0.92, 0.14]], 0.0042, 0xb9b4a4);
  peca(bloco(0.088, 1.225, 0.115, 0.095, 0.075, 0.02, 0.009, [-0.08, 0.3, 0]), escuro, [0.02, 1.16, 0.06], [0.16, 1.29, 0.16], 0.006);
  peca(bloco(-0.09, 1.25, 0.116, 0.085, 0.034, 0.012, 0.005, [-0.08, -0.3, 0]), 0xe8e0cc, [-0.16, 1.22, 0.06], [-0.02, 1.29, 0.16], 0.005);
  punhos(kit, escuro, 0.061, 0.03);
  em('quadril', 'tronco');
  peca(corta(infla(elipse(0, 0.93, 0, 0.166, 0.2, 0.118), 0.004), (x, y) => abs(y - 0.905) - 0.022), escuro, [-0.2, 0.86, -0.15], [0.2, 0.95, 0.15], 0.008);
  const f = calca(kit, cor, risco, 1.05);
  for (const d of LADOS) { em(d < 0 ? 'coxaE' : 'coxaD', canela(d)); peca(corta(infla(f, 0.006), (x, y, z) => max(abs(x - d * 0.105) - 0.05, abs(y - 0.485) - 0.06, -z)), escuro, [d * 0.105 - 0.08, 0.4, 0], [d * 0.105 + 0.08, 0.57, 0.13], 0.007); }
  em('quadril', 'coxaD');
  peca(une(0.01, osso([0.13, 0.84, -0.105], [0.14, 0.7, -0.125], 0.028, 0.034, 0.5), osso([0.15, 0.83, -0.095], [0.17, 0.74, -0.11], 0.02, 0.024, 0.5)), 0xb02f2a, [0.07, 0.64, -0.18], [0.23, 0.89, -0.05], 0.007);
  botas(kit, 0x2e2a28, 0x151312, 0xc9b98a);
}
/** Camisa de flanela, com suspensórios. */
export function roupaXadrez(kit) {
  const { peca, traco, em } = kit, cor = 0xa83a30, listra = 0x3a1512, clara = 0xe0b070;
  camisa(kit, 0xe8e0cc);
  const j = dobra(veste(0.96, elipse(0, 1.44, 0.12, 0.05, 0.13, 0.09)), 0.0056, rugas);
  em(...CIMA);
  peca(j, cor, ...CAIXA, 0.0095);
  em('tronco');
  // o xadrez: linhas em volta e linhas de cima a baixo
  const volta = (y, r, c) => { for (const lado of [0, 1]) traco(j, Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI - Math.PI / 2 + lado * Math.PI; return [sin(a) * 0.17, y, cos(a) * 0.125]; }), r, c); };
  for (const y of [1.24, 1.15, 1.06, 0.97]) { volta(y, 0.0055, listra); volta(y - 0.02, 0.0018, clara); }
  for (const x of [-0.145, -0.04, 0.04, 0.145]) for (const s of [1, -1]) traco(j, [[x, 1.36, s * 0.12], [x, 1.2, s * 0.13], [x, 1.05, s * 0.125], [x, 0.925, s * 0.12]], 0.0052, listra);
  for (const d of LADOS) {
    const [o, c, p] = junta(d);
    for (const [de, ate, osso_, ts] of [[o, c, d < 0 ? 'bracoE' : 'bracoD', [0.3, 0.62, 0.92]], [c, p, ante(d), [0.25, 0.6]]]) { em(osso_); for (const t of ts) { const q = de.map((v, i) => v + (ate[i] - v) * t); for (const lado of [0, 1]) traco(j, Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * Math.PI + lado * Math.PI; return [q[0] + cos(a) * 0.062, q[1], q[2] + sin(a) * 0.062]; }), 0.005, listra); } }
    em(d < 0 ? 'bracoE' : 'bracoD'); traco(j, [[d * 0.27, 1.33, 0], [d * 0.31, 1.13, -0.03]], 0.0045, listra);
  }
  lapela(kit, 0x8e2d26, 1.37, 0.1);
  punhos(kit, 0x8e2d26, 0.056, 0.02);
  em('tronco');
  for (const y of [1.28, 1.19, 1.1, 1.01]) botao(peca, j, 0, y, 0xe8dcc0, 0.008);
  // suspensórios, por baixo das alças da mochila
  for (const d of LADOS) for (const s of [1, -1]) peca(corta(infla(TRONCO, 0.011), (x, y, z) => max(abs(x - d * (0.086 + (s < 0 ? (y - 1.35) * 0.18 : 0))) - 0.014, 0.93 - y, -z * s)), 0x5a3a22, [d * 0.08 - 0.12, 0.92, s > 0 ? 0 : -0.17], [d * 0.08 + 0.12, 1.47, s > 0 ? 0.17 : 0], 0.0062);
  cinto(kit, 0x4a2c1a, 0xb9b4a4);
  calca(kit, 0x3f5470, 0xb08a4a);
  botas(kit, 0x8a5a30, 0x2a1a12);
}
/** Moletom de capuz, com bolso na barriga, e tênis. */
export function roupaMoletom(kit) {
  const { peca, traco, em } = kit, cor = 0x5d4a78, escuro = 0x463760, cordao = 0xe8e0cc;
  const j = dobra(veste(1.1, elipse(0, 1.49, 0.1, 0.06, 0.09, 0.09)), 0.0068, rugas);
  camisa(kit, 0x2c2a30);
  em(...CIMA);
  peca(j, cor, ...CAIXA, 0.0095);
  em('tronco');
  // o capuz, caído nas costas, e a borda dele no pescoço
  peca(tira(0.012, une(0.03, elipse(0, 1.43, -0.02, 0.135, 0.05, 0.115), osso([-0.05, 1.41, -0.115], [0.05, 1.41, -0.115], 0.056, 0.056)), elipse(0, 1.47, 0.005, 0.088, 0.09, 0.09)), escuro, [-0.18, 1.32, -0.21], [0.18, 1.52, 0.13], 0.0068);
  for (const d of LADOS) { traco(j, [[d * 0.036, 1.39, 0.13], [d * 0.04, 1.3, 0.14], [d * 0.034, 1.2 - d * 0.02, 0.14]], 0.0045, cordao); }
  peca(corta(infla(TRONCO, 0.018), (x, y, z) => max(abs(y - 1.03) - 0.062, abs(x) - 0.115 + max(0, y - 1.02) * 0.6, -z)), escuro, [-0.15, 0.94, 0], [0.15, 1.12, 0.17], 0.0062);
  peca(corta(infla(TRONCO, 0.008), (x, y) => abs(y - 0.93) - 0.025), escuro, [-0.21, 0.89, -0.16], [0.21, 0.97, 0.16], 0.008);
  punhos(kit, escuro, 0.057, 0.03);
  calca(kit, 0x34373f, 0x1a1c20);
  // tênis
  for (const d of LADOS) {
    em(canela(d));
    const f = une(0.03, osso([d * 0.115, 0.14, -0.014], [d * 0.115, 0.08, -0.014], 0.06, 0.054), osso([d * 0.117, 0.066, -0.02], [d * 0.13, 0.06, 0.11], 0.052, 0.048));
    peca(f, 0xc23a34, [d * 0.12 - 0.1, 0.01, -0.1], [d * 0.12 + 0.1, 0.22, 0.19], 0.008);
    peca(bloco(d * 0.123, 0.022, 0.03, 0.112, 0.042, 0.265, 0.02, [0, d * 0.09, 0]), 0xeee8da, [d * 0.12 - 0.1, -0.01, -0.13], [d * 0.12 + 0.1, 0.06, 0.2], 0.007);
    for (let i = 0; i < 3; i++) traco(f, [[d * 0.1, 0.112 + i * 0.012, 0.09 - i * 0.02], [d * 0.142, 0.114 + i * 0.012, 0.09 - i * 0.02]], 0.005, 0xf4eede);
  }
}
/** Sobretudo até o joelho, com cinto e gola larga, colete e gravata. */
export function roupaSobretudo(kit) {
  const { peca, traco, em } = kit, cor = 0xb08a5a, escuro = 0x8a6840, risco = 0x5a4022;
  camisa(kit, 0xece6d6);
  peca(une(0.004, bloco(0, 1.345, 0.104, 0.038, 0.036, 0.024, 0.01), osso([0, 1.335, 0.109], [0, 1.2, 0.123], 0.016, 0.031, 0.45)), 0x7a2328, [-0.05, 1.17, 0.07], [0.05, 1.4, 0.15], 0.005);
  const j = dobra(veste(1.1, elipse(0, 1.43, 0.13, 0.062, 0.23, 0.085), 0.9), 0.006, rugas);
  em(...CIMA);
  peca(j, cor, ...CAIXA, 0.0095);
  lapela(kit, escuro, 1.28, 0.125);
  golaEmPe(kit, escuro, 1.505, 0.05);
  aba(kit, cor, 0.5, 0.02);
  em('tronco');
  for (const y of [1.13, 1.04]) for (const d of LADOS) botao(peca, j, d * 0.05, y, 0x4a2e18, 0.012);
  em('quadril', 'tronco');
  const cinta = infla(elipse(0, 0.94, 0, 0.176, 0.2, 0.128), 0.004);
  peca(corta(cinta, (x, y) => abs(y - 0.955) - 0.022), escuro, [-0.21, 0.91, -0.16], [0.21, 1.0, 0.16], 0.008);
  peca(tira(0.002, bloco(0, 0.955, 0.134, 0.062, 0.056, 0.014, 0.005), bloco(0, 0.955, 0.134, 0.034, 0.028, 0.05, 0.003)), OURO, [-0.05, 0.91, 0.1], [0.05, 1.0, 0.16], 0.0045, { contorno: 0.5 });
  peca(osso([0.03, 0.95, 0.135], [0.06, 0.8, 0.165], 0.013, 0.015, 0.5), escuro, [0, 0.76, 0.1], [0.1, 0.98, 0.2], 0.006);
  for (const d of LADOS) { em('quadril', d < 0 ? 'coxaE' : 'coxaD'); peca(bloco(d * 0.158, 0.81, 0.09, 0.09, 0.03, 0.02, 0.008, [-0.1, d * 0.95, d * 0.12]), escuro, [d * 0.158 - 0.09, 0.76, 0.02], [d * 0.158 + 0.09, 0.86, 0.17], 0.006); }
  punhos(kit, escuro, 0.063, 0.034);
  em('tronco');
  for (const d of LADOS) { peca(bloco(d * 0.185, 1.428, -0.012, 0.075, 0.014, 0.04, 0.006, [0, 0, -d * 0.28]), escuro, [d * 0.185 - 0.06, 1.38, -0.05], [d * 0.185 + 0.06, 1.47, 0.03], 0.0055); traco(j, [[d * 0.172, 1.42, 0.02], [d * 0.185, 1.36, 0.09], [d * 0.178, 1.28, 0.1]], 0.0018, risco); }
  calca(kit, 0x2e2c33, 0x17161a);
  botas(kit, 0x3a2318, 0x1c120c, 0xa08a60);
}
/** Achada no hotel: a farda antiga dos mensageiros, verde, com botões dourados. */
export function roupaFarda(kit) {
  const { peca, traco, em } = kit, cor = 0x2f6148, escura = 0x20463a, ouro = 0xd8a840;
  const j = dobra(veste(0.98, null), 0.0048, rugas);
  em(...CIMA);
  peca(j, cor, ...CAIXA, 0.0095);
  em('tronco');
  peca(corta(osso([0, 1.36, -0.014], [0, 1.52, -0.018], 0.1, 0.082), (x, y) => abs(y - 1.445) - 0.035), escura, [-0.14, 1.39, -0.14], [0.14, 1.5, 0.12], 0.0065);
  peca(corta(osso([0, 1.36, -0.014], [0, 1.52, -0.018], 0.104, 0.086), (x, y) => abs(y - 1.476) - 0.006), ouro, [-0.14, 1.45, -0.14], [0.14, 1.5, 0.12], 0.0048, { contorno: 0.4 });
  for (let i = 0; i < 5; i++) { const y = 1.345 - i * 0.082, l = 0.082 - i * 0.007; traco(j, [[-l, y, 0.13], [0, y - 0.012, 0.14], [l, y, 0.13]], 0.0048, ouro); for (const d of LADOS) botao(peca, j, d * l, y, ouro, 0.012); }
  traco(j, [[0.004, 1.39, 0.12], [0.004, 1.15, 0.14], [0.004, 0.93, 0.14]], 0.0026, 0x0e2a20);
  for (const d of LADOS) {
    em('tronco');
    peca(elipse(d * 0.208, 1.428, -0.01, 0.062, 0.014, 0.056), ouro, [d * 0.2 - 0.09, 1.39, -0.09], [d * 0.2 + 0.09, 1.46, 0.07], 0.006);
    for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI - Math.PI / 2, x = d * (0.212 + cos(a) * 0.053), z = -0.01 + sin(a) * 0.05; peca(osso([x, 1.42, z], [x + d * 0.006, 1.386, z * 1.04], 0.0068, 0.0055), ouro, [x - 0.02, 1.37, z - 0.02], [x + 0.02, 1.44, z + 0.02], 0.0042, { contorno: 0.35 }); }
    // os cordões do ombro, só de um lado
    if (d > 0) for (const [f, y] of [[0, 1.24], [0.03, 1.2]]) traco(j, [[0.17, 1.4, 0.06], [0.15 - f, y + 0.05, 0.12], [0.09 - f, y, 0.14], [0.03, 1.33, 0.13]], 0.0055, ouro);
    em(ante(d));
    for (const y of [0.945, 0.925]) peca(corta(braco(d, 1.06), (x, v) => max(abs(v - y) - 0.005, -abs(x) + 0.2)), ouro, [d * 0.28 - 0.09, y - 0.015, -0.06], [d * 0.28 + 0.09, y + 0.015, 0.12], 0.0048, { contorno: 0.3 });
  }
  punhos(kit, escura, 0.056, 0.026);
  em('quadril', 'tronco');
  peca(corta(infla(elipse(0, 0.93, 0, 0.17, 0.2, 0.122), 0.006), (x, y) => abs(y - 0.93) - 0.022), 0x17141a, [-0.21, 0.88, -0.16], [0.21, 0.97, 0.16], 0.008);
  peca(bloco(0, 0.93, 0.132, 0.052, 0.048, 0.014, 0.006), ouro, [-0.04, 0.89, 0.11], [0.04, 0.97, 0.15], 0.0045, { contorno: 0.45 });
  const f = calca(kit, 0x25222c, 0x25222c);
  em(...BAIXO);
  for (const d of LADOS) traco(f, [[d * 0.18, 0.82, 0], [d * 0.176, 0.5, 0.016], [d * 0.18, 0.2, -0.01]], 0.0065, ouro);
  botas(kit, 0x17131a, 0x0c0a0d, null, 0.17);
}
/** Achado no hotel: o roupão da suíte presidencial, sobre um pijama de seda. */
export function roupaRoupao(kit) {
  const { peca, traco, em } = kit, cor = 0x7a1f34, gola = 0xc99a3c, seda = 0xe9dcc0, risco = 0xb09a6a;
  const j = dobra(veste(1.16, elipse(0, 1.42, 0.13, 0.062, 0.3, 0.075), 0.9), 0.0066, rugas);
  em('tronco');
  peca(une(0.03, elipse(0, 1.27, 0.012, 0.135, 0.2, 0.105), osso([0, 1.36, -0.01], [0, 1.42, -0.01], 0.075, 0.066)), seda, [-0.17, 1.04, -0.13], [0.17, 1.5, 0.15], 0.01);
  for (const y of [1.34, 1.26, 1.18]) botao(peca, elipse(0, 1.27, 0.012, 0.135, 0.2, 0.105), 0, y, 0xffffff, 0.008);
  em(...CIMA);
  peca(j, cor, ...CAIXA, 0.0095);
  em('tronco');
  // a gola de cetim, que desce até o cinto
  for (const d of LADOS) peca(corta(infla(TRONCO, 0.017), (x, y, z) => max(abs(x * d - 0.036 - max(0, y - 1.02) * 0.13) - 0.024, 0.95 - y, -z - 0.05)), gola, [d * 0.07 - 0.1, 0.94, -0.08], [d * 0.07 + 0.1, 1.48, 0.19], 0.0062);
  golaEmPe(kit, gola, 1.47, 0.03);
  peca(bloco(-0.115, 1.2, 0.112, 0.07, 0.075, 0.02, 0.008, [-0.05, -0.45, 0]), 0x651829, [-0.18, 1.14, 0.05], [-0.05, 1.26, 0.16], 0.006);
  traco(infla(TRONCO, 0.012), [[-0.13, 1.215, 0.11], [-0.117, 1.19, 0.12], [-0.1, 1.215, 0.12]], 0.004, gola);
  aba(kit, cor, 0.42, 0.03, 0.18);
  em('tronco', 'quadril');
  peca(corta(infla(elipse(0, 0.95, 0, 0.18, 0.2, 0.132), 0.005), (x, y) => abs(y - 0.95) - 0.024), gola, [-0.22, 0.9, -0.17], [0.22, 1.0, 0.17], 0.008);
  for (const [a, b] of [[0.05, 0.74], [-0.03, 0.79]]) { peca(osso([a * 0.4, 0.945, 0.142], [a, b, 0.17], 0.012, 0.011, 0.6), gola, [-0.09, b - 0.05, 0.1], [0.1, 0.98, 0.21], 0.0062); peca(osso([a, b, 0.17], [a, b - 0.05, 0.172], 0.014, 0.02), gola, [a - 0.05, b - 0.1, 0.12], [a + 0.05, b + 0.03, 0.22], 0.006); }
  punhos(kit, gola, 0.068, 0.032);
  const f = calca(kit, seda, seda);
  em(...BAIXO);
  for (const d of LADOS) for (const x of [0.06, 0.1, 0.145]) traco(f, [[d * x, 0.66, 0.1], [d * x, 0.42, 0.1], [d * (x + 0.012), 0.19, 0.08]], 0.0024, risco);
  // chinelos bordados, com meia
  for (const d of LADOS) {
    em(canela(d));
    peca(une(0.03, osso([d * 0.115, 0.2, -0.012], [d * 0.115, 0.08, -0.014], 0.05, 0.048), osso([d * 0.117, 0.055, -0.02], [d * 0.13, 0.05, 0.1], 0.044, 0.04)), 0x3a3040, [d * 0.12 - 0.1, 0.01, -0.1], [d * 0.12 + 0.1, 0.27, 0.19], 0.008);
    const pe = corta(osso([d * 0.117, 0.056, -0.01], [d * 0.131, 0.052, 0.115], 0.053, 0.052), (x, y, z) => max(0.02 - z, 0.012 - y));
    peca(pe, cor, [d * 0.12 - 0.09, 0, 0], [d * 0.12 + 0.09, 0.13, 0.19], 0.007);
    peca(bloco(d * 0.122, 0.014, 0.035, 0.112, 0.024, 0.26, 0.011, [0, d * 0.09, 0]), 0x2a1a12, [d * 0.12 - 0.1, -0.01, -0.13], [d * 0.12 + 0.1, 0.05, 0.2], 0.0075);
    peca(elipse(d * 0.128, 0.104, 0.09, 0.016, 0.007, 0.016), gola, [d * 0.128 - 0.03, 0.08, 0.06], [d * 0.128 + 0.03, 0.12, 0.12], 0.0045, { contorno: 0.4 });
  }
}

// ---- mochilas: uma por nível
const alcas = ({ peca, em }, cor, metal, l = 0.021, n = 0.026) => {
  em('tronco');
  for (const d of LADOS) {
    peca(corta(infla(TRONCO, n), (x, y, z) => max(abs(x - d * 0.128) - l, 1.06 - y, -z - 0.09)), cor, [d * 0.13 - 0.06, 1.04, -0.12], [d * 0.13 + 0.06, 1.5, 0.19], 0.0045);
    if (metal !== null) peca(bloco(d * 0.128, 1.17, 0.14, 0.055, 0.04, 0.014, 0.006, [0, d * 0.35, 0]), metal, [d * 0.128 - 0.05, 1.14, 0.1], [d * 0.128 + 0.05, 1.2, 0.18], 0.005, { contorno: 0.45 });
  }
};
/** Do kit: um saco de pano amarrado, com um remendo. */
export function mochilaKit(kit) {
  const { peca, traco, em } = kit, pano = 0xb7a47c, corda = 0x6e4f2c;
  alcas(kit, corda, null, 0.011, 0.02);
  em('tronco');
  const saco = dobra(une(0.05, elipse(0, 1.12, -0.225, 0.165, 0.15, 0.105), elipse(0, 1.25, -0.205, 0.12, 0.12, 0.08), osso([0, 1.34, -0.195], [0, 1.4, -0.195], 0.042, 0.03)), 0.006, (x, y, z) => sin(atan2(x, z + 0.21) * 9) * sino(y, 1.33, 0.09) + sin(y * 60 + x * 30) * sino(y, 1.08, 0.07) * 0.6);
  peca(saco, pano, [-0.21, 0.93, -0.36], [0.21, 1.45, -0.09], 0.01);
  const flor = (x, y, z) => { const a = atan2(x, z + 0.195), t = max(0, y - 1.37) / 0.07; return max((hypot(x, z + 0.195) - 0.03 - 0.05 * t - 0.008 * sin(a * 8) * t) * 0.8, 1.375 - y, y - 1.44); };
  peca(flor, pano, [-0.11, 1.35, -0.3], [0.11, 1.47, -0.09], 0.007);
  peca(osso([0, 1.366, -0.195], [0, 1.38, -0.195], 0.045, 0.045), corda, [-0.07, 1.3, -0.27], [0.07, 1.44, -0.12], 0.007);
  peca(corta(infla(saco, 0.004), (x, y, z) => max(abs(x - 0.05) - 0.045, abs(y - 1.12) - 0.045, z + 0.2)), 0x8a5a4a, [-0.02, 1.05, -0.37], [0.12, 1.19, -0.2], 0.006);
  for (const [a, b] of [[[0.01, 1.17], [0.09, 1.17]], [[0.01, 1.07], [0.09, 1.07]], [[0.0, 1.16], [0.0, 1.08]], [[0.1, 1.16], [0.1, 1.08]]]) traco(infla(saco, 0.004), [[...a, -0.33], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -0.33], [...b, -0.33]], 0.0026, 0xe8dcc0);
}
/** Nível C: a escolar. */
export function mochilaC(kit) {
  const { peca, traco, em } = kit, cor = 0xb5342e, escura = 0x7e211f, ziper = 0xe8c04a;
  alcas(kit, escura, 0x2a2a2e);
  em('tronco');
  const corpo = une(0.05, bloco(0, 1.16, -0.225, 0.33, 0.38, 0.16, 0.07), elipse(0, 1.31, -0.215, 0.15, 0.07, 0.085));
  peca(corpo, cor, [-0.21, 0.92, -0.36], [0.21, 1.42, -0.1], 0.0105);
  const bolso = bloco(0, 1.08, -0.31, 0.25, 0.18, 0.08, 0.035);
  peca(bolso, escura, [-0.16, 0.96, -0.38], [0.16, 1.2, -0.24], 0.0085);
  traco(bolso, [[-0.115, 1.09, -0.35], [-0.09, 1.145, -0.35], [0, 1.155, -0.35], [0.09, 1.145, -0.35], [0.115, 1.09, -0.35]], 0.0048, ziper);
  traco(corpo, [[-0.15, 1.12, -0.29], [-0.135, 1.28, -0.29], [0, 1.335, -0.29], [0.135, 1.28, -0.29], [0.15, 1.12, -0.29]], 0.0055, ziper);
  peca(corta(infla(corpo, 0.004), (x, y, z) => max(abs(y - 1.215) - 0.012, z + 0.22)), 0xd8dcd8, [-0.2, 1.18, -0.34], [0.2, 1.25, -0.2], 0.0065, { contorno: 0.4 });
  peca(tira(0.004, osso([-0.035, 1.385, -0.19], [0.035, 1.385, -0.19], 0.026, 0.026), osso([-0.03, 1.375, -0.3], [0.03, 1.375, -0.05], 0.014, 0.014)), escura, [-0.08, 1.34, -0.24], [0.08, 1.43, -0.14], 0.006);
  // chaveiro
  peca(une(0.004, osso([0.09, 1.145, -0.355], [0.095, 1.1, -0.365], 0.004, 0.004), elipse(0.096, 1.075, -0.368, 0.021, 0.024, 0.016), elipse(0.084, 1.098, -0.368, 0.009, 0.009, 0.007), elipse(0.108, 1.098, -0.368, 0.009, 0.009, 0.007)), ziper, [0.05, 1.03, -0.4], [0.14, 1.17, -0.33], 0.0042, { contorno: 0.5 });
}
/** Nível B: a de viagem, de lona e couro, com a manta enrolada. */
export function mochilaB(kit) {
  const { peca, em } = kit, lona = 0xb5743a, couro = 0x6a3d22;
  alcas(kit, couro, OURO);
  em('tronco');
  peca(une(0.03, bloco(0, 1.18, -0.245, 0.36, 0.42, 0.19, 0.055), bloco(0, 1.06, -0.25, 0.4, 0.2, 0.2, 0.06)), lona, [-0.24, 0.9, -0.4], [0.24, 1.44, -0.1], 0.0115);
  peca(bloco(0, 1.355, -0.25, 0.375, 0.13, 0.215, 0.05), couro, [-0.22, 1.26, -0.4], [0.22, 1.45, -0.1], 0.0105);
  peca(bloco(0, 1.08, -0.36, 0.24, 0.17, 0.08, 0.03), couro, [-0.16, 0.96, -0.43], [0.16, 1.2, -0.28], 0.009);
  peca(osso([-0.19, 1.465, -0.24], [0.19, 1.465, -0.24], 0.066, 0.066), 0x7a3b3b, [-0.28, 1.38, -0.33], [0.28, 1.55, -0.15], 0.0105);
  for (const d of LADOS) peca(corta(osso([-0.3, 1.465, -0.24], [0.3, 1.465, -0.24], 0.071, 0.071), (x) => abs(x - d * 0.11) - 0.014), 0x2a1a12, [d * 0.11 - 0.04, 1.37, -0.34], [d * 0.11 + 0.04, 1.56, -0.14], 0.008);
}
/** Nível A: a de trilha, alta, com armação, corda, cantil e colchonete. */
export function mochilaA(kit) {
  const { peca, traco, em } = kit, cor = 0x4c6b3c, escura = 0x2f4527, preto = 0x26282a, metal = 0xa8b0b4;
  alcas(kit, preto, metal, 0.026, 0.03);
  peca(corta(infla(TRONCO, 0.03), (x, y, z) => max(abs(y - 1.255) - 0.011, abs(x) - 0.12, -z)), preto, [-0.14, 1.23, 0], [0.14, 1.28, 0.19], 0.0055);
  em('tronco');
  const corpo = une(0.03, bloco(0, 1.2, -0.25, 0.35, 0.5, 0.2, 0.06), bloco(0, 1.05, -0.255, 0.38, 0.2, 0.21, 0.06));
  peca(corpo, cor, [-0.23, 0.9, -0.41], [0.23, 1.5, -0.1], 0.0115);
  peca(bloco(0, 1.475, -0.25, 0.36, 0.11, 0.23, 0.045), escura, [-0.22, 1.4, -0.4], [0.22, 1.55, -0.1], 0.0105);
  peca(bloco(0, 1.13, -0.375, 0.23, 0.22, 0.07, 0.03), escura, [-0.15, 1, -0.44], [0.15, 1.27, -0.3], 0.009);
  traco(bloco(0, 1.13, -0.375, 0.23, 0.22, 0.07, 0.03), [[-0.1, 1.19, -0.41], [0, 1.2, -0.415], [0.1, 1.19, -0.41]], 0.005, 0xe0a03a);
  for (const d of LADOS) {
    peca(bloco(d * 0.075, 1.37, -0.358, 0.022, 0.2, 0.012, 0.005), preto, [d * 0.075 - 0.03, 1.25, -0.39], [d * 0.075 + 0.03, 1.49, -0.33], 0.0055);
    peca(bloco(d * 0.075, 1.315, -0.368, 0.036, 0.03, 0.012, 0.005), metal, [d * 0.075 - 0.03, 1.28, -0.39], [d * 0.075 + 0.03, 1.35, -0.34], 0.0048, { contorno: 0.5 });
    // a armação aparece dos lados
    peca(osso([d * 0.15, 0.96, -0.135], [d * 0.15, 1.52, -0.135], 0.011, 0.011), metal, [d * 0.15 - 0.03, 0.93, -0.17], [d * 0.15 + 0.03, 1.55, -0.1], 0.006);
  }
  // cantil de um lado, corda do outro
  peca(une(0.012, osso([-0.225, 1.02, -0.24], [-0.225, 1.17, -0.24], 0.043, 0.043), osso([-0.225, 1.19, -0.24], [-0.225, 1.235, -0.24], 0.02, 0.02)), 0x3a6a8c, [-0.29, 0.95, -0.31], [-0.16, 1.27, -0.17], 0.0085);
  peca(osso([-0.225, 1.235, -0.24], [-0.225, 1.25, -0.24], 0.024, 0.024), metal, [-0.27, 1.2, -0.29], [-0.18, 1.29, -0.19], 0.006, { contorno: 0.6 });
  const anel = (x, y, z) => { const r = hypot((y - 1.2) * 0.72, z + 0.25) - 0.066; return (hypot(r, x - 0.215) - 0.021 - 0.0035 * sin(atan2(y - 1.2, z + 0.25) * 22 + x * 120)) * 0.8; };
  peca(anel, 0xd8b26a, [0.17, 1.05, -0.36], [0.26, 1.35, -0.14], 0.0062);
  // colchonete enrolado, embaixo
  peca(osso([-0.17, 0.925, -0.25], [0.17, 0.925, -0.25], 0.062, 0.062), 0x3f7f8c, [-0.25, 0.85, -0.33], [0.25, 1.0, -0.17], 0.0095);
  for (const d of LADOS) peca(corta(osso([-0.3, 0.925, -0.25], [0.3, 0.925, -0.25], 0.067, 0.067), (x) => abs(x - d * 0.1) - 0.012), preto, [d * 0.1 - 0.04, 0.84, -0.34], [d * 0.1 + 0.04, 1.01, -0.16], 0.0075);
}
/** Nível S, da bancada: uma mala de couro com cantoneiras de latão, levada nas costas. */
export function mochilaS(kit) {
  const { peca, traco, em } = kit, couro = 0x5a2f24, claro = 0x8c4a30, escuro = 0x2a1512, forro = 0x7a4fa8;
  alcas(kit, escuro, OURO, 0.027, 0.03);
  em('tronco');
  const corpo = bloco(0, 1.19, -0.255, 0.42, 0.52, 0.2, 0.035);
  peca(corpo, couro, [-0.24, 0.9, -0.4], [0.24, 1.48, -0.1], 0.0115);
  // a emenda da tampa, com o forro aparecendo
  peca(corta(infla(corpo, 0.004), (x, y, z) => abs(z + 0.25) - 0.009), forro, [-0.25, 0.9, -0.3], [0.25, 1.48, -0.2], 0.0075, { contorno: 0.4 });
  for (const y of [1.05, 1.33]) peca(corta(infla(corpo, 0.009), (x, py) => abs(py - y) - 0.02), claro, [-0.25, y - 0.05, -0.41], [0.25, y + 0.05, -0.1], 0.008);
  for (const y of [1.05, 1.33]) peca(bloco(0, y, -0.368, 0.07, 0.052, 0.016, 0.006), OURO, [-0.06, y - 0.05, -0.39], [0.06, y + 0.05, -0.34], 0.005, { contorno: 0.5 });
  for (const d of LADOS) for (const y of [0.955, 1.425]) peca(une(0.004, bloco(d * 0.19, y, -0.335, 0.06, 0.06, 0.055, 0.02), elipse(d * 0.19, y, -0.362, 0.014, 0.014, 0.01)), OURO, [d * 0.19 - 0.05, y - 0.05, -0.39], [d * 0.19 + 0.05, y + 0.05, -0.29], 0.006, { contorno: 0.6 });
  peca(tira(0.004, osso([-0.055, 1.475, -0.25], [0.055, 1.475, -0.25], 0.032, 0.032), osso([-0.045, 1.462, -0.34], [0.045, 1.462, -0.16], 0.016, 0.016)), escuro, [-0.11, 1.42, -0.3], [0.11, 1.53, -0.2], 0.006);
  peca(bloco(0, 1.19, -0.362, 0.13, 0.09, 0.012, 0.005), 0xe8dcc0, [-0.09, 1.13, -0.38], [0.09, 1.25, -0.34], 0.006, { contorno: 0.4 });
  for (const y of [1.21, 1.18]) traco(bloco(0, 1.19, -0.362, 0.13, 0.09, 0.012, 0.005), [[-0.045, y, -0.38], [0, y, -0.38], [0.045, y, -0.38]], 0.0024, 0x35201a);
}
/** Nível S+, da bancada: o baú do primeiro hóspede, de laca preta e ouro. */
function mochilaSMais(kit) {
  const { peca, em } = kit, laca = 0x1f1a24, vinho = 0x7e1f2e, ouro = 0xe2b23c, escuro = 0x120e12;
  alcas(kit, vinho, ouro, 0.029, 0.031);
  peca(corta(infla(TRONCO, 0.032), (x, y, z) => max(abs(y - 1.255) - 0.012, abs(x) - 0.12, -z)), vinho, [-0.14, 1.23, 0], [0.14, 1.28, 0.19], 0.0055);
  em('tronco');
  // a tampa é abaulada, como a dos baús antigos
  const corpo = bloco(0, 1.13, -0.27, 0.46, 0.46, 0.23, 0.02), tampa = corta(osso([-0.215, 1.35, -0.27], [0.215, 1.35, -0.27], 0.118, 0.118), (x, y) => max(1.362 - y, abs(x) - 0.23));
  peca(corpo, laca, [-0.26, 0.87, -0.42], [0.26, 1.4, -0.12], 0.0115);
  peca(tampa, vinho, [-0.26, 1.34, -0.42], [0.26, 1.5, -0.12], 0.0105);
  const todo = une(0.004, corpo, tampa);
  for (const x of [-0.13, 0.13]) peca(corta(infla(todo, 0.01), (px) => abs(px - x) - 0.017), ouro, [x - 0.04, 0.87, -0.43], [x + 0.04, 1.52, -0.12], 0.0075);
  peca(corta(infla(corpo, 0.009), (x, y) => abs(y - 0.925) - 0.018), ouro, [-0.26, 0.88, -0.43], [0.26, 0.97, -0.12], 0.0075);
  // a fechadura, em forma de sol
  const sol = (x, y, z) => { const r = hypot(x, y - 1.27), a = atan2(y - 1.27, x); return max((r - 0.045 - 0.012 * cos(a * 10)) * 0.8, abs(z + 0.392) - 0.012); };
  peca(sol, ouro, [-0.08, 1.19, -0.42], [0.08, 1.35, -0.36], 0.005);
  peca(une(0.002, elipse(0, 1.278, -0.405, 0.011, 0.011, 0.007), bloco(0, 1.258, -0.405, 0.009, 0.03, 0.012, 0.003)), escuro, [-0.03, 1.22, -0.42], [0.03, 1.3, -0.39], 0.0035, { contorno: 0 });
  for (const d of LADOS) {
    peca(elipse(d * 0.2, 0.905, -0.35, 0.034, 0.034, 0.034), ouro, [d * 0.2 - 0.05, 0.86, -0.4], [d * 0.2 + 0.05, 0.95, -0.3], 0.0065);
    peca(osso([d * 0.243, 1.18, -0.33], [d * 0.243, 1.18, -0.21], 0.018, 0.018), vinho, [d * 0.243 - 0.03, 1.15, -0.36], [d * 0.243 + 0.03, 1.21, -0.18], 0.006);
  }
  // o mapa enrolado, em cima
  peca(osso([-0.17, 1.497, -0.27], [0.17, 1.497, -0.27], 0.036, 0.036), 0xe8dcc0, [-0.23, 1.45, -0.32], [0.23, 1.54, -0.22], 0.008);
  for (const d of LADOS) peca(corta(osso([-0.3, 1.497, -0.27], [0.3, 1.497, -0.27], 0.041, 0.041), (x) => abs(x - d * 0.09) - 0.01), ouro, [d * 0.09 - 0.03, 1.44, -0.33], [d * 0.09 + 0.03, 1.55, -0.21], 0.006);
}
export { mochilaSMais as 'mochilaS+' };

import * as T from 'three';
import type { Estilo } from '../regras/armas';
import type { Item } from '../regras/itens';
import { Construtor } from './quadrinho';

const M = 0x9aa3a8, LAMINA = 0xc9cdd2, MAD = 0xa8682f, OURO = 0xd0a040, PRETO = 0x24262b, VERM = 0xc23038, CREME = 0xe8e2d4, PRATA = 0xe4dcf5, ROXO = 0x4c2c78, NEGRO = 0x1d1822, FERRO = 0x33303a;
const DEITADO: [number, number, number] = [0, 0, Math.PI / 2];
type Desenho = (c: Construtor) => void;
/** De perto, em pé, com o cabo para baixo. */
const DE_PERTO: Record<string, Desenho> = {
  'equilibrada/Kit': (c) => c.cilindro(0.035, 0.035, 1.6, 0xb98a55, 0, 0.1, 0),
  'equilibrada/C': (c) => c.cilindro(0.11, 0.05, 1.3, 0xb98a55, 0, 0.15, 0).cilindro(0.055, 0.055, 0.35, 0x50301e, 0, -0.62, 0).esfera(0.07, 0xb98a55, 0, -0.82, 0),
  'equilibrada/B': (c) => c.cilindro(0.045, 0.045, 1.4, VERM, 0, 0, 0).caixa(0.26, 0.08, 0.1, VERM, 0.09, 0.72, 0, { giro: [0, 0, -0.35] }).caixa(0.12, 0.14, 0.12, VERM, 0.03, -0.72, 0, { giro: [0, 0, 0.4] }),
  'equilibrada/A': (c) => c.cilindro(0.045, 0.055, 1.5, MAD, 0, 0, 0).caixa(0.34, 0.26, 0.09, VERM, 0.13, 0.58, 0).caixa(0.12, 0.42, 0.07, LAMINA, 0.35, 0.58, 0),
  // as da bancada: prata e roxo no S, ouro e preto no S+
  'equilibrada/S': (c) => c.cilindro(0.045, 0.055, 1.5, ROXO, 0, 0, 0).cilindro(0.06, 0.06, 0.12, PRATA, 0, -0.68, 0).caixa(0.3, 0.24, 0.1, PRATA, 0.1, 0.58, 0).caixa(0.12, 0.5, 0.07, LAMINA, 0.33, 0.58, 0).caixa(0.05, 0.14, 0.12, ROXO, 0.1, 0.58, 0).esfera(0.06, PRATA, 0, 0.8, 0),
  'equilibrada/S+': (c) => c.cilindro(0.045, 0.055, 1.6, NEGRO, 0, 0, 0).cilindro(0.065, 0.065, 0.1, OURO, 0, -0.75, 0).cilindro(0.06, 0.06, 0.08, OURO, 0, 0.2, 0).caixa(0.28, 0.2, 0.11, OURO, 0, 0.62, 0).caixa(0.1, 0.52, 0.06, LAMINA, 0.28, 0.62, 0).caixa(0.1, 0.52, 0.06, LAMINA, -0.28, 0.62, 0).cilindro(0.001, 0.05, 0.22, OURO, 0, 0.88, 0),
  'rapida/S': (c) => c.caixa(0.14, 0.7, 0.025, LAMINA, 0, 0.38, 0).caixa(0.02, 0.62, 0.035, PRATA, -0.07, 0.38, 0).caixa(0.12, 0.58, 0.07, ROXO, 0.12, -0.24, 0, { giro: [0, 0, 0.42] }).cilindro(0.035, 0.035, 0.1, PRATA, 0.01, 0.03, 0, { giro: [Math.PI / 2, 0, 0] }),
  'rapida/S+': (c) => c.cilindro(0.004, 0.06, 0.85, LAMINA, 0, 0.42, 0, { escala: [1, 1, 0.4] }).caixa(0.3, 0.05, 0.07, OURO, 0, 0, 0).cilindro(0.045, 0.035, 0.42, NEGRO, 0, -0.24, 0).esfera(0.065, OURO, 0, -0.48, 0).esfera(0.035, 0xc23038, 0, 0.0, -0.04),
  'pesada/S': (c) => c.cilindro(0.045, 0.05, 1.5, ROXO, 0, -0.05, 0).caixa(0.66, 0.34, 0.34, FERRO, 0, 0.7, 0).caixa(0.08, 0.37, 0.37, PRATA, -0.2, 0.7, 0).caixa(0.08, 0.37, 0.37, PRATA, 0.2, 0.7, 0).cilindro(0.065, 0.065, 0.1, PRATA, 0, -0.76, 0),
  'pesada/S+': (c) => c.cilindro(0.05, 0.05, 1.1, NEGRO, 0, -0.15, 0).torno([[0, 0], [0.3, 0.02], [0.33, 0.08], [0.24, 0.2], [0.17, 0.42], [0.1, 0.52], [0, 0.54]], OURO, 0, 0.38, 0).cilindro(0.27, 0.27, 0.03, NEGRO, 0, 0.51, 0).esfera(0.09, OURO, 0, 0.36, 0).esfera(0.07, OURO, 0, -0.72, 0),
  'longa/S': (c) => c.cilindro(0.004, 0.035, 1.75, LAMINA, 0, 0.42, 0).cilindro(0.12, 0.05, 0.08, PRATA, 0, -0.48, 0).cilindro(0.032, 0.032, 0.42, ROXO, 0, -0.74, 0).esfera(0.055, PRATA, 0, -0.98, 0),
  'longa/S+': (c) => { c.cilindro(0.045, 0.045, 2.05, NEGRO, 0, 0, 0).cilindro(0.06, 0.06, 0.1, OURO, 0, 0.9, 0).esfera(0.12, OURO, 0, 1.12, 0).cilindro(0.001, 0.06, 0.24, LAMINA, 0, 1.34, 0).cilindro(0.06, 0.06, 0.14, OURO, 0, -0.98, 0); for (let i = 0; i < 6; i++) c.esfera(0.035, 0xc23038, Math.cos(i * 1.047) * 0.115, 1.12, Math.sin(i * 1.047) * 0.115); },
  'rapida/C': (c) => { for (const d of [-1, 1]) c.caixa(0.07, 0.75, 0.03, LAMINA, d * 0.05, 0.35, d * 0.02, { giro: [0, 0, d * 0.09] }).peca(new T.TorusGeometry(0.13, 0.035, 10, 28), OURO, d * 0.15, -0.3, 0); c.cilindro(0.04, 0.04, 0.09, OURO, 0, 0.02, 0, { giro: [Math.PI / 2, 0, 0] }); },
  'rapida/B': (c) => c.caixa(0.15, 0.62, 0.025, LAMINA, 0, 0.36, 0).caixa(0.11, 0.62, 0.06, 0x7a3b3b, 0.13, -0.24, 0, { giro: [0, 0, 0.45] }).cilindro(0.03, 0.03, 0.09, OURO, 0.01, 0.03, 0, { giro: [Math.PI / 2, 0, 0] }),
  'rapida/A': (c) => c.caixa(0.17, 0.75, 0.03, LAMINA, 0.02, 0.3, 0).caixa(0.12, 0.14, 0.03, LAMINA, 0, 0.7, 0, { giro: [0, 0, 0.5] }).caixa(0.1, 0.42, 0.07, PRETO, 0, -0.3, 0),
  'pesada/C': (c) => c.cilindro(0.21, 0.21, 0.85, VERM, 0, -0.1, 0).esfera(0.21, VERM, 0, 0.33, 0, { escala: [1, 0.6, 1] }).cilindro(0.06, 0.07, 0.18, PRETO, 0, 0.52, 0).caixa(0.34, 0.05, 0.08, PRETO, 0.08, 0.63, 0).capsula(0.03, 0.55, PRETO, 0.28, 0.2, 0).caixa(0.24, 0.24, 0.02, CREME, 0, -0.05, 0.215),
  'pesada/B': (c) => c.cilindro(0.045, 0.05, 1.5, MAD, 0, -0.05, 0).caixa(0.6, 0.3, 0.3, M, 0, 0.7, 0),
  'pesada/A': (c) => { c.cilindro(0.045, 0.05, 1.2, OURO, 0, -0.1, 0).cilindro(0.24, 0.24, 0.1, OURO, 0, -0.72, 0).esfera(0.2, OURO, 0, 0.55, 0).cilindro(0.1, 0.14, 0.2, OURO, 0, 0.36, 0); for (let i = 0; i < 6; i++) c.esfera(0.05, CREME, Math.cos(i * 1.047) * 0.2, 0.55, Math.sin(i * 1.047) * 0.2); },
  'longa/C': (c) => c.cilindro(0.03, 0.03, 1.9, M, 0, 0.1, 0).caixa(0.3, 0.13, 0.1, M, 0.12, 1.08, 0, { giro: [0, 0, 0.12] }).cilindro(0.045, 0.045, 0.4, PRETO, 0, -0.68, 0),
  'longa/B': (c) => c.cilindro(0.045, 0.045, 2.1, OURO, 0, 0.1, 0).esfera(0.11, OURO, 0, 1.2, 0).caixa(0.3, 0.06, 0.06, OURO, 0.12, 0.97, 0).caixa(0.06, 0.22, 0.06, OURO, 0.25, 1.07, 0),
  'longa/A': (c) => c.cilindro(0.04, 0.04, 2.1, MAD, 0, 0.05, 0).cilindro(0.001, 0.09, 0.32, LAMINA, 0, 1.26, 0).cilindro(0.06, 0.06, 0.1, OURO, 0, 1.07, 0),
};
/** À distância, com o cano para a esquerda. O nível muda o metal e a madeira. */
const DE_FOGO: Record<string, (c: Construtor, metal: number, cabo: number) => void> = {
  revolver: (c, m, k) => { c.cilindro(0.055, 0.055, 0.7, m, -0.38, 0.2, 0, { giro: DEITADO }).cilindro(0.13, 0.13, 0.28, m, 0.08, 0.17, 0, { giro: DEITADO }).caixa(0.3, 0.2, 0.12, m, 0.24, 0.16, 0).caixa(0.18, 0.5, 0.13, k, 0.42, -0.18, 0, { giro: [0, 0, 0.35] }).peca(new T.TorusGeometry(0.09, 0.02, 10, 28), m, 0.18, -0.02, 0); },
  espingarda: (c, m, k) => { for (const y of [0.05, 0.16]) c.cilindro(0.05, 0.05, 1.15, m, -0.45, y, 0, { giro: DEITADO }); c.caixa(0.55, 0.12, 0.13, k, -0.3, -0.03, 0).caixa(0.3, 0.24, 0.13, m, 0.24, 0.08, 0).caixa(0.6, 0.2, 0.12, k, 0.66, -0.06, 0, { giro: [0, 0, -0.28] }).peca(new T.TorusGeometry(0.08, 0.018, 10, 28), m, 0.28, -0.1, 0); },
  pregos: (c, m) => { c.caixa(0.75, 0.26, 0.2, OURO, -0.05, 0.2, 0).caixa(0.18, 0.34, 0.12, PRETO, -0.47, 0.12, 0).caixa(0.17, 0.5, 0.15, PRETO, 0.24, -0.15, 0, { giro: [0, 0, 0.2] }).caixa(0.5, 0.12, 0.1, m, -0.14, -0.2, 0, { giro: [0, 0, 0.32] }).cilindro(0.07, 0.07, 0.12, PRETO, 0.38, 0.2, 0, { giro: DEITADO }); },
  // os braços abrem para os lados
  besta: (c, m, k) => { c.caixa(1.25, 0.12, 0.13, k, 0.1, 0, 0).caixa(0.4, 0.22, 0.12, k, 0.68, -0.08, 0, { giro: [0, 0, -0.2] }).cilindro(0.02, 0.02, 0.95, CREME, -0.2, 0.1, 0, { giro: DEITADO }).cilindro(0.055, 0.001, 0.16, M, -0.72, 0.1, 0, { giro: DEITADO }); for (const d of [-1, 1]) c.caixa(0.07, 0.07, 0.62, m, -0.36, 0.05, d * 0.33, { giro: [0, d * 0.35, 0] }); },
};
const METAL: Record<string, [number, number]> = { C: [0x8a7a68, 0x7a5230], B: [M, MAD], A: [0x4a525a, 0x50301e], S: [PRATA, ROXO], 'S+': [OURO, NEGRO] };

/** A arma como fica na mão: o personagem segura pela origem, e -z é a frente dele. */
export function armaNaMao(i: Item): T.Group {
  const { classe, nivel, estilo } = i.peca!;
  const fora = new T.Group();
  const g = new T.Group();
  const c = new Construtor();
  fora.add(g);
  if (classe === 'corpo') {
    (DE_PERTO[`${(estilo as Estilo | undefined) ?? 'equilibrada'}/${nivel}`] ?? DE_PERTO['equilibrada/Kit']!)(c);
    const s = estilo === 'rapida' ? 0.42 : estilo === 'longa' ? 0.72 : 0.55;
    g.scale.setScalar(s);
    g.rotation.x = -Math.PI / 2;
    const cabo = estilo === 'rapida' ? -0.3 : estilo === 'longa' ? -0.45 : -0.55;
    g.position.set(0, -0.02, cabo * s);
  } else {
    const [metal, cabo] = METAL[nivel]!;
    DE_FOGO[estilo ?? 'revolver']!(c, metal, cabo);
    // o cano segue o braço, e o cabo fica na mão
    const s = 0.5;
    const [px, py] = estilo === 'espingarda' || estilo === 'besta' ? [0.4, -0.04] : estilo === 'pregos' ? [0.24, -0.15] : [0.4, -0.12];
    g.matrixAutoUpdate = false;
    g.matrix.makeBasis(new T.Vector3(0, 1, 0), new T.Vector3(0, 0, -1), new T.Vector3(-1, 0, 0)).scale(new T.Vector3(s, s, s)).setPosition(0, -px * s, py * s);
  }
  c.montar(g);
  return fora;
}

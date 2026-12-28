import * as T from 'three';
import type { Construtor } from './quadrinho';

/** Peças que se repetem nos móveis e nas paredes. A frente é -z, como em `Construtor.em`. */
export const TINTAS = { madeira: 0x74482b, escura: 0x50301e, porta: 0x855030, painel: 0x68412a, ouro: 0xc0923f, creme: 0xe8e2d4, vidro: 0xffe8c0 };
const { madeira, escura, porta, ouro } = TINTAS;

/** Folha de porta ou de móvel, com quadros em relevo dos dois lados ou só na frente. O centro fica em (x, y, z). */
export function folhaEntalhada(c: Construtor, l: number, a: number, e: number, x: number, y: number, z: number, o: { cor?: number; moldura?: number; colunas?: number; linhas?: readonly number[]; costas?: boolean } = {}): void {
  const { cor = porta, moldura = escura, colunas = 2, linhas = [0.42, 0.58], costas = false } = o;
  c.caixa(l, a, e, cor, x, y, z);
  const borda = Math.min(0.09, l * 0.14), lq = (l - borda * (colunas + 1)) / colunas, util = a - borda * (linhas.length + 1);
  let base = y - a / 2 + borda;
  for (const parte of linhas) {
    const aq = util * parte;
    for (let i = 0; i < colunas; i++) {
      const cx = x - l / 2 + borda + lq / 2 + i * (lq + borda), cy = base + aq / 2;
      for (const s of costas ? [-1, 1] : [-1]) c.caixa(lq, aq, 0.012, moldura, cx, cy, z + s * (e / 2 + 0.002), { traco: 0.007 }).caixa(lq - 0.06, aq - 0.06, 0.03, cor, cx, cy, z + s * (e / 2 + 0.002), { traco: 0.006 });
    }
    base += aq + borda;
  }
}
/** Maçaneta de bola com espelho, na frente da folha. */
export function macaneta(c: Construtor, x: number, y: number, z: number, s = -1): void {
  c.caixa(0.06, 0.2, 0.014, ouro, x, y, z + s * 0.006, { traco: 0.006 }).torno([[0, 0], [0.016, 0.004], [0.014, 0.028], [0.03, 0.045], [0.034, 0.062], [0.022, 0.078], [0, 0.082]], ouro, x, y + 0.02, z + s * 0.01, { giro: [s < 0 ? -Math.PI / 2 : Math.PI / 2, 0, 0], traco: 0.007 });
}
export const peTorneado = (c: Construtor, a: number, x: number, z: number, cor = madeira, g = 1, base = 0): void => void c.torno(([[0, 0], [0.022, 0], [0.026, 0.04], [0.014, 0.1], [0.02, 0.3], [0.03, 0.5], [0.018, 0.64], [0.03, 0.69], [0.018, 0.73], [0.03, 0.81], [0.03, 1]] as const).map(([r, h]) => [r * g, h * a] as const), cor, x, base, z, { traco: 0.008 });
/** Abajur de mesa, com a cúpula acesa. `s`: tamanho. */
export function abajur(c: Construtor, x: number, y: number, z: number, s = 1, cor = TINTAS.vidro): void {
  c.torno(([[0, 0], [0.075, 0], [0.078, 0.012], [0.03, 0.03], [0.014, 0.06], [0.026, 0.11], [0.03, 0.14], [0.012, 0.2], [0.012, 0.27]] as const).map(([r, h]) => [r * s, h * s] as const), ouro, x, y, z, { traco: 0.008 });
  c.torno(([[0.145, 0], [0.14, 0.02], [0.1, 0.13], [0.07, 0.19], [0.004, 0.19]] as const).map(([r, h]) => [r * s, h * s] as const), cor, x, y + 0.23 * s, z, { luminoso: true, traco: 0.009 }, true);
}
/** Cúpula de vidro de parede ou de teto, com a boca para cima. */
export const tulipa = (c: Construtor, x: number, y: number, z: number, cor = TINTAS.vidro, s = 1, giro?: [number, number, number]): void => void c.torno(([[0.004, 0], [0.034, 0.004], [0.078, 0.045], [0.088, 0.095], [0.062, 0.145], [0.09, 0.2], [0.082, 0.2], [0.05, 0.15], [0.004, 0.13]] as const).map(([r, h]) => [r * s, h * s] as const), cor, x, y, z, { luminoso: true, traco: 0.009, ...(giro && { giro }) });
/** Arandela de braço curvo, com a parede atrás dela em +z. */
export function arandelaDeVidro(c: Construtor, x: number, z: number, cor = TINTAS.vidro): void {
  c.torno([[0, 0], [0.06, 0], [0.062, 0.012], [0.04, 0.024], [0, 0.03]], ouro, x, 1.86, z, { giro: [-Math.PI / 2, 0, 0], traco: 0.007 })
    .tubo([[0, 1.86, 0.0], [0, 1.78, -0.08], [0, 1.8, -0.16], [0, 1.91, -0.175]], 0.012, ouro, x, 0, z, { traco: 0.007 })
    .torno([[0, 0], [0.042, 0.006], [0.03, 0.03], [0.02, 0.04]], ouro, x, 1.9, z - 0.175, { traco: 0.007 });
  tulipa(c, x, 1.93, z - 0.175, cor);
}
/** Planta de folhas compridas e curvas. */
export function folhagem(c: Construtor, x: number, y: number, z: number, s = 1, n = 11, cores: readonly [number, number] = [0x4c8a4a, 0x3a6f3e]): void {
  for (let i = 0; i < n; i++) {
    const al = (0.42 + (i % 4) * 0.1) * s, f = new T.Shape();
    f.moveTo(0, 0); f.bezierCurveTo(0.075 * s, al * 0.3, 0.065 * s, al * 0.75, 0, al); f.bezierCurveTo(-0.065 * s, al * 0.75, -0.075 * s, al * 0.3, 0, 0);
    const g = new T.ExtrudeGeometry(f, { depth: 0.006, bevelEnabled: false, curveSegments: 6 }), q = g.getAttribute('position');
    for (let k = 0; k < q.count; k++) { const h = q.getY(k) / al; q.setZ(k, q.getZ(k) + h * h * al * 0.62); }
    g.computeVertexNormals();
    g.setIndex(Array.from({ length: q.count }, (_, k) => k));
    c.peca(g, cores[i % 2]!, x, y, z, { giro: [0, i * 2.4, 0], traco: 0.007 }, undefined, true);
  }
}
/** Vaso de cerâmica com a planta. */
export function vasoComPlanta(c: Construtor, x: number, z: number, cor = 0x3f7fa8): void {
  c.torno([[0, 0], [0.12, 0], [0.13, 0.02], [0.1, 0.06], [0.18, 0.2], [0.2, 0.32], [0.16, 0.44], [0.185, 0.5], [0.17, 0.51], [0.13, 0.46], [0, 0.46]], cor, x, 0, z);
  c.torno([[0.196, 0.24], [0.206, 0.25], [0.206, 0.27], [0.202, 0.28]], TINTAS.creme, x, 0, z, { traco: 0 });
  folhagem(c, x, 0.46, z, 1.15, 13);
}
export function cadeira(c: Construtor, x: number, z: number, giro: number, estofo: number): void {
  // sem `em`: já pode estar dentro de um móvel virado
  const s = Math.sin(giro), k = Math.cos(giro), p = (dx: number, dz: number): [number, number] => [x + dx * k + dz * s, z - dx * s + dz * k];
  const [ex, ez] = p(0, 0.19), [bx, bz] = p(0, 0);
  c.caixa(0.44, 0.07, 0.42, estofo, bx, 0.46, bz, { giro: [0, giro, 0], macio: 0.03, estampa: 'tecido' }).caixa(0.4, 0.46, 0.05, madeira, ex, 0.78, ez, { giro: [0, giro, 0] }).caixa(0.3, 0.3, 0.07, estofo, ex, 0.79, ez, { giro: [0, giro, 0], macio: 0.03, traco: 0.007, estampa: 'tecido' });
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) { const [px, pz] = p(dx * 0.17, dz * 0.16); peTorneado(c, 0.43, px, pz, madeira, 0.9); }
}

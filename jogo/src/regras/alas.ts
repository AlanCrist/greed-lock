import { encosta, type Ponto } from './geometria';
import { PAINEL, PORTAS_DAS_ALAS } from './hospital';
import { CAIXAS_DAS_ALAS, areaEm } from './mapa';
import type { Caixa } from './geometria';
import type { Sorteio } from './recipientes';

/** As três alas do andar do meio (D-54, D-224): o painel do Posto abre uma e tranca as outras. */
export interface Alas {
  aberta: number;
  /** A que o painel está abrindo, e quanto falta. */
  trocando?: { para: number; falta: number };
  /** De 0, fechada, a 1. */
  abertura: number[];
  /** Segundos em que a porta fica aberta para quem passou por ela: a equipe, ou a barra de pânico. */
  passa: number[];
}
export const ALA = { troca: 3, barra: 4, equipe: 2.6, ruidoDaBarra: 10, estrondo: 8, alcance: 1.3 };
export const novasAlas = (r: Sorteio): Alas => { const aberta = Math.floor(r() * 3); return { aberta, abertura: [0, 1, 2].map((i) => (i === aberta ? 1 : 0)), passa: [0, 0, 0] }; };
export function pedirAla(a: Alas, i: number): boolean {
  if (a.trocando || a.aberta === i) return false;
  a.trocando = { para: i, falta: ALA.troca };
  return true;
}
/** `quem`: a porta nunca se fecha em cima de alguém. Devolve a ala que o painel acabou de abrir. */
export function atualizarAlas(a: Alas, quem: readonly Ponto[], dt: number): number | undefined {
  let abriu: number | undefined;
  if (a.trocando && (a.trocando.falta -= dt) <= 0) { abriu = a.aberta = a.trocando.para; delete a.trocando; }
  for (const i of [0, 1, 2]) {
    a.passa[i] = Math.max(0, a.passa[i]! - dt);
    const livre = a.aberta === i || a.passa[i]! > 0;
    if (!livre && quem.some((p) => encosta(p, 0.45, CAIXAS_DAS_ALAS[i]!))) continue;
    a.abertura[i] = Math.max(0, Math.min(1, a.abertura[i]! + (livre ? dt : -dt) / 0.5));
  }
  return abriu;
}
export const alaFechada = (a: Alas, i: number): boolean => a.abertura[i]! < 0.6;
export const alasFechadas = (a: Alas): Caixa[] => CAIXAS_DAS_ALAS.filter((_, i) => alaFechada(a, i));
/** A porta de ala trancada em frente. `dentro`: do lado em que há barra de pânico. */
export function alaPerto(a: Alas, p: Ponto, giro: number): { ala: number; dentro: boolean } | undefined {
  for (const [i, o] of PORTAS_DAS_ALAS.entries()) {
    if (!alaFechada(a, i)) continue;
    const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 1;
    if (d < ALA.alcance + 0.4 && (o.giro ? Math.abs(dx) : Math.abs(dz)) < ALA.alcance && (-Math.sin(giro) * dx - Math.cos(giro) * dz) / d > 0.4) return { ala: i, dentro: areaEm(p)?.ala === i };
  }
  return undefined;
}
export const painelPerto = (p: Ponto, giro: number): boolean => {
  const dx = PAINEL.x - p.x, dz = PAINEL.z - p.z;
  return Math.abs(dx) < 1.6 && Math.abs(dz) < 1.9 && (-Math.sin(giro) * dx - Math.cos(giro) * dz) / (Math.hypot(dx, dz) || 1) > 0.5;
};
/** A ala cuja porta trancada o trecho atravessa. */
export function alaNoTrecho(a: Alas, de: Ponto, ate: Ponto): number | undefined {
  const i = PORTAS_DAS_ALAS.findIndex((o, k) => {
    if (!alaFechada(a, k)) return false;
    const [p, q, u, v, w] = o.giro ? [de.x - o.x, ate.x - o.x, de.z, ate.z, o.z] : [de.z - o.z, ate.z - o.z, de.x, ate.x, o.x];
    return p * q <= 0 && p !== q && Math.abs(u + ((v - u) * p) / (p - q) - w) < o.largura / 2 + 0.1;
  });
  return i < 0 ? undefined : i;
}

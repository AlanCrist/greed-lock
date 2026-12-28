import type { Ponto } from './geometria';
import type { Andar } from './mapa';
import type { Sorteio } from './recipientes';

/** As duas saídas da entrada, e a do Corredor 200 (D-119). `ponto` é onde o jogador fica para usá-la. */
export const SAIDAS: { nome: string; onde: string; ponto: Ponto; area: string; frente: number }[] = [
  { nome: 'porta giratória', onde: 'na entrada do Saguão', ponto: { x: 0, z: 8.2 }, area: 'saguao', frente: Math.PI },
  { nome: 'porta de entregas', onde: 'no fundo do Corredor 100', ponto: { x: -0.75, z: -13.35 }, area: 'corredor-100', frente: 0 },
  { nome: 'escada de incêndio', onde: 'do outro lado do Corredor 200', ponto: { x: 1.5, z: -76.1 }, area: 'corredor-200-norte', frente: 0 },
];
/** Lá embaixo só há uma por enquanto, e ela fica aberta. */
export const SAIDA_DO_MEIO = 2;
/** Na entrada, uma funciona por vez. De tempos em tempos ela se fecha, com aviso, e a outra se abre (D-17, D-34). */
export interface Saidas { ativa: 0 | 1; falta: number; avisou: boolean }
export const TROCA = { minimo: 200, varia: 120, aviso: 25 };
const prazo = (r: Sorteio) => TROCA.minimo + r() * TROCA.varia;
/** Na primeira expedição, a porta giratória fica sempre aberta (D-121). */
export const novasSaidas = (primeira: boolean, r: Sorteio): Saidas =>
  primeira ? { ativa: 0, falta: 1e9, avisou: false } : { ativa: r() < 0.5 ? 0 : 1, falta: prazo(r), avisou: false };

export function atualizarSaidas(s: Saidas, r: Sorteio, dt: number): 'avisa' | 'troca' | undefined {
  s.falta -= dt;
  if (s.falta <= 0) { Object.assign(s, { ativa: 1 - s.ativa, falta: prazo(r), avisou: false }); return 'troca'; }
  if (s.falta <= TROCA.aviso && !s.avisou) { s.avisou = true; return 'avisa'; }
  return undefined;
}
export const funciona = (s: Saidas, i: number): boolean => i === SAIDA_DO_MEIO || i === s.ativa;
export const saidaDoAndar = (s: Saidas, a: Andar): number => (a === 2 ? SAIDA_DO_MEIO : s.ativa);
export function saidaPerto(p: Ponto, giro: number): number | undefined {
  const i = SAIDAS.findIndex((s) => Math.hypot(p.x - s.ponto.x, p.z - s.ponto.z) < 1.3 && Math.cos(giro - s.frente) > 0.3);
  return i < 0 ? undefined : i;
}

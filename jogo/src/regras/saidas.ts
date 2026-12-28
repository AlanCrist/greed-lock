import type { Ponto } from './geometria';
import { SAIDAS_DO_HOSPITAL } from './hospital';
import { ANDARES_DO, andarEm, type Andar, type Lugar } from './mapa';
import type { Sorteio } from './recipientes';

/** Duas saídas na entrada, três no meio e duas no fundo (D-119). `ponto` é onde o jogador fica para usá-la. */
export const SAIDAS: { nome: string; onde: string; ponto: Ponto; area: string; frente: number }[] = [
  { nome: 'porta giratória', onde: 'na entrada do Saguão', ponto: { x: 0, z: 8.2 }, area: 'saguao', frente: Math.PI },
  { nome: 'porta de entregas', onde: 'na Cozinha, atrás do Restaurante', ponto: { x: -13.35, z: -2 }, area: 'cozinha', frente: Math.PI / 2 },
  { nome: 'escada de incêndio', onde: 'do outro lado do Corredor 200', ponto: { x: 4.6, z: -76.1 }, area: 'corredor-200-norte', frente: 0 },
  { nome: 'rampa da lavanderia', onde: 'no fundo da Lavanderia, depois do Salão de baile', ponto: { x: -20.35, z: -85 }, area: 'lavanderia', frente: Math.PI / 2 },
  { nome: 'varanda do salão', onde: 'no fundo do Salão de baile', ponto: { x: -3.5, z: -89.35 }, area: 'salao', frente: 0 },
  { nome: 'porta do elevador', onde: 'no fim do Corredor 000', ponto: { x: 12.3, z: -138.4 }, area: 'corredor-000-c', frente: -Math.PI / 2 },
  { nome: 'passagem da estante', onde: 'na Gerência, atrás dos livros', ponto: { x: 8, z: -151.2 }, area: 'gerencia', frente: 0 },
  ...SAIDAS_DO_HOSPITAL,
];
/** Uma funciona por vez em cada andar. De tempos em tempos ela se fecha, com aviso, e a `proxima` se abre (D-17, D-34). */
export interface Troca { ativa: number; proxima: number; falta: number; avisou: boolean }
/** Só tem os andares do lugar da expedição. */
export type Saidas = Record<Andar, Troca>;
const andaresDe = (s: Saidas): Andar[] => Object.keys(s).map((a) => Number(a) as Andar);
export const TROCA = { minimo: 200, varia: 120, aviso: 25 };
const prazo = (r: Sorteio) => TROCA.minimo + r() * TROCA.varia;
function outra(andar: Andar, menos: number, r: Sorteio): number {
  const quais = SAIDAS.flatMap((s, i) => (i !== menos && andarEm(s.ponto) === andar ? [i] : []));
  return quais[Math.floor(r() * quais.length)]!;
}
const nova = (andar: Andar, r: Sorteio): Troca => {
  const ativa = outra(andar, -1, r);
  return { ativa, proxima: outra(andar, ativa, r), falta: prazo(r), avisou: false };
};
/** Na primeira expedição, a porta giratória fica sempre aberta (D-121). */
export const novasSaidas = (primeira: boolean, r: Sorteio, lugar: Lugar = 'hotel'): Saidas =>
  Object.fromEntries(ANDARES_DO[lugar].map((a) => [a, primeira && a === 1 ? { ativa: 0, proxima: 1, falta: 1e9, avisou: false } : nova(a, r)])) as Saidas;

export function atualizarSaidas(s: Saidas, r: Sorteio, dt: number): { andar: Andar; evento: 'avisa' | 'troca' }[] {
  const saida: { andar: Andar; evento: 'avisa' | 'troca' }[] = [];
  for (const andar of andaresDe(s)) {
    const t = s[andar];
    t.falta -= dt;
    if (t.falta <= 0) { Object.assign(t, { ativa: t.proxima, proxima: outra(andar, t.proxima, r), falta: prazo(r), avisou: false }); saida.push({ andar, evento: 'troca' }); }
    else if (t.falta <= TROCA.aviso && !t.avisou) { t.avisou = true; saida.push({ andar, evento: 'avisa' }); }
  }
  return saida;
}
export const funciona = (s: Saidas, i: number): boolean => andaresDe(s).some((a) => s[a].ativa === i);
export const saidaDoAndar = (s: Saidas, a: Andar): number => s[a].ativa;
export function saidaPerto(p: Ponto, giro: number): number | undefined {
  const i = SAIDAS.findIndex((s) => Math.hypot(p.x - s.ponto.x, p.z - s.ponto.z) < 1.3 && Math.cos(giro - s.frente) > 0.3);
  return i < 0 ? undefined : i;
}

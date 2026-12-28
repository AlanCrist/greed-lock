import type { Ponto } from './geometria';
import { NECROTERIO } from './hospital';
import { GERENCIA, areaEm, type Andar } from './mapa';
import type { Mochila } from './mochila';
import type { EstadoDoQuarto, Evento } from './quartos';

/** A atenção do lugar (D-20): tempo, loot raro, barulho e profundidade em um só estado, sem indicador na tela. */
export interface Atencao {
  /** Parte que só sobe, de 0 a 100. */
  base: number;
  /** Picos de barulho, que passam. */
  pico: number;
  /** De 100 a 0. Só cai ao quebrar uma regra do lugar (D-59), e só volta com calmante (D-193). */
  sanidade: number;
  /** De 1 a 0: a distorção que avisa a quebra de regra (D-63). */
  aviso: number;
}
export const novaAtencao = (): Atencao => ({ base: 0, pico: 0, sanidade: 100, aviso: 0 });

export const LIMITES = { atento: 35, auge: 70 };
/** Por segundo, sem nada raro na mochila: cerca de 15 em 5 minutos na entrada, e mais rápido no fundo (D-20). */
const POR_SEGUNDO: Record<Andar, number> = { 1: 0.05, 2: 0.08, 3: 0.12, 4: 0.06, 5: 0.09, 6: 0.13 };
/** Cada unidade rara acelera a subida. */
const PESO: Record<string, number> = { A: 0.15, S: 0.6, 'S+': 1.2 };
const PICO_SOME = 2.5;
const PICO_MAXIMO = 30;
export const QUEBRA = {
  repetir: { atencao: 25, sanidade: 34 },
  porta: { atencao: 18, sanidade: 20 },
  // só para quem já chegou ao fundo: a atenção sobe muito (D-98)
  telefone: { atencao: 32, sanidade: 25 },
  // as do hospital
  senha: { atencao: 18, sanidade: 20 },
  acordar: { atencao: 20, sanidade: 25 },
  hora: { atencao: 22, sanidade: 30 },
};
export type Regra = keyof typeof QUEBRA;
export type NivelDaAtencao = 'calmo' | 'atento' | 'auge';

/** Na Gerência e no Necrotério, o lugar está sempre no auge, sem que a atenção suba por isso: quem sai de lá volta ao que era. */
export const nivelDaAtencao = (a: Atencao, area?: string): NivelDaAtencao => {
  if (area === GERENCIA.id || area === NECROTERIO) return 'auge';
  const v = a.base + a.pico;
  return v >= LIMITES.auge ? 'auge' : v >= LIMITES.atento ? 'atento' : 'calmo';
};
export const pesoDoLoot = (m: Mochila): number => m.pilhas.reduce((s, p) => s + (PESO[p.item.nivel] ?? 0) * p.n, 0);

/** O mapa sente a sanidade (D-187): falha na primeira quebra e some na segunda. */
export const estadoDoMapa = (sanidade: number): 'inteiro' | 'falha' | 'sumiu' =>
  sanidade >= 100 ? 'inteiro' : sanidade > 60 ? 'falha' : 'sumiu';

/** Quanto um calmante devolve (D-193). A atenção do lugar não volta. */
export const CALMANTE = 35;
export function acalmar(a: Atencao): void { a.sanidade = Math.min(100, a.sanidade + CALMANTE); a.aviso = 0; }

/** `barulho`: de 0 a 1, o do movimento neste instante. */
export function atualizarAtencao(a: Atencao, mochila: Mochila, barulho: number, dt: number, andar: Andar = 1): void {
  a.base = Math.min(100, a.base + POR_SEGUNDO[andar] * (1 + pesoDoLoot(mochila)) * dt);
  const doPasso = barulho * 8;
  a.pico = a.pico < doPasso ? Math.min(doPasso, a.pico + 4 * dt) : Math.max(doPasso, a.pico - PICO_SOME * dt);
  a.aviso = Math.max(0, a.aviso - dt / 4);
}
export function estrondo(a: Atencao, pico: number, base = 0): void {
  a.pico = Math.min(PICO_MAXIMO, a.pico + pico);
  a.base = Math.min(100, a.base + base);
}
export function quebrarRegra(a: Atencao, r: Regra): void {
  // a primeira quebra já deixa o lugar atento, e a base nunca desce: ele não se acalma sozinho (D-189)
  a.base = Math.min(100, Math.max(a.base + QUEBRA[r].atencao, LIMITES.atento + 5));
  a.sanidade = Math.max(0, a.sanidade - QUEBRA[r].sanidade);
  a.aviso = 1;
}

/** Longe o bastante, por tempo o bastante, para a porta contar como esquecida. */
const LONGE = 4.5;
const DEMORA = 1.5;

/** As duas regras do hotel (D-60): não repetir quarto e fechar toda porta que abrir. */
export function conferirRegras(es: readonly EstadoDoQuarto[], eventos: readonly Evento[], p: Ponto, dt: number): Regra[] {
  const quebras: Regra[] = eventos.filter((e) => e.tipo === 'entrou' && e.repetida).map(() => 'repetir');
  const area = areaEm(p)?.id;
  for (const e of es) {
    // só conta a porta que o jogador abriu, e só uma vez até ele fechá-la
    if (!e.aberta || e.dono !== 'jogador' || e.punida) { e.esquecida = 0; continue; }
    const longe = area !== e.quarto.id && Math.hypot(p.x - e.quarto.porta.x, p.z - e.quarto.porta.z) > LONGE;
    e.esquecida = longe ? e.esquecida + dt : 0;
    if (e.esquecida < DEMORA) continue;
    e.punida = true;
    quebras.push('porta');
  }
  return quebras;
}

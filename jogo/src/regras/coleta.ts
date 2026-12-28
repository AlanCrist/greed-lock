import { caixa, type Caixa } from './geometria';
import type { Item } from './itens';
import { MOVEIS, areaEm, lugarEm, type Lugar } from './mapa';
import { guardar, type Mochila } from './mochila';
import type { Sorteio } from './recipientes';

/** Os itens genéricos: 99 por espaço, e só vêm dos móveis de coleta (D-192, D-215). */
const generico = (id: string, tipo: string, nome: string, valor: number): Item => ({ id: `generico/${id}`, tema: 'Genérico', tipo, curto: tipo, nome, largura: 1, altura: 1, nivel: 'C', valor, pilha: 99 });
export const SELO = generico('selo', 'Selo de carta', 'Do hotel, sem carimbo', 2);
export const BOTAO = generico('botao', 'Botão de uniforme', 'De latão, com o brasão', 4);
export const MARCADOR = generico('marcador', 'Marcador de livro', 'De fita, com borla', 6);
export const PINGENTE = generico('pingente', 'Pingente de cristal', 'De um lustre que não está aqui', 8);
export const GENERICOS = [SELO, BOTAO, MARCADOR, PINGENTE];

export type TipoDeColeta = 'escaninho' | 'roupeiro' | 'livreiro' | 'cristaleira';
/** O item de cada móvel e o outro do mesmo andar (D-216). */
const DA: Record<TipoDeColeta, [Item, Item]> = { escaninho: [SELO, BOTAO], roupeiro: [BOTAO, SELO], livreiro: [MARCADOR, PINGENTE], cristaleira: [PINGENTE, MARCADOR] };
export const NOME_DA_COLETA: Record<TipoDeColeta, string> = { escaninho: 'Escaninho', roupeiro: 'Roupeiro', livreiro: 'Estante', cristaleira: 'Cristaleira' };
export const COLETA = { min: 8, max: 20, outro: 0.25 };
export const ehDeColeta = (tipo: string): tipo is TipoDeColeta => tipo in DA;

/** Aberto, com o conteúdo à vista. Fica vazio depois de coletado. */
export interface Coleta { id: number; tipo: TipoDeColeta; caixa: Caixa; area: string; item: Item; n: number }

export function novasColetas(r: Sorteio, lugar: Lugar = 'hotel'): Coleta[] {
  return MOVEIS.filter((m) => lugarEm(m) === lugar).flatMap((m, id) => {
    if (!ehDeColeta(m.tipo)) return [];
    const item = DA[m.tipo][r() < COLETA.outro ? 1 : 0];
    return [{ id, tipo: m.tipo, caixa: caixa(m.x, m.z, m.largura, m.profundidade, m.altura), area: areaEm(m)!.id, item, n: COLETA.min + Math.floor(r() * (COLETA.max - COLETA.min + 1)) }];
  });
}
/** Vai tudo de uma vez para a mochila. O que não couber fica no móvel. Devolve quantos vieram. */
export function coletar(c: Coleta, m: Mochila): number {
  const vieram = c.n - guardar(m, { item: c.item, n: c.n });
  c.n -= vieram;
  return vieram;
}

import { caixa, type Ponto } from './geometria';
import type { Item } from './itens';
import { areaEm } from './mapa';
import { guardar, novaMochila, tirar, type Mochila, type Pilha } from './mochila';
import { GRADES, type Recipiente, type Sorteio } from './recipientes';

/** O dinheiro ocupa 1 espaço a cada 5.000 (D-37, D-114). A quantidade da pilha é o valor. */
export const ITEM_DINHEIRO: Item = { id: 'uso/dinheiro', tema: 'Uso', tipo: 'Dinheiro', curto: 'Dinheiro', nome: 'Até $ 5.000 por espaço', largura: 1, altura: 1, nivel: 'Kit', valor: 1, uso: 'dinheiro', pilha: 5000 };

/** A figura não compra o kit nem o que se usa (D-104). */
export const vendavel = (i: Item): boolean => i.valor > 0 && !i.uso;
export const dinheiroEm = (m: Mochila): number => m.pilhas.reduce((s, p) => s + (p.item.uso === 'dinheiro' ? p.n : 0), 0);

/** Um ponto de venda na entrada, em um destes lugares, que muda a cada visita (D-35, D-119). `giro`: para onde a figura olha. */
export const PONTOS_DE_VENDA: (Ponto & { giro: number })[] = [
  { x: 4.5, z: 0.6, giro: Math.PI }, { x: -3.2, z: 9.4, giro: 0 }, { x: -1.55, z: -1, giro: -Math.PI / 2 },
];
export function novoComprador(id: number, r: Sorteio): Recipiente {
  const p = PONTOS_DE_VENDA[Math.floor(r() * PONTOS_DE_VENDA.length)]!;
  return { id, tipo: 'comprador', caixa: caixa(p.x, p.z, 0.6, 0.6, 1.8), area: areaEm(p)!.id, grade: novaMochila(GRADES.comprador), ocultos: [], progresso: 0, conferido: true, aberto: false };
}

/** Troca o que está sobre a mesa por dinheiro na mochila. Não vende se o dinheiro não couber. */
export function vender(mesa: Mochila, mochila: Mochila): number {
  const total = mesa.pilhas.reduce((s, p) => s + (vendavel(p.item) ? p.item.valor * p.n : 0), 0);
  if (!total) return 0;
  const antes = mochila.pilhas.map((p) => ({ ...p }));
  if (guardar(mochila, { item: ITEM_DINHEIRO, n: total }) > 0) { mochila.pilhas = antes; return -1; }
  mesa.pilhas = mesa.pilhas.filter((p) => !vendavel(p.item));
  return total;
}

/** Com 50% de sanidade ou menos, o hotel cobra para deixar sair (D-198). */
export const SANIDADE_PARA_SAIR = 50;
/** O hotel fica com metade das pilhas de valor, sorteadas, inclusive as de dinheiro. */
export function cobrar(m: Mochila, r: Sorteio): Pilha[] {
  const pilhas = m.pilhas.filter((p) => p.item.valor > 0);
  const quantas = Math.ceil(pilhas.length / 2);
  const levou = Array.from({ length: quantas }, () => pilhas.splice(Math.floor(r() * pilhas.length), 1)[0]!);
  for (const p of levou) tirar(m, p);
  return levou;
}

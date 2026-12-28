import type { Caixa, Ponto } from './geometria';
import type { Item } from './itens';
import { FORA_DO_COMECO, GUICHES, andarEm, areaEm, balcaoDoGuiche, type Andar } from './mapa';
import { guardar, novaMochila, tirar, type Mochila, type Pilha } from './mochila';
import { GRADES, type Recipiente, type Sorteio } from './recipientes';

/** O dinheiro ocupa 1 espaço a cada 5.000 (D-37, D-114). A quantidade da pilha é o valor. */
export const ITEM_DINHEIRO: Item = { id: 'uso/dinheiro', tema: 'Uso', tipo: 'Dinheiro', curto: 'Dinheiro', nome: 'Até $ 5.000 por espaço', largura: 1, altura: 1, nivel: 'Kit', valor: 1, uso: 'dinheiro', pilha: 5000 };

/** A figura não compra o kit nem o que se usa (D-104). */
export const vendavel = (i: Item): boolean => i.valor > 0 && !i.uso;
export const dinheiroEm = (m: Mochila): number => m.pilhas.reduce((s, p) => s + (p.item.uso === 'dinheiro' ? p.n : 0), 0);

/** Um ponto de venda por andar, em um dos guichês dele, que muda a cada visita (D-35, D-119, D-203). */
export function novoComprador(id: number, r: Sorteio, andar: Andar = 1, comeco = false): Recipiente {
  const deste = GUICHES.filter((o) => andarEm(o) === andar && !(comeco && FORA_DO_COMECO.has(areaEm(centro(balcaoDoGuiche(o)))!.id)));
  const g = deste[Math.floor(r() * deste.length)]!;
  const balcao = balcaoDoGuiche(g);
  return { id, tipo: 'comprador', caixa: balcao, area: areaEm(centro(balcao))!.id, grade: novaMochila(GRADES.comprador), ocultos: [], progresso: 0, conferido: true, aberto: false };
}
const centro = (c: Caixa): Ponto => ({ x: (c.x0 + c.x1) / 2, z: (c.z0 + c.z1) / 2 });
/** O guichê em que a figura está. Pelo mais próximo: as gravações antigas a têm fora dele. */
export function guicheDe(comprador: Recipiente): number {
  const p = centro(comprador.caixa);
  const d = GUICHES.map((g) => Math.hypot(g.x - p.x, g.z - p.z));
  return d.indexOf(Math.min(...d));
}

/** Troca o que está sobre a mesa por dinheiro na mochila, com o bônus da encomenda. Não vende se o dinheiro não couber. */
export function vender(mesa: Mochila, mochila: Mochila, bonus = 0): number {
  const total = mesa.pilhas.reduce((s, p) => s + (vendavel(p.item) ? p.item.valor * p.n : 0), 0) + bonus;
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

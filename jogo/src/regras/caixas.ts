import { CATALOGO, type Item } from './itens';
import { guardar, novaMochila, tirar, type Mochila } from './mochila';
import { ITEM_DINHEIRO } from './venda';

/** As caixas da mesa de coleção (D-38, D-123, D-124): cada uma pede itens certos e vale muito mais que eles. */
export type NomeDaCaixa = 'sabores' | 'enxoval' | 'banho' | 'lembrancas' | 'vermelho' | 'equipe' | 'jantar' | 'reserva' | 'semHora' | 'baile';
interface Colecao { nome: string; valor: number; itens: Item[]; cor: number }
const item = (tipo: string, nome: string): Item => {
  const i = CATALOGO.find((o) => !o.lugar && o.tipo === tipo && o.nome === nome);
  if (!i) throw new Error(`não existe ${tipo}: ${nome}`);
  return i;
};
const de = (tipo: string, ...nomes: string[]): Item[] => nomes.map((n) => item(tipo, n));
export const CAIXAS: Record<NomeDaCaixa, Colecao> = {
  sabores: { nome: 'Um de cada sabor', valor: 25000, cor: 0xd8662e, itens: de('Refrigerante em lata', 'Cola Andorinha', 'Laranjada Solar', 'Guaraná Boreal', 'Limão Vértice') },
  enxoval: { nome: 'Enxoval branco', valor: 25000, cor: 0xe8e2d4, itens: [...de('Fronha', 'Branca'), ...de('Lençol', 'Branco'), ...de('Toalha', 'Branca'), ...de('Roupão', 'Branco')] },
  banho: { nome: 'Banho completo', valor: 30000, cor: 0x4f9aa8, itens: [...de('Sabonete', 'Lavanda', 'Glicerina', 'Carvão', 'Rosas'), ...de('Toalha', 'Com o brasão do hotel')] },
  lembrancas: { nome: 'Lembranças da estadia', valor: 20000, cor: 0x3f7f5a, itens: [...de('Cartão-postal', 'Fachada', 'Piscina', 'Salão', 'Hotel à noite'), ...de('Chaveiro sem chave', 'De latão')] },
  vermelho: { nome: 'Tudo vermelho', valor: 60000, cor: 0xc23038, itens: [...de('Telefone', 'Vermelho'), ...de('Taça', 'Vermelha'), ...de('Rádio', 'De baquelite vermelha'), ...de('Chaveiro sem chave', 'De acrílico vermelho')] },
  equipe: { nome: 'Equipe do hotel', valor: 20000, cor: 0x2f4f7a, itens: [...de('Uniforme', 'De camareira', 'De cozinheiro', 'De mensageiro'), ...de('Quepe', 'De porteiro')] },
  jantar: { nome: 'Jantar de gala', valor: 40000, cor: 0x24262b, itens: [...de('Talher', 'De prata'), ...de('Taça', 'De cristal'), ...de('Castiçal', 'De prata'), ...de('Garrafa de vinho', 'Espumante Aurora')] },
  reserva: { nome: 'Reserva especial', valor: 35000, cor: 0x7a5230, itens: [...de('Refrigerante em lata', 'Cola Andorinha, lata de inauguração', 'Uva Meia-Noite, fabricada daqui a nove anos'), ...de('Chocolate', 'Dona Alba, lata comemorativa'), ...de('Miniatura de bebida', 'Conhaque Reserva do Gerente')] },
  semHora: { nome: 'Quarto sem hora', valor: 80000, cor: 0x6b4a8c, itens: [...de('Rádio', 'Que só toca o fim das músicas'), ...de('Despertador', 'Sem ponteiros'), ...de('Televisor portátil', 'Branco, que só mostra a recepção'), ...de('Telefone', 'Branco, com um número a mais')] },
  baile: { nome: 'O último baile', valor: 150000, cor: 0xb9860f, itens: [...de('Lustre', 'De cristal'), ...de('Tapeçaria', 'Do baile, os convidados mudam de lugar'), ...de('Joia esquecida', 'Colar de safiras'), ...de('Garrafa de vinho', 'Espumante da noite de inauguração')] },
};
export const TODAS_AS_CAIXAS = Object.keys(CAIXAS) as NomeDaCaixa[];

/** Os itens que já estão no depósito, na ordem da caixa. */
export const temPara = (deposito: Mochila, c: NomeDaCaixa): boolean[] => CAIXAS[c].itens.map((i) => deposito.pilhas.some((p) => p.item.id === i.id));
/** Tira um de cada do depósito. Sem todos, não mexe em nada. */
export function tirarItens(deposito: Mochila, itens: readonly Item[]): boolean {
  if (itens.some((i) => deposito.pilhas.reduce((n, p) => n + (p.item.id === i.id ? p.n : 0), 0) < itens.filter((o) => o.id === i.id).length)) return false;
  for (const i of itens) { const p = deposito.pilhas.find((o) => o.item.id === i.id)!; if (--p.n === 0) tirar(deposito, p); }
  return true;
}

/** A caixa durante a expedição (D-48): nos braços, ou onde foi largada. */
export interface CaixaLevada { qual: NomeDaCaixa; x: number; z: number; nosBracos: boolean }
/** Com ela nos braços, anda-se mais devagar e não se corre. */
export const PASSO_COM_A_CAIXA = 0.78;
/** Quantos espaços o dinheiro dela pede em uma mochila vazia. */
export const espacosDoDinheiro = (valor: number): number => Math.ceil(valor / ITEM_DINHEIRO.pilha!);
/** A figura paga na hora. Não vende se o dinheiro não couber. */
export function venderCaixa(c: CaixaLevada, mochila: Mochila): number {
  const { valor } = CAIXAS[c.qual], copia: Mochila = { ...novaMochila([mochila.largura, mochila.altura]), pilhas: mochila.pilhas.map((p) => ({ ...p })) };
  if (guardar(copia, { item: ITEM_DINHEIRO, n: valor }) > 0) return -1;
  mochila.pilhas = copia.pilhas;
  return valor;
}

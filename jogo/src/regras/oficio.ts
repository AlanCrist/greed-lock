import { DEPOSITO, type Casa } from './casa';
import { CAIXAS, TODAS_AS_CAIXAS, temPara, tirarItens, type NomeDaCaixa } from './caixas';
import { CATALOGO, arma, peca, type Classe, type Item, type NivelDaBancada, type Nivel } from './itens';
import { guardar, tirar, type PilhaNaGrade } from './mochila';
import type { Estilo } from './armas';
import type { Sorteio } from './recipientes';
import { dentroDe, fechado } from './tesouros';

/** As três mesas que se compram para a garagem: a bancada (D-43), a de abertura (D-128) e a de coleção (D-38). */
export type Estacao = 'bancada' | 'abertura' | 'colecao';
export const ESTACOES: Record<Estacao, { nome: string; preco: number; nota: string; pede: string }> = {
  bancada: { nome: 'Bancada', preco: 6000, nota: 'faz peças S e S+', pede: 'Volte vivo uma vez' },
  abertura: { nome: 'Mesa de abertura', preco: 15000, nota: 'abre itens fechados', pede: 'Volte vivo uma vez' },
  colecao: { nome: 'Mesa de coleção', preco: 25000, nota: 'monta caixas', pede: 'Chegue ao meio do hotel' },
};
export const TODAS_AS_ESTACOES = Object.keys(ESTACOES) as Estacao[];
export const temEstacao = (casa: Casa, e: Estacao): boolean => !!casa.estacoes?.includes(e);
/** Quando cada uma aparece para comprar (D-105, D-128). */
export const liberada = (casa: Casa, e: Estacao): boolean => (e === 'colecao' ? !!casa.meio || !!casa.fundo : casa.contas.voltas > 0);
export function comprarEstacao(casa: Casa, e: Estacao): 'comprada' | 'sem dinheiro' | 'fechada' {
  if (temEstacao(casa, e) || !liberada(casa, e)) return 'fechada';
  if (casa.dinheiro < ESTACOES[e].preco) return 'sem dinheiro';
  casa.dinheiro -= ESTACOES[e].preco;
  (casa.estacoes ??= []).push(e);
  return 'comprada';
}

// ---- bancada

/** O que cada nível pede, além da taxa: itens quaisquer do depósito (D-113). */
export const RECEITA: Record<NivelDaBancada, { itens: [Nivel, number][]; taxa: number }> = {
  S: { itens: [['S', 1], ['A', 2]], taxa: 13200 },
  'S+': { itens: [['S+', 1], ['S', 1]], taxa: 14800 },
};
export const pecaDaBancada = (classe: Classe, nivel: NivelDaBancada, estilo?: Estilo): Item => (estilo ? arma(estilo, nivel) : peca(classe, nivel));
/** Os do depósito que servem, do mais barato ao mais caro, um por unidade. Equipamento, roupas e itens únicos ficam de fora. */
export const servemPara = (casa: Casa, nivel: Nivel): Item[] =>
  casa.deposito.grade.pilhas.filter((p) => p.item.nivel === nivel && CATALOGO.includes(p.item)).flatMap((p) => Array.from({ length: p.n }, () => p.item)).sort((a, b) => a.valor - b.valor || a.id.localeCompare(b.id));
/** Os que a bancada gastaria. `pula`: quantos mais baratos deixar de lado, para escolher outros. */
export function escolhidos(casa: Casa, nivel: Nivel, n: number, pula = 0): Item[] {
  const todos = servemPara(casa, nivel);
  return Array.from({ length: Math.min(n, todos.length) }, (_, i) => todos[(pula + i) % todos.length]!);
}
export function fazerPeca(casa: Casa, nova: Item, nivel: NivelDaBancada, pula: Partial<Record<Nivel, number>> = {}): 'feita' | 'faltam itens' | 'sem dinheiro' | 'sem espaço' {
  const { itens, taxa } = RECEITA[nivel], usar = itens.flatMap(([n, q]) => escolhidos(casa, n, q, pula[n]));
  if (usar.length < itens.reduce((s, [, q]) => s + q, 0)) return 'faltam itens';
  if (casa.dinheiro < taxa) return 'sem dinheiro';
  const { grade } = casa.deposito, antes = grade.pilhas.map((p) => ({ ...p }));
  tirarItens(grade, usar);
  if (guardar(grade, { item: nova, n: 1 }) > 0) { grade.pilhas = antes; return 'sem espaço'; }
  casa.dinheiro -= taxa;
  return 'feita';
}

// ---- mesa de abertura

/** Um item por vez. O que há dentro se decide ao pô-lo na mesa: recarregar a página não muda a sorte. */
export interface Abertura { item: Item; faltam: number; valor: number; sorte: 'comum' | 'boa' | 'rara' }
export const IDAS: Record<Nivel, number> = { C: 1, B: 1, A: 2, S: 3, 'S+': 4 };
export const fechados = (casa: Casa): PilhaNaGrade[] => casa.deposito.grade.pilhas.filter((p) => fechado(p.item)).sort((a, b) => b.item.valor - a.item.valor);
export function porNaMesa(casa: Casa, p: PilhaNaGrade, r: Sorteio): boolean {
  if (casa.abertura || !fechado(p.item) || !casa.deposito.grade.pilhas.includes(p)) return false;
  if (p.n > 1) p.n--; else tirar(casa.deposito.grade, p);
  casa.abertura = { item: p.item, faltam: IDAS[p.item.nivel as Nivel], ...dentroDe(p.item, r) };
  return true;
}
/** O dinheiro já está em casa: não precisa caber em lugar nenhum. */
export function recolher(casa: Casa): Abertura | undefined {
  const a = casa.abertura;
  if (!a || a.faltam > 0) return undefined;
  delete casa.abertura;
  casa.dinheiro += a.valor;
  return a;
}

// ---- mesa de coleção

export function montar(casa: Casa, c: NomeDaCaixa): boolean {
  if (!tirarItens(casa.deposito.grade, CAIXAS[c].itens)) return false;
  (casa.caixas ??= []).push(c);
  if (!casa.montadas?.includes(c)) (casa.montadas ??= []).push(c);
  return true;
}
/** As que dá para montar primeiro; depois, as que estão mais perto disso. */
export const ordemDasCaixas = (casa: Casa): NomeDaCaixa[] => {
  const falta = (c: NomeDaCaixa) => temPara(casa.deposito.grade, c).filter((t) => !t).length;
  return [...TODAS_AS_CAIXAS].sort((a, b) => falta(a) - falta(b));
};
/** Escolhe a que vai na próxima expedição, ou desiste dela (D-48: uma por vez). */
export function escolherCaixa(casa: Casa, c: NomeDaCaixa): void { if (casa.levar === c) delete casa.levar; else if (casa.caixas?.includes(c)) casa.levar = c; }
/** Ao partir, a caixa escolhida sai de casa. */
export function pegarCaixa(casa: Casa): NomeDaCaixa | undefined {
  const c = casa.levar;
  delete casa.levar;
  if (!c || !casa.caixas?.includes(c)) return undefined;
  casa.caixas.splice(casa.caixas.indexOf(c), 1);
  return c;
}

// ---- melhorias visuais

/** Oito, para depois da casa completa, sem vantagem nenhuma (D-116, D-212). */
export type Melhoria = 'paredes' | 'piso' | 'luzes' | 'valsa' | 'plantas' | 'vitrine' | 'sala' | 'neon';
export const MELHORIAS: Record<Melhoria, { nome: string; preco: number; nota: string }> = {
  paredes: { nome: 'Paredes pintadas', preco: 25000, nota: 'creme e verde, com rodapé' },
  piso: { nome: 'Piso de madeira', preco: 40000, nota: 'cobre o concreto' },
  luzes: { nome: 'Luzes quentes', preco: 60000, nota: 'luminárias nas paredes' },
  valsa: { nome: 'Rádio que toca a valsa', preco: 75000, nota: 'a mesma do salão' },
  plantas: { nome: 'Plantas e janela limpa', preco: 100000, nota: 'dá para ver a rua' },
  vitrine: { nome: 'Vitrine', preco: 150000, nota: 'mostra 6 itens do depósito' },
  sala: { nome: 'Tapete e poltrona', preco: 200000, nota: 'e uma mesa de centro' },
  neon: { nome: 'Letreiro de neon', preco: 350000, nota: 'o nome do jogo, aceso' },
};
export const TODAS_AS_MELHORIAS = Object.keys(MELHORIAS) as Melhoria[];
/** O depósito no maior tamanho e as três mesas. */
export const casaCompleta = (casa: Casa): boolean => casa.nivel === DEPOSITO.length - 1 && TODAS_AS_ESTACOES.every((e) => temEstacao(casa, e));
export const temMelhoria = (casa: Casa, m: Melhoria): boolean => !!casa.melhorias?.includes(m);
export function comprarMelhoria(casa: Casa, m: Melhoria): 'comprada' | 'sem dinheiro' | 'fechada' {
  if (!casaCompleta(casa) || temMelhoria(casa, m)) return 'fechada';
  if (casa.dinheiro < MELHORIAS[m].preco) return 'sem dinheiro';
  casa.dinheiro -= MELHORIAS[m].preco;
  (casa.melhorias ??= []).push(m);
  return 'comprada';
}
/** Os mais valiosos do depósito, sem repetir (S-190). */
export const naVitrine = (casa: Casa): Item[] => [...new Set(casa.deposito.grade.pilhas.map((p) => p.item).filter((i) => CATALOGO.includes(i)))].sort((a, b) => b.valor - a.valor).slice(0, 6);

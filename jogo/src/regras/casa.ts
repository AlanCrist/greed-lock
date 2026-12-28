import { DE_FOGO, ESTILOS_DE_FOGO, ESTILOS_DE_PERTO, type Estilo } from './armas';
import type { NomeDaCaixa } from './caixas';
import { ITEM_CURATIVO, MUNICAO, darKit } from './combate';
import { UNICOS, type Unico } from './fundo';
import type { Lugar } from './planta';
import { caixa } from './geometria';
import { CLASSES, GRADE, arma, peca, type Classe, type Item } from './itens';
import { guardar, novaMochila, novoJogador, trocarFogo, trocarGrade, type Jogador, type Pilha } from './mochila';
import type { Abertura, Estacao, Melhoria } from './oficio';
import type { Recipiente } from './recipientes';
import { ACHADAS, ITEM_ROUPA, novoTraje, type Achada, type Traje } from './roupas';
import { ITEM_BROCA, PRECO_DA_BROCA } from './tesouros';
import { ITEM_DINHEIRO, dinheiroEm } from './venda';

/** Depósito: 60, 120, 250 e 500 espaços (D-137), e o preço para chegar a cada nível (D-113, D-123). */
export const DEPOSITO: { grade: [number, number]; preco: number }[] = [{ grade: [10, 6], preco: 0 }, { grade: [10, 12], preco: 10000 }, { grade: [10, 25], preco: 200000 }, { grade: [10, 50], preco: 800000 }];

export interface Contas { expedicoes: number; voltas: number; mortes: number; trazido: number }
/** O que está na garagem nunca se perde na morte (D-08). */
export interface Casa { dinheiro: number; nivel: number; deposito: Recipiente; jogador: Jogador; contas: Contas;
  /** Já chegou ao Corredor 200: a mesa de coleção pode ser comprada (D-105). */
  meio?: boolean;
  /** As mesas compradas, o que a de abertura está abrindo e as melhorias visuais. */
  estacoes?: Estacao[]; abertura?: Abertura; melhorias?: Melhoria[];
  /** As caixas prontas, a que vai na próxima expedição e as que já foram montadas alguma vez. */
  caixas?: NomeDaCaixa[]; levar?: NomeDaCaixa; montadas?: NomeDaCaixa[];
  /** Já chegou ao Corredor 000: a figura mostra o rosto (D-165). */
  fundo?: boolean;
  /** A maquete está exposta na garagem (D-104). */
  maquete?: boolean;
  /** O prontuário também (D-227). */
  prontuario?: boolean;
  /** O hospital foi liberado na mesa de mapas (D-218). */
  hospital?: boolean;
  /** Já chegou ao último andar do hospital: a terceira regra passa a valer (D-228). */
  topo?: boolean;
  /** O rosto e as roupas (D-211). Ausente nas gravações de antes. */
  traje?: Traje;
  /** Para onde o portão leva. */
  destino?: Lugar }

/** A mesa de mapas (D-45, D-218): pede o item único do lugar anterior, sem gastá-lo, e uma taxa. */
export const TAXA_DO_LUGAR = 100000;
export const lugarLiberado = (casa: Casa, l: Lugar): boolean => l === 'hotel' || !!casa.hospital;
export function escolherLugar(casa: Casa, l: Lugar): 'escolhido' | 'liberado' | 'sem o item' | 'sem dinheiro' {
  let como: 'escolhido' | 'liberado' = 'escolhido';
  if (!lugarLiberado(casa, l)) {
    if (!casa.maquete) return 'sem o item';
    if (casa.dinheiro < TAXA_DO_LUGAR) return 'sem dinheiro';
    casa.dinheiro -= TAXA_DO_LUGAR;
    casa.hospital = true;
    como = 'liberado';
  }
  casa.destino = l;
  return como;
}

const doKit = (): Jogador => { const j = novoJogador(); darKit(j); return j; };
export const novaCasa = (): Casa => ({
  dinheiro: 0, nivel: 0, jogador: doKit(), contas: { expedicoes: 0, voltas: 0, mortes: 0, trazido: 0 },
  deposito: { id: 0, tipo: 'deposito', caixa: caixa(-4.55, -1.2, 0.7, 3, 2.2), area: 'garagem', grade: novaMochila(DEPOSITO[0]!.grade), ocultos: [], progresso: 0, conferido: true, aberto: true },
});

/** Um produto da loja (D-43): equipamento até o nível A, curativo, munição e broca de cofre. */
export type Aba = 'perto' | 'distancia' | 'equipamento' | 'casa';
export interface Oferta { id: string; item: Item; preco: number; aba: Aba }
const TRES = ['C', 'B', 'A'] as const;
const armas = (estilos: readonly Estilo[], classe: 'corpo' | 'fogo', aba: Aba): Oferta[] =>
  estilos.flatMap((e) => TRES.map((n) => { const item = arma(e, n); return { id: `${classe}-${n}${item.peca!.estilo ? `-${e}` : ''}`, item, preco: CLASSES[classe].loja[n], aba }; }));
const NA_LOJA: Classe[] = ['protecao', 'mochila', 'ferramenta'];
export const OFERTAS: Oferta[] = [
  ...armas(ESTILOS_DE_PERTO, 'corpo', 'perto'), // cada linha da loja: as três armas do tipo e a munição delas
  ...ESTILOS_DE_FOGO.flatMap((e) => [...armas([e], 'fogo', 'distancia'), { id: e === 'revolver' ? 'municao' : `municao-${e}`, item: MUNICAO[e], preco: DE_FOGO[e].municao.preco, aba: 'distancia' as const }]),
  ...NA_LOJA.flatMap((c) => TRES.map((n) => ({ id: `${c}-${n}`, item: peca(c, n), preco: CLASSES[c].loja[n], aba: 'equipamento' as const }))),
  { id: 'curativo', item: ITEM_CURATIVO, preco: 500, aba: 'equipamento' },
  { id: 'broca', item: ITEM_BROCA, preco: PRECO_DA_BROCA, aba: 'equipamento' },
];

/** Compra e põe em uso, se o lugar tiver só o kit; senão, na mochila ou no depósito. */
export function comprar(casa: Casa, { item, preco }: Oferta): 'em uso' | 'na mochila' | 'no depósito' | 'sem dinheiro' | 'sem espaço' {
  if (casa.dinheiro < preco) return 'sem dinheiro';
  const j = casa.jogador;
  const atual = item.peca && j.equipado[item.peca.classe];
  let onde: 'em uso' | 'na mochila' | 'no depósito';
  if (item.peca && (!atual || atual.nivel === 'Kit')) {
    if (item.peca.classe === 'mochila') j.mochila = trocarGrade(j.mochila, GRADE[item.peca.nivel])!;
    if (item.peca.classe === 'fogo') trocarFogo(j, item); else j.equipado[item.peca.classe] = item;
    onde = 'em uso';
  } else if (guardar(j.mochila, { item, n: 1 }) === 0) onde = 'na mochila';
  else if (guardar(casa.deposito.grade, { item, n: 1 }) === 0) onde = 'no depósito';
  else return 'sem espaço';
  casa.dinheiro -= preco;
  return onde;
}

export function melhorarDeposito(casa: Casa): boolean {
  const novo = DEPOSITO[casa.nivel + 1];
  if (!novo || casa.dinheiro < novo.preco) return false;
  const { grade } = casa.deposito;
  casa.deposito.grade = { largura: novo.grade[0], altura: novo.grade[1], pilhas: grade.pilhas };
  casa.dinheiro -= novo.preco;
  casa.nivel++;
  return true;
}

/** Tira de uso e guarda no depósito, para não arriscar a peça. No lugar fica o kit. */
export function desequipar(casa: Casa, classe: Classe): boolean {
  const j = casa.jogador;
  const p = j.equipado[classe];
  if (!p || p.nivel === 'Kit') return false;
  const menor = classe === 'mochila' ? trocarGrade(j.mochila, GRADE.Kit) : undefined;
  if (classe === 'mochila' && !menor) return false;
  if (guardar(casa.deposito.grade, { item: p, n: 1 }) > 0) return false;
  if (menor) j.mochila = menor;
  if (classe === 'fogo') { trocarFogo(j, null); j.naMao = 'corpo'; } else j.equipado[classe] = peca(classe, 'Kit');
  return true;
}
/** O kit é grátis e sem fim: trocado por outra peça, não ocupa espaço na garagem. */
export function limparKit(casa: Casa): void {
  for (const g of [casa.deposito.grade, casa.jogador.mochila]) g.pilhas = g.pilhas.filter((p) => !(p.item.peca && p.item.nivel === 'Kit'));
}

export interface Resumo { como: 'saiu' | 'morreu'; lugar: Lugar; unico?: Unico; roupa?: Achada; dinheiro: number; itens: number; valor: number; cobrado: Pilha[]; segundos: number;
  /** Chegou ao segundo andar ou vendeu algo: só essas idas contam para a mesa de abertura (D-53, D-128). */
  avancou?: boolean;
  /** A caixa que ele tinha levado e não vendeu. `voltou`: estava nos braços ao sair. */
  caixa?: { qual: NomeDaCaixa; voltou: boolean } }
/** Voltou vivo: o dinheiro sai da mochila para a garagem, e o resto continua nela até o jogador guardar. */
export function voltar(casa: Casa, j: Jogador, { caixa, avancou = false }: { caixa?: NomeDaCaixa; avancou?: boolean } = {}): number {
  const n = dinheiroEm(j.mochila);
  // as chaves só valem na expedição (D-82)
  j.mochila.pilhas = j.mochila.pilhas.filter((p) => p.item !== ITEM_DINHEIRO && p.item.uso !== 'chave');
  for (const u of Object.keys(UNICOS) as Unico[]) if (j.mochila.pilhas.some((p) => p.item === UNICOS[u])) { casa[u] = true; j.mochila.pilhas = j.mochila.pilhas.filter((p) => p.item !== UNICOS[u]); }
  for (const a of ACHADAS) if (j.mochila.pilhas.some((p) => p.item === ITEM_ROUPA[a])) {
    const t = (casa.traje ??= novoTraje());
    if (!t.tem.includes(a)) t.tem.push(a);
    j.mochila.pilhas = j.mochila.pilhas.filter((p) => p.item !== ITEM_ROUPA[a]);
  }
  casa.dinheiro += n;
  casa.contas.trazido += n;
  casa.contas.voltas++;
  if (caixa) (casa.caixas ??= []).push(caixa);
  if (avancou && casa.abertura && casa.abertura.faltam > 0) casa.abertura.faltam--;
  j.saude = 100;
  casa.jogador = j;
  return n;
}
/** Morreu: perde a mochila, o dinheiro e tudo o que usava (D-07, D-16, D-40). A garagem dá outro kit. */
export function morrer(casa: Casa): void {
  casa.contas.mortes++;
  casa.jogador = doKit();
}

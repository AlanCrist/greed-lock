import catalogo from '../dados/catalogo.json';
import type { Lugar } from './planta';
import { DE_FOGO, DE_PERTO, type Estilo, type EstiloDeFogo, type EstiloDePerto } from './armas';

export const NIVEIS = ['C', 'B', 'A', 'S', 'S+'] as const;
export type Nivel = (typeof NIVEIS)[number];
export type Classe = 'corpo' | 'fogo' | 'protecao' | 'ferramenta' | 'mochila';
export type NivelDaPeca = 'Kit' | Nivel;
/** Só saem da bancada (D-43). */
export type NivelDaBancada = 'S' | 'S+';

export interface Item {
  id: string; tema: string; tipo: string; curto: string; nome: string;
  largura: number; altura: number;
  nivel: Nivel | 'Kit'; valor: number;
  /** Curativo, munição e calmante: vão na mochila e se gastam. */
  uso?: 'curativo' | 'municao' | 'calmante' | 'dinheiro' | 'chave' | 'broca';
  /** Só nos do hospital. */
  lugar?: 'hospital';
  /** Quantos cabem no mesmo espaço, quando não são 3. */
  pilha?: number;
  /** Só em equipamento (D-170). */
  peca?: { classe: Classe; nivel: NivelDaPeca; estilo?: Estilo };
  /** Só em munição: a arma que a usa. */
  municao?: EstiloDeFogo;
}

/** O de todos os lugares: a gravação precisa achar qualquer item. */
export const CATALOGO = catalogo as Item[];
export const catalogoDo = (l: Lugar): Item[] => CATALOGO.filter((i) => (i.lugar ?? 'hotel') === l);

/** Um valor por nível de equipamento. S e S+ só saem da bancada (D-43): a loja não os vende. */
type PorNivel<T> = Record<NivelDaPeca, T>;
interface DadosDaClasse { nome: string; largura: number; altura: number; pecas: PorNivel<string | null>; venda: PorNivel<number>; loja: Record<NivelDaLoja | 'Kit', number> }
export type NivelDaLoja = 'C' | 'B' | 'A';
const ARMA = { venda: { Kit: 0, C: 150, B: 800, A: 3000, S: 4000, 'S+': 10000 }, loja: { Kit: 0, C: 1500, B: 8000, A: 30000 } };
/** Espaços e valor de venda: docs/avaliacoes/equipamento-achado.md (D-173). Preços da loja: D-201. */
export const CLASSES: Record<Classe, DadosDaClasse> = {
  corpo: { nome: 'Corpo a corpo', largura: 1, altura: 3, pecas: { Kit: 'Cabo de vassoura', C: 'Taco', B: 'Pé de cabra', A: 'Machado', S: 'Machado do gerente', 'S+': 'Machado do primeiro porteiro' }, ...ARMA },
  fogo: { nome: 'De fogo', largura: 2, altura: 1, pecas: { Kit: null, C: 'Garrucha', B: 'Revólver', A: 'Pistola', S: 'Revólver de madrepérola', 'S+': 'Pistola do hóspede 000' }, ...ARMA },
  protecao: { nome: 'Proteção', largura: 2, altura: 2, pecas: { Kit: 'Roupa comum', C: 'Jaqueta de couro', B: 'Colete', A: 'Colete reforçado', S: 'Colete de seda blindada', 'S+': 'Colete do cofre-forte' }, ...ARMA },
  ferramenta: { nome: 'Ferramenta', largura: 1, altura: 2, pecas: { Kit: 'Canivete', C: 'Chave de fenda', B: 'Gazua', A: 'Alicate de corte', S: 'Gazuas de prata', 'S+': 'Chave-mestra do hotel' }, venda: { Kit: 0, C: 67, B: 333, A: 1167, S: 4000, 'S+': 10000 }, loja: { Kit: 0, C: 650, B: 3300, A: 11500 } },
  mochila: { nome: 'Mochila', largura: 2, altura: 2, pecas: { Kit: 'Mochila simples', C: 'Mochila escolar', B: 'Mochila de viagem', A: 'Mochila de trilha', S: 'Mala de couro', 'S+': 'Mala do primeiro hóspede' }, venda: { Kit: 0, C: 133, B: 733, A: 2833, S: 4000, 'S+': 10000 }, loja: { Kit: 0, C: 1300, B: 7500, A: 28000 } },
};
export const ORDEM_DAS_CLASSES = Object.keys(CLASSES) as Classe[];

/** O que cada peça melhora: só uma coisa (D-97, D-100, D-130, D-155). */
export const DANO: PorNivel<number> = { Kit: 10, C: 14, B: 22, A: 35, S: 52, 'S+': 75 };
export const DANO_DO_TIRO: PorNivel<number> = { Kit: 0, C: 30, B: 66, A: 105, S: 156, 'S+': 225 };
export const PROTECAO: PorNivel<number> = { Kit: 0, C: 15, B: 35, A: 50, S: 62, 'S+': 70 };
export const TEMPO_DE_ABRIR: PorNivel<number> = { Kit: 12, C: 10, B: 8, A: 6, S: 4.5, 'S+': 3 };
export const GRADE: PorNivel<[number, number]> = { Kit: [6, 5], C: [7, 5], B: [7, 6], A: [8, 6], S: [9, 6], 'S+': [10, 7] };

export function peca(classe: Classe, nivel: NivelDaPeca): Item {
  const c = CLASSES[classe];
  const nome = c.pecas[nivel];
  if (!nome) throw new Error(`não existe ${classe} de nível ${nivel}`);
  return { id: `peca/${classe}/${nivel}`, tema: 'Equipamento', tipo: nome, curto: c.nome, nome: c.nome, largura: c.largura, altura: c.altura, nivel, valor: c.venda[nivel], peca: { classe, nivel } };
}
/** Arma de um tipo. Os dois primeiros tipos são os de `peca`, sem o tipo escrito, como nas gravações antigas. */
export function arma(estilo: Estilo, nivel: Nivel): Item {
  const classe = estilo in DE_FOGO ? 'fogo' : 'corpo';
  const base = peca(classe, nivel);
  if (estilo === 'equilibrada' || estilo === 'revolver') return base;
  const { nomes, tamanho: [largura, altura] } = classe === 'fogo' ? DE_FOGO[estilo as EstiloDeFogo] : DE_PERTO[estilo as EstiloDePerto];
  return { ...base, id: `${base.id}/${estilo}`, tipo: nomes[nivel], largura, altura, peca: { classe, nivel, estilo } };
}
export const estiloDePerto = (i: Item | null): EstiloDePerto => (i?.peca?.estilo as EstiloDePerto | undefined) ?? 'equilibrada';
export const estiloDeFogo = (i: Item | null): EstiloDeFogo => (i?.peca?.estilo as EstiloDeFogo | undefined) ?? 'revolver';
export const danoDaArma = ({ classe, nivel, estilo }: NonNullable<Item['peca']>): number =>
  Math.round(classe === 'fogo' ? DANO_DO_TIRO[nivel] * DE_FOGO[(estilo as EstiloDeFogo | undefined) ?? 'revolver'].dano[nivel] : DANO[nivel] * DE_PERTO[(estilo as EstiloDePerto | undefined) ?? 'equilibrada'].dano);

const ORDEM: NivelDaPeca[] = ['Kit', ...NIVEIS];
/** `n` é `minimo` ou maior. */
export const alcancaNivel = (n: Item['nivel'], minimo: Item['nivel']): boolean => ORDEM.indexOf(n) >= ORDEM.indexOf(minimo);
export const melhorQue = (a: Item, b: Item | null): boolean => !b || ORDEM.indexOf(a.peca!.nivel) > ORDEM.indexOf(b.peca!.nivel);

export function efeito(p: NonNullable<Item['peca']>): string {
  const { classe, nivel, estilo } = p;
  switch (classe) {
    case 'corpo': return `dano ${danoDaArma(p)}, ${DE_PERTO[(estilo as EstiloDePerto | undefined) ?? 'equilibrada'].resumo}`;
    case 'fogo': return `dano ${danoDaArma(p)} por tiro, ${DE_FOGO[(estilo as EstiloDeFogo | undefined) ?? 'revolver'].resumo}`;
    case 'protecao': return `evita ${PROTECAO[nivel]}% do dano`;
    case 'ferramenta': return `abre um item em ${String(TEMPO_DE_ABRIR[nivel]).replace('.', ',')} s`;
    case 'mochila': return `${GRADE[nivel][0]} × ${GRADE[nivel][1]} espaços`;
  }
}

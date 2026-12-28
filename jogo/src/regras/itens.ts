import catalogo from '../dados/catalogo.json';

export const NIVEIS = ['C', 'B', 'A', 'S', 'S+'] as const;
export type Nivel = (typeof NIVEIS)[number];
export type Classe = 'corpo' | 'fogo' | 'protecao' | 'ferramenta' | 'mochila';
export type NivelDaPeca = 'Kit' | 'C' | 'B' | 'A';

export interface Item {
  id: string; tema: string; tipo: string; curto: string; nome: string;
  largura: number; altura: number;
  nivel: Nivel | 'Kit'; valor: number;
  /** Curativo, munição e calmante: vão na mochila e se gastam. */
  uso?: 'curativo' | 'municao' | 'calmante' | 'dinheiro' | 'chave' | 'broca';
  /** Quantos cabem no mesmo espaço, quando não são 3. */
  pilha?: number;
  /** Só em equipamento (D-170). */
  peca?: { classe: Classe; nivel: NivelDaPeca };
}

export const CATALOGO = catalogo as Item[];

/** Um valor por nível de equipamento: kit, C, B e A. S e S+ só saem da bancada (D-43). */
type PorNivel<T> = Record<NivelDaPeca, T>;
interface DadosDaClasse { nome: string; largura: number; altura: number; pecas: PorNivel<string | null>; venda: PorNivel<number>; loja: PorNivel<number> }
const ARMA = { venda: { Kit: 0, C: 150, B: 800, A: 3000 }, loja: { Kit: 0, C: 1500, B: 8000, A: 30000 } };
/** Espaços e valor de venda: docs/avaliacoes/equipamento-achado.md (D-173). Preços da loja: D-201. */
export const CLASSES: Record<Classe, DadosDaClasse> = {
  corpo: { nome: 'Corpo a corpo', largura: 1, altura: 3, pecas: { Kit: 'Cabo de vassoura', C: 'Taco', B: 'Pé de cabra', A: 'Machado' }, ...ARMA },
  fogo: { nome: 'De fogo', largura: 2, altura: 1, pecas: { Kit: null, C: 'Garrucha', B: 'Revólver', A: 'Pistola' }, ...ARMA },
  protecao: { nome: 'Proteção', largura: 2, altura: 2, pecas: { Kit: 'Roupa comum', C: 'Jaqueta de couro', B: 'Colete', A: 'Colete reforçado' }, ...ARMA },
  ferramenta: { nome: 'Ferramenta', largura: 1, altura: 2, pecas: { Kit: 'Canivete', C: 'Chave de fenda', B: 'Gazua', A: 'Alicate de corte' }, venda: { Kit: 0, C: 67, B: 333, A: 1167 }, loja: { Kit: 0, C: 650, B: 3300, A: 11500 } },
  mochila: { nome: 'Mochila', largura: 2, altura: 2, pecas: { Kit: 'Mochila simples', C: 'Mochila escolar', B: 'Mochila de viagem', A: 'Mochila de trilha' }, venda: { Kit: 0, C: 133, B: 733, A: 2833 }, loja: { Kit: 0, C: 1300, B: 7500, A: 28000 } },
};
export const ORDEM_DAS_CLASSES = Object.keys(CLASSES) as Classe[];

/** O que cada peça melhora: só uma coisa (D-97, D-100, D-130, D-155). */
export const DANO: PorNivel<number> = { Kit: 10, C: 14, B: 22, A: 35 };
export const DANO_DO_TIRO: PorNivel<number> = { Kit: 0, C: 30, B: 66, A: 105 };
export const PROTECAO: PorNivel<number> = { Kit: 0, C: 15, B: 35, A: 50 };
export const TEMPO_DE_ABRIR: PorNivel<number> = { Kit: 12, C: 10, B: 8, A: 6 };
export const GRADE: PorNivel<[number, number]> = { Kit: [6, 5], C: [7, 5], B: [7, 6], A: [8, 6] };

export function peca(classe: Classe, nivel: NivelDaPeca): Item {
  const c = CLASSES[classe];
  const nome = c.pecas[nivel];
  if (!nome) throw new Error(`não existe ${classe} de nível ${nivel}`);
  return { id: `peca/${classe}/${nivel}`, tema: 'Equipamento', tipo: nome, curto: c.nome, nome: c.nome, largura: c.largura, altura: c.altura, nivel, valor: c.venda[nivel], peca: { classe, nivel } };
}

const ORDEM: NivelDaPeca[] = ['Kit', 'C', 'B', 'A'];
export const melhorQue = (a: Item, b: Item | null): boolean => !b || ORDEM.indexOf(a.peca!.nivel) > ORDEM.indexOf(b.peca!.nivel);

export function efeito({ classe, nivel }: NonNullable<Item['peca']>): string {
  switch (classe) {
    case 'corpo': return `dano ${DANO[nivel]}`;
    case 'fogo': return `dano ${DANO_DO_TIRO[nivel]} por tiro`;
    case 'protecao': return `evita ${PROTECAO[nivel]}% do dano`;
    case 'ferramenta': return `abre um item em ${TEMPO_DE_ABRIR[nivel]} s`;
    case 'mochila': return `${GRADE[nivel][0]} × ${GRADE[nivel][1]} espaços`;
  }
}

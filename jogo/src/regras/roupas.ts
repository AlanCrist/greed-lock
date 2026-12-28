import { andarEm } from './mapa';
import { esconder, type Recipiente, type Sorteio } from './recipientes';
import type { Item } from './itens';

/** A aparência do catador (D-158, D-211). Nada disto dá vantagem (D-166). */
export type Rosto = 1 | 2 | 3 | 4;
export const ROSTOS: { rosto: Rosto; nome: string }[] = [{ rosto: 1, nome: 'Cabelo castanho' }, { rosto: 2, nome: 'Cabelo crespo' }, { rosto: 3, nome: 'Cabelo ruivo' }, { rosto: 4, nome: 'Cabelo grisalho' }];

export type Roupa = 'jaqueta' | 'macacao' | 'xadrez' | 'moletom' | 'sobretudo' | 'farda' | 'roupao';
/** `preco`: 0 já vem com o jogador. Sem preço, só se acha no hotel. */
export const ROUPAS: Record<Roupa, { nome: string; preco?: number; cores: [string, string] }> = {
  jaqueta: { nome: 'Jaqueta de brim', preco: 0, cores: ['#4a6f8c', '#e2d3b4'] },
  xadrez: { nome: 'Camisa xadrez', preco: 2000, cores: ['#a83a30', '#3a1512'] },
  macacao: { nome: 'Macacão de oficina', preco: 5000, cores: ['#c06a2c', '#9a5020'] },
  moletom: { nome: 'Moletom de capuz', preco: 12000, cores: ['#5d4a78', '#c23a34'] },
  sobretudo: { nome: 'Sobretudo e gravata', preco: 30000, cores: ['#b08a5a', '#7a2328'] },
  farda: { nome: 'Farda antiga do hotel', cores: ['#2f6148', '#d8a840'] },
  roupao: { nome: 'Roupão da suíte', cores: ['#7a1f34', '#c99a3c'] },
};
export const TODAS_AS_ROUPAS = Object.keys(ROUPAS) as Roupa[];
export type Achada = 'farda' | 'roupao';
/** O que está no armário da garagem, e o que se veste. */
export interface Traje { rosto: Rosto; roupa: Roupa; tem: Roupa[] }
export const novoTraje = (): Traje => ({ rosto: 1, roupa: 'jaqueta', tem: ['jaqueta'] });

const achada = (r: Achada, curto: string, nome: string): Item => ({ id: `roupa/${r}`, tema: 'Roupa', tipo: ROUPAS[r].nome, curto, nome, largura: 2, altura: 2, nivel: 'S', valor: 0, pilha: 1 });
/** Não se vendem: ao sair com elas, vão para o armário da garagem. */
export const ITEM_ROUPA: Record<Achada, Item> = {
  farda: achada('farda', 'Farda', 'Serve em você. O nome bordado foi arrancado'),
  roupao: achada('roupao', 'Roupão', 'Veludo, com um H dourado no bolso'),
};
export const ACHADAS = Object.keys(ITEM_ROUPA) as Achada[];
/** Chance por expedição de cada uma aparecer, enquanto o jogador não a tiver, e onde. Fora da entrada. */
export const CHANCE_DE_ROUPA = 0.2;
const ONDE: Record<Achada, string> = { farda: 'arara', roupao: 'guardaRoupa' };
export function esconderRoupas(rs: readonly Recipiente[], r: Sorteio, tem: readonly Roupa[]): void {
  for (const a of ACHADAS) {
    const sai = r() < CHANCE_DE_ROUPA, k = r();
    if (!sai || tem.includes(a)) continue;
    const vagas = rs.filter((x) => x.tipo === ONDE[a] && andarEm({ z: x.caixa.z0 }) > 1);
    // se o sorteado estiver cheio, vale o seguinte
    for (let i = 0; i < vagas.length; i++) if (esconder(vagas[(Math.floor(k * vagas.length) + i) % vagas.length]!, { item: ITEM_ROUPA[a], n: 1 })) break;
  }
}

/** Veste o que já tem, ou compra e veste. */
export function vestir(casa: { dinheiro: number; traje?: Traje }, roupa: Roupa): 'vestida' | 'comprada' | 'sem dinheiro' | 'só no hotel' {
  const t = (casa.traje ??= novoTraje()), { preco } = ROUPAS[roupa];
  if (!t.tem.includes(roupa)) {
    if (preco === undefined) return 'só no hotel';
    if (casa.dinheiro < preco) return 'sem dinheiro';
    casa.dinheiro -= preco;
    t.tem.push(roupa);
    t.roupa = roupa;
    return 'comprada';
  }
  t.roupa = roupa;
  return 'vestida';
}

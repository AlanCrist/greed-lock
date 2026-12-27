import { caixa, distanciaDaCaixa, type Caixa, type Ponto } from './geometria';
import { CATALOGO, NIVEIS, ORDEM_DAS_CLASSES, peca, type Item, type Nivel } from './itens';
import { MOVEIS, areaEm, type Movel } from './mapa';
import type { Pilha } from './mochila';

export type TipoDeRecipiente = 'frigobar' | 'guardaRoupa' | 'criadoMudo' | 'balcao' | 'carrinho' | 'chao';
export const NOMES: Record<TipoDeRecipiente, string> = {
  frigobar: 'Frigobar', guardaRoupa: 'Guarda-roupa', criadoMudo: 'Criado-mudo', balcao: 'Balcão', carrinho: 'Carrinho de malas', chao: 'No chão',
};
/** Cada recipiente dá itens do seu tema (D-115). Vale o tema inteiro do catálogo ou um tipo. */
export const TEMAS: Record<Exclude<TipoDeRecipiente, 'chao'>, string[]> = {
  frigobar: ['Frigobar'],
  guardaRoupa: ['Cama e banho', 'Chinelos', 'Bolsa', 'Frasqueira'],
  criadoMudo: ['Higiene e uso pessoal', 'Rádio', 'Despertador', 'Telefone', 'Abajur', 'Cinzeiro', 'Carta'],
  balcao: ['Recepção e equipe', 'Placa de porta', 'Carta', 'Estatueta', 'Relógio de parede'],
  carrinho: ['Mala', 'Frasqueira', 'Bolsa', 'Embrulho de presente', 'Baú de viagem', 'Quadro'],
};
/** Chances por item na entrada (D-85) e de equipamento (D-173). */
export const CHANCES: Record<Nivel, number> = { C: 55, B: 28, A: 12, S: 4, 'S+': 1 };
export const CHANCE_DE_PECA = 0.06;
const NIVEL_DA_PECA = { C: 75, B: 22, A: 3 };
export const ITENS_NA_ENTRADA = 18;
const LUGARES = 3;

export const ALCANCE_DO_RECIPIENTE = 1;
/** Segundos para reconhecer cada item: vasculhar custa tempo, e o tempo corre (D-47). */
export const TEMPO_POR_ITEM = 0.6;

export interface Recipiente {
  id: number; tipo: TipoDeRecipiente; caixa: Caixa; area: string; quarto?: number;
  itens: Pilha[];
  /** Quantos itens já foram reconhecidos, com a fração do próximo. */
  visto: number; aberto: boolean;
}

export type Sorteio = () => number;
/** Sorteio com semente: a mesma expedição pode ser repetida nos testes. */
export function sorteio(semente: number): Sorteio {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const um = <T>(r: Sorteio, lista: readonly T[]): T => lista[Math.floor(r() * lista.length)]!;
function porPeso<K extends string>(r: Sorteio, pesos: Record<K, number>): K {
  const chaves = Object.keys(pesos) as K[];
  let v = r() * chaves.reduce((s, k) => s + pesos[k], 0);
  for (const k of chaves) if ((v -= pesos[k]) < 0) return k;
  return chaves[chaves.length - 1]!;
}

const guarda = (m: Movel): m is Movel & { tipo: keyof typeof TEMAS } => m.tipo in TEMAS;
export const novosRecipientes = (): Recipiente[] => MOVEIS.filter(guarda).map((m, id) => ({
  id, tipo: m.tipo, caixa: caixa(m.x, m.z, m.largura, m.profundidade, m.altura), area: areaEm(m)!.id,
  ...(m.quarto === undefined ? {} : { quarto: m.quarto }), itens: [], visto: 0, aberto: false,
}));

export const itensDoTema = (tipo: keyof typeof TEMAS): Item[] =>
  CATALOGO.filter((i) => TEMAS[tipo].includes(i.tema) || TEMAS[tipo].includes(i.tipo));
const POR_TEMA = Object.fromEntries((Object.keys(TEMAS) as (keyof typeof TEMAS)[]).map((t) =>
  [t, Object.fromEntries(NIVEIS.map((n) => [n, itensDoTema(t).filter((i) => i.nivel === n)]))])) as Record<keyof typeof TEMAS, Record<Nivel, Item[]>>;

/** O nível sai primeiro, e só depois o recipiente que pode ter aquele nível: assim as chances da D-85 valem no total. */
export function espalharLoot(rs: readonly Recipiente[], r: Sorteio, total = ITENS_NA_ENTRADA): void {
  const vagas = rs.filter((x) => x.tipo !== 'chao');
  for (let i = 0; i < total; i++) {
    const livres = vagas.filter((x) => x.itens.length < LUGARES);
    if (r() < CHANCE_DE_PECA) {
      const onde = livres.filter((x) => x.tipo !== 'frigobar');
      if (onde.length) um(r, onde).itens.push({ item: peca(um(r, ORDEM_DAS_CLASSES), porPeso(r, NIVEL_DA_PECA)), n: 1 });
      continue;
    }
    const nivel = porPeso(r, CHANCES);
    const onde = livres.filter((x) => POR_TEMA[x.tipo as keyof typeof TEMAS][nivel].length > 0);
    if (!onde.length) continue;
    const escolhido = um(r, onde);
    escolhido.itens.push({ item: um(r, POR_TEMA[escolhido.tipo as keyof typeof TEMAS][nivel]), n: 1 });
  }
}

/** O recipiente ao alcance para onde o personagem olha, na mesma área: não se vasculha através da parede. */
export function recipientePerto(rs: readonly Recipiente[], p: Ponto, giro: number): Recipiente | undefined {
  const area = areaEm(p)?.id;
  let melhor: Recipiente | undefined;
  let menor = Infinity;
  for (const r of rs) {
    const d = distanciaDaCaixa(p, r.caixa);
    if (r.area !== area || d > ALCANCE_DO_RECIPIENTE) continue;
    const px = Math.max(r.caixa.x0, Math.min(p.x, r.caixa.x1)) - p.x;
    const pz = Math.max(r.caixa.z0, Math.min(p.z, r.caixa.z1)) - p.z;
    const frente = d < 0.01 ? 1 : (-Math.sin(giro) * px - Math.cos(giro) * pz) / d;
    if (frente < 0.2) continue;
    const nota = d + (1 - frente);
    if (nota < menor) { menor = nota; melhor = r; }
  }
  return melhor;
}

/** Anda com a busca. Devolve verdadeiro quando um item novo aparece. */
export function vasculhar(r: Recipiente, dt: number): boolean {
  const antes = Math.floor(r.visto);
  // mesmo vazio, leva o tempo de um item até o jogador ter certeza
  r.visto = Math.min(Math.max(1, r.itens.length), r.visto + dt / TEMPO_POR_ITEM);
  return Math.floor(r.visto + 1e-9) > antes;
}
export const vistos = (r: Recipiente): Pilha[] => r.itens.slice(0, Math.floor(r.visto + 1e-9));

export function retirar(r: Recipiente, p: Pilha): void {
  const i = r.itens.indexOf(p);
  if (i < 0) return;
  r.itens.splice(i, 1);
  r.visto = r.itens.length ? Math.max(0, r.visto - 1) : 1;
}
export function devolver(r: Recipiente, p: Pilha): void {
  const vazio = r.itens.length === 0;
  r.itens.unshift(p);
  r.visto = vazio ? 1 : r.visto + 1;
}

/** Larga no chão. Junta com o que já estiver ali. */
export function largar(rs: Recipiente[], p: Ponto, pilha: Pilha): void {
  const area = areaEm(p)?.id ?? '';
  const perto = rs.find((r) => r.tipo === 'chao' && r.area === area && distanciaDaCaixa(p, r.caixa) < 0.5);
  if (perto) { devolver(perto, pilha); return; }
  rs.push({ id: Math.max(-1, ...rs.map((r) => r.id)) + 1, tipo: 'chao', caixa: caixa(p.x, p.z, 0.4, 0.4, 0.35), area, itens: [pilha], visto: 1, aberto: true });
}

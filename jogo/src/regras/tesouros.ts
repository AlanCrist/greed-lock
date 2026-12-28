import { usavel } from './combate';
import { caixa } from './geometria';
import { NIVEIS, TEMPO_DE_ABRIR, catalogoDo, type Item, type Nivel, type NivelDaPeca } from './itens';
import { FORA_DO_COMECO, QUARTOS, andarEm, areaEm, lugarEm, placaDe, type Andar, type Lugar } from './mapa';
import { guardar, novaMochila, tirar, type Mochila, type PilhaNaGrade } from './mochila';
import { TRANCADO, type EstadoDoQuarto } from './quartos';
import { GRADES, ITENS, NO_COMECO, esconder, espalharNiveis, porPeso, type Recipiente, type Sorteio } from './recipientes';
import { ITEM_DINHEIRO } from './venda';

/** Um por profundidade (D-118). */
export type NivelDaChave = 'A' | 'S' | 'S+';
type Chances = Record<Nivel, number>;
interface Trancado { corredor: Record<Lugar, string>; chance: number; itens: number; chances: Chances; cofre: Chances }
/** Chance de um item ser a chave, e o que há no quarto e no cofre (D-85, D-113, D-118). */
export const TRANCADOS: Record<NivelDaChave, Trancado> = {
  A: { corredor: { hotel: 'do Corredor 100', hospital: 'do Corredor 300' }, chance: 0.05, itens: 5, chances: { C: 25, B: 35, A: 30, S: 8.5, 'S+': 1.5 }, cofre: { C: 5, B: 25, A: 50, S: 17, 'S+': 3 } },
  S: { corredor: { hotel: 'do Corredor 200', hospital: 'das alas' }, chance: 0.025, itens: 10, chances: { C: 10, B: 25, A: 33, S: 28, 'S+': 4 }, cofre: { C: 0, B: 12, A: 30, S: 50, 'S+': 8 } },
  // o hotel tem o dobro dos sorteios previstos na economia: 0,4% por item mantém a chave a cada 4 ou 5 expedições
  'S+': { corredor: { hotel: 'do Corredor 000', hospital: 'do Corredor 500' }, chance: 0.004, itens: 20, chances: { C: 0, B: 12, A: 30, S: 33, 'S+': 25 }, cofre: { C: 0, B: 0, A: 15, S: 35, 'S+': 50 } },
};
export const NIVEIS_DAS_CHAVES = ['A', 'S', 'S+'] as const satisfies readonly NivelDaChave[];

/** Uma para cada quarto trancado (D-232). A cor é a do nível. Vai na mochila, ocupa um espaço e só vale na expedição (D-82). */
const CHAVES = new Map(QUARTOS.flatMap(({ numero, porta }): [number, Item][] => {
  const nivel = TRANCADO[numero], placa = placaDe(numero);
  return nivel ? [[numero, { ...usavel('chave', `Chave ${placa}`), id: `uso/chave-${placa}`, nome: `Abre o quarto ${placa}, ${TRANCADOS[nivel].corredor[lugarEm(porta)]}. Só vale nesta expedição`, nivel, pilha: 1 }]] : [];
}));
export const TODAS_AS_CHAVES = [...CHAVES.values()];
export const chaveDo = (numero: number): Item => CHAVES.get(numero)!;
/** Abre um cofre e quebra (D-83). Só se compra em casa (D-76). */
export const ITEM_BROCA: Item = { ...usavel('broca', 'Broca de cofre'), pilha: 1 };
export const PRECO_DA_BROCA = 1500;
/** Segundos para furar o cofre, e até onde se ouve. */
export const COFRE = { tempo: 4, ruido: 8, estrondo: 12 };

/** Tranca os quartos de sempre. Na primeira expedição, só o que se alcança. */
export function trancarQuartos(es: readonly EstadoDoQuarto[], comeco = false): void {
  for (const e of es) { const n = TRANCADO[e.quarto.numero]; if (n && !(comeco && (n !== 'A' || FORA_DO_COMECO.has(e.quarto.id)))) e.tranca = n; }
}

/** Uma chance por item da expedição para cada nível. A chave que sai é a de um dos quartos do nível, sem repetir: pode não sair nenhuma. `andares`: os que se pode visitar. */
export function esconderChaves(rs: readonly Recipiente[], r: Sorteio, andares: readonly Andar[]): void {
  const comeco = andares.length === 1;
  for (const n of NIVEIS_DAS_CHAVES) {
    const faltam = QUARTOS.filter((q) => TRANCADO[q.numero] === n && andares.includes(andarEm(q.porta)) && !(comeco && FORA_DO_COMECO.has(q.id)));
    for (const a of andares) for (let i = 0; i < (comeco ? NO_COMECO.itens : ITENS[a]) && faltam.length; i++) {
      if (r() >= TRANCADOS[n].chance) continue;
      const onde = rs.filter((x) => andarEm({ z: x.caixa.z0 }) === a), k = Math.floor(r() * faltam.length);
      if (onde.length && esconder(onde[Math.floor(r() * onde.length)]!, { item: chaveDo(faltam[k]!.numero), n: 1 })) faltam.splice(k, 1);
    }
  }
}

/** O cofre e a bagagem, que só existem nos quartos trancados, já com o que há em cada um (D-111). */
export function encherTrancados(rs: Recipiente[], es: readonly EstadoDoQuarto[], r: Sorteio): void {
  for (const { tranca, quarto: { numero, lado, porta } } of es) {
    if (!tranca) continue;
    const novo = (tipo: 'cofre' | 'bagagem' | 'sacola', x: number, z: number, largura: number, profundidade: number, altura: number): Recipiente => {
      const p = { x: porta.x + lado * x, z: porta.z + z };
      const n: Recipiente = {
        id: Math.max(-1, ...rs.map((o) => o.id)) + 1, tipo, caixa: caixa(p.x, p.z, largura, profundidade, altura), area: areaEm(p)!.id, quarto: numero,
        grade: novaMochila(GRADES[tipo]), ocultos: [], progresso: 0, conferido: false, aberto: false,
      };
      rs.push(n);
      return n;
    };
    const hospital = lugarEm(porta) === 'hospital', guardado = hospital ? 'sacola' : 'bagagem';
    novo(guardado, 1.1, 2.4, 0.7, 0.5, 0.6);
    novo(guardado, 3.78, 2.4, 0.45, 0.5, 0.6);
    const { itens, chances, cofre } = TRANCADOS[tranca];
    espalharNiveis(rs.filter((x) => x.quarto === numero && x.tipo !== 'cofre'), r, itens, chances);
    const c = novo('cofre', 1.5, -2.4, 0.75, 0.6, 0.95);
    c.lacrado = true;
    const nivel = porPeso(r, cofre);
    const cabem = catalogoDo(hospital ? 'hospital' : 'hotel').filter((i) => i.nivel === nivel && i.tema !== 'Itens fechados' && i.largura <= 2 && i.altura <= 2);
    esconder(c, { item: cabem[Math.floor(r() * cabem.length)]!, n: 1 });
  }
}

/** Itens fechados: a ferramenta abre os do seu nível ou menores, e o kit, só os C (D-134). */
export const fechado = (i: Item): boolean => i.tema === 'Itens fechados';
const ABRE: Record<NivelDaPeca, readonly string[]> = { Kit: ['C'], C: ['C'], B: ['C', 'B'], A: ['C', 'B', 'A'], S: ['C', 'B', 'A', 'S'], 'S+': NIVEIS };
export const consegueAbrir = (ferramenta: NivelDaPeca, i: Item): boolean => fechado(i) && ABRE[ferramenta].includes(i.nivel);
export const tempoDeAbrir = (ferramenta: NivelDaPeca): number => TEMPO_DE_ABRIR[ferramenta];
/** Nunca menos que o valor fechado (D-39, D-129). */
export const MAIOR_SORTE = 5;
export function dentroDe(i: Item, r: Sorteio): { valor: number; sorte: 'comum' | 'boa' | 'rara' } {
  const s = r();
  if (s < 0.6) return { valor: Math.round(i.valor * (1 + r() * 0.2)), sorte: 'comum' };
  return s < 0.9 ? { valor: i.valor * 2, sorte: 'boa' } : { valor: i.valor * MAIOR_SORTE, sorte: 'rara' };
}
/** Tira um da pilha e põe o dinheiro. Não muda nada se o dinheiro não couber. */
export function trocarPorDinheiro(m: Mochila, p: PilhaNaGrade, valor: number): boolean {
  const antes = m.pilhas.map((o) => ({ o, n: o.n }));
  if (p.n > 1) p.n--; else tirar(m, p);
  if (guardar(m, { item: ITEM_DINHEIRO, n: valor }) === 0) return true;
  m.pilhas = antes.map(({ o, n }) => { o.n = n; return o; });
  return false;
}
export const temLugarParaODinheiro = (m: Mochila, p: PilhaNaGrade): boolean => {
  const copia: Mochila = { ...m, pilhas: m.pilhas.map((o) => ({ ...o })) };
  return trocarPorDinheiro(copia, copia.pilhas[m.pilhas.indexOf(p)]!, p.item.valor * MAIOR_SORTE);
};

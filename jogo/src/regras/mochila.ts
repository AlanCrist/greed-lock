import type { EstiloDeFogo } from './armas';
import { GRADE, estiloDeFogo, peca, type Classe, type Item } from './itens';

/** Itens iguais empilham até 3 no mesmo espaço (D-89). */
export const PILHA_MAXIMA = 3;
export const pilhaMaxima = (i: Item): number => i.pilha ?? PILHA_MAXIMA;
export interface Pilha { item: Item; n: number }
export interface PilhaNaGrade extends Pilha { x: number; y: number }
/** Grade de espaços (D-24). Os itens não giram (D-96). */
export interface Mochila { largura: number; altura: number; pilhas: PilhaNaGrade[] }

export const novaMochila = ([largura, altura]: readonly [number, number]): Mochila => ({ largura, altura, pilhas: [] });
export const valorTotal = (m: Mochila): number => m.pilhas.reduce((s, p) => s + p.item.valor * p.n, 0);

export const pilhaEm = (m: Mochila, x: number, y: number): PilhaNaGrade | undefined =>
  m.pilhas.find((p) => x >= p.x && x < p.x + p.item.largura && y >= p.y && y < p.y + p.item.altura);

export function cabe(m: Mochila, item: Item, x: number, y: number, ignorar?: PilhaNaGrade): boolean {
  if (x < 0 || y < 0 || x + item.largura > m.largura || y + item.altura > m.altura) return false;
  return !m.pilhas.some((p) => p !== ignorar
    && x < p.x + p.item.largura && p.x < x + item.largura && y < p.y + p.item.altura && p.y < y + item.altura);
}

/** Primeiro lugar livre, de cima para baixo. */
export function lugarLivre(m: Mochila, item: Item): { x: number; y: number } | undefined {
  for (let y = 0; y < m.altura; y++) for (let x = 0; x < m.largura; x++) if (cabe(m, item, x, y)) return { x, y };
  return undefined;
}

/** `ocultas`: pilhas ainda não vasculhadas, em que não se empilha. Guarda o que couber e devolve quantos sobraram. Completa as pilhas antes de ocupar outro espaço. */
export function guardar(m: Mochila, { item, n }: Pilha, ocultas: readonly PilhaNaGrade[] = []): number {
  for (const p of m.pilhas) {
    if (p.item.id !== item.id || ocultas.includes(p)) continue;
    const vai = Math.min(n, pilhaMaxima(item) - p.n);
    p.n += vai;
    n -= vai;
  }
  while (n > 0) {
    const lugar = lugarLivre(m, item);
    if (!lugar) break;
    const vai = Math.min(n, pilhaMaxima(item));
    m.pilhas.push({ item, n: vai, ...lugar });
    n -= vai;
  }
  return n;
}

/** Coloca em um espaço escolhido: empilha se houver um igual ali. Devolve quantos sobraram. */
export function colocar(m: Mochila, { item, n }: Pilha, x: number, y: number): number {
  const igual = pilhaEm(m, x, y);
  if (igual?.item.id === item.id) {
    const vai = Math.min(n, pilhaMaxima(item) - igual.n);
    igual.n += vai;
    return n - vai;
  }
  if (!cabe(m, item, x, y)) return n;
  m.pilhas.push({ item, n, x, y });
  return 0;
}

export function tirar(m: Mochila, p: PilhaNaGrade): void { m.pilhas = m.pilhas.filter((o) => o !== p); }

/** O que acontece ao soltar uma pilha em um espaço, na mesma grade ou em outra. */
export interface Plano { tipo: 'mover' | 'juntar' | 'trocar'; trocas: { pilha: PilhaNaGrade; x: number; y: number }[] }

/**
 * Decide se dá para soltar ali (D-184). Sobre itens iguais, junta. Sobre outros, troca de lugar,
 * desde que todos caibam. Sem plano, a borda fica vermelha e nada acontece.
 */
export function planejar(de: Mochila, p: PilhaNaGrade, para: Mochila, x: number, y: number, ocultas: readonly PilhaNaGrade[] = []): Plano | undefined {
  const { item } = p;
  if (x < 0 || y < 0 || x + item.largura > para.largura || y + item.altura > para.altura) return undefined;
  const bate = (a: Item, ax: number, ay: number, b: Item, bx: number, by: number) =>
    ax < bx + b.largura && bx < ax + a.largura && ay < by + b.altura && by < ay + a.altura;
  const embaixo = para.pilhas.filter((o) => o !== p && bate(item, x, y, o.item, o.x, o.y));
  if (!embaixo.length) return { tipo: 'mover', trocas: [] };
  if (embaixo.some((o) => ocultas.includes(o))) return undefined;
  if (embaixo.length === 1 && embaixo[0]!.item.id === item.id) {
    return embaixo[0]!.n < pilhaMaxima(item) ? { tipo: 'juntar', trocas: [{ pilha: embaixo[0]!, x, y }] } : undefined;
  }
  // quem estava embaixo vai para o lugar de onde o item saiu: no canto dele ou na mesma posição relativa
  for (const relativo of embaixo.length === 1 ? [false, true] : [true]) {
    const trocas = embaixo.map((o) => ({ pilha: o, x: p.x + (relativo ? o.x - x : 0), y: p.y + (relativo ? o.y - y : 0) }));
    const parados = de.pilhas.filter((o) => o !== p && !embaixo.includes(o));
    const cabem = trocas.every((t, i) => t.x >= 0 && t.y >= 0 && t.x + t.pilha.item.largura <= de.largura && t.y + t.pilha.item.altura <= de.altura
      && !parados.some((o) => bate(t.pilha.item, t.x, t.y, o.item, o.x, o.y))
      && !(de === para && bate(t.pilha.item, t.x, t.y, item, x, y))
      && !trocas.some((o, k) => k !== i && bate(t.pilha.item, t.x, t.y, o.pilha.item, o.x, o.y)));
    if (cabem) return { tipo: 'trocar', trocas };
  }
  return undefined;
}

export function executar(plano: Plano, de: Mochila, p: PilhaNaGrade, para: Mochila, x: number, y: number): void {
  if (plano.tipo === 'juntar') {
    const alvo = plano.trocas[0]!.pilha;
    const vai = Math.min(p.n, pilhaMaxima(p.item) - alvo.n);
    alvo.n += vai;
    p.n -= vai;
    if (p.n === 0) tirar(de, p);
    return;
  }
  for (const t of plano.trocas) {
    if (de !== para) { tirar(para, t.pilha); de.pilhas.push(t.pilha); }
    t.pilha.x = t.x;
    t.pilha.y = t.y;
  }
  if (de !== para) { tirar(de, p); para.pilhas.push(p); }
  p.x = x;
  p.y = y;
}

/** Passa os itens para outra grade. Mantém os lugares se der; senão, arruma. */
export function trocarGrade(m: Mochila, grade: readonly [number, number]): Mochila | undefined {
  const nova = novaMochila(grade);
  if (m.pilhas.every((p) => p.x + p.item.largura <= nova.largura && p.y + p.item.altura <= nova.altura)) {
    nova.pilhas = m.pilhas.map((p) => ({ ...p }));
    return nova;
  }
  return organizar(m.pilhas, grade);
}

/** Junta os iguais e põe lado a lado, do maior para o menor. */
export function organizar(pilhas: readonly Pilha[], grade: readonly [number, number]): Mochila | undefined {
  const nova = novaMochila(grade);
  const area = ({ item }: Pilha) => item.largura * item.altura;
  const ordem = [...pilhas].sort((a, b) => area(b) - area(a) || b.item.altura - a.item.altura || a.item.id.localeCompare(b.item.id));
  return ordem.every((p) => guardar(nova, p) === 0) ? nova : undefined;
}

export interface Jogador {
  saude: number;
  equipado: Record<Classe, Item | null>;
  mochila: Mochila;
  naMao: 'corpo' | 'fogo';
  /** Tiros no carregador e tiros soltos. As caixas de munição ficam na mochila. */
  tiros: number; municao: number;
  /** O que ficou nas armas de outro tipo, para quando voltarem a ser usadas. */
  guardados?: Partial<Record<EstiloDeFogo, { tiros: number; municao: number }>>;
}
/** Ao trocar o tipo da arma à distância, a munição do outro tipo fica guardada com ela. */
export function trocarFogo(j: Jogador, nova: Item | null): void {
  const { fogo } = j.equipado;
  j.equipado.fogo = nova;
  if (fogo && nova && estiloDeFogo(fogo) === estiloDeFogo(nova)) return;
  if (fogo) { (j.guardados ??= {})[estiloDeFogo(fogo)] = { tiros: j.tiros, municao: j.municao }; j.tiros = j.municao = 0; }
  const g = nova && j.guardados?.[estiloDeFogo(nova)];
  if (g) { j.tiros = g.tiros; j.municao = g.municao; delete j.guardados![estiloDeFogo(nova)]; }
}
/** O kit grátis não tem arma de fogo (D-155). */
export const novoJogador = (): Jogador => ({
  saude: 100,
  equipado: { corpo: peca('corpo', 'Kit'), fogo: null, protecao: peca('protecao', 'Kit'), ferramenta: peca('ferramenta', 'Kit'), mochila: peca('mochila', 'Kit') },
  mochila: novaMochila(GRADE.Kit), naMao: 'corpo', tiros: 0, municao: 0,
});

/** A mochila só troca se o que está nela couber na outra. */
export const podeEquipar = (j: Jogador, grade: Mochila, p: PilhaNaGrade): boolean => {
  const nova = p.item.peca;
  return !!nova && (nova.classe !== 'mochila' || !!trocarGrade(grade === j.mochila ? semUma(grade, p) : j.mochila, GRADE[nova.nivel]));
};
const semUma = (m: Mochila, p: PilhaNaGrade): Mochila =>
  ({ ...m, pilhas: m.pilhas.flatMap((o) => (o !== p ? [o] : o.n > 1 ? [{ ...o, n: o.n - 1 }] : [])) });

/**
 * Equipa uma peça da mochila ou de um recipiente. A antiga fica no lugar da nova;
 * se não der, em outro espaço livre; e, sem nenhum, é devolvida para ficar no chão (D-173).
 */
export function equipar(j: Jogador, grade: Mochila, p: PilhaNaGrade, ocultas: readonly PilhaNaGrade[] = []): { ok: boolean; noChao?: Item } {
  const nova = p.item.peca;
  if (!nova || !podeEquipar(j, grade, p)) return { ok: false };
  const antiga = j.equipado[nova.classe];
  let destino = grade;
  if (nova.classe === 'mochila') {
    const daMochila = grade === j.mochila;
    j.mochila = trocarGrade(daMochila ? semUma(grade, p) : j.mochila, GRADE[nova.nivel])!;
    if (daMochila) destino = j.mochila;
  }
  if (destino === grade) { if (p.n > 1) p.n--; else tirar(grade, p); }
  if (nova.classe === 'fogo') trocarFogo(j, p.item); else j.equipado[nova.classe] = p.item;
  if (!antiga) return { ok: true };
  if (cabe(destino, antiga, p.x, p.y)) destino.pilhas.push({ item: antiga, n: 1, x: p.x, y: p.y });
  else if (guardar(destino, { item: antiga, n: 1 }, ocultas) > 0) return { ok: true, noChao: antiga };
  return { ok: true };
}

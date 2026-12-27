import { GRADE, peca, type Classe, type Item } from './itens';

/** Itens iguais empilham até 3 no mesmo espaço (D-89). */
export const PILHA_MAXIMA = 3;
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

/** Guarda o que couber e devolve quantos sobraram. Completa as pilhas antes de ocupar outro espaço. */
export function guardar(m: Mochila, { item, n }: Pilha): number {
  for (const p of m.pilhas) {
    if (p.item.id !== item.id) continue;
    const vai = Math.min(n, PILHA_MAXIMA - p.n);
    p.n += vai;
    n -= vai;
  }
  while (n > 0) {
    const lugar = lugarLivre(m, item);
    if (!lugar) break;
    const vai = Math.min(n, PILHA_MAXIMA);
    m.pilhas.push({ item, n: vai, ...lugar });
    n -= vai;
  }
  return n;
}

/** Coloca em um espaço escolhido: empilha se houver um igual ali. Devolve quantos sobraram. */
export function colocar(m: Mochila, { item, n }: Pilha, x: number, y: number): number {
  const igual = pilhaEm(m, x, y);
  if (igual?.item.id === item.id) {
    const vai = Math.min(n, PILHA_MAXIMA - igual.n);
    igual.n += vai;
    return n - vai;
  }
  if (!cabe(m, item, x, y)) return n;
  m.pilhas.push({ item, n, x, y });
  return 0;
}

export function tirar(m: Mochila, p: PilhaNaGrade): void { m.pilhas = m.pilhas.filter((o) => o !== p); }

/** Muda de lugar dentro da mochila. */
export function moverPilha(m: Mochila, p: PilhaNaGrade, x: number, y: number): void {
  if (cabe(m, p.item, x, y, p)) { p.x = x; p.y = y; return; }
  const alvo = pilhaEm(m, x, y);
  if (!alvo || alvo === p || alvo.item.id !== p.item.id) return;
  p.n = colocar(m, p, x, y);
  if (p.n === 0) tirar(m, p);
}

/** Passa os itens para outra grade. Mantém os lugares se der; senão, arruma do maior para o menor. */
export function trocarGrade(m: Mochila, grade: readonly [number, number]): Mochila | undefined {
  const nova = novaMochila(grade);
  if (m.pilhas.every((p) => p.x + p.item.largura <= nova.largura && p.y + p.item.altura <= nova.altura)) {
    nova.pilhas = m.pilhas.map((p) => ({ ...p }));
    return nova;
  }
  const area = (p: Pilha) => p.item.largura * p.item.altura;
  for (const p of [...m.pilhas].sort((a, b) => area(b) - area(a))) if (guardar(nova, p) > 0) return undefined;
  return nova;
}

export interface Jogador {
  saude: number;
  equipado: Record<Classe, Item | null>;
  mochila: Mochila;
  naMao: 'corpo' | 'fogo';
  tiros: number; municao: number; curativos: number;
}
/** O kit grátis não tem arma de fogo (D-155). */
export const novoJogador = (): Jogador => ({
  saude: 100,
  equipado: { corpo: peca('corpo', 'Kit'), fogo: null, protecao: peca('protecao', 'Kit'), ferramenta: peca('ferramenta', 'Kit'), mochila: peca('mochila', 'Kit') },
  mochila: novaMochila(GRADE.Kit), naMao: 'corpo', tiros: 0, municao: 0, curativos: 0,
});

/** Equipa uma peça da mochila. A antiga vai para a mochila ou, sem espaço, é devolvida para ficar no chão (D-173). */
export function equipar(j: Jogador, p: PilhaNaGrade): { ok: boolean; noChao?: Item } {
  const nova = p.item.peca;
  if (!nova) return { ok: false };
  const antes = j.mochila;
  const resto: Mochila = { ...antes, pilhas: antes.pilhas.filter((o) => o !== p).map((o) => ({ ...o })) };
  if (p.n > 1) resto.pilhas.push({ ...p, n: p.n - 1 });
  const depois = nova.classe === 'mochila' ? trocarGrade(resto, GRADE[nova.nivel]) : resto;
  if (!depois) return { ok: false };
  const antiga = j.equipado[nova.classe];
  j.mochila = depois;
  j.equipado[nova.classe] = p.item;
  if (antiga && guardar(j.mochila, { item: antiga, n: 1 }) > 0) return { ok: true, noChao: antiga };
  return { ok: true };
}

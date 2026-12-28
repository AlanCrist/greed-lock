import type { Ponto } from './geometria';
import { alcancaNivel, catalogoDo, type Item, type Nivel } from './itens';
import { andarEm, areaEm, type Andar } from './mapa';
import type { Pilha } from './mochila';
import { porPeso, type Sorteio } from './recipientes';

/**
 * A terceira regra do hotel, só para quem já chegou ao fundo (D-72, D-79): quando o telefone tocar, atenda.
 * Quem fala é a figura que compra, e pede uma encomenda que só vale nesta expedição (D-90).
 */
export interface Aparelho extends Ponto { /** Para onde se olha ao atendê-lo. */ giro: number }
const O = -Math.PI / 2, L = Math.PI / 2;
/** Presos à parede, só em áreas comuns (D-104). */
export const TELEFONES: Aparelho[] = [
  { x: -2.35, z: 0.1, giro: 0 }, { x: -1.9, z: -20.2, giro: L }, { x: -6.1, z: 4, giro: O },
  { x: -2.4, z: -59, giro: L }, { x: -7.9, z: -71.2, giro: L }, { x: 7.9, z: -65.6, giro: O }, { x: 2.9, z: -85, giro: O },
  { x: 2.4, z: -114.5, giro: O }, { x: 0.95, z: -130.3, giro: 0 }, { x: 8, z: -127.3, giro: Math.PI },
];
export const TELEFONE = { minimo: 50, varia: 90, toca: 35, alcance: 1.3 };

export interface Encomenda { tipo: string; nivel: Nivel; bonus: number; entregue?: boolean }
export interface Telefone { fase: 'espera' | 'tocando' | 'atendido' | 'perdido'; falta: number; qual?: number; encomenda?: Encomenda }
export const novoTelefone = (r: Sorteio): Telefone => ({ fase: 'espera', falta: TELEFONE.minimo + r() * TELEFONE.varia });

const doAndar = (a: Andar): number[] => TELEFONES.flatMap((t, i) => (andarEm(t) === a ? [i] : []));
/** Toca uma vez por expedição, no andar em que o jogador está. Se ele mudar de andar, toca lá também. */
export function atualizarTelefone(t: Telefone, p: Ponto, r: Sorteio, dt: number): 'toca' | 'mudou' | 'perdeu' | undefined {
  if (t.fase !== 'espera' && t.fase !== 'tocando') return undefined;
  t.falta -= dt;
  const andar = andarEm(p);
  const escolher = () => { const d = doAndar(andar); t.qual = d[Math.floor(r() * d.length)]!; };
  if (t.fase === 'espera') {
    if (t.falta > 0) return undefined;
    Object.assign(t, { fase: 'tocando', falta: TELEFONE.toca });
    escolher();
    return 'toca';
  }
  if (t.falta <= 0) { t.fase = 'perdido'; delete t.qual; return 'perdeu'; }
  if (andarEm(TELEFONES[t.qual!]!) !== andar) { escolher(); return 'mudou'; }
  return undefined;
}
/** O aparelho que toca, se estiver ao alcance e à frente. */
export function telefonePerto(t: Telefone, p: Ponto, giro: number): Aparelho | undefined {
  if (t.fase !== 'tocando') return undefined;
  const a = TELEFONES[t.qual!]!, dx = a.x - p.x, dz = a.z - p.z, d = Math.hypot(dx, dz) || 1;
  return d < TELEFONE.alcance && areaEm({ x: a.x + Math.sin(a.giro) * 0.4, z: a.z + Math.cos(a.giro) * 0.4 }) === areaEm(p) && (-Math.sin(giro) * dx - Math.cos(giro) * dz) / d > 0.4 ? a : undefined;
}

/** Nível mínimo, com a chance de cada um, e o bônus além do preço (D-132). */
const PEDIDOS = { C: 40, B: 30, A: 20, S: 10 } as const;
export const BONUS = { C: 5000, B: 10000, A: 20000, S: 40000 } as const;
/** Quase sempre pede algo que está em algum lugar desta expedição, para o pedido ter como ser cumprido. */
export const CHANCE_DE_EXISTIR = 0.8;
export function novaEncomenda(r: Sorteio, naExpedicao: readonly Item[]): Encomenda {
  const nivel = porPeso(r, PEDIDOS) as keyof typeof BONUS;
  const hotel = catalogoDo('hotel'), servem = (is: readonly Item[]) => [...new Set(is.filter((i) => hotel.includes(i) && alcancaNivel(i.nivel, nivel)).map((i) => i.tipo))];
  const daqui = r() < CHANCE_DE_EXISTIR ? servem(naExpedicao) : [], tipos = daqui.length ? daqui : servem(hotel);
  return { tipo: tipos[Math.floor(r() * tipos.length)]!, nivel, bonus: BONUS[nivel] };
}
export function atender(t: Telefone, r: Sorteio, naExpedicao: readonly Item[]): Encomenda {
  delete t.qual;
  t.fase = 'atendido';
  return (t.encomenda = novaEncomenda(r, naExpedicao));
}
export const serve = (e: Encomenda, i: Item): boolean => !i.peca && !i.uso && i.tipo === e.tipo && alcancaNivel(i.nivel, e.nivel);
/** O que a figura paga a mais pelo que está na mesa: uma vez só, por um item que sirva. */
export const bonusDaMesa = (t: Telefone | undefined, pilhas: readonly Pilha[]): number =>
  (t?.encomenda && !t.encomenda.entregue && pilhas.some((p) => serve(t.encomenda!, p.item)) ? t.encomenda.bonus : 0);

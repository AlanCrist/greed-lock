import type { Sorteio } from './recipientes';

/**
 * A primeira regra do hospital: quando chamam uma senha no alto-falante, fica-se parado (D-61). Um toque avisa antes, e só depois vale.
 * No Necrotério, ela se inverte (D-227): quem pega uma senha espera a vez, e na sua não pode ficar parado.
 */
export const SENHA = { aviso: 2.2, parado: 4, minimo: 45, varia: 40, folga: 0.35, naFrente: 3, naFila: 9, vez: 15 };
export interface Chamada {
  /** O último número chamado. */
  numero: number;
  /** Segundos até a próxima. */
  falta: number;
  fase: 'espera' | 'aviso' | 'parado' | 'vez';
  /** Há quanto tempo está na fase. */
  tempo: number;
  quebrou: boolean;
  /** A senha que o jogador pegou no Necrotério. */
  minha?: number;
}
const prazo = (c: Chamada, r: Sorteio): number => (c.minha === undefined ? SENHA.minimo + r() * SENHA.varia : SENHA.naFila);
export const novaChamada = (r: Sorteio): Chamada => ({ numero: 1 + Math.floor(r() * 900), falta: 25 + r() * 20, fase: 'espera', tempo: 0, quebrou: false });
export type EventoDaChamada = 'avisa' | 'chama' | 'quebrou' | 'acabou' | 'sua vez' | 'perdeu a vez';

const passa = (c: Chamada, fase: Chamada['fase']): void => { c.fase = fase; c.tempo = 0; };
/** `mexeu`: o jogador andou, atacou ou esquivou. Ser empurrado não conta: quem chama decide. */
export function atualizarChamada(c: Chamada, mexeu: boolean, r: Sorteio, dt: number): EventoDaChamada | undefined {
  c.tempo += dt;
  switch (c.fase) {
    case 'espera':
      if ((c.falta -= dt) > 0) return undefined;
      passa(c, 'aviso');
      return 'avisa';
    case 'aviso':
      if (c.tempo < SENHA.aviso) return undefined;
      c.numero = (c.numero % 999) + 1;
      c.quebrou = false;
      if (c.numero === c.minha) { passa(c, 'vez'); return 'sua vez'; }
      passa(c, 'parado');
      return 'chama';
    case 'parado':
      if (mexeu && !c.quebrou && c.tempo > SENHA.folga) { c.quebrou = true; return 'quebrou'; }
      if (c.tempo < SENHA.parado) return undefined;
      c.falta = prazo(c, r);
      passa(c, 'espera');
      return 'acabou';
    case 'vez':
      if (c.tempo < SENHA.vez) return undefined;
      largarSenha(c, r);
      return 'perdeu a vez';
  }
}
/** Pega a senha: faltam três números para ela, que passam a ser chamados mais depressa. */
export function pegarSenha(c: Chamada): number {
  c.minha = ((c.numero + SENHA.naFrente - 1) % 999) + 1;
  if (c.fase === 'espera') c.falta = Math.min(c.falta, 4);
  return c.minha;
}
export function largarSenha(c: Chamada, r: Sorteio): void { delete c.minha; c.falta = prazo(c, r); passa(c, 'espera'); }
export const escreverSenha = (n: number): string => String(n).padStart(3, '0');

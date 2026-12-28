import type { Atencao } from './atencao';
import type { Luta } from './combate';
import type { Final } from './fundo';
import type { Inimigo } from './inimigo';
import type { Corpo } from './movimento';
import type { EstadoDoQuarto } from './quartos';
import type { Recipiente } from './recipientes';
import type { Saidas } from './saidas';
import type { NivelDaChave } from './tesouros';

/** Tudo o que é preciso para continuar uma expedição pausada (D-33). O jogador fica em `Casa`. */
export interface EstadoDaExpedicao {
  corpo: Corpo; quartos: EstadoDoQuarto[]; recipientes: Recipiente[]; vistas: string[];
  atencao: Atencao; luta: Luta; inimigos: Inimigo[]; saidas: Saidas; chaves?: NivelDaChave[]; final?: Final; giro: number; tempo: number;
}

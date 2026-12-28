import type { Alas } from './alas';
import type { Atencao } from './atencao';
import type { Luta } from './combate';
import type { Final } from './fundo';
import type { Hora } from './hora';
import type { Inimigo } from './inimigo';
import type { Corpo } from './movimento';
import type { Lugar } from './planta';
import type { EstadoDoQuarto } from './quartos';
import type { Recipiente } from './recipientes';
import type { Saidas } from './saidas';
import type { Chamada } from './senha';
import type { NivelDaChave } from './tesouros';

/** Tudo o que é preciso para continuar uma expedição pausada (D-33). O jogador fica em `Casa`. */
export interface EstadoDaExpedicao {
  /** Ausente nas gravações de quando só havia o hotel. */
  lugar?: Lugar;
  /** Só no hospital. */
  chamada?: Chamada; alas?: Alas; hora?: Hora;
  corpo: Corpo; quartos: EstadoDoQuarto[]; recipientes: Recipiente[]; vistas: string[];
  atencao: Atencao; luta: Luta; inimigos: Inimigo[]; saidas: Saidas; chaves?: NivelDaChave[]; final?: Final; giro: number; tempo: number;
}

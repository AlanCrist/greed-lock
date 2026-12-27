import type { Ponto } from './geometria';
import { CORREDOR, QUARTOS, areaEm } from './mapa';

const DISTANCIA_PARA_VER_A_PORTA = 3;

/**
 * O que o mapa mostra (D-168). O quarto aparece quando o jogador passa pela porta, e não quando entra:
 * se fosse ao entrar, o mapa denunciaria os quartos visitados.
 */
export function explorar(vistas: Set<string>, p: Ponto): void {
  const area = areaEm(p)?.id;
  if (!area) return;
  vistas.add(area);
  if (area !== CORREDOR.id) return;
  for (const q of QUARTOS) if (Math.abs(p.z - q.porta.z) < DISTANCIA_PARA_VER_A_PORTA) vistas.add(q.id);
}

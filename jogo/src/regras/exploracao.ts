import type { Ponto } from './geometria';
import { QUARTOS, areaEm } from './mapa';

const DISTANCIA_PARA_VER_A_PORTA = 3;

/**
 * O que o mapa mostra (D-168). O quarto aparece quando o jogador passa pela porta, e não quando entra:
 * se fosse ao entrar, o mapa denunciaria os quartos visitados.
 */
export function explorar(vistas: Set<string>, p: Ponto): void {
  const area = areaEm(p);
  if (!area) return;
  vistas.add(area.id);
  if (area.tipo !== 'corredor') return;
  for (const q of QUARTOS) {
    const naParede = q.porta.x === area.x0 || q.porta.x === area.x1;
    if (naParede && Math.abs(p.z - q.porta.z) < DISTANCIA_PARA_VER_A_PORTA) vistas.add(q.id);
  }
}

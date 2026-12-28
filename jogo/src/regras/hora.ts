import type { Ponto } from './geometria';
import { MOVEIS, areaEm } from './mapa';
import { catalogoDo, type Item } from './itens';
import type { Sorteio } from './recipientes';

/**
 * A terceira regra do hospital, que só vale para quem já chegou ao fundo (D-70, D-228): quando o sino toca, é hora de dormir.
 * Deitar-se em um leito ou em uma maca a tempo rende um presente ao pé da cama.
 */
export const HORA = { minimo: 150, varia: 90, prazo: 24, deitado: 4 };
export interface Hora { falta: number; tocando: boolean; tempo: number; deitado: number }
export const novaHora = (r: Sorteio): Hora => ({ falta: 60 + r() * 60, tocando: false, tempo: 0, deitado: 0 });
export function atualizarHora(h: Hora, deitado: boolean, r: Sorteio, dt: number): 'toca' | 'dormiu' | 'quebrou' | undefined {
  if (!h.tocando) {
    if ((h.falta -= dt) > 0) return undefined;
    Object.assign(h, { tocando: true, tempo: 0, deitado: 0 });
    return 'toca';
  }
  h.tempo += dt;
  h.deitado = deitado ? h.deitado + dt : 0;
  // quem já se deitou a tempo pode terminar
  const fim = h.deitado >= HORA.deitado ? 'dormiu' : h.tempo >= HORA.prazo && !deitado ? 'quebrou' : undefined;
  if (fim) Object.assign(h, { tocando: false, falta: HORA.minimo + r() * HORA.varia });
  return fim;
}
/** `giro`: para onde olha quem está deitado. */
export interface Leito extends Ponto { area: string; altura: number; giro: number; sai: Ponto }
export const LEITOS: Leito[] = MOVEIS.filter((m) => m.tipo === 'leito' || m.tipo === 'maca').map((m) => {
  const aoLongoDeX = m.largura > m.profundidade, area = areaEm(m)!;
  // a cabeceira fica na parede do fundo do quarto. Sai-se pelo lado com mais espaço
  const giro = m.tipo === 'leito' ? (m.lado * Math.PI) / 2 : aoLongoDeX ? Math.PI / 2 : 0;
  const sai = aoLongoDeX ? { x: m.x, z: m.z + ((area.z0 + area.z1) / 2 > m.z ? 1 : -1) * (m.profundidade / 2 + 0.4) } : { x: m.x + ((area.x0 + area.x1) / 2 > m.x ? 1 : -1) * (m.largura / 2 + 0.4), z: m.z };
  return { x: m.x, z: m.z, area: area.id, altura: m.altura, giro, sai };
});
export function leitoPerto(p: Ponto, giro: number): Leito | undefined {
  const area = areaEm(p)?.id;
  return LEITOS.filter((l) => l.area === area && Math.hypot(l.x - p.x, l.z - p.z) < 1.7 && (-Math.sin(giro) * (l.x - p.x) - Math.cos(giro) * (l.z - p.z)) / (Math.hypot(l.x - p.x, l.z - p.z) || 1) > 0.4)
    .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
}
export function presente(r: Sorteio): Item {
  const nivel = r() < 0.72 ? 'A' : 'S', itens = catalogoDo('hospital').filter((i) => i.nivel === nivel && i.tema !== 'Itens fechados');
  return itens[Math.floor(r() * itens.length)]!;
}

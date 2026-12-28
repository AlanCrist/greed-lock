import type * as T from 'three';
import type { Ponto } from '../regras/geometria';
import type { Rosto } from '../regras/roupas';
import { Corpo3D } from './corpo';

/** Quem compra: uma sombra de casaco e chapéu. Não se vê o rosto até o jogador chegar ao fundo (D-165). Depois, é o do jogador, mais velho (D-160). */
export class Figura {
  private corpo: Corpo3D;
  readonly grupo: T.Group;
  private cabeca: T.Bone;
  constructor(private x: number, private z: number, giro: number, rosto?: Rosto) {
    this.corpo = new Corpo3D('casaco', rosto ? `velho${rosto}` : 'sombra');
    this.grupo = this.corpo.grupo;
    this.cabeca = this.corpo.osso('cabeca');
    // as mãos descansam no balcão
    for (const [l, d] of [['E', -1], ['D', 1]] as const) { this.corpo.osso(`braco${l}`).rotation.set(0.42, 0, -d * 0.05); this.corpo.osso(`ante${l}`).rotation.set(0.75, 0, -d * 0.35); }
    this.grupo.position.set(x, 0, z);
    this.grupo.rotation.y = giro;
  }
  atualizar(jogador: Ponto, tempo: number): void {
    const giro = Math.atan2(-(jogador.x - this.x), -(jogador.z - this.z));
    const falta = Math.atan2(Math.sin(giro - this.grupo.rotation.y), Math.cos(giro - this.grupo.rotation.y));
    this.grupo.rotation.y += falta * 0.015;
    this.cabeca.rotation.set(-0.06, Math.max(-0.9, Math.min(0.9, falta)) * 0.7, Math.sin(tempo * 0.6) * 0.09);
    this.corpo.osso('tronco').rotation.x = Math.sin(tempo * 1.4) * 0.008;
  }
}

import * as T from 'three';
import type { Ponto } from '../regras/geometria';
import { Construtor } from './quadrinho';

/** Quem compra: uma sombra de casaco e chapéu. Não se vê o rosto (D-165), só que ela acompanha o jogador com a cabeça. */
export class Figura {
  readonly grupo = new T.Group();
  private cabeca = new T.Group();
  constructor(private x: number, private z: number, giro: number) {
    new Construtor()
      .cilindro(0.2, 0.34, 1.1, 0x15131a, 0, 0.6, 0)
      .capsula(0.21, 0.34, 0x1b1822, 0, 1.24, 0, { escala: [1.15, 1, 0.8] })
      .capsula(0.06, 0.42, 0x1b1822, -0.27, 1.12, -0.08, { giro: [0.35, 0, -0.1] })
      .capsula(0.06, 0.42, 0x1b1822, 0.27, 1.12, -0.08, { giro: [0.35, 0, 0.1] })
      .caixa(0.34, 0.24, 0.16, 0x4a2c1a, 0, 0.82, -0.32).caixa(0.1, 0.04, 0.05, 0xa8843c, 0, 0.96, -0.32)
      .montar(this.grupo);
    new Construtor()
      .esfera(0.15, 0x0b0a0e, 0, 0, 0)
      .cilindro(0.29, 0.29, 0.03, 0x221d28, 0, 0.1, 0).cilindro(0.16, 0.17, 0.17, 0x221d28, 0, 0.19, 0).cilindro(0.172, 0.172, 0.035, 0x7a2b30, 0, 0.125, 0, { traco: 0 })
      .montar(this.cabeca);
    this.cabeca.position.y = 1.7;
    this.grupo.add(this.cabeca);
    this.grupo.position.set(x, 0, z);
    this.grupo.rotation.y = giro;
  }
  atualizar(jogador: Ponto, tempo: number): void {
    const giro = Math.atan2(-(jogador.x - this.x), -(jogador.z - this.z));
    const vira = (o: T.Object3D, k: number) => { const f = giro - o.rotation.y; o.rotation.y += Math.atan2(Math.sin(f), Math.cos(f)) * k; };
    vira(this.grupo, 0.015);
    this.cabeca.rotation.y = 0;
    this.cabeca.rotation.z = Math.sin(tempo * 0.6) * 0.09;
    this.grupo.scale.y = 1 + Math.sin(tempo * 1.4) * 0.006;
  }
}

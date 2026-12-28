import * as T from 'three';
import type { Ponto } from '../regras/geometria';
import { Construtor } from './quadrinho';

/** Quem compra: uma sombra de casaco e chapéu. Não se vê o rosto até o jogador chegar ao fundo (D-165). Depois, é o do catador, mais velho (D-160). */
export class Figura {
  readonly grupo = new T.Group();
  private cabeca = new T.Group();
  constructor(private x: number, private z: number, giro: number, rosto = false) {
    new Construtor()
      .cilindro(0.2, 0.34, 1.1, 0x15131a, 0, 0.6, 0)
      .capsula(0.21, 0.34, 0x1b1822, 0, 1.24, 0, { escala: [1.15, 1, 0.8] })
      .capsula(0.06, 0.42, 0x1b1822, -0.27, 1.12, -0.08, { giro: [0.35, 0, -0.1] })
      .capsula(0.06, 0.42, 0x1b1822, 0.27, 1.12, -0.08, { giro: [0.35, 0, 0.1] })
      .caixa(0.34, 0.24, 0.16, 0x4a2c1a, 0, 0.82, -0.32).caixa(0.1, 0.04, 0.05, 0xa8843c, 0, 0.96, -0.32)
      .montar(this.grupo);
    const cabeca = new Construtor();
    if (rosto) {
      const pele = 0xb58a6e, branco = 0xcfcac0, ruga = 0x7d5a46;
      cabeca.esfera(0.155, pele, 0, 0, 0).esfera(0.166, branco, 0, 0.02, 0.035, { escala: [1, 0.86, 0.95] }).caixa(0.03, 0.065, 0.05, pele, 0, -0.03, -0.16, { traco: 0.004 })
        // barba e bigode brancos, e a mesma boca
        .esfera(0.115, branco, 0, -0.105, -0.055, { escala: [1, 0.72, 0.85] }).caixa(0.11, 0.024, 0.03, branco, 0, -0.072, -0.152, { traco: 0.003 }).caixa(0.06, 0.012, 0.02, 0x7a3a34, 0, -0.098, -0.152, { traco: 0 });
      for (const d of [-1, 1]) cabeca.caixa(0.05, 0.022, 0.02, 0xf4efe6, d * 0.055, 0.01, -0.147, { traco: 0.004 }).caixa(0.018, 0.022, 0.012, 0x111111, d * 0.055, 0.01, -0.16, { traco: 0 })
        .caixa(0.07, 0.018, 0.024, branco, d * 0.056, 0.042, -0.15, { traco: 0, giro: [0, 0, -d * 0.18] }).caixa(0.045, 0.006, 0.012, ruga, d * 0.056, -0.018, -0.15, { traco: 0 }).caixa(0.006, 0.05, 0.01, ruga, d * 0.05, -0.05, -0.147, { traco: 0, giro: [0, 0, d * 0.5] });
    } else cabeca.esfera(0.15, 0x0b0a0e, 0, 0, 0);
    cabeca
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

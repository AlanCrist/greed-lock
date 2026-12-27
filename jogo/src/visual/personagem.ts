import * as T from 'three';
import type { Item } from '../regras/itens';
import { Construtor } from './quadrinho';

/** O que o corpo faz além de andar. */
export interface Pose { golpe: number; esquiva: number; mira: boolean; ferido: number; morto: boolean; arma: Item | null }

const COR = { jaqueta: 0x4a6880, calca: 0x3a3432, pele: 0xc58f6c, cabelo: 0x2a1a12, couro: 0x4a2c1a, lona: 0xa8682f };

/** Catador provisório: formas básicas, animadas por código. */
export class Personagem {
  readonly grupo = new T.Group();
  private tronco = new T.Group();
  private pernas: { coxa: T.Group; joelho: T.Group }[] = [];
  private bracos: T.Group[] = [];
  private fase = 0;
  private abaixado = 0;
  private mao!: T.Group;
  private armado = '';
  private queda = 0;
  /** Sobe a cada passada: marca a hora do som do passo. */
  passadas = 0;

  constructor() {
    const osso = (pai: T.Object3D, x: number, y: number, z: number, monta: (c: Construtor) => void): T.Group => {
      const g = new T.Group();
      g.position.set(x, y, z);
      const c = new Construtor();
      monta(c);
      c.montar(g);
      pai.add(g);
      return g;
    };
    for (const d of [-1, 1]) {
      const coxa = osso(this.grupo, d * 0.115, 0.92, 0, (c) => c.capsula(0.09, 0.28, COR.calca, 0, -0.2, 0));
      const joelho = osso(coxa, 0, -0.43, 0, (c) => c.capsula(0.075, 0.28, COR.calca, 0, -0.2, 0).caixa(0.13, 0.1, 0.28, 0x3a2015, 0, -0.43, -0.05));
      this.pernas.push({ coxa, joelho });
    }
    const corpo = new Construtor()
      .capsula(0.2, 0.32, COR.jaqueta, 0, 0.33, 0, { escala: [1.08, 1, 0.8] })
      .cilindro(0.06, 0.07, 0.14, COR.pele, 0, 0.68, 0)
      .esfera(0.155, COR.pele, 0, 0.87, 0)
      .esfera(0.168, COR.cabelo, 0, 0.905, 0.03, { escala: [1, 0.88, 0.95] })
      .caixa(0.028, 0.06, 0.045, COR.pele, 0, 0.84, -0.16, { traco: 0.004 })
      .caixa(0.07, 0.014, 0.02, 0x9a4a40, 0, 0.775, -0.135, { traco: 0 })
      .caixa(0.38, 0.48, 0.2, COR.lona, 0, 0.36, 0.25)
      .caixa(0.4, 0.12, 0.23, COR.couro, 0, 0.59, 0.25)
      .caixa(0.26, 0.18, 0.07, COR.couro, 0, 0.25, 0.37);
    for (const d of [-1, 1]) {
      corpo.caixa(0.055, 0.03, 0.02, 0xf4efe6, d * 0.055, 0.88, -0.147, { traco: 0.004 })
        .caixa(0.02, 0.028, 0.012, 0x111111, d * 0.055, 0.88, -0.16, { traco: 0 })
        .caixa(0.066, 0.014, 0.02, COR.cabelo, d * 0.055, 0.915, -0.148, { traco: 0 })
        .esfera(0.032, COR.pele, d * 0.158, 0.86, 0)
        .caixa(0.05, 0.5, 0.03, COR.couro, d * 0.13, 0.4, -0.165);
    }
    corpo.montar(this.tronco);
    this.grupo.add(this.tronco);
    for (const d of [-1, 1]) {
      const braco = osso(this.tronco, d * 0.27, 0.52, 0, (c) => c.capsula(0.065, 0.2, COR.jaqueta, 0, -0.13, 0));
      braco.rotation.z = d * 0.1;
      const ante = osso(braco, 0, -0.28, 0, (c) => c.capsula(0.055, 0.18, COR.jaqueta, 0, -0.11, 0).esfera(0.068, COR.pele, 0, -0.27, 0));
      ante.rotation.x = 0.35;
      if (d === 1) { this.mao = new T.Group(); this.mao.position.y = -0.28; ante.add(this.mao); }
      this.bracos.push(braco);
    }
  }

  atualizar(x: number, z: number, giro: number, rapidez: number, agachado: boolean, pose: Pose, dt: number): void {
    this.grupo.position.set(x, 0, z);
    const falta = giro - this.grupo.rotation.y;
    this.grupo.rotation.y += Math.atan2(Math.sin(falta), Math.cos(falta)) * (1 - Math.exp(-dt * 14));
    this.abaixado += ((agachado ? 1 : 0) - this.abaixado) * (1 - Math.exp(-dt * 11));

    const antes = Math.floor(this.fase / Math.PI);
    this.fase += rapidez * dt * (agachado ? 4.2 : 3);
    if (Math.floor(this.fase / Math.PI) > antes) this.passadas++;

    const b = this.abaixado;
    const forca = Math.min(1, rapidez / 2.3) * (0.55 + Math.min(0.3, rapidez * 0.05));
    const onda = Math.sin(this.fase);
    const quadril = T.MathUtils.lerp(0.92, 0.55, b) + Math.abs(Math.cos(this.fase)) * forca * 0.05;
    this.pernas.forEach(({ coxa, joelho }, i) => {
      const k = i ? onda : -onda;
      const vai = Math.max(0, i ? Math.cos(this.fase) : -Math.cos(this.fase));
      coxa.position.y = quadril;
      coxa.rotation.x = T.MathUtils.lerp(k * forca, 1.2 + k * forca * 0.5, b);
      joelho.rotation.x = T.MathUtils.lerp(-0.08 - vai * forca * 1.3, -1.95 - vai * forca * 0.4, b);
    });
    this.bracos.forEach((braco, i) => (braco.rotation.x = (i ? -onda : onda) * forca * 0.85 + b * 0.6));
    this.tronco.position.y = quadril;
    this.tronco.rotation.x = -rapidez * 0.03 - b * 0.5;

    this.armar(pose.arma);
    const direito = this.bracos[1]!;
    direito.rotation.z = 0.1;
    if (pose.mira) direito.rotation.x = 1.35 - this.tronco.rotation.x;
    if (pose.golpe > 0) {
      // recua, desce de uma vez e volta
      const g = 1 - pose.golpe;
      direito.rotation.x = g < 0.3 ? T.MathUtils.lerp(0.4, 2.7, g / 0.3) : g < 0.5 ? T.MathUtils.lerp(2.7, 0.3, (g - 0.3) / 0.2) : T.MathUtils.lerp(0.3, 0, (g - 0.5) / 0.5);
      direito.rotation.z = g < 0.5 ? -0.25 : 0;
      this.tronco.rotation.x -= Math.sin(g * Math.PI) * 0.25;
    }
    const e = Math.sin(pose.esquiva * Math.PI);
    this.grupo.position.y = -e * 0.22;
    this.tronco.rotation.x -= e * 0.55;
    // levou um golpe: dobra o corpo e cambaleia
    const f = pose.ferido * pose.ferido;
    this.tronco.rotation.x -= f * 0.7;
    this.tronco.rotation.z = Math.sin(pose.ferido * 9) * f * 0.45;
    if (!pose.golpe && !pose.mira) this.bracos.forEach((braco, i) => { braco.rotation.x += f * 0.9; if (i) braco.rotation.z = 0.1 + f * 0.6; });
    this.queda = pose.morto ? Math.min(1, this.queda + dt * 1.8) : 0;
    this.grupo.rotation.x = -this.queda * this.queda * 1.5;
  }

  private armar(arma: Item | null): void {
    const id = arma?.id ?? '';
    if (id === this.armado) return;
    this.armado = id;
    this.mao.traverse((o) => { if (o instanceof T.Mesh) o.geometry.dispose(); });
    this.mao.clear();
    if (!arma) return;
    const c = new Construtor();
    if (arma.peca!.classe === 'fogo') c.caixa(0.045, 0.3, 0.07, 0x9aa0a6, 0, -0.12, 0).caixa(0.045, 0.07, 0.15, 0x3a2a20, 0, 0, 0.06);
    else {
      // seguro na horizontal, para a frente do personagem
      const giro: [number, number, number] = [Math.PI / 2, 0, 0];
      switch (arma.nivel) {
        case 'C': c.cilindro(0.045, 0.025, 0.75, 0xb98a55, 0, -0.02, -0.3, { giro: [-Math.PI / 2, 0, 0] }); break;
        case 'B': c.cilindro(0.022, 0.022, 0.7, 0xc23038, 0, -0.02, -0.28, { giro }).caixa(0.04, 0.13, 0.05, 0xc23038, 0, -0.07, -0.62); break;
        case 'A': c.cilindro(0.022, 0.026, 0.75, 0xa8682f, 0, -0.02, -0.3, { giro }).caixa(0.05, 0.24, 0.14, 0xc23038, 0, -0.07, -0.6).caixa(0.03, 0.07, 0.17, 0xc9cdd2, 0, -0.21, -0.6); break;
        default: c.cilindro(0.018, 0.018, 0.95, 0xb98a55, 0, -0.02, -0.36, { giro });
      }
    }
    c.montar(this.mao);
  }
}

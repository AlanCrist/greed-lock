import * as T from 'three';
import type { Item } from '../regras/itens';
import { armaNaMao } from './armas';
import { Corpo3D } from './corpo';

/** O que o corpo faz além de andar. */
export interface Pose { golpe: number; impacto: number; esquiva: number; mira: boolean; ferido: number; morto: boolean; arma: Item | null }

const QUADRIL = 0.86, DE_CORCORAS = 0.5;

/** O catador, esculpido (D-222) e animado por código. */
export class Personagem {
  private corpo = new Corpo3D('catador');
  readonly grupo = this.corpo.grupo;
  private tronco = this.corpo.osso('tronco');
  private quadril = this.corpo.osso('quadril');
  private cabeca = this.corpo.osso('cabeca');
  private pernas = ['E', 'D'].map((l) => ({ coxa: this.corpo.osso(`coxa${l}`), joelho: this.corpo.osso(`canela${l}`) }));
  private bracos = ['E', 'D'].map((l) => this.corpo.osso(`braco${l}`));
  private antes = ['E', 'D'].map((l) => this.corpo.osso(`ante${l}`));
  private mao = new T.Group();
  private fase = 0;
  private tempo = 0;
  private abaixado = 0;
  private armado = '';
  private queda = 0;
  /** Sobe a cada passada: marca a hora do som do passo. */
  passadas = 0;

  constructor() {
    this.mao.position.copy(this.corpo.palma('D'));
    this.palma = this.mao.position.clone();
    this.antes[1]!.add(this.mao);
  }
  private palma: T.Vector3;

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
    const quadril = T.MathUtils.lerp(QUADRIL, DE_CORCORAS, b) + Math.abs(Math.cos(this.fase)) * forca * 0.05;
    this.pernas.forEach(({ coxa, joelho }, i) => {
      const k = i ? onda : -onda;
      const vai = Math.max(0, i ? Math.cos(this.fase) : -Math.cos(this.fase));
      coxa.position.y = quadril;
      coxa.rotation.x = T.MathUtils.lerp(k * forca, 1.2 + k * forca * 0.5, b);
      joelho.rotation.x = T.MathUtils.lerp(-0.08 - vai * forca * 1.3, -1.95 - vai * forca * 0.4, b);
    });
    this.bracos.forEach((braco, i) => (braco.rotation.x = (i ? -onda : onda) * forca * 0.85 + b * 0.6));
    this.antes.forEach((ante, i) => (ante.rotation.x = 0.12 + forca * 0.55 + (i ? -onda : onda) * forca * 0.25 + b * 0.5));
    this.tempo += dt;
    const respira = Math.sin(this.tempo * 1.7) * 0.006 * (1 - Math.min(1, rapidez));
    this.quadril.position.y = this.tronco.position.y = quadril;
    this.quadril.rotation.y = -onda * forca * 0.16;
    this.tronco.rotation.x = -rapidez * 0.03 - b * 0.5 + respira;
    this.tronco.rotation.y = onda * forca * 0.14;
    this.cabeca.rotation.set(-this.tronco.rotation.x * 0.75, -this.tronco.rotation.y, 0);

    this.armar(pose.arma);
    const direito = this.bracos[1]!;
    direito.rotation.z = 0;
    this.mao.rotation.x = 0;
    this.mao.position.copy(this.palma);
    const estilo = pose.arma?.peca?.estilo;
    if (pose.mira) {
      direito.rotation.x = 1.42 - this.tronco.rotation.x;
      direito.rotation.z = -0.12;
      this.antes[1]!.rotation.x = 0.12;
      // as grandes se seguram com as duas mãos
      if (estilo === 'espingarda' || estilo === 'besta') { this.bracos[0]!.rotation.x = 1.25 - this.tronco.rotation.x; this.bracos[0]!.rotation.z = 0.5; this.antes[0]!.rotation.x = 0.35; }
    } else this.bracos[0]!.rotation.z = 0;
    if (pose.golpe > 0) {
      // recua, desce de uma vez e volta
      // o instante em que acerta muda de arma para arma, e a animação o acompanha
      const t = 1 - pose.golpe, i = pose.impacto;
      const g = t < i ? (t / i) * 0.42 : 0.42 + ((t - i) / (1 - i)) * 0.58;
      if (estilo === 'longa') {
        // estocada: puxa para trás e empurra em linha reta
        const vai = g < 0.25 ? -g / 0.25 : g < 0.42 ? T.MathUtils.lerp(-1, 1, (g - 0.25) / 0.17) : 1 - (g - 0.42) / 0.58;
        direito.rotation.x = 0.35 + vai * 0.55;
        this.mao.rotation.x = -direito.rotation.x - 0.3;
        this.mao.position.z = this.palma.z - vai * 0.4;
        this.tronco.rotation.x -= Math.max(0, vai) * 0.3;
      } else {
      direito.rotation.x = g < 0.3 ? T.MathUtils.lerp(0.4, 2.7, g / 0.3) : g < 0.5 ? T.MathUtils.lerp(2.7, 0.3, (g - 0.3) / 0.2) : T.MathUtils.lerp(0.3, 0, (g - 0.5) / 0.5);
      direito.rotation.z = g < 0.5 ? -0.25 : 0;
      this.antes[1]!.rotation.x = 0.35;
      this.tronco.rotation.x -= Math.sin(g * Math.PI) * (estilo === 'pesada' ? 0.5 : 0.25);
      this.tronco.rotation.y += Math.sin(g * Math.PI) * 0.3;
      if (estilo === 'pesada') this.bracos[0]!.rotation.x = direito.rotation.x * 0.8;
      }
    }
    const e = Math.sin(pose.esquiva * Math.PI);
    this.grupo.position.y = -e * 0.22;
    this.tronco.rotation.x -= e * 0.55;
    // levou um golpe: dobra o corpo e cambaleia
    const f = pose.ferido * pose.ferido;
    this.tronco.rotation.x -= f * 0.7;
    this.tronco.rotation.z = Math.sin(pose.ferido * 9) * f * 0.45;
    if (!pose.golpe && !pose.mira) this.bracos.forEach((braco, i) => { braco.rotation.x += f * 0.9; if (i) braco.rotation.z = f * 0.6; });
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
    this.mao.add(armaNaMao(arma));
  }
}

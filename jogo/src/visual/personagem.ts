import * as T from 'three';
import type { Item, NivelDaPeca } from '../regras/itens';
import { novoTraje, type Rosto, type Roupa } from '../regras/roupas';
import { armaNaMao } from './armas';
import { Corpo3D, type NomeDaFigura } from './corpo';

/** O que o corpo faz além de andar. Os que vão de 0 a 1 dizem quanto já passou; 0 é não estar fazendo. */
export interface Pose {
  golpe: number; impacto: number; esquiva: number; mira: boolean; ferido: number; morto: boolean; arma: Item | null;
  /** De 1 a 0, depois de cada tiro. */
  tiro?: number;
  recarga?: number; curativo?: number; calmante?: number;
  /** Mexe em um móvel, ou fura um cofre: as mãos estão ocupadas. */
  vasculha?: boolean; fura?: boolean;
  /** A caixa da coleção nos braços (D-48). */
  carrega?: boolean;
}
/** Um movimento curto do braço livre: a maçaneta, o que se pega de uma vez. */
const GESTO = 0.42;
const QUADRIL = 0.86, DE_CORCORAS = 0.5;
const { sin, cos, min, max, abs, PI } = Math, { lerp, smoothstep } = T.MathUtils;
/** Sobe, fica e desce: 0 nas pontas, 1 no meio. */
const meio = (t: number, borda = 0.18) => smoothstep(t, 0, borda) * (1 - smoothstep(t, 1 - borda, 1));

/** O catador, esculpido (D-222), com o rosto, a roupa e a mochila que tiver (D-211), e animado por código. */
export class Personagem {
  private corpo = new Corpo3D('rosto1', 'roupaJaqueta', 'mochilaKit');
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
  private ocupado = 0;
  private gesticula = 0;
  private armado = '';
  private queda = 0;
  /** Sobe a cada passada: marca a hora do som do passo. */
  passadas = 0;

  constructor() {
    this.mao.position.copy(this.corpo.palma('D'));
    this.palma = this.mao.position.clone();
    this.antes[1]!.add(this.mao);
    this.bracada.position.set(0, 0.2, -0.42);
    this.tronco.add(this.bracada);
  }
  private palma: T.Vector3;
  /** O que se leva nos braços, na altura do peito. */
  readonly bracada = new T.Group();

  /** Sem traje, o de quem acabou de chegar. */
  vestir(traje: { rosto: Rosto; roupa: Roupa } | undefined, mochila: NivelDaPeca = 'Kit'): void {
    const { rosto, roupa } = traje ?? novoTraje();
    this.corpo.vestir(`rosto${rosto}`, `roupa${roupa[0]!.toUpperCase()}${roupa.slice(1)}` as NomeDaFigura, `mochila${mochila}`);
  }
  /** Estende a mão livre: para a porta, para o que se pega. */
  gesto(): void { this.gesticula = GESTO; }

  atualizar(x: number, z: number, giro: number, rapidez: number, agachado: boolean, pose: Pose, dt: number): void {
    this.grupo.position.set(x, 0, z);
    const falta = giro - this.grupo.rotation.y;
    this.grupo.rotation.y += Math.atan2(sin(falta), cos(falta)) * (1 - Math.exp(-dt * 14));
    this.abaixado += ((agachado ? 1 : 0) - this.abaixado) * (1 - Math.exp(-dt * 11));
    this.gesticula = max(0, this.gesticula - dt);

    const antes = Math.floor(this.fase / PI);
    this.fase += rapidez * dt * (agachado ? 4.2 : 3);
    if (Math.floor(this.fase / PI) > antes) this.passadas++;

    const b = this.abaixado, [esquerdo, direito] = this.bracos as [T.Bone, T.Bone], [anteE, anteD] = this.antes as [T.Bone, T.Bone];
    // correndo, os cotovelos se fecham, os joelhos sobem e o corpo se inclina
    const corre = smoothstep(rapidez, 2.7, 4) * (1 - b);
    const forca = min(1, rapidez / 2.3) * (0.55 + min(0.3, rapidez * 0.05));
    const onda = sin(this.fase);
    const quadril = lerp(QUADRIL, DE_CORCORAS, b) + abs(cos(this.fase)) * forca * (0.05 + corre * 0.04);
    this.pernas.forEach(({ coxa, joelho }, i) => {
      const k = i ? onda : -onda;
      const vai = max(0, i ? cos(this.fase) : -cos(this.fase));
      coxa.position.y = quadril;
      coxa.rotation.x = lerp(k * forca + vai * corre * 0.4, 1.2 + k * forca * 0.5, b);
      joelho.rotation.x = lerp(-0.08 - vai * forca * 1.3 - max(0, -k) * corre * 0.7, -1.95 - vai * forca * 0.4, b);
    });
    this.bracos.forEach((braco, i) => { braco.rotation.x = (i ? -onda : onda) * forca * 0.85 + b * 0.6 + corre * 0.15; braco.rotation.y = braco.rotation.z = 0; });
    this.antes.forEach((ante, i) => { ante.rotation.x = 0.12 + forca * 0.55 + corre * 0.75 + (i ? -onda : onda) * forca * 0.25 + b * 0.5; ante.rotation.z = 0; });
    this.tempo += dt;
    const parado = 1 - min(1, rapidez), respira = sin(this.tempo * 1.7) * 0.006 * parado;
    this.quadril.position.y = this.tronco.position.y = quadril;
    this.quadril.rotation.y = -onda * forca * 0.16;
    this.tronco.rotation.x = -rapidez * 0.03 - corre * 0.1 - b * 0.5 + respira;
    this.tronco.rotation.y = onda * forca * 0.14;
    this.tronco.rotation.z = 0;
    this.cabeca.rotation.set(-this.tronco.rotation.x * 0.75, -this.tronco.rotation.y, 0);

    const cura = pose.curativo ?? 0, calma = pose.calmante ?? 0, recarga = pose.recarga ?? 0;
    const maos = !!pose.vasculha || !!pose.fura;
    this.ocupado += ((maos ? 1 : 0) - this.ocupado) * (1 - Math.exp(-dt * 12));
    // a arma fica guardada enquanto as mãos fazem outra coisa
    this.armar(maos || pose.carrega || cura > 0 || calma > 0 ? null : pose.arma);
    this.mao.rotation.set(0, 0, 0);
    this.mao.position.copy(this.palma);
    const estilo = pose.arma?.peca?.estilo, grande = estilo === 'espingarda' || estilo === 'besta';
    if (this.gesticula > 0 && !pose.golpe) {
      const g = sin((1 - this.gesticula / GESTO) * PI);
      esquerdo.rotation.x = lerp(esquerdo.rotation.x, 1.15, g);
      esquerdo.rotation.z = 0.12 * g;
      anteE.rotation.x = lerp(anteE.rotation.x, 0.3, g);
      this.tronco.rotation.y -= g * 0.18;
      this.tronco.rotation.x -= g * 0.1;
    }
    if (this.ocupado > 0.01) this.mexer(!!pose.fura);
    if (pose.carrega) {
      // os dois braços por baixo da caixa, e o corpo um pouco para trás, para equilibrar o peso
      this.bracos.forEach((braco, i) => { braco.rotation.set(0.62 + sin(this.fase * 2) * 0.02 * forca, 0, (i ? 1 : -1) * 0.06); this.antes[i]!.rotation.set(0.98, 0, (i ? -1 : 1) * 0.1); });
      this.tronco.rotation.x += 0.09;
      this.tronco.rotation.y *= 0.3;
    }
    if (pose.mira) {
      const coice = (pose.tiro ?? 0) ** 3;
      direito.rotation.x = 1.42 - this.tronco.rotation.x + coice * (grande ? 0.22 : 0.42);
      direito.rotation.z = -0.12;
      anteD.rotation.x = 0.12 + coice * 0.25;
      this.tronco.rotation.x += coice * (grande ? 0.14 : 0.05);
      // as grandes se seguram com as duas mãos
      if (grande) { esquerdo.rotation.x = 1.25 - this.tronco.rotation.x; esquerdo.rotation.z = 0.5; anteE.rotation.x = 0.35; }
    }
    if (recarga > 0) this.recarregar(recarga, estilo ?? 'revolver');
    if (cura > 0) {
      // o antebraço esquerdo na frente do peito, e a mão direita dá voltas nele
      const k = meio(cura, 0.15), v = cura * 7 * PI;
      esquerdo.rotation.set(lerp(esquerdo.rotation.x, 0.75, k), 0, 0.3 * k); anteE.rotation.x = lerp(anteE.rotation.x, 1.15, k); anteE.rotation.z = 0.35 * k;
      direito.rotation.set(lerp(direito.rotation.x, 0.85 + sin(v) * 0.13, k), 0, (-0.42 + cos(v) * 0.12) * k); anteD.rotation.x = lerp(anteD.rotation.x, 1.15 + cos(v) * 0.16, k);
      this.cabeca.rotation.x -= 0.4 * k;
      this.tronco.rotation.x -= 0.1 * k;
    }
    if (calma > 0) {
      // leva o frasco à boca e joga a cabeça para trás
      const k = meio(calma, 0.25), engole = meio(min(1, max(0, (calma - 0.3) / 0.55)), 0.35);
      direito.rotation.set(lerp(direito.rotation.x, 1.0 + engole * 0.2, k), 0, -0.3 * k); anteD.rotation.x = lerp(anteD.rotation.x, 1.95, k);
      this.cabeca.rotation.x += 0.45 * engole;
      this.tronco.rotation.x += 0.08 * engole;
    }
    if (pose.golpe > 0) this.golpear(pose, estilo);
    const e = sin(pose.esquiva * PI);
    this.grupo.position.y = -e * 0.22;
    this.tronco.rotation.x -= e * 0.55;
    this.pernas.forEach(({ coxa, joelho }, i) => { coxa.rotation.x += e * (i ? 0.7 : -0.35); joelho.rotation.x -= e * 0.75; });
    // levou um golpe: dobra o corpo e cambaleia
    const f = pose.ferido * pose.ferido;
    this.tronco.rotation.x -= f * 0.7;
    this.tronco.rotation.z = sin(pose.ferido * 9) * f * 0.45;
    if (!pose.golpe && !pose.mira) this.bracos.forEach((braco, i) => { braco.rotation.x += f * 0.9; if (i) braco.rotation.z = f * 0.6; });
    this.cair(pose.morto, dt);
  }

  /** Curvado sobre o móvel, as duas mãos procuram. Com a broca, elas empurram e tremem. */
  private mexer(fura: boolean): void {
    const k = this.ocupado, t = this.tempo;
    this.tronco.rotation.x -= (fura ? 0.22 : 0.36) * k;
    this.cabeca.rotation.x -= 0.12 * k;
    this.bracos.forEach((braco, i) => {
      const s = i ? 1 : -1, passo = t * 5.2 + i * PI * 0.8;
      braco.rotation.x = lerp(braco.rotation.x, fura ? 1.2 + sin(t * 70) * 0.02 : 0.95 + sin(passo) * 0.22, k);
      braco.rotation.z = (fura ? -s * 0.3 : -s * 0.08 + cos(passo * 0.7) * 0.14) * k;
      this.antes[i]!.rotation.x = lerp(this.antes[i]!.rotation.x, fura ? 0.55 + sin(t * 63) * 0.03 : 0.6 + cos(passo) * 0.25, k);
    });
  }
  /** Cada arma à distância se carrega de um jeito. `t`: de 0 a 1. */
  private recarregar(t: number, estilo: string): void {
    const [esquerdo, direito] = this.bracos as [T.Bone, T.Bone], [anteE, anteD] = this.antes as [T.Bone, T.Bone], k = meio(t, 0.14);
    this.cabeca.rotation.x -= 0.3 * k;
    if (estilo === 'besta') {
      // aponta para o chão, prende no pé e puxa a corda com as duas mãos
      const puxa = smoothstep(t, 0.35, 0.75) * (1 - smoothstep(t, 0.85, 1));
      this.tronco.rotation.x -= (0.55 - puxa * 0.45) * k;
      for (const [braco, ante, s] of [[esquerdo, anteE, -1], [direito, anteD, 1]] as const) { braco.rotation.x = lerp(braco.rotation.x, 0.5, k); braco.rotation.z = -s * 0.22 * k; ante.rotation.x = lerp(ante.rotation.x, 0.15 + puxa * 1.25, k); }
      this.mao.rotation.x = -0.6 * k;
      return;
    }
    // a arma sobe até o peito; a mão esquerda vai ao bolso e volta
    const idas = estilo === 'espingarda' ? 2 : estilo === 'pregos' ? 1 : 3, vai = abs(sin(t * PI * idas));
    direito.rotation.x = lerp(direito.rotation.x, 0.5, k);
    direito.rotation.z = -0.22 * k;
    anteD.rotation.x = lerp(anteD.rotation.x, 0.85, k);
    // o cano da espingarda se dobra para baixo; o das outras vira para cima
    this.mao.rotation.x = (estilo === 'espingarda' ? -0.6 : 0.1) * k;
    esquerdo.rotation.x = lerp(esquerdo.rotation.x, 0.1 + vai * 0.62, k);
    esquerdo.rotation.z = (0.05 + vai * 0.4) * k;
    anteE.rotation.x = lerp(anteE.rotation.x, 0.75 + vai * 0.35, k);
    // o fim é um tranco: fechou
    this.tronco.rotation.y += sin(smoothstep(t, 0.82, 0.96) * PI) * 0.16;
  }
  /** Recua, bate de uma vez e volta. O instante em que acerta muda de arma para arma, e a animação o acompanha. */
  private golpear(pose: Pose, estilo: string | undefined): void {
    const [esquerdo, direito] = this.bracos as [T.Bone, T.Bone], anteD = this.antes[1]!, anteE = this.antes[0]!;
    const t = 1 - pose.golpe, i = pose.impacto, g = t < i ? (t / i) * 0.42 : 0.42 + ((t - i) / (1 - i)) * 0.58;
    // -1 é o fundo do recuo, 1 é o alvo
    const vai = g < 0.25 ? -g / 0.25 : g < 0.42 ? lerp(-1, 1, (g - 0.25) / 0.17) : 1 - (g - 0.42) / 0.58;
    if (estilo === 'longa') {
      // estocada: puxa para trás e empurra em linha reta, com as duas mãos
      direito.rotation.x = 0.35 + vai * 0.55;
      this.mao.rotation.x = -direito.rotation.x - 0.3;
      this.mao.position.z = this.palma.z - vai * 0.4;
      this.tronco.rotation.x -= max(0, vai) * 0.3;
      esquerdo.rotation.x = 0.6 + vai * 0.4; esquerdo.rotation.z = 0.35; anteE.rotation.x = 0.55 - vai * 0.25;
    } else if (estilo === 'rapida') {
      // talho de lado: o braço cruza o corpo, e o tronco gira junto
      const volta = g < 0.42 ? 1 : 1 - (g - 0.42) / 0.58;
      direito.rotation.x = lerp(0.3, 1.15, volta);
      direito.rotation.z = (vai < 0 ? -vai * 0.85 : -vai * 0.7) * volta;
      anteD.rotation.x = 0.35 + max(0, -vai) * 0.7;
      this.tronco.rotation.y += vai * 0.45;
    } else {
      direito.rotation.x = g < 0.3 ? lerp(0.4, 2.7, g / 0.3) : g < 0.5 ? lerp(2.7, 0.3, (g - 0.3) / 0.2) : lerp(0.3, 0, (g - 0.5) / 0.5);
      direito.rotation.z = g < 0.5 ? -0.25 : 0;
      anteD.rotation.x = 0.35;
      this.tronco.rotation.x -= sin(g * PI) * (estilo === 'pesada' ? 0.5 : 0.25);
      this.tronco.rotation.y += sin(g * PI) * 0.3;
      if (estilo === 'pesada') { esquerdo.rotation.x = direito.rotation.x * 0.92; esquerdo.rotation.z = 0.38; anteE.rotation.x = 0.4; }
    }
  }
  /** Os joelhos cedem, e o corpo cai para trás com os braços abertos. */
  private cair(morto: boolean, dt: number): void {
    this.queda = morto ? min(1, this.queda + dt * 1.5) : 0;
    const q = this.queda * this.queda, cede = sin(min(1, this.queda * 1.3) * PI) * 0.8;
    this.grupo.rotation.x = -q * 1.5;
    if (!q) return;
    this.pernas.forEach(({ coxa, joelho }, i) => { coxa.rotation.x += cede * 0.7 + q * (i ? 0.35 : 0.08); joelho.rotation.x -= cede * 1.2 + q * (i ? 0.75 : 0.15); });
    this.bracos.forEach((braco, i) => { braco.rotation.x = lerp(braco.rotation.x, -0.15, q); braco.rotation.z = (i ? 1 : -1) * q * (i ? 1.1 : 0.75); });
    this.cabeca.rotation.set(0.15 * q, 0.5 * q, 0);
    this.grupo.position.y += q * 0.12;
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

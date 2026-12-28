import * as T from 'three';
import { opcoes } from '../opcoes';
import { distanciaLivre, type Caixa } from '../regras/geometria';

const DISTANCIA = 2.15;
const OMBRO = 0.58;
const FOLGA = 0.16;

/** Câmera sobre o ombro (D-144). Recua devagar, mas se aproxima na hora, para nunca atravessar uma parede. */
export class CameraDoOmbro {
  giro = 0;
  inclinacao = -0.08;
  lado: -1 | 1 = 1;
  private desvio = OMBRO;
  private recuo = DISTANCIA;
  private cabeca = 1.62;
  /** De 0 a 1: aproxima para mirar. */
  mira = 0;

  private abalo = 0;
  private tempo = 0;
  /** Sacode a câmera, de 0 a 1. */
  tranco(forca: number): void { if (!opcoes.menosTremor) this.abalo = Math.max(this.abalo, forca); }

  constructor(readonly camera: T.PerspectiveCamera) {}

  olhar(dx: number, dy: number): void {
    const s = (0.0023 * opcoes.sensibilidade) / 100;
    this.giro -= dx * s;
    this.inclinacao = T.MathUtils.clamp(this.inclinacao - dy * s, -1, 0.75);
  }

  /** Devolve a distância até a cabeça: perto demais, o personagem precisa sumir. */
  atualizar(x: number, z: number, agachado: boolean, mirando: boolean, caixas: readonly Caixa[], dt: number): number {
    const suave = 1 - Math.exp(-dt * 10);
    this.cabeca += ((agachado ? 1.12 : 1.62) - this.cabeca) * suave;
    this.desvio += (this.lado * OMBRO - this.desvio) * suave;

    this.mira += (Number(mirando) - this.mira) * suave;
    const maximo = DISTANCIA * (1 - this.mira * 0.4);

    const e = new T.Euler(this.inclinacao, this.giro, 0, 'YXZ');
    const cabeca = new T.Vector3(x, this.cabeca, z);
    const lateral = new T.Vector3(Math.sign(this.desvio) || 1, 0, 0).applyEuler(e);
    const abre = distanciaLivre(cabeca, lateral, Math.abs(this.desvio), caixas, FOLGA);
    const pivo = cabeca.clone().addScaledVector(lateral, abre);
    pivo.y += 0.12;
    const tras = new T.Vector3(0, 0, 1).applyEuler(e);
    const livre = distanciaLivre(pivo, tras, maximo, caixas, FOLGA);
    this.recuo = livre < this.recuo ? livre : this.recuo + (livre - this.recuo) * (1 - Math.exp(-dt * 6));
    this.camera.position.copy(pivo).addScaledVector(tras, this.recuo);
    this.camera.rotation.copy(e);
    if (this.abalo > 0.01) {
      this.tempo += dt;
      const a = this.abalo * this.abalo;
      this.camera.rotation.x += Math.sin(this.tempo * 61) * 0.035 * a;
      this.camera.rotation.y += Math.sin(this.tempo * 47 + 1) * 0.03 * a;
      this.camera.rotation.z += Math.sin(this.tempo * 38) * 0.06 * a;
      this.abalo *= Math.exp(-dt * 6);
    }
    return this.camera.position.distanceTo(cabeca);
  }
}

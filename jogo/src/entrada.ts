import type { Comando } from './regras/movimento';

/** Teclas padrão (D-172). Ctrl não é usado: no navegador, Ctrl + W fecha a aba. */
export const TECLAS = {
  frente: 'KeyW', tras: 'KeyS', esquerda: 'KeyA', direita: 'KeyD',
  correr: 'ShiftLeft', agachar: 'KeyC', usar: 'KeyE', ombro: 'KeyQ', medidor: 'F3',
  mochila: 'Tab', mapa: 'KeyM', arma1: 'Digit1', arma2: 'Digit2', curativo: 'Digit3', calmante: 'Digit4',
  esquiva: 'Space', recarregar: 'KeyR',
} as const;
type Acao = keyof typeof TECLAS;

export class Entrada {
  private apertadas = new Set<string>();
  private toques = new Set<string>();
  ativa = false;
  private agachado = false;
  aoMoverMouse: (dx: number, dy: number) => void = () => {};
  /** `quando`: hora do clique, e não a de quando o jogo o tratou. */
  aoClicar: (botao: number, apertou: boolean, quando: number) => void = () => {};

  constructor(private alvo: HTMLElement, aoMudar: (ativa: boolean) => void) {
    addEventListener('keydown', (e) => {
      if (e.code === TECLAS.medidor || (this.ativa && (e.code === 'Tab' || e.code === 'Space'))) e.preventDefault();
      if (e.repeat || (!this.ativa && e.code !== TECLAS.medidor)) return;
      this.apertadas.add(e.code);
      this.toques.add(e.code);
    });
    addEventListener('keyup', (e) => this.apertadas.delete(e.code));
    addEventListener('blur', () => this.soltar());
    addEventListener('mousemove', (e) => { if (this.ativa) this.aoMoverMouse(e.movementX, e.movementY); });
    addEventListener('mousedown', (e) => { if (this.ativa) this.aoClicar(e.button, true, e.timeStamp); });
    addEventListener('mouseup', (e) => { if (this.ativa) this.aoClicar(e.button, false, e.timeStamp); });
    addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', () => {
      this.ativa = document.pointerLockElement === alvo;
      this.soltar();
      aoMudar(this.ativa);
    });
  }
  /** O navegador recusa prender o mouse logo depois do Esc. Quem chama decide o que mostrar. */
  async prender(): Promise<boolean> {
    try { await this.alvo.requestPointerLock(); return true; } catch { return false; }
  }
  private soltar(): void { this.apertadas.clear(); this.toques.clear(); }
  segura(a: Acao): boolean { return this.apertadas.has(TECLAS[a]); }
  /** Verdadeiro uma vez por toque. */
  tocou(a: Acao): boolean { return this.toques.delete(TECLAS[a]); }
  /** C alterna entre agachado e em pé (D-178). Apertar Shift para correr também levanta. */
  comando(): Comando {
    if (this.tocou('agachar')) this.agachado = !this.agachado;
    else if (this.tocou('correr')) this.agachado = false;
    return {
      frente: Number(this.segura('frente')) - Number(this.segura('tras')),
      lado: Number(this.segura('direita')) - Number(this.segura('esquerda')),
      correr: this.segura('correr'), agachar: this.agachado,
    };
  }
}

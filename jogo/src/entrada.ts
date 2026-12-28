import type { Comando } from './regras/movimento';

import { opcoes, type Acao } from './opcoes';

/** As teclas são as das opções, e o jogador pode trocá-las (D-172). */
const TECLAS = opcoes.teclas;
/** Quanto tempo depois da última consulta um segundo toque ainda solta a tecla presa. */
const SEGURANDO = 250;

export class Entrada {
  private apertadas = new Set<string>();
  private toques = new Set<string>();
  ativa = false;
  /** Com um painel aberto, o mouse fica solto. */
  private solto = false;
  /** Onde o mouse estava da última vez em que ficou solto: é para lá que o navegador o devolve. */
  readonly mouse = { x: 0, y: 0 };
  private voltando = 0;
  private agachado = false;
  aoMoverMouse: (dx: number, dy: number) => void = () => {};
  /** O mesmo, com o mouse solto: onde ele está na tela. */
  aoApontar: (x: number, y: number) => void = () => {};
  /** `quando`: hora do clique, e não a de quando o jogo o tratou. */
  aoClicar: (botao: number, apertou: boolean, quando: number) => void = () => {};

  constructor(private alvo: HTMLElement, private aoMudar: (ativa: boolean) => void) {
    addEventListener('keydown', (e) => {
      if (e.code === TECLAS.medidor || (this.ativa && (e.code === 'Tab' || e.code === 'Space' || Object.values(TECLAS).includes(e.code)))) e.preventDefault();
      if (e.repeat || (!this.ativa && e.code !== TECLAS.medidor)) return;
      // com o mouse preso, é o navegador que o solta no Esc, e isso pausa. Solto, é daqui: Esc sempre pausa, e nunca fecha um painel (D-233)
      if (e.code === 'Escape' && this.solto) { this.mudar(false); return; }
      if (e.code === TECLAS.usar) this.presa = !(this.presa && performance.now() - this.consultada < SEGURANDO);
      this.apertadas.add(e.code);
      this.toques.add(e.code);
    });
    addEventListener('keyup', (e) => this.apertadas.delete(e.code));
    // com o mouse preso, o navegador o solta sozinho ao trocar de janela, e isso já pausa
    addEventListener('blur', () => { this.apagar(); if (this.solto) this.mudar(false); });
    const anotar = (e: MouseEvent) => { if (!this.preso) Object.assign(this.mouse, { x: e.clientX, y: e.clientY }); };
    addEventListener('mousemove', (e) => {
      anotar(e);
      if (!this.ativa) return;
      if (this.solto) this.aoApontar(e.clientX, e.clientY); else if (this.preso) this.aoMoverMouse(e.movementX, e.movementY);
    });
    const clique = (e: MouseEvent, apertou: boolean) => {
      anotar(e);
      if (!this.ativa || !(this.solto || this.preso)) return;
      // solto, o mouse não pode selecionar texto nem arrastar imagens da página
      if (this.solto) { e.preventDefault(); this.aoApontar(e.clientX, e.clientY); }
      this.aoClicar(e.button, apertou, e.timeStamp);
    };
    addEventListener('mousedown', (e) => clique(e, true));
    addEventListener('mouseup', (e) => clique(e, false));
    addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', () => {
      if (this.preso) {
        clearTimeout(this.voltando);
        this.voltando = 0;
        this.mudar(true);
        // continuou com um painel aberto
        if (this.solto) document.exitPointerLock();
      } else if (!this.solto && !this.voltando) this.mudar(false);
    });
    document.addEventListener('pointerlockerror', () => this.naoVoltou());
  }
  private get preso(): boolean { return document.pointerLockElement === this.alvo; }
  private mudar(ativa: boolean): void {
    if (this.ativa === ativa) return;
    this.ativa = ativa;
    this.apagar();
    this.aoMudar(ativa);
  }
  /** Solta o mouse para usar um painel, ou o prende de novo. Quem soltou foi o jogo: por isso o navegador deixa prender sem um clique. */
  soltarMouse(solto: boolean): void {
    if (!this.ativa || this.solto === solto) return;
    this.solto = solto;
    clearTimeout(this.voltando);
    this.voltando = 0;
    if (solto) { document.exitPointerLock(); return; }
    this.voltando = window.setTimeout(() => this.naoVoltou(), 1500);
    void this.prender().then((ok) => { if (!ok) this.naoVoltou(); });
  }
  /** O navegador recusou: fica em pausa, e um clique continua. */
  private naoVoltou(): void {
    if (!this.voltando) return;
    this.voltando = 0;
    if (!this.preso && !this.solto) this.mudar(false);
  }
  /** O navegador recusa prender o mouse logo depois do Esc. Quem chama decide o que mostrar. */
  async prender(): Promise<boolean> {
    try { await this.alvo.requestPointerLock(); return true; } catch { return false; }
  }
  private apagar(): void {
    this.apertadas.clear();
    this.presa = false;
    this.toques.clear();
    // ninguém avisa que o botão foi solto fora do jogo
    if (!this.solto) for (const b of [0, 2]) this.aoClicar(b, false, performance.now());
  }
  /** Com a opção de alternar, um toque em usar vale como segurar, até o próximo toque. */
  private presa = false;
  private consultada = 0;
  segura(a: Acao): boolean {
    if (a !== 'usar' || !opcoes.alternar) return this.apertadas.has(TECLAS[a]);
    this.consultada = performance.now();
    return this.presa;
  }
  /** Verdadeiro uma vez por toque. */
  tocou(a: Acao): boolean { return this.toques.delete(TECLAS[a]); }
  /** Números digitados desde a última vez, na ordem, com `<` para apagar. Esquece os outros toques: com o teclado do cofre aberto, nada mais age. */
  digitos(): string[] {
    const saida = [...this.toques].flatMap((c) => (c === 'Backspace' ? '<' : /^(?:Digit|Numpad)(\d)$/.exec(c)?.[1] ?? []));
    this.toques.clear();
    return saida;
  }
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

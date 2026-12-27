import * as T from 'three';
import type { Entrada } from './entrada';
import type { Caixa } from './regras/geometria';
import { CAIXAS_DAS_PAREDES, CAIXAS_DOS_MOVEIS, CORREDOR, INICIO, PISO_E_TETO, SAGUAO, areaEm } from './regras/mapa';
import { barulho, mover, novoCorpo, rapidez } from './regras/movimento';
import { atualizarQuartos, novosQuartos, portaPerto, portasFechadas, usarPorta, type Evento } from './regras/quartos';
import type { Som } from './som';
import { CameraDoOmbro } from './visual/camera';
import { Cenario } from './visual/cenario';
import { Luzes } from './visual/luzes';
import { Personagem } from './visual/personagem';

const PASSO = 1 / 60;
const FIXOS: Caixa[] = [...CAIXAS_DAS_PAREDES, ...CAIXAS_DOS_MOVEIS];
/** Móveis baixos não empurram a câmera. */
const DA_CAMERA: Caixa[] = [...CAIXAS_DAS_PAREDES, ...PISO_E_TETO, ...CAIXAS_DOS_MOVEIS.filter((m) => m.y1 > 1.5)];

export class Jogo {
  readonly cena = new T.Scene();
  readonly corpo = novoCorpo(INICIO);
  readonly quartos = novosQuartos();
  readonly ombro = new CameraDoOmbro(new T.PerspectiveCamera(60, 1, 0.06, 45));
  readonly eventos: Evento[] = [];
  private cenario = new Cenario();
  private personagem = new Personagem();
  private luzes = new Luzes(this.cena, this.cenario.lampadas);
  private anterior = { x: INICIO.x, z: INICIO.z };
  private sobra = 0;
  private passadas = 0;

  constructor(private entrada: Entrada, private som: Som) {
    this.cena.add(this.cenario.grupo, this.personagem.grupo);
    entrada.aoMoverMouse = (dx, dy) => this.ombro.olhar(dx, dy);
  }

  /** Texto da ação disponível, ou vazio. */
  get acao(): string {
    const e = portaPerto(this.quartos, this.corpo);
    return e ? `${e.aberta ? 'Fechar' : 'Abrir'} o ${e.quarto.numero}` : '';
  }

  quadro(dt: number): void {
    if (this.entrada.tocou('usar')) this.usar();
    if (this.entrada.tocou('ombro')) this.ombro.lado = this.ombro.lado === 1 ? -1 : 1;
    this.sobra = Math.min(this.sobra + dt, 0.25);
    while (this.sobra >= PASSO) { this.simular(); this.sobra -= PASSO; }
    this.desenhar(dt);
  }

  /** As regras andam em passo fixo: o jogo é igual em qualquer computador. */
  simular(): void {
    this.anterior = { x: this.corpo.x, z: this.corpo.z };
    mover(this.corpo, this.entrada.comando(), this.ombro.giro, PASSO, [...FIXOS, ...portasFechadas(this.quartos)]);
    this.eventos.push(...atualizarQuartos(this.quartos, this.corpo, PASSO));
  }

  usar(): void {
    const e = portaPerto(this.quartos, this.corpo);
    const evento = e && usarPorta(e, this.corpo);
    if (!e || !evento) return;
    this.eventos.push(evento);
    this.som.porta(e.quarto.porta.x, e.quarto.porta.z, e.aberta);
  }

  private desenhar(dt: number): void {
    const { corpo, anterior } = this;
    const k = this.sobra / PASSO;
    const x = T.MathUtils.lerp(anterior.x, corpo.x, k);
    const z = T.MathUtils.lerp(anterior.z, corpo.z, k);
    this.personagem.atualizar(x, z, this.ombro.giro, rapidez(corpo), corpo.agachado, dt);
    if (this.personagem.passadas !== this.passadas) {
      this.passadas = this.personagem.passadas;
      this.som.passo(x, z, barulho(corpo));
    }
    this.cenario.atualizar(this.quartos);
    const longe = this.ombro.atualizar(x, z, corpo.agachado, [...DA_CAMERA, ...portasFechadas(this.quartos)], dt);
    this.personagem.grupo.visible = longe > 0.62;
    this.luzes.atualizar({ x, z }, this.areasVisiveis(), dt);
    this.som.ouvir(this.ombro.camera);
  }

  private areasVisiveis(): Set<string> {
    const s = new Set<string>();
    const aqui = areaEm(this.corpo)?.id;
    if (aqui) s.add(aqui);
    const abertos = this.quartos.filter((q) => q.abertura > 0);
    if (abertos.some((q) => q.quarto.id === aqui) || aqui === SAGUAO.id) s.add(CORREDOR.id);
    if (aqui === CORREDOR.id) { s.add(SAGUAO.id); abertos.forEach((q) => s.add(q.quarto.id)); }
    return s;
  }
}

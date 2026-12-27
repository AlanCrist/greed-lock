import * as T from 'three';
import type { Entrada } from './entrada';
import { Painel } from './interface/painel';
import { explorar } from './regras/exploracao';
import { distanciaDaCaixa, type Caixa } from './regras/geometria';
import { CAIXAS_DAS_PAREDES, CAIXAS_DOS_MOVEIS, CORREDOR, INICIO, PISO_E_TETO, SAGUAO, areaEm } from './regras/mapa';
import { equipar, executar, guardar, novoJogador, planejar, podeEquipar, tirar, type Mochila, type Pilha, type PilhaNaGrade, type Plano } from './regras/mochila';
import { barulho, mover, novoCorpo, rapidez } from './regras/movimento';
import { atualizarQuartos, novosQuartos, portaPerto, portasFechadas, usarPorta, type EstadoDoQuarto, type Evento } from './regras/quartos';
import { ALCANCE_DO_RECIPIENTE, NOMES, devolver, espalharLoot, largar, novosRecipientes, recipientePerto, sorteio, vasculhar, visivel, type Recipiente } from './regras/recipientes';
import type { Som } from './som';
import { CameraDoOmbro } from './visual/camera';
import { Cenario } from './visual/cenario';
import { Luzes } from './visual/luzes';
import { Personagem } from './visual/personagem';

const PASSO = 1 / 60;
const FIXOS: Caixa[] = [...CAIXAS_DAS_PAREDES, ...CAIXAS_DOS_MOVEIS];
/** Móveis baixos não empurram a câmera. */
const DA_CAMERA: Caixa[] = [...CAIXAS_DAS_PAREDES, ...PISO_E_TETO, ...CAIXAS_DOS_MOVEIS.filter((m) => m.y1 > 1.5)];
/** Onde um item pode estar com o painel aberto. */
export type Lado = 'mochila' | 'recipiente';
type Alvo = { porta: EstadoDoQuarto; recipiente?: undefined } | { porta?: undefined; recipiente: Recipiente };

export class Jogo {
  readonly cena = new T.Scene();
  readonly corpo = novoCorpo(INICIO);
  readonly jogador = novoJogador();
  readonly quartos = novosQuartos();
  readonly recipientes = novosRecipientes();
  /** Áreas que o minimapa já mostra. */
  readonly vistas = new Set<string>();
  readonly ombro = new CameraDoOmbro(new T.PerspectiveCamera(60, 1, 0.06, 45));
  readonly eventos: Evento[] = [];
  readonly painel = new Painel(this);
  painelAberto = false;
  mapaGrande = false;
  aberto: Recipiente | undefined;
  /** Último item que apareceu, para a animação. */
  revelado: { pilha: PilhaNaGrade; quando: number } | undefined;
  aviso = { texto: '', ate: 0 };
  /** Sobe quando a mochila ou um recipiente muda: diz à interface quando redesenhar. */
  versao = 0;
  private cenario = new Cenario();
  private personagem = new Personagem();
  private luzes = new Luzes(this.cena, this.cenario.lampadas);
  private anterior = { x: INICIO.x, z: INICIO.z };
  private sobra = 0;
  private passadas = 0;

  constructor(private entrada: Entrada, private som: Som, readonly semente: number) {
    espalharLoot(this.recipientes, sorteio(semente));
    this.cena.add(this.cenario.grupo, this.personagem.grupo);
    entrada.aoMoverMouse = (dx, dy) => { if (this.painelAberto) this.painel.mover(dx, dy); else this.ombro.olhar(dx, dy); };
    entrada.aoClicar = (botao, apertou, quando) => { if (this.painelAberto) this.painel.botao(botao, apertou, quando); };
  }

  private alvo(): Alvo | undefined {
    const recipiente = recipientePerto(this.recipientes, this.corpo, this.ombro.giro);
    const porta = portaPerto(this.quartos, this.corpo);
    if (recipiente && porta) {
      const daPorta = Math.hypot(porta.quarto.porta.x - this.corpo.x, porta.quarto.porta.z - this.corpo.z);
      return distanciaDaCaixa(this.corpo, recipiente.caixa) < daPorta ? { recipiente } : { porta };
    }
    return recipiente ? { recipiente } : porta && { porta };
  }

  /** Texto da ação disponível, ou vazio. */
  get acao(): string {
    if (this.painelAberto) return '';
    const a = this.alvo();
    if (a?.porta) return `${a.porta.aberta ? 'Fechar' : 'Abrir'} o ${a.porta.quarto.numero}`;
    if (!a) return '';
    const { tipo } = a.recipiente;
    return tipo === 'chao' ? 'Ver o que está no chão' : `${a.recipiente.aberto ? 'Olhar de novo' : 'Vasculhar'}: ${NOMES[tipo]}`;
  }

  quadro(dt: number): void {
    const { entrada: e } = this;
    if (e.tocou('usar')) this.usar();
    if (e.tocou('ombro')) this.ombro.lado = this.ombro.lado === 1 ? -1 : 1;
    if (e.tocou('mochila')) { if (this.painelAberto) this.fechar(); else this.painelAberto = true; }
    if (e.tocou('mapa')) this.mapaGrande = !this.mapaGrande;
    if (e.tocou('arma1')) this.jogador.naMao = 'corpo';
    if (e.tocou('arma2')) {
      if (this.jogador.equipado.fogo) this.jogador.naMao = 'fogo';
      else this.avisar('Você não tem arma de fogo');
    }
    if (e.tocou('curativo')) this.avisar('Você não tem curativos');
    this.sobra = Math.min(this.sobra + dt, 0.25);
    while (this.sobra >= PASSO) { this.simular(); this.sobra -= PASSO; }
    this.desenhar(dt);
  }

  /** As regras andam em passo fixo: o jogo é igual em qualquer computador. O tempo corre com a mochila aberta (D-47). */
  simular(): void {
    this.anterior = { x: this.corpo.x, z: this.corpo.z };
    mover(this.corpo, this.entrada.comando(), this.ombro.giro, PASSO, [...FIXOS, ...portasFechadas(this.quartos)]);
    this.eventos.push(...atualizarQuartos(this.quartos, this.corpo, PASSO));
    explorar(this.vistas, this.corpo);
    const r = this.aberto;
    if (!r) return;
    if (r.area !== areaEm(this.corpo)?.id || distanciaDaCaixa(this.corpo, r.caixa) > ALCANCE_DO_RECIPIENTE + 0.3) this.fechar();
    else {
      const pilha = vasculhar(r, PASSO);
      if (!pilha) return;
      this.revelado = { pilha, quando: performance.now() };
      this.som.revelar(pilha.item.nivel);
    }
  }

  usar(): void {
    if (this.painelAberto) { this.fechar(); return; }
    const a = this.alvo();
    if (a?.recipiente) {
      const r = a.recipiente;
      if (!r.aberto) this.som.porta(this.corpo.x, this.corpo.z, true);
      r.aberto = this.painelAberto = true;
      this.aberto = r;
      return;
    }
    const evento = a && usarPorta(a.porta, this.corpo);
    if (!a || !evento) return;
    this.eventos.push(evento);
    this.som.porta(a.porta.quarto.porta.x, a.porta.quarto.porta.z, a.porta.aberta);
  }

  fechar(): void {
    this.painelAberto = false;
    this.aberto = undefined;
    this.limparChao();
  }

  grade(lado: Lado): Mochila | undefined { return lado === 'mochila' ? this.jogador.mochila : this.aberto?.grade; }

  /** Do recipiente para o primeiro espaço livre da mochila. */
  pegar(p: PilhaNaGrade): void {
    const r = this.aberto;
    if (!r || !visivel(r, p)) return;
    const sobrou = guardar(this.jogador.mochila, p);
    if (sobrou === p.n) { this.avisar('Não cabe na mochila'); return; }
    if (sobrou) p.n = sobrou; else tirar(r.grade, p);
    this.mudou();
  }

  /** O que aconteceria ao soltar ali: é o que define a borda verde ou vermelha (D-184). */
  planejar(de: Lado, p: PilhaNaGrade, para: Lado, x: number, y: number): Plano | undefined {
    const a = this.grade(de);
    const b = this.grade(para);
    return a && b && planejar(a, p, b, x, y, para === 'recipiente' ? this.aberto!.ocultos : []);
  }
  soltar(plano: Plano, de: Lado, p: PilhaNaGrade, para: Lado, x: number, y: number): void {
    executar(plano, this.grade(de)!, p, this.grade(para)!, x, y);
    this.mudou();
  }

  /** Da mochila para o recipiente aberto, se couber, ou para o chão. */
  tirarDaMochila(p: PilhaNaGrade): void {
    const sobrou = this.aberto ? devolver(this.aberto, p) : (largar(this.recipientes, this.corpo, p), 0);
    if (sobrou === p.n) { this.avisar('Não cabe nesse lugar'); return; }
    if (sobrou) p.n = sobrou; else tirar(this.jogador.mochila, p);
    this.mudou();
  }

  /** Joga no limbo: o item deixa de existir (D-185). Quem chama já confirmou com o jogador. */
  destruir(de: Lado, p: PilhaNaGrade): void {
    const g = this.grade(de);
    if (!g?.pilhas.includes(p)) return;
    tirar(g, p);
    this.mudou();
  }

  podeEquipar(de: Lado, p: PilhaNaGrade): boolean { const g = this.grade(de); return !!g && podeEquipar(this.jogador, g, p); }
  equiparPeca(de: Lado, p: PilhaNaGrade): void {
    const g = this.grade(de);
    if (!g) return;
    const { ok, noChao } = equipar(this.jogador, g, p, this.aberto?.ocultos);
    if (!ok) { this.avisar('Os itens não cabem nessa mochila'); return; }
    if (noChao) { this.deixar({ item: noChao, n: 1 }); this.avisar(`${noChao.tipo}: sem espaço, ficou para trás`); }
    this.mudou();
  }

  private deixar(p: Pilha): void { if (!this.aberto || devolver(this.aberto, p) > 0) largar(this.recipientes, this.corpo, p); }
  private mudou(): void { this.versao++; this.som.item(this.corpo.x, this.corpo.z); }
  private avisar(texto: string): void { this.aviso = { texto, ate: performance.now() + 1800 }; }
  private limparChao(): void {
    for (let i = this.recipientes.length - 1; i >= 0; i--) {
      const r = this.recipientes[i]!;
      if (r.tipo === 'chao' && r.grade.pilhas.length === 0) this.recipientes.splice(i, 1);
    }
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
    this.cenario.atualizar(this.quartos, this.recipientes, dt);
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

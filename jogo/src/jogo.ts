import * as T from 'three';
import type { Entrada } from './entrada';
import { Painel } from './interface/painel';
import { atualizarAtencao, conferirRegras, estrondo, nivelDaAtencao, novaAtencao, quebrarRegra, type NivelDaAtencao } from './regras/atencao';
import { GOLPE, ESQUIVA, alcanca, atirar, atualizarLuta, curar, danoDoGolpe, danoDoTiro, darKit, esquivar, golpear, novaLuta, quantos, recarregar, reserva, sofrer } from './regras/combate';
import { explorar } from './regras/exploracao';
import { caixa, distanciaDaCaixa, distanciaLivre, type Caixa } from './regras/geometria';
import { MENSAGEIRO, atualizarInimigo, ferir, novoMensageiro, type EventoDoInimigo, type Ruido } from './regras/inimigo';
import { CAIXAS_DAS_PAREDES, CAIXAS_DOS_MOVEIS, CORREDOR, INICIO, PISO_E_TETO, SAGUAO, areaEm } from './regras/mapa';
import { equipar, executar, guardar, novoJogador, planejar, podeEquipar, tirar, type Mochila, type Pilha, type PilhaNaGrade, type Plano } from './regras/mochila';
import { RAIO_DO_BARULHO, barulho, deslocar, mover, novoCorpo, rapidez } from './regras/movimento';
import { atualizarQuartos, novosQuartos, portaPerto, portasFechadas, usarPorta, type EstadoDoQuarto, type Evento } from './regras/quartos';
import { ALCANCE_DO_RECIPIENTE, NOMES, deixarMalas, devolver, espalharLoot, largar, novosRecipientes, recipientePerto, sorteio, vasculhar, visivel, type Recipiente, type Sorteio } from './regras/recipientes';
import type { Som } from './som';
import { CameraDoOmbro } from './visual/camera';
import { Cenario } from './visual/cenario';
import { Luzes } from './visual/luzes';
import { CorpoDoMensageiro } from './visual/mensageiro';
import { Personagem } from './visual/personagem';

const PASSO = 1 / 60;
const FIXOS: Caixa[] = [...CAIXAS_DAS_PAREDES, ...CAIXAS_DOS_MOVEIS];
/** Móveis baixos não empurram a câmera. */
const DA_CAMERA: Caixa[] = [...CAIXAS_DAS_PAREDES, ...PISO_E_TETO, ...CAIXAS_DOS_MOVEIS.filter((m) => m.y1 > 1.5)];
/** Onde um item pode estar com o painel aberto. */
export type Lado = 'mochila' | 'recipiente';
/** Segurar E por mais que isto, no guarda-roupa, é se esconder; um toque vasculha. */
const SEGURAR = 0.35;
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
  readonly atencao = novaAtencao();
  readonly luta = novaLuta();
  readonly inimigo = novoMensageiro();
  /** Guarda-roupa em que o jogador está escondido. */
  escondido: Recipiente | undefined;
  mirando = false;
  /** De 0 a 1: quanto falta para se esconder, segurando E. */
  segurando = 0;
  readonly painel = new Painel(this);
  painelAberto = false;
  mapaGrande = false;
  aberto: Recipiente | undefined;
  /** Último item que apareceu, para a animação. */
  revelado: { pilha: PilhaNaGrade; quando: number } | undefined;
  aviso = { texto: '', ate: 0 };
  /** Sobe quando a mochila ou um recipiente muda: diz à interface quando redesenhar. */
  versao = 0;
  private sorte: Sorteio;
  private ruidos: Ruido[] = [];
  private tempo = 0;
  private nivelAntes: NivelDaAtencao = 'calmo';
  private corpoDele = new CorpoDoMensageiro();
  private passadasDele = 0;
  private cenario = new Cenario();
  private personagem = new Personagem();
  private luzes = new Luzes(this.cena, this.cenario.lampadas);
  private anterior = { x: INICIO.x, z: INICIO.z };
  private sobra = 0;
  private passadas = 0;

  constructor(private entrada: Entrada, private som: Som, readonly semente: number) {
    this.sorte = sorteio(semente);
    espalharLoot(this.recipientes, this.sorte);
    darKit(this.jogador);
    this.cena.add(this.cenario.grupo, this.personagem.grupo, this.corpoDele.grupo);
    entrada.aoMoverMouse = (dx, dy) => { if (this.painelAberto) this.painel.mover(dx, dy); else if (this.vivo) this.ombro.olhar(dx, dy); };
    entrada.aoClicar = (botao, apertou, quando) => {
      if (this.painelAberto) { this.painel.botao(botao, apertou, quando); return; }
      if (botao === 2) this.mirando = apertou;
      if (botao === 0 && apertou) this.atacar();
    };
  }

  get vivo(): boolean { return this.jogador.saude > 0; }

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
    if (this.painelAberto || !this.vivo) return '';
    if (this.escondido) return 'Sair do guarda-roupa';
    const a = this.alvo();
    if (a?.porta) return `${a.porta.aberta ? 'Fechar' : 'Abrir'} o ${a.porta.quarto.numero}`;
    if (!a) return '';
    const { tipo } = a.recipiente;
    if (tipo === 'guardaRoupa') return `${a.recipiente.aberto ? 'Olhar de novo' : 'Vasculhar'} · Segure: esconder-se`;
    return tipo === 'chao' ? 'Ver o que está no chão' : `${a.recipiente.aberto ? 'Olhar de novo' : 'Vasculhar'}: ${NOMES[tipo]}`;
  }

  quadro(dt: number): void {
    if (this.vivo) this.comandos(dt); else this.painelAberto = false;
    this.sobra = Math.min(this.sobra + dt, 0.25);
    while (this.sobra >= PASSO) { this.simular(); this.sobra -= PASSO; }
    this.desenhar(dt);
  }

  private comandos(dt: number): void {
    const { entrada: e, jogador: j, luta: l } = this;
    this.teclaUsar(dt);
    if (e.tocou('mochila') && !this.escondido) { if (this.painelAberto) this.fechar(); else this.painelAberto = true; }
    if (e.tocou('mapa')) this.mapaGrande = !this.mapaGrande;
    if (e.tocou('ombro')) this.ombro.lado = this.ombro.lado === 1 ? -1 : 1;
    if (this.painelAberto) this.mirando = false;
    if (e.tocou('arma1')) j.naMao = 'corpo';
    if (e.tocou('arma2')) { if (j.equipado.fogo) j.naMao = 'fogo'; else this.avisar('Você não tem arma de fogo'); }
    if (this.escondido) return;
    if (e.tocou('curativo') && !curar(l, j) && l.curativo === 0) this.avisar(quantos(j, 'curativo') ? 'A saúde está cheia' : 'Você não tem curativos');
    if (e.tocou('recarregar') && j.naMao === 'fogo' && !recarregar(l, j) && l.recarga === 0 && reserva(j) === 0) this.avisar('Sem munição');
    if (e.tocou('esquiva')) {
      const c = e.comando();
      if (esquivar(l, this.corpo, c.frente, c.lado, this.ombro.giro)) this.som.golpeNoAr(this.corpo.x, this.corpo.z);
    }
  }

  /** No guarda-roupa, um toque em E vasculha, e segurar esconde (D-145). No resto, age na hora. */
  private teclaUsar(dt: number): void {
    const { entrada: e } = this;
    if (e.tocou('usar')) {
      if (this.escondido) { this.escondido = undefined; this.som.porta(this.corpo.x, this.corpo.z, true); return; }
      const r = this.painelAberto ? undefined : this.alvo()?.recipiente;
      if (r?.tipo !== 'guardaRoupa') { this.usar(); return; }
      this.segurando = 0.001;
    }
    if (!this.segurando) return;
    const r = this.alvo()?.recipiente;
    if (r?.tipo !== 'guardaRoupa' || this.painelAberto) { this.segurando = 0; return; }
    if (!e.segura('usar')) { this.segurando = 0; this.usar(); return; }
    this.segurando += dt / SEGURAR;
    if (this.segurando < 1) return;
    this.segurando = 0;
    this.escondido = r;
    const { x0, x1, z0 } = r.caixa;
    Object.assign(this.corpo, { x: (x0 + x1) / 2, z: z0 - 0.4, vx: 0, vz: 0 });
    this.mirando = false;
    this.ombro.giro = 0;
    this.ombro.inclinacao = 0;
    this.som.porta(this.corpo.x, this.corpo.z, false);
  }

  private atacar(): void {
    const { jogador: j, luta: l, corpo: c } = this;
    if (!this.vivo || this.escondido) return;
    if (j.naMao === 'corpo') { if (golpear(l, c)) this.som.golpeNoAr(c.x, c.z); return; }
    if (!atirar(l, j)) {
      if (l.tiro === 0 && l.recarga === 0 && j.tiros === 0) { this.som.clique(c.x, c.z); this.avisar(reserva(j) ? 'R: recarregar' : 'Sem munição'); }
      return;
    }
    // sai do centro da tela: o primeiro obstáculo na linha da câmera é o que leva o tiro
    const { camera } = this.ombro;
    const d = camera.getWorldDirection(new T.Vector3());
    const parede = distanciaLivre(camera.position, d, 40, [...DA_CAMERA, ...CAIXAS_DOS_MOVEIS, ...portasFechadas(this.quartos)]);
    const i = this.inimigo;
    const nele = distanciaLivre(camera.position, d, 40, [caixa(i.x, i.z, 0.55, 0.55, 2.1)]);
    this.som.tiro(c.x, c.z);
    this.ruidos.push({ x: c.x, z: c.z, raio: 22 });
    estrondo(this.atencao, 22, 6);
    this.ombro.inclinacao += 0.03;
    if (i.situacao !== 'morto' && nele < parede) this.acertar(danoDoTiro(j));
  }

  private acertar(dano: number): void {
    const i = this.inimigo;
    this.som.pancada(i.x, i.z);
    if (ferir(i, dano, this.corpo)) deixarMalas(this.recipientes, i, this.sorte);
  }

  /** As regras andam em passo fixo: o jogo é igual em qualquer computador. O tempo corre com a mochila aberta (D-47). */
  simular(): void {
    this.anterior = { x: this.corpo.x, z: this.corpo.z };
    this.tempo += PASSO;
    const { corpo: c, luta: l, jogador: j, atencao: a } = this;
    const solidos = [...FIXOS, ...portasFechadas(this.quartos)];
    const cmd = this.entrada.comando();
    if (!this.vivo || this.escondido) Object.assign(cmd, { frente: 0, lado: 0 });
    if (l.curativo > 0 || l.recarga > 0 || this.mirando) cmd.correr = false;
    mover(c, cmd, this.ombro.giro, PASSO, solidos);
    if (l.esquiva > 0) deslocar(c, l.dx * ESQUIVA.velocidade * PASSO, l.dz * ESQUIVA.velocidade * PASSO, solidos);

    const { impacto, curou, recarregou } = atualizarLuta(l, j, PASSO);
    if (curou || recarregou) { this.versao++; this.som.item(c.x, c.z); }
    if (impacto) {
      estrondo(a, 2);
      this.ruidos.push({ x: c.x, z: c.z, raio: 5 });
      if (this.inimigo.situacao !== 'morto' && alcanca(c, this.ombro.giro, this.inimigo, GOLPE.alcance, GOLPE.arco)) this.acertar(danoDoGolpe(j));
    }

    const novos = atualizarQuartos(this.quartos, c, PASSO);
    this.eventos.push(...novos);
    const fez = barulho(c);
    if (fez > 0) this.ruidos.push({ x: c.x, z: c.z, raio: c.agachado ? RAIO_DO_BARULHO.agachado : c.correndo ? RAIO_DO_BARULHO.correndo : RAIO_DO_BARULHO.andando });
    if (this.vivo) {
      atualizarAtencao(a, j.mochila, fez, PASSO);
      for (const regra of conferirRegras(this.quartos, novos, c, PASSO)) { quebrarRegra(a, regra); this.som.regraQuebrada(); }
    }
    this.vezDele();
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

  private vezDele(): void {
    const { inimigo: i, corpo: c, luta: l } = this;
    const eventos = atualizarInimigo(i, {
      jogador: { x: c.x, z: c.z, agachado: c.agachado, vivo: this.vivo, escondido: !!this.escondido },
      quartos: this.quartos, ruidos: this.ruidos, nivel: nivelDaAtencao(this.atencao), sabe: this.atencao.sanidade === 0, sorte: this.sorte,
    }, PASSO);
    this.ruidos = [];
    // os dois corpos não se atravessam
    const d = Math.hypot(c.x - i.x, c.z - i.z);
    if (i.situacao !== 'morto' && d < 0.6 && d > 0.001 && !this.escondido) {
      const k = (0.6 - d) / d;
      deslocar(c, (c.x - i.x) * k, (c.z - i.z) * k, [...FIXOS, ...portasFechadas(this.quartos)]);
    }
    const som: Partial<Record<EventoDoInimigo, () => void>> = {
      'percebeu': () => this.som.percebeu(i.x, i.z),
      'prepara': () => this.som.prepara(i.x, i.z),
      'golpe': () => this.som.golpeNoAr(i.x, i.z),
      'bateu na porta': () => this.som.batida(i.x, i.z),
      'abriu a porta': () => this.som.porta(i.x, i.z, true),
      'fechou a porta': () => this.som.porta(i.x, i.z, false),
      'achou no armário': () => { this.escondido = undefined; this.som.porta(c.x, c.z, true); this.avisar('Ele achou você'); },
      'acertou': () => {
        if (sofrer(this.jogador, l, MENSAGEIRO.dano) === 0) return;
        this.som.pancada(c.x, c.z);
        if (this.painelAberto) this.fechar();
      },
    };
    for (const e of eventos) som[e]?.();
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
      if ((r.tipo === 'chao' || r.tipo === 'malas') && r.grade.pilhas.length === 0) this.recipientes.splice(i, 1);
    }
  }

  private desenhar(dt: number): void {
    const { corpo, anterior } = this;
    const k = this.sobra / PASSO;
    const x = T.MathUtils.lerp(anterior.x, corpo.x, k);
    const z = T.MathUtils.lerp(anterior.z, corpo.z, k);
    this.personagem.atualizar(x, z, this.ombro.giro, rapidez(corpo), corpo.agachado, {
      golpe: this.luta.golpe / GOLPE.duracao, esquiva: this.luta.esquiva / ESQUIVA.duracao, ferido: this.luta.ferido, morto: !this.vivo,
      mira: this.jogador.naMao === 'fogo' && (this.mirando || this.luta.tiro > 0), arma: this.jogador.equipado[this.jogador.naMao],
    }, dt);
    const i = this.inimigo;
    this.corpoDele.atualizar(i, dt);
    if (this.corpoDele.passadas !== this.passadasDele) {
      this.passadasDele = this.corpoDele.passadas;
      this.som.passoDele(i.x, i.z, i.rapidez > 2);
    }
    const nivel = nivelDaAtencao(this.atencao);
    if (nivel !== this.nivelAntes) { this.nivelAntes = nivel; this.cenario.intrusas.visible = nivel === 'auge'; }
    this.som.ambiente(nivel, x, z, dt);
    if (this.personagem.passadas !== this.passadas) {
      this.passadas = this.personagem.passadas;
      this.som.passo(x, z, barulho(corpo));
    }
    this.cenario.atualizar(this.quartos, this.recipientes, dt);
    const longe = this.ombro.atualizar(x, z, corpo.agachado, this.mirando && this.jogador.naMao === 'fogo', [...DA_CAMERA, ...portasFechadas(this.quartos)], dt);
    this.personagem.grupo.visible = longe > 0.62 && !this.escondido;
    this.lente();
    this.luzes.atualizar({ x, z }, this.areasVisiveis(), nivel, this.tempo, dt);
    this.som.ouvir(this.ombro.camera);
  }

  /** Mira, esconderijo e a distorção da sanidade: só o olhar muda, nunca o jogo (D-58). */
  private lente(): void {
    const { camera } = this.ombro;
    const { aviso, sanidade } = this.atencao;
    if (this.escondido) {
      const { x0, x1, z0 } = this.escondido.caixa;
      this.ombro.giro = T.MathUtils.clamp(this.ombro.giro, -0.8, 0.8);
      camera.position.set((x0 + x1) / 2, 1.45, z0 - 0.1);
      camera.rotation.set(this.ombro.inclinacao, this.ombro.giro, 0, 'YXZ');
    }
    const t = this.tempo;
    const forca = (1 - sanidade / 100) * 0.35 + aviso * 0.9;
    camera.rotation.z = Math.sin(t * 0.7) * 0.07 * forca;
    const fov = 60 - this.ombro.mira * 14 + Math.sin(t * 1.1) * 9 * forca;
    if (Math.abs(fov - camera.fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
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

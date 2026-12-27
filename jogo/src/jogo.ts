import * as T from 'three';
import type { Entrada } from './entrada';
import { Local } from './local';
import { acalmar, atualizarAtencao, conferirRegras, estadoDoMapa, estrondo, nivelDaAtencao, novaAtencao, quebrarRegra, type NivelDaAtencao, type Regra } from './regras/atencao';
import type { Casa, Resumo } from './regras/casa';
import { GOLPE, ESQUIVA, alcanca, atirar, atualizarLuta, curar, danoDoGolpe, danoDoTiro, esquivar, golpear, novaLuta, quantos, recarregar, reserva, sofrer, tomarCalmante } from './regras/combate';
import { explorar } from './regras/exploracao';
import { caixa, distanciaDaCaixa, distanciaLivre, type Caixa } from './regras/geometria';
import { MENSAGEIRO, atualizarInimigo, ferir, novoMensageiro, type EventoDoInimigo, type Ruido } from './regras/inimigo';
import { CAIXAS_DAS_PAREDES, CAIXAS_DOS_MOVEIS, CORREDOR, ESCONDERIJOS, GUICHES, INICIO, PISO_E_TETO, SAGUAO, VAOS_DOS_GUICHES, areaEm, balcaoDoGuiche, type Esconderijo } from './regras/mapa';
import type { EstadoDaExpedicao } from './regras/expedicao';
import { guardar, valorTotal, type Jogador, type Pilha } from './regras/mochila';
import { RAIO_DO_BARULHO, barulho, deslocar, mover, rapidez } from './regras/movimento';
import { atualizarQuartos, novosQuartos, portaPerto, portasFechadas, usarPorta, type EstadoDoQuarto, type Evento } from './regras/quartos';
import { ALCANCE_DO_RECIPIENTE, NOMES, deixarCalmantes, deixarMalas, espalharLoot, largar, novosRecipientes, recipientePerto, sorteio, vasculhar, type Recipiente, type Sorteio } from './regras/recipientes';
import { SAIDAS, TROCA, atualizarSaidas, novasSaidas, saidaPerto } from './regras/saidas';
import { SANIDADE_PARA_SAIR, cobrar, dinheiroEm, guicheDe, novoComprador, vender } from './regras/venda';
import type { Som } from './som';
import { Figura } from './visual/figura';
import { Cenario } from './visual/cenario';
import { Impactos } from './visual/impacto';
import { Luzes } from './visual/luzes';
import { CorpoDoMensageiro } from './visual/mensageiro';
import { Personagem } from './visual/personagem';

const PASSO = 1 / 60;
const FIXOS: Caixa[] = [...CAIXAS_DAS_PAREDES, ...CAIXAS_DOS_MOVEIS];
/** Móveis baixos não empurram a câmera. */
const DA_CAMERA: Caixa[] = [...CAIXAS_DAS_PAREDES, ...VAOS_DOS_GUICHES, ...PISO_E_TETO, ...CAIXAS_DOS_MOVEIS.filter((m) => m.y1 > 1.5)];
/** Segurar E por mais que isto, no guarda-roupa, é se esconder; um toque vasculha. */
const SEGURAR = 0.35;
/** A porta de saída demora: quem está sendo perseguido precisa de folga. */
const SAIR = 1.6;
interface Alvo { porta?: EstadoDoQuarto; recipiente?: Recipiente; esconderijo?: Esconderijo; saida?: number }
/** Quanto o jogo para no instante de um golpe: é o que dá peso à pancada. */
const PARADA = 0.07;

export class Jogo extends Local {
  readonly nome = 'hotel';
  readonly quartos;
  readonly recipientes: Recipiente[];
  /** Áreas que o minimapa já mostra. */
  readonly vistas = new Set<string>();
  readonly eventos: Evento[] = [];
  readonly atencao;
  readonly luta;
  readonly inimigo;
  readonly saidas;
  /** A expedição acabou: a página mostra o resumo e volta para a garagem. */
  fim: Resumo | undefined;
  /** Onde o jogador está escondido. */
  escondido: Esconderijo | undefined;
  mirando = false;
  mapaGrande = false;
  /** A regra quebrada, dita com todas as letras (D-194). */
  /** `saida`: o aviso é sobre ela, e uma seta a aponta. `espera`: só aparece com o painel fechado. */
  regra: { titulo: string; texto: string; ate: number; saida?: number; espera?: boolean } = { titulo: '', texto: '', ate: 0 };
  private sorte: Sorteio;
  private ruidos: Ruido[] = [];
  private tempo: number;
  private figura: Figura;
  private nivelAntes: NivelDaAtencao = 'calmo';
  private corpoDele = new CorpoDoMensageiro();
  private passadasDele = 0;
  private impactos = new Impactos();
  private parado = 0;
  private cenario = new Cenario();
  private personagem = new Personagem();
  private luzes = new Luzes(this.cena, this.cenario.lampadas);
  private anterior = { x: INICIO.x, z: INICIO.z };
  private sobra = 0;
  private passadas = 0;

  constructor(entrada: Entrada, som: Som, casa: Casa, readonly semente: number, retomar?: EstadoDaExpedicao) {
    super(entrada, som, casa, INICIO);
    this.sorte = sorteio(semente);
    this.quartos = retomar?.quartos ?? novosQuartos();
    this.atencao = retomar?.atencao ?? novaAtencao();
    this.luta = retomar?.luta ?? novaLuta();
    this.inimigo = retomar?.inimigo ?? novoMensageiro();
    this.tempo = retomar?.tempo ?? 0;
    this.recipientes = retomar?.recipientes ?? novosRecipientes();
    if (retomar) {
      Object.assign(this.corpo, retomar.corpo);
      this.anterior = { x: this.corpo.x, z: this.corpo.z };
      this.ombro.giro = retomar.giro;
      for (const v of retomar.vistas) this.vistas.add(v);
    } else {
      deixarCalmantes(this.recipientes, this.sorte);
      espalharLoot(this.recipientes, this.sorte);
      this.recipientes.push(novoComprador(this.recipientes.length, this.sorte));
    }
    this.saidas = retomar?.saidas ?? novasSaidas(casa.contas.expedicoes <= 1, this.sorte);
    const guiche = guicheDe(this.comprador);
    const g = GUICHES[guiche]!;
    this.comprador.caixa = balcaoDoGuiche(g);
    this.figura = new Figura(g.x + Math.sin(g.giro) * 0.58, g.z + Math.cos(g.giro) * 0.58, g.giro);
    this.cenario.abrirGuiche(guiche);
    this.cena.add(this.figura.grupo);
    this.cena.add(this.cenario.grupo, this.personagem.grupo, this.corpoDele.grupo, this.impactos.grupo);
    entrada.aoMoverMouse = (dx, dy) => { if (this.painelAberto) this.painel.mover(dx, dy); else if (this.vivo) this.ombro.olhar(dx, dy); };
    entrada.aoClicar = (botao, apertou, quando) => {
      if (this.painelAberto) { this.painel.botao(botao, apertou, quando); return; }
      if (botao === 2) this.mirando = apertou;
      if (botao === 0 && apertou) this.atacar();
    };
  }

  /** O mesmo jogador até o fim, mesmo depois de a garagem já ter preparado outro kit. */
  private meu = this.casa.jogador;
  override get jogador(): Jogador { return this.meu; }
  get comprador(): Recipiente { return this.recipientes.find((r) => r.tipo === 'comprador')!; }
  get lugarDaFigura(): { x: number; z: number; area: string } { const { caixa: c, area } = this.comprador; return { x: (c.x0 + c.x1) / 2, z: (c.z0 + c.z1) / 2, area }; }
  estado(): EstadoDaExpedicao {
    const { corpo, quartos, recipientes, atencao, luta, inimigo, saidas, tempo } = this;
    return { corpo, quartos, recipientes, vistas: [...this.vistas], atencao, luta, inimigo, saidas, giro: this.ombro.giro, tempo };
  }
  /** Os móveis e o balcão da figura. */
  private get fixos(): Caixa[] { return [...FIXOS, this.comprador.caixa]; }

  private alvo(): Alvo {
    const { corpo: c } = this;
    const recipiente = recipientePerto(this.recipientes, c, this.ombro.giro);
    let esconderijo = recipientePerto(ESCONDERIJOS, c, this.ombro.giro);
    const porta = portaPerto(this.quartos, c);
    const saida = !recipiente && !esconderijo && !porta ? saidaPerto(c, this.ombro.giro) : undefined;
    if (saida !== undefined) return { saida };
    // o guarda-roupa é os dois ao mesmo tempo; no resto, vale o que estiver mais perto
    if (recipiente && esconderijo && (recipiente.tipo === 'guardaRoupa') !== (esconderijo.tipo === 'guardaRoupa')) {
      if (distanciaDaCaixa(c, recipiente.caixa) <= distanciaDaCaixa(c, esconderijo.caixa)) esconderijo = undefined;
      else return { esconderijo };
    }
    if (recipiente?.tipo !== 'guardaRoupa' && esconderijo?.tipo === 'guardaRoupa') esconderijo = undefined;
    const movel = recipiente ?? esconderijo;
    if (porta && (!movel || distanciaDaCaixa(c, movel.caixa) >= Math.hypot(porta.quarto.porta.x - c.x, porta.quarto.porta.z - c.z))) return { porta };
    return { ...(recipiente && { recipiente }), ...(esconderijo && { esconderijo }) };
  }

  /** Texto da ação disponível, ou vazio. */
  get acao(): string {
    if (this.painelAberto || !this.vivo) return '';
    if (this.escondido) return 'Sair do esconderijo';
    const a = this.alvo();
    if (a.porta) return `${a.porta.aberta ? 'Fechar' : 'Abrir'} o ${a.porta.quarto.numero}`;
    if (a.saida !== undefined) {
      if (a.saida !== this.saidas.ativa) return '';
      return this.atencao.sanidade > SANIDADE_PARA_SAIR ? 'Segure: sair do hotel' : 'Segure: sair · O hotel vai cobrar parte do loot';
    }
    if (!a.recipiente) return a.esconderijo ? 'Esconder-se no armário' : '';
    const { tipo } = a.recipiente;
    if (tipo === 'comprador') return 'Vender';
    if (tipo === 'guardaRoupa') return `${a.recipiente.aberto ? 'Olhar de novo' : 'Vasculhar'} · Segure: esconder-se`;
    return tipo === 'chao' ? 'Ver o que está no chão' : `${a.recipiente.aberto ? 'Olhar de novo' : 'Vasculhar'}: ${NOMES[tipo]}`;
  }

  quadro(dt: number): void {
    if (this.fim?.como === 'saiu') return;
    if (this.vivo) this.comandos(dt); else this.painelAberto = false;
    if (this.parado > 0) { this.parado -= dt; dt = 0; }
    this.sobra = Math.min(this.sobra + dt, 0.25);
    while (this.sobra >= PASSO) { this.simular(); this.sobra -= PASSO; }
    this.desenhar(dt);
  }

  private comandos(dt: number): void {
    const { entrada: e, jogador: j, luta: l } = this;
    this.teclaUsar(dt);
    if (e.tocou('mochila') && !this.escondido) { if (this.painelAberto) this.fechar(); else this.painelAberto = true; }
    if (e.tocou('mapa')) {
      if (estadoDoMapa(this.atencao.sanidade) === 'sumiu') this.avisar('O mapa não mostra mais nada');
      else this.mapaGrande = !this.mapaGrande;
    }
    if (e.tocou('ombro')) this.ombro.lado = this.ombro.lado === 1 ? -1 : 1;
    if (this.painelAberto) this.mirando = false;
    if (e.tocou('arma1')) j.naMao = 'corpo';
    if (e.tocou('arma2')) { if (j.equipado.fogo) j.naMao = 'fogo'; else this.avisar('Você não tem arma de fogo'); }
    if (this.escondido) return;
    if (e.tocou('curativo') && !curar(l, j) && l.curativo === 0) this.avisar(quantos(j, 'curativo') ? 'A saúde está cheia' : 'Você não tem curativos');
    if (e.tocou('calmante') && !tomarCalmante(l, j, this.atencao.sanidade) && l.calmante === 0) this.avisar(quantos(j, 'calmante') ? 'A sanidade está cheia' : 'Você não tem calmantes');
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
      const a: Alvo = this.painelAberto ? {} : this.alvo();
      if (a.saida === undefined && a.recipiente?.tipo !== 'guardaRoupa') { if (a.esconderijo) this.esconder(a.esconderijo); else this.usar(); return; }
      this.segurando = 0.001;
    }
    if (!this.segurando) return;
    const { recipiente: r, esconderijo, saida } = this.alvo();
    if (saida !== undefined) {
      if (saida !== this.saidas.ativa || !e.segura('usar') || this.luta.ferido > 0.9) {
        if (saida !== this.saidas.ativa) this.avisar(`A ${SAIDAS[saida]!.nome} está trancada. A saída agora é a ${SAIDAS[this.saidas.ativa]!.nome}`);
        this.segurando = 0;
        return;
      }
      this.segurando += dt / SAIR;
      if (this.segurando >= 1) { this.segurando = 0; this.deixarOHotel(); }
      return;
    }
    if (r?.tipo !== 'guardaRoupa' || !esconderijo || this.painelAberto) { this.segurando = 0; return; }
    if (!e.segura('usar')) { this.segurando = 0; this.usar(); return; }
    this.segurando += dt / SEGURAR;
    if (this.segurando < 1) return;
    this.segurando = 0;
    this.esconder(esconderijo);
  }
  private deixarOHotel(): void {
    const { jogador: j } = this;
    this.fechar();
    const cobrado = this.atencao.sanidade > SANIDADE_PARA_SAIR ? [] : cobrar(j.mochila, this.sorte);
    this.som.porta(this.corpo.x, this.corpo.z, true);
    this.fim = this.resumo('saiu', cobrado);
  }
  private resumo(como: Resumo['como'], cobrado: Pilha[]): Resumo {
    const { mochila: m } = this.jogador;
    const dinheiro = dinheiroEm(m);
    const itens = m.pilhas.reduce((n, p) => n + (p.item.valor && !p.item.uso ? p.n : 0), 0);
    return { como, dinheiro, itens, valor: valorTotal(m) - dinheiro, cobrado, segundos: this.tempo };
  }
  private esconder(e: Esconderijo): void {
    this.escondido = e;
    Object.assign(this.corpo, { ...e.ponto, vx: 0, vz: 0 });
    this.mirando = false;
    this.ombro.giro = e.frente;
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
    this.ombro.tranco(0.35);
    if (i.situacao !== 'morto' && nele < parede) this.acertar(danoDoTiro(j), 7);
  }

  private acertar(dano: number, forca?: number): void {
    const { inimigo: i, corpo: c } = this;
    this.som.pancada(i.x, i.z);
    const d = Math.hypot(c.x - i.x, c.z - i.z) || 1;
    this.impactos.novo(i.x + ((c.x - i.x) / d) * 0.25, 1.35, i.z + ((c.z - i.z) / d) * 0.25, 0xffe066);
    this.ombro.tranco(0.3);
    this.parado = PARADA;
    if (!ferir(i, dano, c, forca)) return;
    // a mala que ele levava na mão esquerda cai ao lado dele
    const mao = { x: i.x - Math.cos(i.giro) * 0.55, z: i.z + Math.sin(i.giro) * 0.55 };
    const cabe = !FIXOS.some((f) => distanciaDaCaixa(mao, f) < 0.3) && areaEm(mao)?.id === areaEm(i)?.id;
    deixarMalas(this.recipientes, cabe ? mao : i, this.sorte);
  }

  /** As regras andam em passo fixo: o jogo é igual em qualquer computador. O tempo corre com a mochila aberta (D-47). */
  simular(): void {
    this.anterior = { x: this.corpo.x, z: this.corpo.z };
    this.tempo += PASSO;
    const { corpo: c, luta: l, jogador: j, atencao: a } = this;
    const solidos = [...this.fixos, ...portasFechadas(this.quartos)];
    if (this.vivo) this.andarSaidas();
    const cmd = this.entrada.comando();
    if (!this.vivo || this.escondido) Object.assign(cmd, { frente: 0, lado: 0 });
    if (l.curativo > 0 || l.calmante > 0 || l.recarga > 0 || this.mirando) cmd.correr = false;
    mover(c, cmd, this.ombro.giro, PASSO, solidos);
    if (l.esquiva > 0) deslocar(c, l.dx * ESQUIVA.velocidade * PASSO, l.dz * ESQUIVA.velocidade * PASSO, solidos);

    const { impacto, curou, acalmou, recarregou } = atualizarLuta(l, j, PASSO);
    if (acalmou) acalmar(a);
    if (curou || acalmou || recarregou) { this.versao++; this.som.item(c.x, c.z); }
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
      const jaPunidas = this.quartos.filter((q) => q.punida);
      for (const regra of conferirRegras(this.quartos, novos, c, PASSO)) {
        quebrarRegra(a, regra);
        this.som.regraQuebrada();
        this.contarRegra(regra, regra === 'porta' ? this.quartos.find((q) => q.punida && !jaPunidas.includes(q)) : this.quartos.find((q) => q.dentro));
      }
    }
    if (!this.vivo) this.fim ??= this.resumo('morreu', []);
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

  private anunciou = false;
  /** A saída que vai se fechar avisa antes (D-34). */
  private andarSaidas(): void {
    const evento = atualizarSaidas(this.saidas, this.sorte, PASSO);
    const { ativa } = this.saidas;
    const s = SAIDAS[ativa]!;
    const aberta = () => { this.regra = { ate: performance.now() + 9000, titulo: `Saída aberta: ${s.nome}`, texto: `Fica ${s.onde}`, saida: ativa, espera: true }; };
    // ao chegar, já se sabe por onde sair (D-204)
    if (!this.anunciou) { this.anunciou = true; aberta(); }
    if (this.regra.espera && this.painelAberto) this.regra.ate += PASSO * 1000;
    if (!evento) return;
    this.som.mudaSaida(s.ponto.x, s.ponto.z, evento === 'troca');
    const outra = SAIDAS[1 - ativa]!;
    if (evento === 'troca') aberta();
    else this.regra = { ate: performance.now() + 9000, titulo: 'A saída vai mudar', texto: `A ${s.nome} se fecha em ${TROCA.aviso} segundos. Depois, abre a ${outra.nome}, ${outra.onde}`, saida: 1 - ativa };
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
      'estranhou': () => this.som.estranhou(i.x, i.z),
      'percebeu': () => this.som.percebeu(i.x, i.z),
      'prepara': () => this.som.prepara(i.x, i.z),
      'golpe': () => this.som.golpeNoAr(i.x, i.z),
      'bateu na porta': () => this.som.batida(i.x, i.z, !!this.batendoAqui),
      'abriu a porta': () => this.som.porta(i.x, i.z, true),
      'fechou a porta': () => this.som.porta(i.x, i.z, false),
      'achou no armário': () => { this.escondido = undefined; this.som.porta(c.x, c.z, true); this.avisar('Ele achou você'); },
      'acertou': () => {
        if (sofrer(this.jogador, l, MENSAGEIRO.dano) === 0) return;
        this.som.dor(c.x, c.z);
        const d = Math.hypot(c.x - i.x, c.z - i.z) || 1;
        // o mesmo corpo que anda leva o empurrão, e por isso para nas paredes
        c.vx = ((c.x - i.x) / d) * 6;
        c.vz = ((c.z - i.z) / d) * 6;
        this.impactos.novo(c.x - ((c.x - i.x) / d) * 0.25, 1.35, c.z - ((c.z - i.z) / d) * 0.25, 0xe8352e);
        this.ombro.tranco(1);
        this.parado = PARADA;
        if (this.painelAberto) this.fechar();
      },
    };
    for (const e of eventos) som[e]?.();
  }

  usar(): void {
    if (this.painelAberto) { this.fechar(); return; }
    const a = this.alvo();
    if (a.recipiente) {
      const r = a.recipiente;
      if (r.tipo === 'comprador') this.som.figura(this.corpo.x, this.corpo.z);
      else if (!r.aberto) this.som.porta(this.corpo.x, this.corpo.z, true);
      r.aberto = this.painelAberto = true;
      this.aberto = r;
      return;
    }
    const evento = a.porta && usarPorta(a.porta, this.corpo);
    if (!a.porta || !evento) return;
    this.eventos.push(evento);
    this.som.porta(a.porta.quarto.porta.x, a.porta.quarto.porta.z, a.porta.aberta);
  }

  protected override semRecipiente(p: Pilha): number { largar(this.recipientes, this.corpo, p); return 0; }
  override vender(): void {
    if (this.aberto?.tipo !== 'comprador') return;
    const total = vender(this.aberto.grade, this.jogador.mochila);
    if (total < 0) { this.avisar('O dinheiro não cabe na mochila'); return; }
    if (!total) return;
    this.som.moedas();
    this.avisar(`Vendido por $ ${total.toLocaleString('pt-BR')}`);
    this.versao++;
  }
  /** O que ficou na mesa sem vender volta para a mochila. */
  private devolverDaFigura(): void {
    const r = this.aberto;
    if (r?.tipo !== 'comprador') return;
    for (const p of [...r.grade.pilhas]) {
      const sobrou = guardar(this.jogador.mochila, p);
      if (sobrou) largar(this.recipientes, this.corpo, { item: p.item, n: sobrou });
    }
    r.grade.pilhas = [];
  }
  private contarRegra(r: Regra, q: EstadoDoQuarto | undefined): void {
    const n = q?.quarto.numero ?? '';
    this.regra = { ate: performance.now() + 5000, titulo: 'Você quebrou uma regra do hotel', texto: r === 'porta' ? `Feche toda porta que abrir. O ${n} ficou aberto` : `Nunca entre duas vezes no mesmo quarto. Você voltou ao ${n}` };
  }
  /** A porta do quarto do jogador, enquanto o Mensageiro bate nela. */
  get batendoAqui(): EstadoDoQuarto | undefined {
    const i = this.inimigo;
    if (i.batendo <= 0 || i.situacao === 'morto' || !this.vivo) return undefined;
    const area = areaEm(this.corpo)?.id;
    return this.quartos.find((q) => q.quarto.id === area && !q.aberta && Math.hypot(i.x - q.quarto.porta.x, i.z - q.quarto.porta.z) < 1.2);
  }
  protected override aoFechar(): void { this.devolverDaFigura(); this.limparChao(); }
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
      const dele = areaEm(i)?.id;
      this.som.passoDele(i.x, i.z, i.rapidez > 2, dele === SAGUAO.id, !this.areasVisiveis().has(dele ?? ''));
    }
    const nivel = nivelDaAtencao(this.atencao);
    if (nivel !== this.nivelAntes) { this.nivelAntes = nivel; this.cenario.intrusas.visible = nivel === 'auge'; }
    this.som.ambiente(nivel, x, z, dt);
    if (this.personagem.passadas !== this.passadas) {
      this.passadas = this.personagem.passadas;
      this.som.passo(x, z, barulho(corpo), areaEm(corpo)?.id === SAGUAO.id);
    }
    this.cenario.atualizar(this.quartos, this.recipientes, this.saidas.ativa, dt);
    this.figura.atualizar(corpo, this.tempo);
    const longe = this.ombro.atualizar(x, z, corpo.agachado, this.mirando && this.jogador.naMao === 'fogo', [...DA_CAMERA, ...portasFechadas(this.quartos)], dt);
    this.personagem.grupo.visible = longe > 0.62 && !this.escondido;
    this.impactos.atualizar(this.ombro.camera, dt);
    this.lente();
    this.luzes.atualizar({ x, z }, this.areasVisiveis(), nivel, this.atencao.aviso, this.tempo, dt);
    this.som.ouvir(this.ombro.camera);
  }

  /** Mira, esconderijo e a distorção da sanidade: só o olhar muda, nunca o jogo (D-58). */
  private lente(): void {
    const { camera } = this.ombro;
    const { aviso, sanidade } = this.atencao;
    if (this.escondido) {
      const { ponto, frente } = this.escondido;
      this.ombro.giro = T.MathUtils.clamp(this.ombro.giro, frente - 0.8, frente + 0.8);
      camera.position.set(ponto.x + Math.sin(frente) * 0.3, 1.45, ponto.z + Math.cos(frente) * 0.3);
      camera.rotation.set(this.ombro.inclinacao, this.ombro.giro, 0, 'YXZ');
    }
    const t = this.tempo;
    const forca = (1 - sanidade / 100) * 0.35 + aviso * 0.9;
    camera.rotation.z += Math.sin(t * 0.7) * 0.07 * forca;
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

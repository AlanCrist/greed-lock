import * as T from 'three';
import type { Entrada } from './entrada';
import { Local } from './local';
import { acalmar, atualizarAtencao, conferirRegras, estadoDoMapa, estrondo, nivelDaAtencao, novaAtencao, quebrarRegra, type NivelDaAtencao, type Regra } from './regras/atencao';
import type { Casa, Resumo } from './regras/casa';
import { DE_FOGO, restaDoDano } from './regras/armas';
import { MUNICAO, ESQUIVA, golpeDe, alcanca, atirar, atualizarLuta, curar, danoDoGolpe, danoDoTiro, esquivar, gastarItem, golpear, novaLuta, quantos, recarregar, reserva, sofrer, tomarCalmante } from './regras/combate';
import { explorar } from './regras/exploracao';
import { ERRO, ITEM_MAQUETE, bilhetePerto, encherGerencia, novoFinal, type Final } from './regras/fundo';
import { caixa, distanciaDaCaixa, distanciaLivre, type Caixa } from './regras/geometria';
import { atualizarInimigo, ferir, novosInimigos, perderDeVista, trocarMensageiro, type EventoDoInimigo, type Inimigo, type Mundo, type Ruido } from './regras/inimigo';
import { ANDARES, CAIXAS_DOS_MOVEIS, CORDAS, ESCONDERIJOS, FORA_DO_COMECO, GUICHES, INICIO, LAVANDERIA, PISO_E_TETO, SALAO, SOLIDOS, VAOS_DOS_GUICHES, andarEm, areaEm, avista, balcaoDoGuiche, doAndar, escadaPerto, placaDe, type Andar, type Escada, type Esconderijo } from './regras/mapa';
import { estiloDeFogo, estiloDePerto } from './regras/itens';
import type { EstadoDaExpedicao } from './regras/expedicao';
import { COFRE, ITEM_CHAVE, NIVEIS_DAS_CHAVES, TRANCADOS, consegueAbrir, dentroDe, encherTrancados, esconderChaves, temLugarParaODinheiro, tempoDeAbrir, trancarQuartos, trocarPorDinheiro, type NivelDaChave } from './regras/tesouros';
import { guardar, tirar, valorTotal, type Jogador, type Pilha, type PilhaNaGrade } from './regras/mochila';
import { RAIO_DO_BARULHO, barulho, deslocar, mover, rapidez } from './regras/movimento';
import { arrumar, atualizarQuartos, comLuz, novosQuartos, portaPerto, portasFechadas, usarPorta, type EstadoDoQuarto, type Evento } from './regras/quartos';
import { ALCANCE_DO_RECIPIENTE, NOMES, NO_COMECO, deixarCalmantes, deixarMalas, espalharLoot, largar, novosRecipientes, recipientePerto, sorteio, vasculhar, type Recipiente, type Sorteio } from './regras/recipientes';
import { SAIDAS, TROCA, atualizarSaidas, funciona, novasSaidas, saidaDoAndar, saidaPerto } from './regras/saidas';
import { SANIDADE_PARA_SAIR, cobrar, dinheiroEm, guicheDe, novoComprador, vender } from './regras/venda';
import type { Som } from './som';
import { Figura } from './visual/figura';
import { Cenario } from './visual/cenario';
import { Impactos } from './visual/impacto';
import { Luzes } from './visual/luzes';
import { CorpoDoInimigo } from './visual/inimigos';
import { Personagem } from './visual/personagem';

const PASSO = 1 / 60;
/** Móveis baixos não empurram a câmera. */
const BAIXOS = new Set(CAIXAS_DOS_MOVEIS.filter((m) => m.y1 <= 1.5));
const daCamera = (a: Andar): Caixa[] => [...SOLIDOS[a].filter((c) => !BAIXOS.has(c)), ...doAndar(VAOS_DOS_GUICHES, a), ...doAndar(PISO_E_TETO, a)];
const DA_CAMERA: Record<Andar, Caixa[]> = { 1: daCamera(1), 2: daCamera(2), 3: daCamera(3) };
/** Segurar E por mais que isto, no guarda-roupa, é se esconder; um toque vasculha. */
const SEGURAR = 0.35;
/** A porta de saída demora: quem está sendo perseguido precisa de folga. */
const SAIR = 1.6;
const USAR_ESCADA = 0.8;
/** As máquinas ligadas abafam o que o jogador faz na Lavanderia, e também os passos de quem chega. */
const ABAFA = 0.5;
const PISO_DURO = new Set(['saguao', 'cozinha', 'salao', 'lavanderia']);
interface Alvo { porta?: EstadoDoQuarto; recipiente?: Recipiente; esconderijo?: Esconderijo; saida?: number; escada?: Escada; bilhete?: true }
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
  readonly inimigos: Inimigo[];
  readonly saidas;
  /** O código do cofre final e o bilhete em que ele está. */
  readonly final: Final;
  /** O que já se digitou no teclado do cofre, com o teclado aberto. */
  digitando: string | undefined;
  /** Quando o último código errado foi digitado. */
  errouEm = -Infinity;
  /** A expedição acabou: a página mostra o resumo e volta para a garagem. */
  fim: Resumo | undefined;
  /** Onde o jogador está escondido. */
  escondido: Esconderijo | undefined;
  mirando = false;
  /** Botão de ataque apertado: algumas armas continuam atirando. */
  private gatilho = false;
  mapaGrande = false;
  /** A regra quebrada, dita com todas as letras (D-194). */
  /** `saida`: o aviso é sobre ela, e uma seta a aponta. `espera`: só aparece com o painel fechado. */
  regra: { titulo: string; texto: string; ate: number; saida?: number; espera?: boolean; bilhete?: boolean } = { titulo: '', texto: '', ate: 0 };
  private bolsoDasChaves: NivelDaChave[];
  private sorte: Sorteio;
  private ruidos: Ruido[] = [];
  private tempo: number;
  private figuras: { figura: Figura; andar: Andar }[];
  /** De 1 a 0: a tela escurece ao usar a escada. */
  breu = 0;
  /** Na primeira expedição, a escada está interditada (D-121). */
  readonly escadaLivre: boolean;
  private nivelAntes: NivelDaAtencao = 'calmo';
  private corpos: { inimigo: Inimigo; corpo: CorpoDoInimigo; passadas: number }[];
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
    this.inimigos = retomar?.inimigos ?? novosInimigos(sorteio(semente + 1), casa.contas.expedicoes > 1);
    this.bolsoDasChaves = retomar?.chaves ?? [];
    this.corpos = this.inimigos.map((inimigo) => ({ inimigo, corpo: new CorpoDoInimigo(inimigo.tipo), passadas: 0 }));
    this.escadaLivre = casa.contas.expedicoes > 1;
    this.tempo = retomar?.tempo ?? 0;
    this.recipientes = retomar?.recipientes ?? novosRecipientes();
    this.final = retomar?.final ?? novoFinal(sorteio(semente + 3));
    if (retomar) {
      Object.assign(this.corpo, retomar.corpo);
      this.anterior = { x: this.corpo.x, z: this.corpo.z };
      this.ombro.giro = retomar.giro;
      for (const v of retomar.vistas) this.vistas.add(v);
    } else {
      const tesouro = sorteio(semente + 2);
      const comeco = !this.escadaLivre;
      trancarQuartos(this.quartos, tesouro, this.inimigos.flatMap((i) => i.casa ?? []), comeco);
      const trancados = this.quartos.flatMap((q) => (q.tranca ? [q.quarto.numero] : []));
      const livres = this.recipientes.filter((r) => !trancados.includes(r.quarto!) && !(comeco && FORA_DO_COMECO.has(r.area)));
      deixarCalmantes(livres, this.sorte);
      esconderChaves(livres, tesouro, this.escadaLivre ? ANDARES : [1]);
      espalharLoot(livres, this.sorte, 1, ...(comeco ? [NO_COMECO.itens, NO_COMECO.comuns] : []));
      espalharLoot(livres, this.sorte, 2);
      espalharLoot(livres, this.sorte, 3);
      encherTrancados(this.recipientes, this.quartos, tesouro);
      encherGerencia(this.recipientes, tesouro, !!casa.maquete);
      for (const a of ANDARES) this.recipientes.push(novoComprador(this.recipientes.length, this.sorte, a, comeco));
    }
    this.saidas = retomar?.saidas ?? novasSaidas(casa.contas.expedicoes <= 1, this.sorte);
    this.figuras = this.compradores.map((c) => {
      const g = GUICHES[guicheDe(c)]!;
      c.caixa = balcaoDoGuiche(g);
      return { figura: new Figura(g.x + Math.sin(g.giro) * 0.58, g.z + Math.cos(g.giro) * 0.58, g.giro, casa.fundo), andar: andarEm(g) };
    });
    this.cenario.abrirGuiches(this.compradores.map(guicheDe));
    this.cenario.porTesouros(this.recipientes, this.quartos);
    this.cenario.liberarEscada(this.escadaLivre);
    this.cenario.porBilhete(this.final.bilhete);
    this.cenario.porSapatos(this.inimigos.flatMap((i) => i.casa ?? []));
    this.cena.add(...this.figuras.map((f) => f.figura.grupo), ...this.corpos.map((c) => c.corpo.grupo));
    this.cena.add(this.cenario.grupo, this.personagem.grupo, this.impactos.grupo);
    this.mudarDeAndar();
    entrada.aoMoverMouse = (dx, dy) => { if (!this.painelAberto && this.digitando === undefined && this.vivo) this.ombro.olhar(dx, dy); };
    entrada.aoClicar = (botao, apertou, quando) => {
      if (this.digitando !== undefined) return;
      if (botao === 0) this.gatilho = apertou && !this.painelAberto;
      if (this.painelAberto) { this.painel.botao(botao, apertou, quando); return; }
      if (botao === 2) this.mirando = apertou;
      if (botao === 0 && apertou) this.atacar();
    };
  }

  /** O mesmo jogador até o fim, mesmo depois de a garagem já ter preparado outro kit. */
  private meu = this.casa.jogador;
  override get jogador(): Jogador { return this.meu; }
  override get chaves(): readonly NivelDaChave[] { return this.bolsoDasChaves; }
  get andar(): Andar { return andarEm(this.corpo); }
  /** O Mensageiro da entrada. */
  get inimigo(): Inimigo { return this.inimigos[0]!; }
  private get daqui(): Inimigo[] { return this.inimigos.filter((i) => andarEm(i) === this.andar); }
  private get compradores(): Recipiente[] { return this.recipientes.filter((r) => r.tipo === 'comprador'); }
  /** O do andar em que o jogador está. */
  get comprador(): Recipiente { return this.compradores.find((r) => andarEm({ z: r.caixa.z0 }) === this.andar)!; }
  get lugarDaFigura(): { x: number; z: number; area: string } { const { caixa: c, area } = this.comprador; return { x: (c.x0 + c.x1) / 2, z: (c.z0 + c.z1) / 2, area }; }
  estado(): EstadoDaExpedicao {
    const { corpo, quartos, recipientes, atencao, luta, inimigos, saidas, tempo, bolsoDasChaves: chaves, final } = this;
    return { corpo, quartos, recipientes, vistas: [...this.vistas], atencao, luta, inimigos, saidas, chaves, final, giro: this.ombro.giro, tempo };
  }
  /** Os móveis e o balcão da figura. */
  private get fixos(): Caixa[] { return [...SOLIDOS[this.andar], ...(this.escadaLivre || this.andar !== 1 ? [] : CORDAS), this.comprador.caixa, ...this.recipientes.filter((r) => r.tipo === 'cofre' && andarEm({ z: r.caixa.z0 }) === this.andar).map((r) => r.caixa)]; }
  private get portas(): Caixa[] { return portasFechadas(this.quartos.filter((q) => andarEm(q.quarto.porta) === this.andar)); }

  private alvo(): Alvo {
    const { corpo: c } = this;
    if (!this.final.lido && bilhetePerto(this.final, c, this.ombro.giro)) return { bilhete: true };
    const recipiente = recipientePerto(this.recipientes, c, this.ombro.giro);
    let esconderijo = recipientePerto(ESCONDERIJOS, c, this.ombro.giro);
    const porta = portaPerto(this.quartos, c);
    const saida = !recipiente && !esconderijo && !porta ? saidaPerto(c, this.ombro.giro) : undefined;
    if (saida !== undefined) return { saida };
    const escada = !recipiente && !esconderijo && !porta && this.escadaLivre ? escadaPerto(c, this.ombro.giro) : undefined;
    if (escada) return { escada };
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
    if (this.painelAberto || this.digitando !== undefined || !this.vivo) return '';
    if (this.escondido) return 'Sair do esconderijo';
    const a = this.alvo();
    if (a.bilhete) return 'Ler o bilhete';
    if (a.porta?.tranca) { const { tranca: n } = a.porta, numero = placaDe(a.porta.quarto.numero); return this.chaves.includes(n) ? `Destrancar o ${numero} com a chave ${n}` : `O ${numero} está trancado: precisa de uma chave ${n}`; }
    if (a.porta) return `${a.porta.aberta ? 'Fechar' : 'Abrir'} o ${placaDe(a.porta.quarto.numero)}`;
    if (a.escada) return `Segure: ${a.escada.nome[0]!.toLowerCase()}${a.escada.nome.slice(1)}`;
    if (a.saida !== undefined) {
      if (!funciona(this.saidas, a.saida)) return '';
      return this.atencao.sanidade > SANIDADE_PARA_SAIR ? 'Segure: sair do hotel' : 'Segure: sair · O hotel vai cobrar parte do loot';
    }
    if (!a.recipiente) return a.esconderijo ? 'Esconder-se no armário' : '';
    const { tipo } = a.recipiente;
    if (tipo === 'comprador') return 'Vender';
    if (tipo === 'cofreFinal' && a.recipiente.lacrado) return 'Digitar o código do cofre';
    if (tipo === 'pedestal') return a.recipiente.grade.pilhas.length ? 'Ver a maquete' : 'Ver o pedestal';
    if (a.recipiente.lacrado) return quantos(this.jogador, 'broca') ? 'Segure: furar o cofre' : 'Cofre: precisa de uma broca, da loja da garagem';
    if (tipo === 'guardaRoupa') return `${a.recipiente.conferido ? 'Olhar de novo' : 'Vasculhar'} · Segure: esconder-se`;
    return tipo === 'chao' ? 'Ver o que está no chão' : `${a.recipiente.conferido ? 'Olhar de novo' : 'Vasculhar'}: ${NOMES[tipo]}`;
  }

  quadro(dt: number): void {
    if (this.fim?.como === 'saiu') return;
    if (this.vivo) this.comandos(dt); else { this.painelAberto = false; this.digitando = undefined; }
    if (this.parado > 0) { this.parado -= dt; dt = 0; }
    this.sobra = Math.min(this.sobra + dt, 0.25);
    while (this.sobra >= PASSO) { this.simular(); this.sobra -= PASSO; }
    this.desenhar(dt);
  }

  private comandos(dt: number): void {
    const { entrada: e, jogador: j, luta: l } = this;
    if (this.digitando !== undefined) { this.teclasDoCofre(); return; }
    this.teclaFechar();
    this.teclaUsar(dt);
    if (e.tocou('mochila') && !this.escondido) { if (this.painelAberto) this.fechar(); else this.painelAberto = true; }
    if (e.tocou('mapa')) {
      if (estadoDoMapa(this.atencao.sanidade) === 'sumiu') this.avisar('O mapa não mostra mais nada');
      else this.mapaGrande = !this.mapaGrande;
    }
    if (e.tocou('ombro')) this.ombro.lado = this.ombro.lado === 1 ? -1 : 1;
    if (this.painelAberto) this.mirando = this.gatilho = false;
    if (e.tocou('arma1')) j.naMao = 'corpo';
    if (e.tocou('arma2')) { if (j.equipado.fogo) j.naMao = 'fogo'; else this.avisar('Você não tem arma de fogo'); }
    if (this.escondido) return;
    if (j.naMao === 'fogo' && j.equipado.fogo) {
      const arma = DE_FOGO[estiloDeFogo(j.equipado.fogo)];
      if (arma.repete && this.gatilho && j.tiros > 0 && l.tiro === 0) this.atacar();
      if (arma.recolhe && j.tiros === 0) recarregar(l, j);
    }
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
      if (a.saida === undefined && !a.escada && a.recipiente?.tipo !== 'guardaRoupa' && (!a.recipiente?.lacrado || a.recipiente.tipo === 'cofreFinal')) { if (a.esconderijo) this.esconder(a.esconderijo); else this.usar(); return; }
      this.segurando = 0.001;
    }
    if (!this.segurando) return;
    const { recipiente: r, esconderijo, saida, escada } = this.alvo();
    if (escada) {
      if (!e.segura('usar') || this.luta.ferido > 0.9) { this.segurando = 0; return; }
      this.segurando += dt / USAR_ESCADA;
      if (this.segurando >= 1) { this.segurando = 0; this.usarEscada(escada); }
      return;
    }
    if (saida !== undefined) {
      if (!funciona(this.saidas, saida) || !e.segura('usar') || this.luta.ferido > 0.9) {
        if (!funciona(this.saidas, saida)) this.avisar(`A ${SAIDAS[saida]!.nome} está trancada. A saída agora é a ${SAIDAS[saidaDoAndar(this.saidas, this.andar)]!.nome}`);
        this.segurando = 0;
        return;
      }
      this.segurando += dt / SAIR;
      if (this.segurando >= 1) { this.segurando = 0; this.deixarOHotel(); }
      return;
    }
    if (r?.lacrado && r.tipo !== 'cofreFinal') { this.furar(r, dt); return; }
    if (r?.tipo !== 'guardaRoupa' || !esconderijo || this.painelAberto) { this.segurando = 0; return; }
    if (!e.segura('usar')) { this.segurando = 0; this.usar(); return; }
    this.segurando += dt / SEGURAR;
    if (this.segurando < 1) return;
    this.segurando = 0;
    this.esconder(esconderijo);
  }
  /** A broca faz barulho o tempo todo, e quebra ao abrir o cofre (D-83). */
  private furar(r: Recipiente, dt: number): void {
    const { corpo: c, jogador: j } = this;
    if (!quantos(j, 'broca')) this.avisar('O cofre só abre com uma broca, que se compra na loja');
    if (!quantos(j, 'broca') || !this.entrada.segura('usar') || this.luta.ferido > 0.9) { this.segurando = 0; return; }
    const antes = this.segurando;
    this.segurando += dt / COFRE.tempo;
    if (Math.floor(antes * 24) !== Math.floor(this.segurando * 24)) { this.som.broca(c.x, c.z); this.fazerRuido(COFRE.ruido); }
    if (this.segurando < 1) return;
    this.segurando = 0;
    gastarItem(j, 'broca');
    estrondo(this.atencao, COFRE.estrondo);
    delete r.lacrado;
    this.som.destrancar(c.x, c.z);
    this.usar();
  }
  /** O teclado do cofre final (D-77). O tempo continua a correr. */
  private teclasDoCofre(): void {
    const { entrada: e } = this;
    this.mirando = this.gatilho = false;
    if (e.tocou('fechar') || e.tocou('usar')) { this.digitando = undefined; e.digitos(); return; }
    for (const d of e.digitos()) this.digitar(d);
  }
  /** Um número, ou `<` para apagar. Com quatro números, o cofre confere sozinho. */
  digitar(d: string): void {
    if (this.digitando === undefined) return;
    const { corpo: c } = this;
    this.som.tecla(d === '<' ? 0 : Number(d) + 1);
    this.digitando = d === '<' ? this.digitando.slice(0, -1) : this.digitando + d;
    if (this.digitando.length < this.final.codigo.length) return;
    if (this.digitando !== this.final.codigo) {
      this.digitando = '';
      this.errouEm = performance.now();
      this.som.codigoErrado(c.x, c.z);
      this.fazerRuido(ERRO.ruido);
      estrondo(this.atencao, ...ERRO.estrondo);
      return;
    }
    this.digitando = undefined;
    const cofre = this.recipientes.find((r) => r.tipo === 'cofreFinal')!;
    delete cofre.lacrado;
    if (this.regra.bilhete) this.regra.ate = 0;
    this.som.destrancar(c.x, c.z);
    this.som.chave();
    this.abrirRecipiente(cofre);
  }
  /** O código, para a tela, desde que o bilhete foi lido até o cofre se abrir. */
  get codigo(): string { return this.final.lido && this.recipientes.some((r) => r.tipo === 'cofreFinal' && r.lacrado) ? this.final.codigo : ''; }
  private lerBilhete(): void {
    this.final.lido = true;
    this.cenario.porBilhete(undefined);
    this.som.item(this.corpo.x, this.corpo.z);
    this.regra = { ate: performance.now() + 7000, titulo: this.final.codigo.split('').join(' '), texto: 'É o código do cofre da Gerência. Muda a cada expedição', bilhete: true, espera: true };
  }
  private usarEscada({ chega, vao }: Escada): void {
    for (const i of this.daqui) perderDeVista(i);
    Object.assign(this.corpo, { x: chega.x, z: chega.z, vx: 0, vz: 0 });
    this.anterior = { x: chega.x, z: chega.z };
    this.ombro.giro = chega.giro;
    this.ombro.inclinacao = -0.08;
    this.ruidos = [];
    if (vao) for (let k = 0; k < 4; k++) this.som.degrau(chega.x, chega.z, k * 0.16); else this.som.elevador(chega.x, chega.z);
    this.mudarDeAndar();
    this.anunciou = false;
    if (this.andar !== 3 || this.casa.fundo) return;
    this.casa.fundo = true;
    this.aviso = { texto: 'Você chegou ao fundo do hotel', ate: performance.now() + 4000 };
  }
  private mudarDeAndar(): void {
    this.breu = 1;
    this.cenario.mostrarAndar(this.andar);
    this.luzes.andar(this.andar);
    for (const f of this.figuras) f.figura.grupo.visible = f.andar === this.andar;
    for (const c of this.corpos) c.corpo.grupo.visible = andarEm(c.inimigo) === this.andar;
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
    return { como, maquete: m.pilhas.some((p) => p.item === ITEM_MAQUETE), dinheiro, itens, valor: valorTotal(m) - dinheiro, cobrado, segundos: this.tempo };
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
    if (j.naMao === 'corpo') { if (golpear(l, c, estiloDePerto(j.equipado.corpo))) this.som.golpeNoAr(c.x, c.z); return; }
    if (!atirar(l, j)) {
      if (l.tiro === 0 && l.recarga === 0 && j.tiros === 0) { this.som.clique(c.x, c.z); this.avisar(reserva(j) ? 'R: recarregar' : 'Sem munição'); }
      return;
    }
    // sai do centro da tela: o primeiro obstáculo na linha da câmera é o que leva o tiro
    const { camera } = this.ombro;
    const d = camera.getWorldDirection(new T.Vector3());
    const parede = distanciaLivre(camera.position, d, 40, [...DA_CAMERA[this.andar], ...SOLIDOS[this.andar], ...this.portas]);
    const naMira = this.daqui.filter((i) => i.situacao !== 'morto').map((i) => ({ i, longe: distanciaLivre(camera.position, d, 40, [caixa(i.x, i.z, 0.55, 0.55, i.tipo === 'camareira' ? 2.5 : 2.1)]) })).sort((a, b) => a.longe - b.longe)[0];
    const estilo = estiloDeFogo(j.equipado.fogo), arma = DE_FOGO[estilo];
    this.som.tiro(c.x, c.z, estilo);
    this.fazerRuido(arma.ruido);
    estrondo(this.atencao, ...arma.estrondo);
    this.ombro.inclinacao += arma.tranco * 0.09;
    this.ombro.tranco(arma.tranco);
    const alvo = naMira && naMira.longe < parede ? naMira : undefined;
    if (arma.recolhe) {
      // a flecha cai um pouco antes de onde bateu
      const h = Math.hypot(d.x, d.z) || 1, ate = Math.max(0, (alvo ? alvo.longe : parede) * h - 0.45);
      const p = { x: camera.position.x + (d.x / h) * ate, z: camera.position.z + (d.z / h) * ate };
      largar(this.recipientes, areaEm(p) ? p : c, { item: MUNICAO[estilo], n: 1 });
    }
    if (alvo) this.acertar(alvo.i, danoDoTiro(j) * restaDoDano(arma, Math.hypot(alvo.i.x - c.x, alvo.i.z - c.z)), arma.empurrao);
  }

  private fazerRuido(raio: number): void {
    const { x, z } = this.corpo;
    this.ruidos.push({ x, z, raio: areaEm(this.corpo)?.id === LAVANDERIA.id ? raio * ABAFA : raio });
  }
  private acertar(i: Inimigo, dano: number, forca?: number, derruba?: number): void {
    const { corpo: c } = this;
    this.som.pancada(i.x, i.z);
    const d = Math.hypot(c.x - i.x, c.z - i.z) || 1;
    this.impactos.novo(i.x + ((c.x - i.x) / d) * 0.25, 1.35, i.z + ((c.z - i.z) / d) * 0.25, 0xffe066);
    this.ombro.tranco(0.3);
    this.parado = PARADA;
    // a Camareira quase não recua
    const peso = i.tipo === 'camareira' && !derruba ? 0.25 : 1;
    if (!ferir(i, dano, c, (forca ?? 2.5) * peso, derruba) || i.tipo !== 'mensageiro' || i.semMala) return;
    // a mala que ele levava na mão esquerda cai ao lado dele
    const mao = { x: i.x - Math.cos(i.giro) * 0.55, z: i.z + Math.sin(i.giro) * 0.55 };
    const cabe = !SOLIDOS[andarEm(i)].some((f) => distanciaDaCaixa(mao, f) < 0.3) && areaEm(mao)?.id === areaEm(i)?.id;
    deixarMalas(this.recipientes, cabe ? mao : i, this.sorte);
  }

  /** As regras andam em passo fixo: o jogo é igual em qualquer computador. O tempo corre com a mochila aberta (D-47). */
  simular(): void {
    this.anterior = { x: this.corpo.x, z: this.corpo.z };
    this.tempo += PASSO;
    const { corpo: c, luta: l, jogador: j, atencao: a } = this;
    const solidos = [...this.fixos, ...this.portas];
    if (this.vivo) this.andarSaidas();
    const cmd = this.entrada.comando();
    if (!this.vivo || this.escondido || this.digitando !== undefined) Object.assign(cmd, { frente: 0, lado: 0 });
    if (l.curativo > 0 || l.calmante > 0 || l.recarga > 0 || this.mirando) cmd.correr = false;
    mover(c, cmd, this.ombro.giro, PASSO, solidos);
    if (l.esquiva > 0) deslocar(c, l.dx * ESQUIVA.velocidade * PASSO, l.dz * ESQUIVA.velocidade * PASSO, solidos);

    const { impacto, curou, acalmou, recarregou } = atualizarLuta(l, j, PASSO);
    if (acalmou) acalmar(a);
    if (curou || acalmou || recarregou) { this.versao++; this.som.item(c.x, c.z); }
    if (impacto) {
      const g = golpeDe(l);
      estrondo(a, g.estrondo);
      this.fazerRuido(g.ruido);
      const giro = this.ombro.giro;
      const livre = distanciaLivre({ x: c.x, y: 1.1, z: c.z }, { x: -Math.sin(giro), y: 0, z: -Math.cos(giro) }, g.alcance, solidos);
      // não se acerta através da parede, e a arma longa bate nela se faltar espaço
      const naParede = g.precisaDe !== undefined && livre < g.precisaDe;
      if (naParede) { this.som.clique(c.x, c.z); this.ombro.tranco(0.15); }
      const alvo = naParede ? undefined : this.daqui.filter((i) => i.situacao !== 'morto' && alcanca(c, giro, i, g.alcance, g.arco) && (Math.hypot(i.x - c.x, i.z - c.z) < 1.55 || this.semParede(c, i, solidos)))
        .sort((p, q) => Math.hypot(p.x - c.x, p.z - c.z) - Math.hypot(q.x - c.x, q.z - c.z))[0];
      if (alvo) this.acertar(alvo, danoDoGolpe(j), g.empurrao, g.derruba);
    }

    const novos = atualizarQuartos(this.quartos, c, PASSO);
    this.eventos.push(...novos);
    const fez = barulho(c);
    if (fez > 0) this.fazerRuido(c.agachado ? RAIO_DO_BARULHO.agachado : c.correndo ? RAIO_DO_BARULHO.correndo : RAIO_DO_BARULHO.andando);
    if (this.vivo) {
      atualizarAtencao(a, j.mochila, fez, PASSO, this.andar);
      const jaPunidas = this.quartos.filter((q) => q.punida);
      for (const regra of conferirRegras(this.quartos, novos, c, PASSO)) {
        quebrarRegra(a, regra);
        this.som.regraQuebrada();
        this.contarRegra(regra, regra === 'porta' ? this.quartos.find((q) => q.punida && !jaPunidas.includes(q)) : this.quartos.find((q) => q.dentro));
      }
    }
    if (!this.vivo) this.fim ??= this.resumo('morreu', []);
    // na entrada o hotel arruma sozinho; no Corredor 200, quem arruma é a Camareira (D-205)
    for (const q of this.quartos) if (q.revirado && comLuz(q) && andarEm(q.quarto.porta) === 1) { arrumar(q); this.fecharMoveis(q); }
    for (const i of this.daqui) this.vezDele(i);
    if (trocarMensageiro(this.inimigo, this.mundo, PASSO) && this.andar === 1) {
      this.som.chegouOutro(this.inimigo.x, this.inimigo.z);
      this.avisar('Outro Mensageiro chegou');
    }
    this.ruidos = [];
    this.andarAbertura();
    explorar(this.vistas, this.corpo);
    const r = this.aberto;
    if (!r) return;
    if (r.area !== areaEm(this.corpo)?.id || distanciaDaCaixa(this.corpo, r.caixa) > ALCANCE_DO_RECIPIENTE + 0.3) this.fechar();
    else {
      const pilha = vasculhar(r, PASSO);
      if (!pilha) return;
      const nivel = NIVEIS_DAS_CHAVES.find((n) => pilha.item === ITEM_CHAVE[n]);
      if (nivel) { this.acharChave(r, pilha, nivel); return; }
      this.revelado = { pilha, quando: performance.now() };
      this.som.revelar(pilha.item.nivel);
    }
  }

  /** A chave não ocupa espaço: vai direto para o bolso (D-138). */
  private acharChave(r: Recipiente, pilha: PilhaNaGrade, n: NivelDaChave): void {
    tirar(r.grade, pilha);
    this.bolsoDasChaves.push(n);
    this.som.chave();
    this.aviso = { texto: `Chave ${n}! Abre um quarto trancado do ${TRANCADOS[n].corredor}`, ate: performance.now() + 4500 };
    this.versao++;
  }

  /** Abrir leva tempo, com a mochila aberta e o hotel andando. Fechar a mochila ou levar um golpe interrompe. */
  override abrir = (pilha: PilhaNaGrade): void => {
    const { nivel } = this.jogador.equipado.ferramenta!.peca!;
    if (this.abrindo) { this.abrindo = undefined; return; }
    if (!consegueAbrir(nivel, pilha.item)) { this.avisar(pilha.item.nivel.startsWith('S') ? 'Nenhuma ferramenta abre isto aqui' : `Precisa de uma ferramenta de nível ${pilha.item.nivel}`); return; }
    if (!temLugarParaODinheiro(this.jogador.mochila, pilha)) { this.avisar('Falta espaço para o que há dentro'); return; }
    this.abrindo = { pilha, tempo: 0, total: tempoDeAbrir(nivel) };
  };
  private andarAbertura(): void {
    const a = this.abrindo;
    if (!a) return;
    const { mochila } = this.jogador;
    if (!this.painelAberto || !mochila.pilhas.includes(a.pilha)) { this.abrindo = undefined; return; }
    const antes = a.tempo;
    a.tempo += PASSO;
    if (Math.floor(antes) !== Math.floor(a.tempo)) this.som.clique(this.corpo.x, this.corpo.z);
    if (a.tempo < a.total) return;
    this.abrindo = undefined;
    const { valor, sorte } = dentroDe(a.pilha.item, this.sorte);
    if (!trocarPorDinheiro(mochila, a.pilha, valor)) { this.avisar('Falta espaço para o que há dentro'); return; }
    this.som.moedas();
    if (sorte !== 'comum') this.som.revelar(sorte === 'rara' ? 'S' : 'A');
    this.aviso = { texto: `${sorte === 'rara' ? 'Que sorte! ' : ''}Dentro havia $ ${valor.toLocaleString('pt-BR')}`, ate: performance.now() + 3000 };
    this.versao++;
  }

  private semParede(a: { x: number; z: number }, b: { x: number; z: number }, solidos: Caixa[]): boolean {
    const d = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    return distanciaLivre({ x: a.x, y: 1.3, z: a.z }, { x: (b.x - a.x) / d, y: 0, z: (b.z - a.z) / d }, d, solidos) >= d - 0.02;
  }
  private anunciou = false;
  /** A saída que vai se fechar avisa antes (D-34). */
  private andarSaidas(): void {
    const evento = atualizarSaidas(this.saidas, this.sorte, PASSO).find((e) => e.andar === this.andar)?.evento;
    const { ativa, proxima } = this.saidas[this.andar];
    const s = SAIDAS[ativa]!;
    const aberta = () => {
      const saida = saidaDoAndar(this.saidas, this.andar);
      this.regra = { ate: performance.now() + 9000, titulo: `Saída aberta: ${SAIDAS[saida]!.nome}`, texto: `Fica ${SAIDAS[saida]!.onde}`, saida, espera: true };
    };
    // ao chegar, já se sabe por onde sair (D-204)
    if (!this.anunciou) { this.anunciou = true; aberta(); }
    if (this.regra.espera && this.painelAberto) this.regra.ate += PASSO * 1000;
    // a do outro andar não se ouve daqui
    if (!evento) return;
    this.som.mudaSaida(s.ponto.x, s.ponto.z, evento === 'troca');
    const outra = SAIDAS[proxima]!;
    if (evento === 'troca') aberta();
    else this.regra = { ate: performance.now() + 9000, titulo: 'A saída vai mudar', texto: `A ${s.nome} se fecha em ${TROCA.aviso} segundos. Depois, abre a ${outra.nome}, ${outra.onde}`, saida: proxima };
  }
  private fecharMoveis(q: EstadoDoQuarto): void { for (const r of this.recipientes) if (r.quarto === q.quarto.numero) r.aberto = false; }
  /** A Gerência está sempre no auge. */
  get nivel(): NivelDaAtencao { return nivelDaAtencao(this.atencao, areaEm(this.corpo)?.id); }
  private get mundo(): Mundo {
    const { corpo: c } = this;
    return {
      jogador: { x: c.x, z: c.z, agachado: c.agachado, vivo: this.vivo, escondido: !!this.escondido },
      quartos: this.quartos, ruidos: this.ruidos, nivel: this.nivel, sabe: this.atencao.sanidade === 0, sorte: this.sorte, inteiro: this.escadaLivre,
      ocupados: this.inimigos.flatMap((i) => (i.situacao === 'morto' ? [] : i.casa ?? [])),
    };
  }
  private vezDele(i: Inimigo): void {
    const { corpo: c, luta: l } = this;
    const eventos = atualizarInimigo(i, this.mundo, PASSO);
    // os dois corpos não se atravessam
    const d = Math.hypot(c.x - i.x, c.z - i.z);
    if (i.situacao !== 'morto' && d < 0.6 && d > 0.001 && !this.escondido) {
      const k = (0.6 - d) / d;
      deslocar(c, (c.x - i.x) * k, (c.z - i.z) * k, [...this.fixos, ...this.portas]);
    }
    const som: Partial<Record<EventoDoInimigo, () => void>> = {
      'estranhou': () => this.som.estranhou(i.x, i.z),
      'percebeu': () => this.som.percebeu(i.x, i.z),
      'prepara': () => this.som.prepara(i.x, i.z),
      'golpe': () => this.som.golpeNoAr(i.x, i.z),
      'bateu na porta': () => this.som.batida(i.x, i.z, !!this.batendoAqui),
      'abriu a porta': () => this.som.porta(i.x, i.z, true),
      'fechou a porta': () => this.som.porta(i.x, i.z, false),
      'arrumou': () => {
        const q = this.quartos.find((o) => o.quarto.id === areaEm(i)?.id);
        if (q) this.fecharMoveis(q);
        this.som.porta(i.x, i.z, false);
      },
      'achou no armário': () => { this.escondido = undefined; this.som.porta(c.x, c.z, true); this.avisar('Ele achou você'); },
      'acertou': () => {
        if (sofrer(this.jogador, l, i.dano) === 0) return;
        this.som.dor(c.x, c.z);
        const d = Math.hypot(c.x - i.x, c.z - i.z) || 1;
        // o mesmo corpo que anda leva o empurrão, e por isso para nas paredes
        c.vx = ((c.x - i.x) / d) * 6;
        c.vz = ((c.z - i.z) / d) * 6;
        this.impactos.novo(c.x - ((c.x - i.x) / d) * 0.25, 1.35, c.z - ((c.z - i.z) / d) * 0.25, 0xe8352e);
        this.ombro.tranco(1);
        this.parado = PARADA;
        if (this.painelAberto || this.digitando !== undefined) this.fechar();
      },
    };
    for (const e of eventos) som[e]?.();
  }

  private abrirRecipiente(r: Recipiente): void {
    if (r.tipo === 'comprador') this.som.figura(this.corpo.x, this.corpo.z);
    else if (!r.aberto) this.som.porta(this.corpo.x, this.corpo.z, true);
    r.aberto = this.painelAberto = true;
    this.aberto = r;
  }
  usar(): void {
    if (this.painelAberto) { this.fechar(); return; }
    const a = this.alvo();
    if (a.bilhete) { this.lerBilhete(); return; }
    if (a.recipiente?.tipo === 'cofreFinal' && a.recipiente.lacrado) { this.digitando = ''; this.som.clique(this.corpo.x, this.corpo.z); return; }
    if (a.recipiente) { this.abrirRecipiente(a.recipiente); return; }
    if (a.porta?.tranca) {
      const { tranca, quarto: { numero, porta } } = a.porta;
      const k = this.bolsoDasChaves.indexOf(tranca);
      if (k < 0) { this.som.clique(porta.x, porta.z); this.avisar(`Trancado. Procure uma chave ${tranca}`); return; }
      this.bolsoDasChaves.splice(k, 1);
      delete a.porta.tranca;
      this.som.destrancar(porta.x, porta.z);
      this.avisar(`${placaDe(numero)} destrancado`);
      this.versao++;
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
    const n = q ? placaDe(q.quarto.numero) : '';
    this.regra = { ate: performance.now() + 5000, titulo: 'Você quebrou uma regra do hotel', texto: r === 'porta' ? `Feche toda porta que abrir. O ${n} ficou aberto` : `Nunca entre duas vezes no mesmo quarto. Você voltou ao ${n}` };
  }
  /** A porta do quarto do jogador, enquanto o Mensageiro bate nela. */
  get batendoAqui(): EstadoDoQuarto | undefined {
    if (!this.vivo) return undefined;
    const area = areaEm(this.corpo)?.id;
    const batem = this.daqui.filter((i) => i.batendo > 0 && i.situacao !== 'morto');
    return this.quartos.find((q) => q.quarto.id === area && !q.aberta && batem.some((i) => Math.hypot(i.x - q.quarto.porta.x, i.z - q.quarto.porta.z) < 1.2));
  }
  protected override aoFechar(): void { this.digitando = undefined; this.devolverDaFigura(); this.limparChao(); }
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
      golpe: this.luta.golpe / golpeDe(this.luta).duracao, impacto: golpeDe(this.luta).impacto / golpeDe(this.luta).duracao, esquiva: this.luta.esquiva / ESQUIVA.duracao, ferido: this.luta.ferido, morto: !this.vivo,
      mira: this.jogador.naMao === 'fogo' && (this.mirando || this.luta.tiro > 0), arma: this.jogador.equipado[this.jogador.naMao],
    }, dt);
    const visiveis = this.areasVisiveis();
    for (const c of this.corpos) {
      const i = c.inimigo;
      if (andarEm(i) !== this.andar) continue;
      c.corpo.atualizar(i, dt);
      if (c.corpo.passadas === c.passadas) continue;
      c.passadas = c.corpo.passadas;
      const dele = areaEm(i)?.id;
      this.som.passoDele(i.tipo, i.x, i.z, i.rapidez > 1.8, PISO_DURO.has(dele ?? ''), !visiveis.has(dele ?? '') || areaEm(corpo)?.id === LAVANDERIA.id);
    }
    this.breu = Math.max(0, this.breu - dt * 1.3);
    const { nivel } = this;
    if (nivel !== this.nivelAntes) { this.nivelAntes = nivel; this.cenario.intrusas.visible = nivel === 'auge'; }
    this.som.ambiente(nivel, x, z, dt, areaEm(corpo)?.id === SALAO.id);
    if (this.andar === 2 && areaEm(corpo)?.tipo !== 'quarto') this.som.maquinas(x, z, dt);
    if (this.personagem.passadas !== this.passadas) {
      this.passadas = this.personagem.passadas;
      this.som.passo(x, z, barulho(corpo), PISO_DURO.has(areaEm(corpo)?.id ?? ''));
    }
    this.cenario.atualizar(this.quartos, this.recipientes, this.saidas, dt);
    for (const f of this.figuras) if (f.andar === this.andar) f.figura.atualizar(corpo, this.tempo);
    const longe = this.ombro.atualizar(x, z, corpo.agachado, this.mirando && this.jogador.naMao === 'fogo', [...DA_CAMERA[this.andar], ...this.portas], dt);
    this.personagem.grupo.visible = longe > 0.62 && !this.escondido;
    this.impactos.atualizar(this.ombro.camera, dt);
    this.lente();
    this.luzes.atualizar({ x, z }, visiveis, nivel, this.atencao.aviso, this.tempo, dt);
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

  /** As áreas comuns que se veem daqui; um quarto, só com a porta aberta. */
  private areasVisiveis(): Set<string> {
    const aqui = areaEm(this.corpo);
    const s = new Set<string>(aqui ? [aqui.id] : []);
    const abertos = this.quartos.filter((q) => q.abertura > 0 && andarEm(q.quarto.porta) === this.andar).map((q) => q.quarto.id);
    if (aqui?.tipo === 'quarto' && !abertos.includes(aqui.id)) return s;
    // de dentro do quarto, vê-se o que se vê da porta dele
    const q = this.quartos.find((o) => o.quarto.id === aqui?.id)?.quarto;
    const daqui = q ? areaEm({ x: q.porta.x - q.lado * 0.6, z: q.porta.z }) : aqui;
    if (daqui) for (const id of avista(daqui)) s.add(id);
    if (aqui?.tipo !== 'quarto') abertos.forEach((q) => s.add(q));
    return s;
  }
}

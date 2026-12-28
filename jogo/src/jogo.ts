import * as T from 'three';
import type { Entrada } from './entrada';
import { Local } from './local';
import { ALA, alaPerto, alasFechadas, atualizarAlas, novasAlas, painelPerto, pedirAla, type Alas } from './regras/alas';
import { acalmar, atualizarAtencao, conferirRegras, estadoDoMapa, estrondo, nivelDaAtencao, novaAtencao, quebrarRegra, type NivelDaAtencao, type Regra } from './regras/atencao';
import { CAIXAS, PASSO_COM_A_CAIXA, espacosDoDinheiro, venderCaixa, type CaixaLevada } from './regras/caixas';
import type { Casa, Resumo } from './regras/casa';
import { NOME_DA_COLETA, coletar, novasColetas, type Coleta } from './regras/coleta';
import { DE_FOGO, restaDoDano, type EstiloDePerto } from './regras/armas';
import { CURATIVO, MUNICAO, ESQUIVA, golpeDe, alcanca, atirar, atualizarLuta, curar, danoDoGolpe, danoDoTiro, esquivar, gastarItem, golpear, novaLuta, quantos, recarregar, reserva, sofrer, tomarCalmante } from './regras/combate';
import { opcoes, tecla } from './opcoes';
import { explorar } from './regras/exploracao';
import { ERRO, UNICOS, bilhetePerto, encherFundo, novoFinal, type Final, type Unico } from './regras/fundo';
import { caixa, distanciaDaCaixa, distanciaLivre, encosta, type Caixa } from './regras/geometria';
import { HORA, atualizarHora, leitoPerto, novaHora, presente, type Hora, type Leito } from './regras/hora';
import { PORTAS_DAS_ALAS } from './regras/hospital';
import { ACHADAS, ITEM_ROUPA, esconderRoupas } from './regras/roupas';
import { atualizarInimigo, ferir, novoPlantao, novosInimigos, pesado, perderDeVista, trocarMorto, type EventoDoInimigo, type Inimigo, type Mundo, type Ruido, type TipoDeInimigo } from './regras/inimigo';
import { pegarCaixa } from './regras/oficio';
import { SONO } from './regras/plantao';
import { TELEFONE, TELEFONES, atender, atualizarTelefone, bonusDaMesa, novoTelefone, telefonePerto, type Aparelho, type Encomenda, type Telefone } from './regras/telefone';
import { SENHA, atualizarChamada, escreverSenha, largarSenha, novaChamada, pegarSenha, type Chamada } from './regras/senha';
import { ANDARES_DO, AREAS, CAIXAS_DOS_MOVEIS, CORDAS, ESCONDERIJOS, FORA_DO_COMECO, GUICHES, LAVANDERIA, MOVEIS, PISO_E_TETO, SALAO, SOLIDOS, VAOS_DOS_GUICHES, andarEm, areaEm, avista, balcaoDoGuiche, doAndar, ehFundo, escadaPerto, inicioDo, placaDe, porAndar, type Andar, type Escada, type Esconderijo, type Lugar } from './regras/mapa';
import { estiloDeFogo, estiloDePerto } from './regras/itens';
import type { EstadoDaExpedicao } from './regras/expedicao';
import { COFRE, chaveDo, consegueAbrir, dentroDe, encherTrancados, esconderChaves, temLugarParaODinheiro, tempoDeAbrir, trancarQuartos, trocarPorDinheiro } from './regras/tesouros';
import { guardar, valorTotal, type Jogador, type Pilha, type PilhaNaGrade } from './regras/mochila';
import { RAIO_DO_BARULHO, barulho, deslocar, mover, rapidez } from './regras/movimento';
import { arrumar, atualizarLuzes, atualizarQuartos, comLuz, novosQuartos, portaPerto, portasFechadas, usarPorta, type EstadoDoQuarto, type Evento } from './regras/quartos';
import { ALCANCE_DO_RECIPIENTE, CHANCES_DO_FUNDO, COMUNS_A_MAIS, ITENS, NOMES, NO_COMECO, deixarCalmantes, deixarMalas, espalharLoot, largar, novosRecipientes, recipientePerto, sorteio, vasculhar, type Recipiente, type Sorteio } from './regras/recipientes';
import { SAIDAS, TROCA, atualizarSaidas, funciona, novasSaidas, saidaDoAndar, saidaPerto } from './regras/saidas';
import { SANIDADE_PARA_SAIR, cobrar, dinheiroEm, guicheDe, novoComprador, vender } from './regras/venda';
import type { Jeito, Tema } from './musica';
import type { Som } from './som';
import { caixaDaColecao } from './visual/caixa';
import { Figura } from './visual/figura';
import { Cenario, pisoDe } from './visual/cenario';
import { Impactos } from './visual/impacto';
import { Luzes } from './visual/luzes';
import { CorpoDoInimigo } from './visual/inimigos';
import { Personagem } from './visual/personagem';

const PASSO = 1 / 60;
/** Móveis baixos não empurram a câmera. */
const BAIXOS = new Set(CAIXAS_DOS_MOVEIS.filter((m) => m.y1 <= 1.5));
const daCamera = (a: Andar): Caixa[] => [...SOLIDOS[a].filter((c) => !BAIXOS.has(c)), ...doAndar(VAOS_DOS_GUICHES, a), ...doAndar(PISO_E_TETO, a)];
const DA_CAMERA = porAndar(daCamera);
/** Segurar E por mais que isto, no guarda-roupa, é se esconder; um toque vasculha. */
const SEGURAR = 0.35;
/** A porta de saída demora: quem está sendo perseguido precisa de folga. */
const SAIR = 1.6;
const USAR_ESCADA = 0.8;
/** As máquinas ligadas abafam o que o jogador faz na Lavanderia, e também os passos de quem chega. */
const ABAFA = 0.5;
interface Alvo { porta?: EstadoDoQuarto; recipiente?: Recipiente; coleta?: Coleta; esconderijo?: Esconderijo; saida?: number; escada?: Escada; bilhete?: true; telefone?: Aparelho; caixa?: true;
  /** Só no hospital. `ala`: a porta trancada em frente. */
  ala?: { ala: number; dentro: boolean }; painel?: true; dispensador?: true; leito?: Leito }
/** Onde se vasculha com um toque e se entra segurando. */
const ENTRAR = 0.45;
const CABE_GENTE = new Set(['guardaRoupa', 'armarinho']);
const CHEGOU: Record<TipoDeInimigo, string> = {
  mensageiro: 'Outro Mensageiro chegou', camareira: 'Outra Camareira chegou', hospede: 'Outro Hóspede chegou',
  maqueiro: 'Outro Maqueiro chegou', cirurgiao: 'Outro Cirurgião chegou', interno: 'Outro interno chegou, e dorme de pé',
};
/** Abrem de outro jeito que não a broca. */
const SO_NO_FUNDO = new Set(['cofreFinal', 'gavetaFinal']);
const DISPENSADOR = MOVEIS.find((m) => m.tipo === 'dispensador')!;
/** Segurar a barra de pânico. */
const BARRA = 1;
const doLugar = (casa: Casa, retomar?: EstadoDaExpedicao): Lugar => (retomar ? retomar.lugar ?? 'hotel' : casa.destino ?? 'hotel');
/** Quanto o jogo para no instante de um golpe: é o que dá peso à pancada. */
const PARADA = 0.07;

export class Jogo extends Local {
  readonly nome = 'hotel';
  readonly lugar: Lugar;
  /** As três coisas que só o hospital tem: a senha, as alas e, para quem já chegou ao fundo, a hora de dormir. */
  readonly chamada: Chamada | undefined;
  readonly alas: Alas | undefined;
  readonly hora: Hora | undefined;
  /** Só no hotel, para quem já chegou ao fundo (D-79). */
  readonly telefone: Telefone | undefined;
  /** A caixa da coleção que veio de casa. */
  caixa: CaixaLevada | undefined;
  /** Já passou do primeiro andar ou vendeu algo: esta ida conta para a mesa de abertura. */
  private avancou = false;
  private levada: T.Group | undefined;
  /** O leito em que o jogador está deitado. */
  deitado: Leito | undefined;
  /** Atacou ou atirou desde o último passo: quem chama a senha vê isso como movimento. */
  private agiu = false;
  readonly quartos;
  readonly recipientes: Recipiente[];
  readonly coletas: Coleta[];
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
  private sorte: Sorteio;
  private sorteDoTelefone: Sorteio;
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
  /** Entrando no armário: de onde veio, e quanto falta. Quem vê de fora já não o acha; é só o que aparece na tela. */
  private entrando: { x: number; z: number; falta: number } | undefined;
  private cenario: Cenario;
  private personagem = new Personagem();
  private luzes: Luzes;
  private anterior: { x: number; z: number };
  private sobra = 0;
  private passadas = 0;

  constructor(entrada: Entrada, som: Som, casa: Casa, readonly semente: number, retomar?: EstadoDaExpedicao) {
    super(entrada, som, casa, inicioDo(doLugar(casa, retomar)));
    const lugar = (this.lugar = doLugar(casa, retomar)), hospital = lugar === 'hospital';
    this.anterior = { x: this.corpo.x, z: this.corpo.z };
    this.cenario = new Cenario(lugar);
    this.luzes = new Luzes(this.cena, this.cenario.lampadas);
    this.chamada = retomar?.chamada ?? (hospital ? novaChamada(sorteio(semente + 5)) : undefined);
    this.alas = retomar?.alas ?? (hospital ? novasAlas(sorteio(semente + 6)) : undefined);
    this.hora = retomar?.hora ?? (hospital && casa.topo && !retomar ? novaHora(sorteio(semente + 7)) : undefined);
    this.sorte = sorteio(semente);
    this.sorteDoTelefone = sorteio(semente + 10);
    const voltouAoFundo = !hospital && !!casa.fundo;
    this.telefone = retomar ? retomar.telefone : voltouAoFundo ? novoTelefone(this.sorteDoTelefone) : undefined;
    this.avancou = !!retomar?.avancou;
    const qual = retomar ? undefined : pegarCaixa(casa);
    this.caixa = retomar ? retomar.caixa : qual && { qual, x: this.corpo.x, z: this.corpo.z, nosBracos: true };
    this.quartos = retomar?.quartos ?? novosQuartos(lugar);
    this.atencao = retomar?.atencao ?? novaAtencao();
    this.luta = retomar?.luta ?? novaLuta();
    this.inimigos = retomar?.inimigos ?? (hospital ? novoPlantao(sorteio(semente + 1)) : novosInimigos(sorteio(semente + 1), casa.contas.expedicoes > 1, voltouAoFundo));
    this.corpos = this.inimigos.map((inimigo) => ({ inimigo, corpo: new CorpoDoInimigo(inimigo.tipo), passadas: 0 }));
    // quem já trouxe a maquete não precisa de um começo menor
    this.escadaLivre = hospital || casa.contas.expedicoes > 1;
    this.tempo = retomar?.tempo ?? 0;
    this.recipientes = retomar?.recipientes ?? novosRecipientes(lugar);
    this.coletas = retomar?.coletas ?? novasColetas(sorteio(semente + 8), lugar);
    this.final = retomar?.final ?? novoFinal(sorteio(semente + 3));
    if (retomar) {
      Object.assign(this.corpo, retomar.corpo);
      this.anterior = { x: this.corpo.x, z: this.corpo.z };
      this.ombro.giro = retomar.giro;
      for (const v of retomar.vistas) this.vistas.add(v);
    } else {
      const tesouro = sorteio(semente + 2);
      const comeco = !this.escadaLivre;
      trancarQuartos(this.quartos, comeco);
      const trancados = this.quartos.flatMap((q) => (q.tranca ? [q.quarto.numero] : []));
      const livres = this.recipientes.filter((r) => !trancados.includes(r.quarto!) && !(comeco && FORA_DO_COMECO.has(r.area)));
      deixarCalmantes(livres, this.sorte, lugar);
      esconderChaves(livres, tesouro, this.escadaLivre ? ANDARES_DO[lugar] : [1]);
      for (const a of ANDARES_DO[lugar]) {
        if (comeco && a === 1) espalharLoot(livres, this.sorte, a, NO_COMECO.itens, NO_COMECO.comuns);
        else espalharLoot(livres, this.sorte, a, ITENS[a], COMUNS_A_MAIS[a], voltouAoFundo && a === 3 ? CHANCES_DO_FUNDO : undefined);
      }
      encherTrancados(this.recipientes, this.quartos, tesouro);
      encherFundo(this.recipientes, tesouro, !!(hospital ? casa.prontuario : casa.maquete), lugar);
      if (!hospital && this.escadaLivre) esconderRoupas(this.recipientes, sorteio(semente + 9), casa.traje?.tem ?? []);
      for (const a of ANDARES_DO[lugar]) this.recipientes.push(novoComprador(this.recipientes.length, this.sorte, a, comeco));
    }
    this.saidas = retomar?.saidas ?? novasSaidas(!hospital && casa.contas.expedicoes <= 1, this.sorte, lugar);
    this.figuras = this.compradores.map((c) => {
      const g = GUICHES[guicheDe(c)]!;
      c.caixa = balcaoDoGuiche(g);
      return { figura: new Figura(g.x + Math.sin(g.giro) * 0.58, g.z + Math.cos(g.giro) * 0.58, g.giro, casa.fundo ? casa.traje?.rosto ?? 1 : undefined), andar: andarEm(g) };
    });
    this.cenario.abrirGuiches(this.compradores.map(guicheDe));
    this.cenario.porColetas(this.coletas);
    this.cenario.porTesouros(this.recipientes, this.quartos);
    this.cenario.liberarEscada(this.escadaLivre);
    if (!hospital) this.cenario.porBilhete(this.final.lido ? undefined : this.final.bilhete);
    this.cenario.porSapatos(this.inimigos.flatMap((i) => i.casa ?? []));
    this.cena.add(...this.figuras.map((f) => f.figura.grupo), ...this.corpos.map((c) => c.corpo.grupo));
    this.cena.add(this.cenario.grupo, this.personagem.grupo, this.impactos.grupo);
    if (this.caixa) this.porCaixa();
    this.mudarDeAndar();
    entrada.aoMoverMouse = (dx, dy) => { if (!this.painelAberto && !this.escolha && this.digitando === undefined && this.vivo) this.ombro.olhar(dx, dy); };
    entrada.aoClicar = (botao, apertou, quando) => {
      if (this.digitando !== undefined || this.escolha) return;
      if (botao === 0) this.gatilho = apertou && !this.painelAberto;
      if (this.painelAberto) { this.painel.botao(botao, apertou, quando); return; }
      if (botao === 2) this.mirando = apertou;
      if (botao === 0 && apertou) this.atacar();
    };
  }

  /** O mesmo jogador até o fim, mesmo depois de a garagem já ter preparado outro kit. */
  private meu = this.casa.jogador;
  override get jogador(): Jogador { return this.meu; }
  get andar(): Andar { return andarEm(this.corpo); }
  get hospital(): boolean { return this.lugar === 'hospital'; }
  /** Fora do alcance dos olhos: em um armário ou em um leito. */
  get guardado(): boolean { return !!this.escondido || !!this.deitado; }
  /** Já está dentro, e só vê pela fresta. */
  get naFresta(): boolean { return this.guardado && !this.entrando; }
  /** O Mensageiro da entrada, ou o Maqueiro. */
  get inimigo(): Inimigo { return this.inimigos[0]!; }
  private get daqui(): Inimigo[] { return this.inimigos.filter((i) => andarEm(i) === this.andar); }
  private get compradores(): Recipiente[] { return this.recipientes.filter((r) => r.tipo === 'comprador'); }
  /** O do andar em que o jogador está. */
  get comprador(): Recipiente { return this.compradores.find((r) => andarEm({ z: r.caixa.z0 }) === this.andar)!; }
  get lugarDaFigura(): { x: number; z: number; area: string } { const { caixa: c, area } = this.comprador; return { x: (c.x0 + c.x1) / 2, z: (c.z0 + c.z1) / 2, area }; }
  estado(): EstadoDaExpedicao {
    const { corpo, quartos, recipientes, coletas, atencao, luta, inimigos, saidas, tempo, final, lugar, chamada, alas, hora, telefone, caixa: levada, avancou } = this;
    return { lugar, ...(chamada && { chamada }), ...(alas && { alas }), ...(hora && { hora }), ...(telefone && { telefone }), ...(levada && { caixa: levada }), ...(avancou && { avancou }), corpo, quartos, recipientes, coletas, vistas: [...this.vistas], atencao, luta, inimigos, saidas, final, giro: this.ombro.giro, tempo };
  }
  /** Os móveis e o balcão da figura. */
  private get fixos(): Caixa[] { return [...SOLIDOS[this.andar], ...(this.escadaLivre || this.andar !== 1 ? [] : CORDAS), this.comprador.caixa, ...this.recipientes.filter((r) => r.tipo === 'cofre' && andarEm({ z: r.caixa.z0 }) === this.andar).map((r) => r.caixa)]; }
  private get portas(): Caixa[] { return [...portasFechadas(this.quartos.filter((q) => andarEm(q.quarto.porta) === this.andar)), ...(this.alas && this.andar === 5 ? alasFechadas(this.alas) : [])]; }

  private alvo(): Alvo {
    const { corpo: c } = this;
    const { carregando } = this;
    if (!carregando && !this.final.lido && bilhetePerto(this.final, c, this.ombro.giro)) return { bilhete: true };
    const telefone = this.telefone && telefonePerto(this.telefone, c, this.ombro.giro);
    if (telefone) return { telefone };
    if (this.caixaPerto()) return { caixa: true };
    // com a caixa nos braços, só a figura, as portas, as escadas e as saídas (D-48, D-104)
    const recipiente = recipientePerto(carregando ? this.compradores : this.recipientes, c, this.ombro.giro);
    let esconderijo = recipientePerto(ESCONDERIJOS, c, this.ombro.giro);
    const porta = portaPerto(this.quartos, c);
    if (this.hora?.tocando && !porta) { const leito = leitoPerto(c, this.ombro.giro); if (leito) return { leito }; }
    const coleta = recipientePerto(carregando ? [] : this.coletas.filter((o) => o.n > 0), c, this.ombro.giro);
    if (coleta) {
      const longe = distanciaDaCaixa(c, coleta.caixa);
      if ([recipiente, esconderijo].every((o) => !o || distanciaDaCaixa(c, o.caixa) >= longe) && (!porta || Math.hypot(porta.quarto.porta.x - c.x, porta.quarto.porta.z - c.z) >= longe)) return { coleta };
    }
    const saida = !recipiente && !esconderijo && !porta ? saidaPerto(c, this.ombro.giro) : undefined;
    if (saida !== undefined) return { saida };
    const escada = !recipiente && !esconderijo && !porta && this.escadaLivre ? escadaPerto(c, this.ombro.giro) : undefined;
    if (escada) return { escada };
    if (this.alas && this.andar === 5 && !recipiente && !esconderijo && !porta) {
      const ala = alaPerto(this.alas, c, this.ombro.giro);
      if (ala) return { ala };
      if (painelPerto(c, this.ombro.giro)) return { painel: true };
    }
    if (this.hospital && !recipiente && !esconderijo && Math.hypot(DISPENSADOR.x - c.x, DISPENSADOR.z - c.z) < 1.6 && Math.sin(this.ombro.giro) * (c.x - DISPENSADOR.x) + Math.cos(this.ombro.giro) * (c.z - DISPENSADOR.z) > 0.4) return { dispensador: true };
    // o guarda-roupa é os dois ao mesmo tempo; no resto, vale o que estiver mais perto
    if (recipiente && esconderijo && CABE_GENTE.has(recipiente.tipo) !== (esconderijo.tipo === 'guardaRoupa')) {
      if (distanciaDaCaixa(c, recipiente.caixa) <= distanciaDaCaixa(c, esconderijo.caixa)) esconderijo = undefined;
      else return { esconderijo };
    }
    if (!CABE_GENTE.has(recipiente?.tipo ?? '') && esconderijo?.tipo === 'guardaRoupa') esconderijo = undefined;
    const movel = recipiente ?? esconderijo;
    if (porta && (!movel || distanciaDaCaixa(c, movel.caixa) >= Math.hypot(porta.quarto.porta.x - c.x, porta.quarto.porta.z - c.z))) return { porta };
    return { ...(recipiente && { recipiente }), ...(esconderijo && { esconderijo }) };
  }

  /** Texto da ação disponível, ou vazio. */
  get acao(): string {
    if (this.painelAberto || this.escolha || this.digitando !== undefined || !this.vivo) return '';
    if (this.deitado) return this.hora?.tocando ? 'Levantar-se · Fique deitado' : 'Levantar-se';
    if (this.escondido) return 'Sair do esconderijo';
    const a = this.alvo();
    if (a.bilhete) return 'Ler o bilhete';
    if (a.telefone) return 'Atender o telefone';
    if (a.caixa) return `Pegar a caixa: ${CAIXAS[this.caixa!.qual].nome}`;
    if (a.leito) return 'Deitar-se';
    if (a.coleta) return `Pegar: ${a.coleta.item.tipo} ×${a.coleta.n}`;
    if (a.painel) return 'Usar o painel das alas';
    if (a.ala) return a.ala.dentro ? 'Segure: barra de pânico · Faz barulho' : `${PORTAS_DAS_ALAS[a.ala.ala]!.nome}: trancada. Abre no painel do Posto`;
    if (a.dispensador) return this.chamada?.minha === undefined ? 'Pegar uma senha' : `Sua senha é a ${escreverSenha(this.chamada.minha)}`;
    if (a.porta?.tranca) { const { quarto: { numero: n } } = a.porta, placa = placaDe(n); return this.temChave(n) ? `Destrancar o ${placa}` : `O ${placa} está trancado: precisa da chave ${placa}`; }
    if (a.porta) return `${a.porta.aberta ? 'Fechar' : 'Abrir'} o ${placaDe(a.porta.quarto.numero)}`;
    if (a.escada) return `Segure: ${a.escada.nome[0]!.toLowerCase()}${a.escada.nome.slice(1)}`;
    if (a.saida !== undefined) {
      if (!funciona(this.saidas, a.saida)) return '';
      return this.atencao.sanidade > SANIDADE_PARA_SAIR ? `Segure: sair do ${this.lugar}` : `Segure: sair · O ${this.lugar} vai cobrar parte do loot`;
    }
    if (!a.recipiente) return a.esconderijo ? 'Esconder-se no armário' : '';
    const { tipo } = a.recipiente;
    if (tipo === 'comprador') return this.carregando ? `Entregar a caixa por $ ${CAIXAS[this.caixa!.qual].valor.toLocaleString('pt-BR')}` : 'Vender';
    if (tipo === 'cofreFinal' && a.recipiente.lacrado) return 'Digitar o código do cofre';
    if (tipo === 'gavetaFinal' && a.recipiente.lacrado) return this.chamada?.fase === 'vez' ? 'Abrir a Gaveta 000' : 'Gaveta 000: só abre para quem tem senha, na sua vez';
    if (tipo === 'leitoril') return a.recipiente.grade.pilhas.length ? 'Ver o prontuário' : 'Ver o leitoril';
    if (tipo === 'pedestal') return a.recipiente.grade.pilhas.length ? 'Ver a maquete' : 'Ver o pedestal';
    if (a.recipiente.lacrado) return quantos(this.jogador, 'broca') ? 'Segure: furar o cofre' : 'Cofre: precisa de uma broca, da loja da garagem';
    if (CABE_GENTE.has(tipo)) return `${a.recipiente.conferido ? 'Olhar de novo' : 'Vasculhar'} · ${opcoes.alternar ? 'Agachado' : 'Segure'}: esconder-se`;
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
    if (this.teclasDaEscolha()) { this.mirando = this.gatilho = false; return; }
    this.teclaUsar(dt);
    if (!this.guardado) this.teclaMochila();
    if (e.tocou('mapa')) {
      if (estadoDoMapa(this.atencao.sanidade) === 'sumiu') this.avisar('O mapa não mostra mais nada');
      else this.mapaGrande = !this.mapaGrande;
    }
    if (e.tocou('ombro')) this.ombro.lado = this.ombro.lado === 1 ? -1 : 1;
    if (this.painelAberto) this.mirando = this.gatilho = false;
    if (e.tocou('arma1')) j.naMao = 'corpo';
    if (e.tocou('arma2')) { if (j.equipado.fogo) j.naMao = 'fogo'; else this.avisar('Você não tem arma de fogo'); }
    if (this.guardado) return;
    if (this.carregando) {
      this.mirando = this.gatilho = false;
      const quis = (['curativo', 'calmante', 'recarregar', 'esquiva'] as const).filter((t) => e.tocou(t));
      if (quis.length) this.avisar('Largue a caixa antes');
      return;
    }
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
      if (esquivar(l, this.corpo, c.frente, c.lado, this.ombro.giro)) { this.agiu = true; this.som.esquiva(this.corpo.x, this.corpo.z); }
    }
  }

  /** No guarda-roupa, um toque em E vasculha, e segurar esconde (D-145). No resto, age na hora. */
  private teclaUsar(dt: number): void {
    const { entrada: e } = this;
    if (e.tocou('usar')) {
      if (this.deitado) { this.levantar(); return; }
      if (this.escondido) { this.escondido = undefined; this.som.porta(this.corpo.x, this.corpo.z, true); return; }
      const a: Alvo = this.painelAberto ? {} : this.alvo();
      if (a.saida === undefined && !a.escada && !a.ala?.dentro && !CABE_GENTE.has(a.recipiente?.tipo ?? '') && (!a.recipiente?.lacrado || SO_NO_FUNDO.has(a.recipiente.tipo))) { if (a.esconderijo) this.esconder(a.esconderijo); else this.usar(); return; }
      this.segurando = 0.001;
    }
    if (!this.segurando) { this.furando = false; return; }
    const { recipiente: r, esconderijo, saida, escada, ala } = this.alvo();
    if (ala) {
      if (!ala.dentro || !e.segura('usar') || this.luta.ferido > 0.9) { this.segurando = 0; return; }
      this.segurando += dt / BARRA;
      if (this.segurando < 1) return;
      this.segurando = 0;
      this.alas!.passa[ala.ala] = ALA.barra;
      this.fazerRuido(ALA.ruidoDaBarra, true);
      estrondo(this.atencao, ALA.estrondo);
      return;
    }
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
      if (this.segurando >= 1) { this.segurando = 0; this.deixarOLugar(); }
      return;
    }
    if (r?.lacrado && !SO_NO_FUNDO.has(r.tipo)) { this.furar(r, dt); return; }
    if (!CABE_GENTE.has(r?.tipo ?? '') || !esconderijo || this.painelAberto) { this.segurando = 0; return; }
    if (opcoes.alternar ? !this.corpo.agachado : !e.segura('usar')) { this.segurando = 0; this.usar(); return; }
    this.segurando += opcoes.alternar ? 1 : dt / SEGURAR;
    if (this.segurando < 1) return;
    this.segurando = 0;
    this.esconder(esconderijo);
  }
  /** A broca faz barulho o tempo todo, e quebra ao abrir o cofre (D-83). */
  private furando = false;
  private furar(r: Recipiente, dt: number): void {
    const { corpo: c, jogador: j } = this;
    if (!quantos(j, 'broca')) this.avisar('O cofre só abre com uma broca, que se compra na loja');
    if (!quantos(j, 'broca') || !this.entrada.segura('usar') || this.luta.ferido > 0.9) { this.segurando = 0; return; }
    const antes = this.segurando;
    this.segurando += dt / COFRE.tempo;
    this.furando = true;
    if (Math.floor(antes * 24) !== Math.floor(this.segurando * 24)) { this.som.broca(c.x, c.z); this.fazerRuido(COFRE.ruido); }
    if (this.segurando < 1) return;
    this.segurando = 0;
    gastarItem(j, 'broca');
    estrondo(this.atencao, COFRE.estrondo);
    delete r.lacrado;
    this.som.cofre(c.x, c.z);
    this.usar();
  }
  /** O teclado do cofre final (D-77). O tempo continua a correr. */
  private teclasDoCofre(): void {
    const { entrada: e } = this;
    this.mirando = this.gatilho = false;
    if (e.tocou('mochila') || e.tocou('usar')) { this.digitando = undefined; e.digitos(); return; }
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
      this.fazerRuido(ERRO.ruido, true);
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
    this.personagem.gesto();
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
    if (vao) this.som.escada(chega.x, chega.z); else this.som.elevador(chega.x, chega.z);
    this.mudarDeAndar();
    this.anunciou = false;
    const marca = this.hospital ? 'topo' : 'fundo';
    if (this.andar !== ANDARES_DO[this.lugar][0]) this.avancou = true;
    if (this.andar === 2 && !this.casa.meio && !this.casa.fundo) { this.casa.meio = true; this.aviso = { texto: 'Você chegou ao meio do hotel · Mesa de coleção liberada na loja', ate: performance.now() + 4000 }; }
    if (!ehFundo(this.andar) || this.casa[marca]) return;
    this.casa[marca] = true;
    this.aviso = { texto: this.hospital ? 'Você chegou ao último andar do hospital' : 'Você chegou ao fundo do hotel', ate: performance.now() + 4000 };
  }
  private mudarDeAndar(): void {
    this.breu = 1;
    this.cenario.mostrarAndar(this.andar);
    this.luzes.andar(this.andar);
    for (const f of this.figuras) f.figura.grupo.visible = f.andar === this.andar;
    for (const c of this.corpos) c.corpo.grupo.visible = andarEm(c.inimigo) === this.andar;
  }
  private deixarOLugar(): void {
    const { jogador: j } = this;
    this.fechar();
    const cobrado = this.atencao.sanidade > SANIDADE_PARA_SAIR ? [] : cobrar(j.mochila, this.sorte);
    this.som.saiu(this.corpo.x, this.corpo.z);
    this.som.trecho('saiu');
    this.fim = this.resumo('saiu', cobrado);
  }
  private resumo(como: Resumo['como'], cobrado: Pilha[]): Resumo {
    const { mochila: m } = this.jogador;
    const dinheiro = dinheiroEm(m);
    const itens = m.pilhas.reduce((n, p) => n + (p.item.valor && !p.item.uso ? (p.item.tema === 'Genérico' ? 1 : p.n) : 0), 0);
    const unico = (Object.keys(UNICOS) as Unico[]).find((u) => m.pilhas.some((p) => p.item === UNICOS[u]));
    const roupa = ACHADAS.find((a) => m.pilhas.some((p) => p.item === ITEM_ROUPA[a]));
    return { como, lugar: this.lugar, ...(unico && { unico }), ...(roupa && { roupa }), dinheiro, itens, valor: valorTotal(m) - dinheiro, cobrado, segundos: this.tempo, avancou: this.avancou, ...(this.caixa && { caixa: { qual: this.caixa.qual, voltou: como === 'saiu' && this.carregando } }) };
  }
  private esconder(e: Esconderijo): void {
    this.largarCaixa();
    this.escondido = e;
    this.entrando = { x: this.corpo.x, z: this.corpo.z, falta: ENTRAR };
    Object.assign(this.corpo, { ...e.ponto, vx: 0, vz: 0 });
    this.mirando = false;
    this.som.porta(this.corpo.x, this.corpo.z, false);
  }

  private atacar(): void {
    const { jogador: j, luta: l, corpo: c } = this;
    if (!this.vivo || this.guardado) return;
    if (this.carregando) { this.largarCaixa(); return; }
    this.agiu = true;
    if (j.naMao === 'corpo') { const estilo = estiloDePerto(j.equipado.corpo); if (golpear(l, c, estilo)) this.som.golpeNoAr(c.x, c.z, estilo); return; }
    if (!atirar(l, j)) {
      if (l.tiro === 0 && l.recarga === 0 && j.tiros === 0) { this.som.semMunicao(c.x, c.z); this.avisar(reserva(j) ? `${tecla('recarregar')}: recarregar` : 'Sem munição'); }
      return;
    }
    // sai do centro da tela: o primeiro obstáculo na linha da câmera é o que leva o tiro
    const { camera } = this.ombro;
    const d = camera.getWorldDirection(new T.Vector3());
    const parede = distanciaLivre(camera.position, d, 40, [...DA_CAMERA[this.andar], ...SOLIDOS[this.andar], ...this.portas]);
    const naMira = this.daqui.filter((i) => i.situacao !== 'morto').map((i) => ({ i, longe: distanciaLivre(camera.position, d, 40, [caixa(i.x, i.z, 0.55, 0.55, pesado(i) ? 2.5 : 2.1)]) })).sort((a, b) => a.longe - b.longe)[0];
    const estilo = estiloDeFogo(j.equipado.fogo), arma = DE_FOGO[estilo];
    this.som.tiro(c.x, c.z, estilo);
    this.fazerRuido(arma.ruido, true);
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

  private fazerRuido(raio: number, susto = false): void {
    const { x, z } = this.corpo;
    this.ruidos.push({ x, z, raio: areaEm(this.corpo)?.id === LAVANDERIA.id ? raio * ABAFA : raio, ...(susto && { susto }) });
  }
  private acertar(i: Inimigo, dano: number, forca?: number, derruba?: number, estilo?: EstiloDePerto): void {
    const { corpo: c } = this;
    this.som.pancada(i.x, i.z, estilo);
    const d = Math.hypot(c.x - i.x, c.z - i.z) || 1;
    this.impactos.novo(i.x + ((c.x - i.x) / d) * 0.25, 1.35, i.z + ((c.z - i.z) / d) * 0.25, 0xffe066);
    this.ombro.tranco(0.3);
    this.parado = PARADA;
    // a Camareira e o Cirurgião quase não recuam
    const peso = pesado(i) && !derruba ? 0.25 : 1, dormia = i.dorme;
    const morreu = ferir(i, dano, c, (forca ?? 2.5) * peso, derruba);
    if (morreu) this.som.cai(i.x, i.z, i.tipo); else this.som.sofre(i.x, i.z, i.tipo);
    if (dormia) this.acordou(i);
    if (!morreu || (i.tipo !== 'mensageiro' && i.tipo !== 'maqueiro') || i.semMala) return;
    // a mala que ele levava na mão esquerda, ou a carga da maca, cai ao lado dele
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
    if (!this.vivo || this.guardado || this.escolha || this.digitando !== undefined) Object.assign(cmd, { frente: 0, lado: 0 });
    if (l.curativo > 0 || l.calmante > 0 || l.recarga > 0 || this.mirando || this.carregando) cmd.correr = false;
    mover(c, cmd, this.ombro.giro, PASSO, solidos, this.carregando ? PASSO_COM_A_CAIXA : 1);
    if (l.esquiva > 0) deslocar(c, l.dx * ESQUIVA.velocidade * PASSO, l.dz * ESQUIVA.velocidade * PASSO, solidos);

    const { impacto, curou, acalmou, recarregou } = atualizarLuta(l, j, PASSO);
    if (acalmou) acalmar(a);
    if (curou || acalmou || recarregou) this.versao++;
    if (impacto) {
      const g = golpeDe(l);
      estrondo(a, g.estrondo);
      this.fazerRuido(g.ruido, true);
      const giro = this.ombro.giro;
      const livre = distanciaLivre({ x: c.x, y: 1.1, z: c.z }, { x: -Math.sin(giro), y: 0, z: -Math.cos(giro) }, g.alcance, solidos);
      // não se acerta através da parede, e a arma longa bate nela se faltar espaço
      const naParede = g.precisaDe !== undefined && livre < g.precisaDe;
      if (naParede) { this.som.naParede(c.x, c.z); this.ombro.tranco(0.15); }
      const alvo = naParede ? undefined : this.daqui.filter((i) => i.situacao !== 'morto' && alcanca(c, giro, i, g.alcance, g.arco) && (Math.hypot(i.x - c.x, i.z - c.z) < 1.55 || this.semParede(c, i, solidos)))
        .sort((p, q) => Math.hypot(p.x - c.x, p.z - c.z) - Math.hypot(q.x - c.x, q.z - c.z))[0];
      if (alvo) this.acertar(alvo, danoDoGolpe(j), g.empurrao, g.derruba, l.estilo);
    }

    const novos = atualizarQuartos(this.quartos, c, PASSO);
    this.eventos.push(...novos);
    const fez = barulho(c);
    if (fez > 0) this.fazerRuido(c.agachado ? RAIO_DO_BARULHO.agachado : c.correndo ? RAIO_DO_BARULHO.correndo : RAIO_DO_BARULHO.andando);
    if (this.vivo) {
      atualizarAtencao(a, j.mochila, fez, PASSO, this.andar);
      if (this.hospital) this.regrasDoHospital(); else {
      const jaPunidas = this.quartos.filter((q) => q.punida);
      for (const regra of conferirRegras(this.quartos, novos, c, PASSO)) {
        quebrarRegra(a, regra);
        this.som.regraQuebrada();
        this.contarRegra(regra, regra === 'porta' ? this.quartos.find((q) => q.punida && !jaPunidas.includes(q)) : this.quartos.find((q) => q.dentro));
      }
      this.andarTelefone();
      }
    }
    if (!this.vivo) this.fim ??= this.resumo('morreu', []);
    // na entrada o hotel arruma sozinho; no Corredor 200, quem arruma é a Camareira (D-205)
    for (const q of this.quartos) if (q.revirado && comLuz(q) && andarEm(q.quarto.porta) === 1) { arrumar(q); this.fecharMoveis(q); }
    // enquanto a senha é chamada, todos param, menos o Cirurgião (D-61)
    const parados = this.chamada?.fase === 'parado';
    for (const i of this.daqui) if (parados && i.tipo !== 'cirurgiao') i.rapidez = 0; else this.vezDele(i);
    for (const i of this.inimigos) if (trocarMorto(i, this.mundo, PASSO) && this.andar === andarEm(i)) {
      this.som.chegouOutro(i.x, i.z);
      this.avisar(CHEGOU[i.tipo]);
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
      if (pilha.item.uso === 'chave') this.som.chave();
      this.revelado = { pilha, quando: performance.now() };
      this.som.revelar(pilha.item.nivel);
    }
  }

  /** Abrir leva tempo, com a mochila aberta e o hotel andando. Fechar a mochila ou levar um golpe interrompe. */
  override abrir = (pilha: PilhaNaGrade): void => {
    const { nivel } = this.jogador.equipado.ferramenta!.peca!;
    if (this.abrindo) { this.abrindo = undefined; return; }
    if (!consegueAbrir(nivel, pilha.item)) { this.avisar(`Precisa de uma ferramenta de nível ${pilha.item.nivel}`); return; }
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

  private ouviuMurmurio = false;
  /** Acordar um interno quebra a segunda regra do hospital (D-64), e o grito dele deixa leve o sono dos outros. */
  private acordou(i: Inimigo): void {
    this.som.grito(i.x, i.z);
    this.ruidos.push({ x: i.x, z: i.z, raio: SONO.grito });
    for (const o of this.daqui) if (o !== i && o.dorme && Math.hypot(o.x - i.x, o.z - i.z) < SONO.grito * 0.7) o.sono = Math.min(0.95, (o.sono ?? 0) + SONO.vizinho);
    this.quebrou('acordar', 'Não acorde quem dorme de pé. Perto deles, ande agachado e não lute');
  }
  private quebrou(regra: Regra, texto: string): void {
    quebrarRegra(this.atencao, regra);
    this.som.regraQuebrada();
    this.regra = { ate: performance.now() + 5000, titulo: 'Você quebrou uma regra do hospital', texto };
  }
  /** A senha, as portas das alas, as luzes dos quartos e a hora de dormir. */
  private regrasDoHospital(): void {
    const { corpo: c, chamada: s, alas, hora } = this;
    const mexeu = this.agiu || this.luta.golpe > 0 || this.luta.esquiva > 0 || (!this.guardado && this.luta.ferido <= 0 && rapidez(c) > 0.25);
    this.agiu = false;
    atualizarLuzes(this.quartos, PASSO);
    if (alas) {
      const fechadas = alasFechadas(alas).length;
      const abriu = atualizarAlas(alas, [c, ...this.inimigos.filter((i) => andarEm(i) === 5)], PASSO);
      if (abriu !== undefined && this.andar === 5) this.avisar(`${PORTAS_DAS_ALAS[abriu]!.nome} aberta. As outras se trancaram`);
      if (this.andar === 5 && alasFechadas(alas).length !== fechadas) { const p = PORTAS_DAS_ALAS.map((o) => ({ o, d: Math.hypot(o.x - c.x, o.z - c.z) })).sort((a, b) => a.d - b.d)[0]!.o; this.som.trava(p.x, p.z, alasFechadas(alas).length < fechadas); }
    }
    // o sino cala o alto-falante
    if (s && !(hora?.tocando && s.fase === 'espera')) {
      const minha = s.minha;
      switch (atualizarChamada(s, mexeu, this.sorte, PASSO)) {
        case 'avisa': this.som.chamada(); break;
        case 'chama': this.som.numero(s.numero); break;
        case 'quebrou': this.quebrou('senha', `Quando chamarem uma senha, não se mexa até o fim. Chamaram a ${escreverSenha(s.numero)}`); break;
        case 'acabou': this.som.acabou(); break;
        case 'sua vez': this.som.numero(s.numero); this.regra = { ate: performance.now() + 6000, titulo: `Senha ${escreverSenha(s.numero)}: é a sua vez`, texto: `Abra a Gaveta 000 em ${SENHA.vez} segundos`, espera: true }; break;
        case 'perdeu a vez': this.som.codigoErrado(c.x, c.z); this.avisar(`A senha ${escreverSenha(minha!)} passou. Pegue outra`); break;
      }
    }
    if (!hora) return;
    switch (atualizarHora(hora, !!this.deitado, this.sorte, PASSO)) {
      case 'toca': this.som.recolher(); this.regra = { ate: performance.now() + 7000, titulo: 'Hora de dormir', texto: `Deite-se em um leito ou em uma maca em ${HORA.prazo} segundos`, espera: true }; break;
      case 'dormiu': {
        const item = presente(this.sorte);
        largar(this.recipientes, this.deitado!.sai, { item, n: 1 });
        this.som.revelar(item.nivel);
        this.regra = { ate: performance.now() + 5000, titulo: 'Bons sonhos', texto: 'Alguém deixou um presente ao lado do leito', espera: true };
        break;
      }
      case 'quebrou': this.quebrou('hora', 'Quando o sino tocar, deite-se em um leito ou em uma maca'); break;
    }
  }
  private deitar(l: Leito): void {
    this.largarCaixa();
    this.deitado = l;
    Object.assign(this.corpo, { ...l.sai, vx: 0, vz: 0 });
    this.mirando = false;
    this.ombro.giro = l.giro;
    this.ombro.inclinacao = 0.1;
    this.som.item(l.x, l.z);
  }
  /** Vem na hora, sem abrir a mochila (D-192). */
  private pegarColeta(c: Coleta): void {
    this.personagem.gesto();
    const { x, z } = this.corpo, n = coletar(c, this.jogador.mochila);
    if (!n) { this.negar('A mochila está cheia'); return; }
    this.som.coleta(x, z, c.tipo);
    this.versao++;
    this.cenario.atualizarColetas(this.coletas);
    this.avisar(`${c.item.tipo} ×${n}${c.n ? ` · O resto ficou: ${NOME_DA_COLETA[c.tipo]}` : ''}`);
  }
  private levantar(): void { this.deitado = undefined; this.som.item(this.corpo.x, this.corpo.z); }
  private abrirPainelDasAlas(): void {
    const { alas: a } = this;
    if (!a) return;
    this.som.clique(this.corpo.x, this.corpo.z);
    this.escolha = {
      titulo: 'Painel das alas', texto: 'Só uma ala fica aberta por vez',
      opcoes: ['Refeitório, com a passarela e o elevador de macas', 'Sala de recreação, com a escada externa e o monta-carga', 'Escada para o último andar'].map((nota, i) => ({ nome: PORTAS_DAS_ALAS[i]!.nome, nota, pode: a.aberta !== i && !a.trocando, atual: a.aberta === i })),
    };
  }
  override escolher(i: number): void {
    if (!this.alas || !this.escolha?.opcoes[i]?.pode || !pedirAla(this.alas, i)) return;
    this.escolha = undefined;
    this.som.tecla(i + 1);
    this.fazerRuido(6, true);
    this.avisar(`Abrindo a ${PORTAS_DAS_ALAS[i]!.nome}`);
  }
  private pegarNumero(): void {
    const { chamada: s } = this;
    if (!s || s.minha !== undefined) return;
    if (!this.recipientes.some((r) => r.tipo === 'gavetaFinal' && r.lacrado)) { this.avisar('Não há mais ninguém para atender'); return; }
    const n = pegarSenha(s);
    this.personagem.gesto();
    this.som.item(this.corpo.x, this.corpo.z);
    this.regra = { ate: performance.now() + 7000, titulo: `Sua senha: ${escreverSenha(n)}`, texto: 'Espere a sua vez. Nas outras, fique parado; na sua, abra a Gaveta 000', espera: true };
  }
  private abrirGaveta(r: Recipiente): void {
    const { chamada: s, corpo: c } = this;
    if (!s || s.fase !== 'vez') { this.som.clique(c.x, c.z); this.avisar(s?.minha === undefined ? 'Pegue uma senha no aparelho da entrada' : `Ainda não chamaram a ${escreverSenha(s.minha)}`); return; }
    largarSenha(s, this.sorte);
    delete r.lacrado;
    this.som.destrancar(c.x, c.z);
    this.som.chave();
    this.abrirRecipiente(r);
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
      jogador: { x: c.x, z: c.z, agachado: c.agachado, vivo: this.vivo, escondido: this.guardado },
      quartos: this.quartos, ruidos: this.ruidos, nivel: this.nivel, sabe: this.atencao.sanidade === 0, sorte: this.sorte, inteiro: this.escadaLivre, ...(this.alas && { alas: this.alas }),
      ocupados: this.inimigos.flatMap((i) => (i.situacao === 'morto' ? [] : i.casa ?? [])),
    };
  }
  private vezDele(i: Inimigo): void {
    const { corpo: c, luta: l } = this;
    const eventos = atualizarInimigo(i, this.mundo, PASSO);
    // os dois corpos não se atravessam
    const d = Math.hypot(c.x - i.x, c.z - i.z);
    if (i.situacao !== 'morto' && d < 0.6 && d > 0.001 && !this.guardado) {
      const k = (0.6 - d) / d;
      deslocar(c, (c.x - i.x) * k, (c.z - i.z) * k, [...this.fixos, ...this.portas]);
    }
    const som: Partial<Record<EventoDoInimigo, () => void>> = {
      'estranhou': () => this.som.estranhou(i.x, i.z),
      'percebeu': () => this.som.percebeu(i.x, i.z, i.tipo),
      'prepara': () => this.som.prepara(i.x, i.z, i.tipo),
      'golpe': () => this.som.golpeDele(i.x, i.z, i.tipo),
      'bateu na porta': () => this.som.batida(i.x, i.z, !!this.batendoAqui),
      'abriu a porta': () => this.som.porta(i.x, i.z, true),
      'fechou a porta': () => this.som.porta(i.x, i.z, false),
      'arrumou': () => {
        const q = this.quartos.find((o) => o.quarto.id === areaEm(i)?.id);
        if (q) this.fecharMoveis(q);
        this.som.porta(i.x, i.z, false);
      },
      'murmurou': () => { this.som.murmura(i.x, i.z); if (!this.ouviuMurmurio) { this.ouviuMurmurio = true; this.avisar('Ele está quase acordando: afaste-se, ou ande agachado'); } },
      'acordou': () => this.acordou(i),
      'abriu a ala': () => this.som.trava(i.x, i.z, true),
      'apagou a luz': () => this.som.clique(i.x, i.z),
      'achou no armário': () => { this.escondido = this.deitado = undefined; this.som.porta(c.x, c.z, true); this.avisar('Ele achou você'); },
      'acertou': () => {
        if (sofrer(this.jogador, l, i.dano) === 0) return;
        if (this.vivo) this.som.dor(c.x, c.z); else { this.som.morte(c.x, c.z); this.som.trecho('morreu'); }
        const d = Math.hypot(c.x - i.x, c.z - i.z) || 1;
        // o mesmo corpo que anda leva o empurrão, e por isso para nas paredes
        c.vx = ((c.x - i.x) / d) * 6;
        c.vz = ((c.z - i.z) / d) * 6;
        this.impactos.novo(c.x - ((c.x - i.x) / d) * 0.25, 1.35, c.z - ((c.z - i.z) / d) * 0.25, 0xe8352e);
        this.ombro.tranco(1);
        this.parado = PARADA;
        if (this.painelAberto || this.escolha || this.digitando !== undefined) this.fechar();
      },
    };
    for (const e of eventos) som[e]?.();
  }

  // ---- o telefone (D-79, D-90)

  private toque = 0;
  private andarTelefone(): void {
    const t = this.telefone;
    if (!t) return;
    const evento = atualizarTelefone(t, this.corpo, this.sorteDoTelefone, PASSO);
    if (evento === 'toca' || evento === 'mudou') this.toque = 0;
    if (evento === 'toca') this.regra = { ate: performance.now() + 8000, titulo: 'O telefone está tocando', texto: `Atenda em ${TELEFONE.toca} segundos. Siga o som, neste andar`, espera: true };
    if (evento === 'perdeu') { quebrarRegra(this.atencao, 'telefone'); this.som.regraQuebrada(); this.contarRegra('telefone', undefined); }
    if (t.fase !== 'tocando' || (this.toque -= PASSO) > 0) return;
    this.toque = 3.4;
    const { x, z } = TELEFONES[t.qual!]!;
    this.som.telefone(x, z, 1 - t.falta / TELEFONE.toca);
  }
  private atenderTelefone(a: Aparelho): void {
    this.personagem.gesto();
    this.som.atendeu(a.x, a.z);
    const daqui = [...this.recipientes.flatMap((r) => r.grade.pilhas), ...this.jogador.mochila.pilhas].map((p) => p.item);
    const { tipo, nivel, bonus } = atender(this.telefone!, this.sorteDoTelefone, daqui);
    this.regra = { ate: performance.now() + 10000, titulo: `Encomenda: ${tipo}`, texto: `Nível ${nivel}${nivel === 'S' ? ' ou S+' : ' ou maior'} · Venda um aqui e ganhe mais $ ${bonus.toLocaleString('pt-BR')}`, espera: true };
  }
  /** O pedido que ainda falta entregar. */
  override get pedido(): Encomenda | undefined { const e = this.telefone?.encomenda; return e && !e.entregue ? e : undefined; }
  override get bonus(): number { return this.aberto?.tipo === 'comprador' ? bonusDaMesa(this.telefone, this.aberto.grade.pilhas) : 0; }

  // ---- a caixa nos braços (D-48)

  /** O que mais o mapa mostra: o telefone que toca e a caixa que ficou no chão. */
  get marcas(): { texto: string; x: number; z: number }[] {
    const t = this.telefone?.fase === 'tocando' ? TELEFONES[this.telefone.qual!]! : undefined, b = this.caixa;
    return [...(t ? [{ texto: '☎', x: t.x + Math.sin(t.giro) * 0.8, z: t.z + Math.cos(t.giro) * 0.8 }] : []), ...(b && !b.nosBracos ? [{ texto: '■', x: b.x, z: b.z }] : [])];
  }
  get carregando(): boolean { return !!this.caixa?.nosBracos; }
  private porCaixa(): void {
    this.levada ??= caixaDaColecao(this.caixa!.qual);
    const g = this.levada, { x, z, nosBracos } = this.caixa!;
    if (nosBracos) { this.personagem.bracada.add(g); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); return; }
    this.cena.add(g);
    g.position.set(x, 0.18, z);
    g.rotation.set(0, this.ombro.giro, 0);
  }
  private caixaPerto(): boolean {
    const b = this.caixa, { corpo: c } = this, { giro } = this.ombro;
    if (!b || b.nosBracos) return false;
    const dx = b.x - c.x, dz = b.z - c.z, d = Math.hypot(dx, dz);
    return d < 1.25 && (d < 0.4 || (-Math.sin(giro) * dx - Math.cos(giro) * dz) / d > 0.35);
  }
  /** No chão, um passo à frente; sem espaço, onde o jogador está. */
  largarCaixa(): void {
    const b = this.caixa, { corpo: c } = this, { giro } = this.ombro;
    if (!b?.nosBracos) return;
    const p = { x: c.x - Math.sin(giro) * 0.62, z: c.z - Math.cos(giro) * 0.62 }, cabe = areaEm(p) === areaEm(c) && ![...this.fixos, ...this.portas].some((s) => encosta(p, 0.3, s));
    Object.assign(b, cabe ? p : { x: c.x, z: c.z }, { nosBracos: false });
    this.som.caixa(b.x, b.z, false);
    this.porCaixa();
  }
  private pegarDoChao(): void {
    this.caixa!.nosBracos = true;
    this.mirando = false;
    this.som.caixa(this.corpo.x, this.corpo.z, true);
    this.porCaixa();
  }
  private entregarCaixa(): void {
    const b = this.caixa!, { nome, valor } = CAIXAS[b.qual];
    this.som.figura(this.corpo.x, this.corpo.z);
    if (venderCaixa(b, this.jogador.mochila) < 0) { this.negar(`O dinheiro da caixa pede ${espacosDoDinheiro(valor)} espaços livres na mochila`); return; }
    this.levada?.removeFromParent();
    this.caixa = this.levada = undefined;
    this.avancou = true;
    this.som.venda();
    this.som.trecho('montou');
    this.aviso = { texto: `${nome}: vendida por $ ${valor.toLocaleString('pt-BR')}`, ate: performance.now() + 4000 };
    this.versao++;
  }

  private abrirRecipiente(r: Recipiente): void {
    if (r.tipo === 'comprador') this.som.figura(this.corpo.x, this.corpo.z);
    r.aberto = this.painelAberto = true;
    this.aberto = r;
  }
  usar(): void {
    if (this.painelAberto) { this.fechar(); return; }
    const a = this.alvo();
    if (a.bilhete) { this.lerBilhete(); return; }
    if (a.telefone) { this.atenderTelefone(a.telefone); return; }
    if (a.caixa) { this.pegarDoChao(); return; }
    if (this.carregando && a.recipiente?.tipo === 'comprador') { this.entregarCaixa(); return; }
    if (a.leito) { this.deitar(a.leito); return; }
    if (a.coleta) { this.pegarColeta(a.coleta); return; }
    if (a.painel) { this.abrirPainelDasAlas(); return; }
    if (a.ala) { this.som.trancada(this.corpo.x, this.corpo.z); return; }
    if (a.dispensador) { this.pegarNumero(); return; }
    if (a.recipiente?.tipo === 'gavetaFinal' && a.recipiente.lacrado) { this.abrirGaveta(a.recipiente); return; }
    if (a.recipiente?.tipo === 'cofreFinal' && a.recipiente.lacrado) { this.digitando = ''; this.som.clique(this.corpo.x, this.corpo.z); return; }
    if (a.recipiente) { this.abrirRecipiente(a.recipiente); return; }
    if (a.porta?.tranca) {
      const { quarto: { numero, porta } } = a.porta;
      if (!gastarItem(this.jogador, 'chave', (i) => i === chaveDo(numero))) { this.som.trancada(porta.x, porta.z); this.avisar(`Trancado. Procure a chave ${placaDe(numero)}`); return; }
      delete a.porta.tranca;
      this.som.destrancar(porta.x, porta.z);
      this.avisar(`${placaDe(numero)} destrancado`);
      this.versao++;
    }
    const evento = a.porta && usarPorta(a.porta, this.corpo);
    if (!a.porta || !evento) return;
    this.personagem.gesto();
    this.eventos.push(evento);
    this.som.porta(a.porta.quarto.porta.x, a.porta.quarto.porta.z, a.porta.aberta);
  }

  private temChave(numero: number): boolean { return this.jogador.mochila.pilhas.some((p) => p.item === chaveDo(numero)); }
  protected override semRecipiente(p: Pilha): number { largar(this.recipientes, this.corpo, p); return 0; }
  override vender(): void {
    if (this.aberto?.tipo !== 'comprador') return;
    const { bonus } = this, total = vender(this.aberto.grade, this.jogador.mochila, bonus);
    if (total < 0) { this.negar('O dinheiro não cabe na mochila'); return; }
    if (!total) return;
    this.avancou = true;
    this.som.venda();
    if (bonus) { this.telefone!.encomenda!.entregue = true; this.som.revelar('S'); }
    this.aviso = { texto: `Vendido por $ ${total.toLocaleString('pt-BR')}${bonus ? `, com $ ${bonus.toLocaleString('pt-BR')} da encomenda` : ''}`, ate: performance.now() + (bonus ? 3500 : 1800) };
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
    this.regra = { ate: performance.now() + 5000, titulo: 'Você quebrou uma regra do hotel', texto: r === 'telefone' ? 'Quando o telefone tocar, atenda. Ele parou de tocar' : r === 'porta' ? `Feche toda porta que abrir. O ${n} ficou aberto` : `Nunca entre duas vezes no mesmo quarto. Você voltou ao ${n}` };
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
      if ((r.tipo === 'chao' || r.tipo === 'malas' || r.tipo === 'carga') && r.grade.pilhas.length === 0) this.recipientes.splice(i, 1);
    }
  }

  private desenhar(dt: number): void {
    const { corpo, anterior } = this;
    const k = this.sobra / PASSO;
    const x = T.MathUtils.lerp(anterior.x, corpo.x, k);
    const z = T.MathUtils.lerp(anterior.z, corpo.z, k);
    this.personagem.vestir(this.casa.traje, this.jogador.equipado.mochila?.peca?.nivel);
    const { luta: l } = this, quanto = (falta: number, total: number) => (falta > 0 ? Math.max(0.001, 1 - falta / total) : 0), estilo = DE_FOGO[estiloDeFogo(this.jogador.equipado.fogo)];
    const e = this.entrando;
    if (e && ((e.falta -= dt) <= 0 || !this.escondido)) {
      this.entrando = undefined;
      // dentro, vira-se para a fresta
      if (this.escondido) { this.ombro.giro = this.escondido.frente; this.ombro.inclinacao = 0; }
    }
    // de frente para o armário, dá um passo para dentro dele
    const k2 = this.entrando ? 1 - this.entrando.falta / ENTRAR : 0, dentro = this.entrando && this.escondido;
    const px = dentro ? T.MathUtils.lerp(e!.x, x, k2 * k2) : x, pz = dentro ? T.MathUtils.lerp(e!.z, z, k2 * k2) : z;
    this.personagem.atualizar(px, pz, dentro ? Math.atan2(-(x - e!.x), -(z - e!.z)) : this.ombro.giro, dentro ? 1.6 : rapidez(corpo), corpo.agachado, {
      golpe: this.luta.golpe / golpeDe(this.luta).duracao, impacto: golpeDe(this.luta).impacto / golpeDe(this.luta).duracao, esquiva: this.luta.esquiva / ESQUIVA.duracao, ferido: this.luta.ferido, morto: !this.vivo,
      mira: this.jogador.naMao === 'fogo' && (this.mirando || this.luta.tiro > 0), arma: this.jogador.equipado[this.jogador.naMao],
      tiro: l.tiro / estilo.intervalo, recarga: quanto(l.recarga, estilo.recarga), curativo: quanto(l.curativo, CURATIVO.duracao), calmante: quanto(l.calmante, CURATIVO.duracao),
      vasculha: this.painelAberto && !!this.aberto && this.aberto.tipo !== 'comprador', fura: this.segurando > 0 && !!this.furando, carrega: this.carregando,
    }, dt);
    const visiveis = this.areasVisiveis();
    for (const c of this.corpos) {
      const i = c.inimigo;
      if (andarEm(i) !== this.andar) continue;
      c.corpo.atualizar(i, dt);
      if (c.corpo.passadas === c.passadas) continue;
      c.passadas = c.corpo.passadas;
      const dele = areaEm(i)?.id;
      this.som.passoDele(i.tipo, i.x, i.z, i.rapidez > 1.8, pisoDe(i), !visiveis.has(dele ?? '') || areaEm(corpo)?.id === LAVANDERIA.id);
    }
    this.breu = Math.max(0, this.breu - dt * 1.3);
    const { nivel } = this;
    if (nivel !== this.nivelAntes) { this.nivelAntes = nivel; this.cenario.intrusas.visible = nivel === 'auge'; }
    this.som.ambiente(nivel, x, z, dt, this.fundoDaqui(), this.lugar);
    this.som.folego(this.vivo ? corpo.folego : 1, this.vivo && corpo.exausto, this.vivo && !!this.escondido);
    this.sonsDoPainel(dt);
    this.somDasMaos();
    if (this.andar === 2 && areaEm(corpo)?.tipo !== 'quarto') this.som.maquinas(x, z, dt);
    if (this.personagem.passadas !== this.passadas) {
      this.passadas = this.personagem.passadas;
      this.som.passo(x, z, barulho(corpo), pisoDe(corpo));
    }
    this.cenario.atualizar(this.quartos, this.recipientes, this.saidas, dt);
    this.cenario.atualizarTelefones(this.telefone?.qual, this.tempo, opcoes.menosTremor);
    if (this.levada) this.levada.visible = this.carregando || andarEm(this.caixa!) === this.andar;
    if (this.alas && this.chamada) this.cenario.atualizarHospital(this.alas, this.chamada, dt);
    for (const f of this.figuras) if (f.andar === this.andar) f.figura.atualizar(corpo, this.tempo);
    const longe = this.ombro.atualizar(px, pz, corpo.agachado, this.mirando && this.jogador.naMao === 'fogo', [...DA_CAMERA[this.andar], ...this.portas], dt);
    this.personagem.grupo.visible = longe > 0.62 && (!this.guardado || !!dentro);
    this.impactos.atualizar(this.ombro.camera, dt);
    this.lente();
    this.luzes.atualizar({ x, z }, visiveis, nivel, this.atencao.aviso, this.tempo, dt);
    this.som.ouvir(this.ombro.camera);
  }

  private maos = '';
  /** Recarregar e se tratar têm som do começo ao fim; um golpe interrompe os dois. */
  private somDasMaos(): void {
    const { luta: l, corpo: c } = this, faz = l.recarga > 0 ? 'recarga' : l.curativo > 0 ? 'curativo' : l.calmante > 0 ? 'calmante' : '';
    if (faz === this.maos) return;
    this.maos = faz;
    const estilo = estiloDeFogo(this.jogador.equipado.fogo);
    if (faz === 'recarga') this.som.recarga(c.x, c.z, estilo, l.recarga); else if (faz) this.som[faz](c.x, c.z, l[faz]); else this.som.parar();
  }
  /** Que fundo se ouve aqui. */
  private fundoDaqui(): string {
    if (this.hospital) return 'hospital';
    const id = areaEm(this.corpo)?.id ?? '';
    return this.andar === 3 ? 'fundo' : ['saguao', 'cozinha', 'lavanderia', 'salao'].includes(id) ? id : 'corredor';
  }
  /** A valsa vem do Salão e chega de longe ao resto do hotel. Falha no atento e para no auge (D-153). O hospital não tem música. */
  get trilha(): Jeito & { tema?: Tema } {
    const { nivel } = this;
    if (this.hospital || this.fim || !this.vivo || nivel === 'auge') return {};
    const falha = nivel === 'atento';
    if (this.andar === 3) return { tema: 'fundo', volume: 0.5, falha };
    const festa = areaEm(this.corpo)?.id === SALAO.id;
    return { tema: this.andar === 2 ? 'valsaGrave' : 'valsa', volume: festa ? 0.6 : 0.2, corte: festa ? 9000 : 1500, falha };
  }

  /** Mira, esconderijo e a distorção da sanidade: só o olhar muda, nunca o jogo (D-58). */
  private lente(): void {
    const { camera } = this.ombro;
    const { aviso, sanidade } = this.atencao;
    if (this.escondido && !this.entrando) {
      const { ponto, frente } = this.escondido;
      this.ombro.giro = T.MathUtils.clamp(this.ombro.giro, frente - 0.8, frente + 0.8);
      camera.position.set(ponto.x + Math.sin(frente) * 0.3, 1.45, ponto.z + Math.cos(frente) * 0.3);
      camera.rotation.set(this.ombro.inclinacao, this.ombro.giro, 0, 'YXZ');
    }
    if (this.deitado) {
      const { x, z, altura, giro } = this.deitado;
      this.ombro.giro = T.MathUtils.clamp(this.ombro.giro, giro - 1.3, giro + 1.3);
      camera.position.set(x + Math.sin(giro) * 0.6, altura + 0.42, z + Math.cos(giro) * 0.6);
      camera.rotation.set(this.ombro.inclinacao, this.ombro.giro, 0, 'YXZ');
    }
    const t = this.tempo;
    const forca = opcoes.menosTremor ? 0 : (1 - sanidade / 100) * 0.35 + aviso * 0.9;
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
    // o que há atrás da porta de uma ala trancada não se vê
    if (this.alas && this.andar === 5) for (const a of doAndar(AREAS, 5)) if (a.ala !== aqui?.ala && [a.ala, aqui?.ala].some((k) => k !== undefined && this.alas!.abertura[k] === 0)) s.delete(a.id);
    return s;
  }
}

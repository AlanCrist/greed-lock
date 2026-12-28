import type { Camera, Vector3Like } from 'three';
import { Vector3 } from 'three';
import arquivo from './dados/sons.bin?url';
import { opcoes } from './opcoes';
import { Musica, type Jeito, type Tema, type Trecho } from './musica';
import type { EstiloDeFogo, EstiloDePerto } from './regras/armas';
import type { NivelDaAtencao } from './regras/atencao';
import type { TipoDeColeta } from './regras/coleta';
import type { TipoDeInimigo } from './regras/inimigo';
import type { Item } from './regras/itens';
import type { Lugar } from './regras/planta';
import type { TipoDeRecipiente } from './regras/recipientes';

/** Os sons gravados, por nome; cada um pode ter variações. Montados por `npm run sons`; as licenças estão em ferramentas/sons/LICENCAS.md. */
const GRAVADOS = new Map<string, AudioBuffer[]>();
/** Sem eles o jogo funciona, com menos sons. */
export async function carregarSons(): Promise<void> {
  const b = await (await fetch(arquivo)).arrayBuffer(), n = new DataView(b).getUint32(0, true), ctx = new OfflineAudioContext(1, 1, 44100);
  let p = 4 + n;
  const prontos = await Promise.all((JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as { nome: string; bytes: number }[]).map(({ nome, bytes }) => {
    const pedaco = b.slice(p, (p += bytes));
    return ctx.decodeAudioData(pedaco).then((som) => [nome.replace(/\d+$/, ''), som] as const);
  }));
  for (const [nome, som] of prontos) GRAVADOS.set(nome, [...(GRAVADOS.get(nome) ?? []), som]);
}

export type Piso = 'tapete' | 'madeira' | 'ladrilho';
/** O que vem do chão chega ao ouvido sem os agudos: os pisos duros precisam de mais volume para se ouvirem igual. */
const SOLA: Record<Piso, number> = { tapete: 1, madeira: 1.8, ladrilho: 2.8 };
/** Como cada móvel se abre, se fecha e soa enquanto se vasculha: uma família por material. */
type Movel = { abre: string; fecha: string; mexe: string };
const MOVEL = {
  frio: { abre: 'geladeiraAbre', fecha: 'geladeiraFecha', mexe: 'louca' }, armario: { abre: 'armarioAbre', fecha: 'armarioFecha', mexe: 'pano' }, gaveta: { abre: 'gavetaAbre', fecha: 'gavetaFecha', mexe: 'miudeza' },
  ferro: { abre: 'ferroAbre', fecha: 'ferroFecha', mexe: 'ferragem' }, papeis: { abre: 'livro', fecha: 'gavetaFecha', mexe: 'papel' }, mala: { abre: 'malaAbre', fecha: 'malaFecha', mexe: 'pano' },
  tecido: { abre: 'pano', fecha: 'pano', mexe: 'pano' }, vidro: { abre: 'garrafa', fecha: 'armarioFecha', mexe: 'louca' }, bau: { abre: 'bauAbre', fecha: 'gavetaFecha', mexe: 'miudeza' },
} satisfies Record<string, Movel>;
const FAMILIA: Record<TipoDeRecipiente, keyof typeof MOVEL> = {
  frigobar: 'frio', geladeira: 'frio', maquina: 'frio', guardaRoupa: 'armario', armarinho: 'armario', criadoMudo: 'gaveta', balcao: 'gaveta', escrivaninha: 'gaveta', aparador: 'gaveta', mesinha: 'gaveta',
  gaveta: 'ferro', cofre: 'ferro', cofreFinal: 'ferro', gavetaFinal: 'ferro', instrumentos: 'ferro', curativos: 'ferro', arquivo: 'papeis', fichas: 'papeis', leitoril: 'papeis', prateleira: 'papeis', pedestal: 'papeis',
  malas: 'mala', bagagem: 'mala', carrinho: 'mala', carga: 'mala', sacola: 'mala', chao: 'tecido', cesto: 'tecido', arara: 'tecido', cabideiro: 'tecido', comprador: 'tecido',
  adega: 'vidro', vitrine: 'vidro', remedios: 'vidro', bandejas: 'vidro', deposito: 'bau', jogos: 'bau', altar: 'bau',
};
const DA_COLETA: Record<TipoDeColeta, string> = { escaninho: 'papel', roupeiro: 'miudeza', livreiro: 'papel', cristaleira: 'cristal' };
/** O golpe no ar e o acerto de cada tipo de arma de perto. */
const GOLPE: Record<EstiloDePerto, { ar: string; acerto: string; volume: number }> = {
  equilibrada: { ar: 'vento', acerto: 'paulada', volume: 0.8 }, rapida: { ar: 'ventoRapido', acerto: 'corte', volume: 0.55 }, pesada: { ar: 'ventoPesado', acerto: 'marretada', volume: 1.1 }, longa: { ar: 'ventoLongo', acerto: 'estocada', volume: 0.8 },
};
/** O que as mãos fazem ao recarregar: o som e em que ponto da recarga, de 0 a 1. */
const RECARGA: Record<EstiloDeFogo, [string, number][]> = {
  revolver: [['ferrolho', 0.04], ['bala', 0.3], ['bala', 0.4], ['bala', 0.5], ['bala', 0.6], ['bala', 0.7], ['tambor', 0.88]], espingarda: [['ferroAbre', 0.04], ['cartucho', 0.38], ['cartucho', 0.6], ['ferroFecha', 0.82]],
  pregos: [['pente', 0.08], ['tambor', 0.55], ['pente', 0.85]], besta: [['estica', 0.12], ['estica', 0.4], ['malaAbre', 0.66], ['virote', 0.86]],
};
const O_QUE_CAI: Partial<Record<TipoDeInimigo, string>> = { mensageiro: 'malasCaem', camareira: 'molho', maqueiro: 'ferrosCaem', cirurgiao: 'bandejaCai' };
const O_QUE_BATE: Partial<Record<TipoDeInimigo, string>> = { mensageiro: 'malaBate', camareira: 'molho', maqueiro: 'roda', cirurgiao: 'instrumento' };
/** O fundo de cada área: sons que se repetem, com o volume. */
const FUNDO: Record<string, [string, number][]> = {
  saguao: [['ar', 0.09]], corredor: [['ar', 0.055]], cozinha: [['motor', 0.08], ['cano', 0.02]], lavanderia: [['tambores', 0.11], ['cano', 0.04]], salao: [['salaVazia', 0.07]], fundo: [['fundura', 0.11]], hospital: [['motor', 0.07]], garagem: [['ar', 0.05]],
};
const PASSOS: Record<TipoDeInimigo, string> = { mensageiro: 'Passos do Mensageiro', camareira: 'Passos da Camareira', hospede: 'Passos do Hóspede', maqueiro: 'Passos do Maqueiro', cirurgiao: 'Passos do Cirurgião', interno: 'Passos do interno' };
interface Onde { x: number; z: number; y?: number; alcance?: number }
interface Opcoes { tom?: number; atraso?: number; /** Atrás da parede. */ corte?: number }
const FUNDOS = [...new Set(Object.values(FUNDO).flatMap((l) => l.map(([nome]) => nome)))];
const ESTALO = { cada: 16, mais: 22 };

/** Som direcional (D-154): gravações curtas, com os avisos e os sons por nível sintéticos (D-186), e a música à parte (D-213). */
export class Som {
  private ctx?: BaseAudioContext;
  private ruido?: AudioBuffer;
  /** O mundo e a interface; cala-se na pausa. */
  private saida?: GainNode;
  /** O que tem lugar no mundo também passa por uma sala curta. */
  private sala?: AudioNode;
  private musica?: Musica;
  private saidaDaMusica?: GainNode;
  private pausado = true;
  /** `aceita`: nos testes, o som é gravado sem tocar. */
  constructor(private aceita: (c: BaseAudioContext) => boolean = (c) => c.state === 'running') {}

  /** O navegador só deixa tocar depois do primeiro clique ou tecla: antes, isto não faz nada. */
  acordar(): void {
    if (!this.ctx) { if (!navigator.userActivation?.hasBeenActive) return; this.montar(new AudioContext()); this.pausar(); }
    if (this.ctx instanceof AudioContext && this.ctx.state === 'suspended' && !document.hidden) void this.ctx.resume();
  }
  ligar(): void {
    if (!this.ctx) this.montar(new AudioContext());
    if (this.ctx instanceof AudioContext) void this.ctx.resume();
    this.pausado = false;
    this.volumes();
  }
  /** Os volumes das opções. O do mundo fica em zero na pausa. */
  volumes(): void {
    const { ctx } = this;
    if (!ctx) return;
    this.saida!.gain.setTargetAtTime(this.pausado ? 0 : (opcoes.geral * opcoes.efeitos) / 1e4, ctx.currentTime, 0.05);
    this.saidaDaMusica!.gain.setTargetAtTime((0.8 * opcoes.geral * opcoes.musica) / 1e4, ctx.currentTime, 0.05);
  }
  /** Legenda de um som que o jogador precisa perceber. Aparece mesmo com o volume em zero. */
  aoSoar: (texto: string, onde?: { x: number; z: number }) => void = () => {};
  private ouvidos = { x: 0, z: 0 };
  /** `alcance`: até onde ele se ouve. */
  private legenda(texto: string, x?: number, z?: number, alcance = 14): void {
    if (this.pausado || !opcoes.legendas) return;
    if (x === undefined || z === undefined) { this.aoSoar(texto); return; }
    if (Math.hypot(x - this.ouvidos.x, z - this.ouvidos.z) < alcance) this.aoSoar(texto, { x, z });
  }
  /** Na pausa, o mundo se cala e toca a música da capa. */
  pausar(): void { this.pausado = true; this.parar(); this.volumes(); }
  /** Com a página escondida, nada toca. */
  esconder(): void { if (this.ctx instanceof AudioContext) void this.ctx.suspend(); }
  montar(ctx: BaseAudioContext): void {
    this.ctx = ctx;
    this.pausado = false;
    // um compressor segura os picos, para nenhum efeito destoar
    const compressor = new DynamicsCompressorNode(ctx, { threshold: -20, knee: 12, ratio: 5, attack: 0.002, release: 0.18 });
    compressor.connect(ctx.destination);
    this.saida = new GainNode(ctx);
    this.saida.connect(compressor);
    // a música não passa por ele: um tiro não a faz sumir
    const musica = (this.saidaDaMusica = new GainNode(ctx, { gain: 0.8 }));
    musica.connect(ctx.destination);
    this.musica = new Musica(ctx, musica);
    this.volumes();
    const eco = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 0.45), ctx.sampleRate);
    for (let k = 0; k < 2; k++) {
      const e = eco.getChannelData(k);
      for (let i = 0; i < e.length; i++) e[i] = (Math.random() * 2 - 1) * (1 - i / e.length) ** 4;
    }
    const convolve = new ConvolverNode(ctx, { buffer: eco });
    const quanto = new GainNode(ctx, { gain: 0.16 });
    convolve.connect(quanto).connect(this.saida);
    this.sala = convolve;
    const n = Math.floor(ctx.sampleRate * 0.4);
    const b = (this.ruido = ctx.createBuffer(1, n, ctx.sampleRate));
    const d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }
  private get pronto(): boolean { return !!this.ctx && !this.pausado && this.aceita(this.ctx); }
  private lugar(x: number, y: number, z: number, alcance = 1.5): AudioNode {
    const p = new PannerNode(this.ctx!, { panningModel: 'HRTF', refDistance: alcance, rolloffFactor: 1.2, positionX: x, positionY: y, positionZ: z });
    p.connect(this.saida!);
    p.connect(this.sala!);
    return p;
  }

  private ultima = new Map<string, number>();
  /** Um som gravado, em um lugar do mundo ou, sem lugar, na tela. Sorteia uma variação diferente da última. */
  private amostra(nome: string, volume: number, onde?: Onde, o: Opcoes = {}): { fonte: AudioBufferSourceNode; ganho: GainNode } | undefined {
    const { ctx } = this, quais = GRAVADOS.get(nome);
    if (!ctx || !quais || !this.pronto) return undefined;
    let k = Math.floor(Math.random() * quais.length);
    if (quais.length > 1 && k === this.ultima.get(nome)) k = (k + 1) % quais.length;
    this.ultima.set(nome, k);
    const fonte = new AudioBufferSourceNode(ctx, { buffer: quais[k]!, playbackRate: (o.tom ?? 1) * (0.96 + Math.random() * 0.08) }), ganho = new GainNode(ctx, { gain: volume });
    let fim: AudioNode = fonte;
    if (o.corte) fim = fim.connect(new BiquadFilterNode(ctx, { type: 'lowpass', frequency: o.corte }));
    fim.connect(ganho).connect(onde ? this.lugar(onde.x, onde.y ?? 1.1, onde.z, onde.alcance) : this.saida!);
    fonte.start(ctx.currentTime + (o.atraso ?? 0));
    return { fonte, ganho };
  }
  private lacos = new Map<string, { ganho: GainNode; alvo: number }>();
  /** Um som que se repete sem parar e muda de volume aos poucos. */
  private laco(nome: string, alvo: number, tempo = 0.7): void {
    const { ctx } = this;
    let l = this.lacos.get(nome);
    if (!ctx || !this.pronto || (l ? l.alvo === alvo : alvo === 0)) return;
    if (!l) {
      const buffer = GRAVADOS.get(nome)?.[0];
      if (!buffer) return;
      l = { ganho: new GainNode(ctx, { gain: 0 }), alvo };
      const fonte = new AudioBufferSourceNode(ctx, { buffer, loop: true });
      fonte.connect(l.ganho).connect(this.saida!);
      fonte.start();
      this.lacos.set(nome, l);
    }
    l.alvo = alvo;
    l.ganho.gain.setTargetAtTime(alvo, ctx.currentTime, tempo);
  }

  /** O que as mãos estão fazendo: para se um golpe interromper. */
  private maos: { fonte: AudioBufferSourceNode; ganho: GainNode }[] = [];
  private maosEm(sons: [string, number, number][], onde: Onde): void {
    this.parar();
    for (const [nome, volume, atraso] of sons) { const s = this.amostra(nome, volume, onde, { atraso }); if (s) this.maos.push(s); }
  }
  parar(): void {
    const t = this.ctx?.currentTime ?? 0;
    for (const { fonte, ganho } of this.maos) { ganho.gain.setTargetAtTime(0, t, 0.01); fonte.stop(t + 0.06); }
    this.maos = [];
  }
  recarga(x: number, z: number, estilo: EstiloDeFogo, segundos: number): void { this.maosEm(RECARGA[estilo].map(([nome, em]) => [nome, 0.28, em * segundos]), { x, z }); }
  curativo(x: number, z: number, segundos: number): void { this.maosEm([['curativo', 0.4, 0], ['pano', 0.2, segundos * 0.35], ['pano', 0.2, segundos * 0.65]], { x, z }); }
  calmante(x: number, z: number, segundos: number): void { this.maosEm([['comprimidos', 0.7, 0], ['comprimidos', 0.6, segundos * 0.2], ['engole', 0.18, segundos * 0.65]], { x, z }); }

  private tocar(x: number, y: number, z: number, volume: number, corte: number, duracao: number, atraso = 0): void {
    const { ctx, ruido } = this;
    if (!ctx || !ruido || !this.pronto) return;
    const t = ctx.currentTime + atraso;
    const fonte = new AudioBufferSourceNode(ctx, { buffer: ruido });
    const filtro = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: corte * (0.9 + Math.random() * 0.2) });
    const ganho = new GainNode(ctx, { gain: volume });
    ganho.gain.setValueAtTime(volume, t);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t + duracao);
    fonte.connect(filtro).connect(ganho).connect(this.lugar(x, y, z));
    fonte.start(t, 0, duracao);
  }
  passo(x: number, z: number, barulho: number, piso: Piso = 'tapete'): void { this.amostra(piso, (0.05 + barulho * 0.2) * SOLA[piso], { x, z, y: 0.05 }); }
  /** Cansado, ofega; escondido, prende o fôlego e respira baixo. */
  folego(quanto: number, exausto: boolean, escondido: boolean): void {
    this.laco('ofegante', escondido ? 0 : exausto ? 0.12 : Math.round(Math.max(0, 0.45 - quanto) * 10) / 60, 0.5);
    this.laco('respira', escondido ? 0.07 : 0, 0.5);
  }
  /** Guardar, tirar, mudar de lugar. */
  item(x: number, z: number): void { this.amostra('item', 0.15, { x, z, y: 1 }); }
  veste(x: number, z: number): void { this.amostra('veste', 0.2, { x, z }); }
  mochila(x: number, z: number, abrindo: boolean): void { this.amostra(abrindo ? 'mochilaAbre' : 'mochilaFecha', 0.5, { x, z }); }
  movel(x: number, z: number, tipo: TipoDeRecipiente, abrindo: boolean): void { this.amostra(MOVEL[FAMILIA[tipo]][abrindo ? 'abre' : 'fecha'], abrindo ? 0.3 : 0.24, { x, z }); }
  mexe(x: number, z: number, tipo: TipoDeRecipiente): void { this.amostra(MOVEL[FAMILIA[tipo]].mexe, 0.13, { x, z }); }
  coleta(x: number, z: number, tipo: TipoDeColeta): void { for (let i = 0; i < 3; i++) this.amostra(DA_COLETA[tipo], 0.2, { x, z }, { atraso: i * 0.13, tom: 1 + i * 0.05 }); }
  /** Um som por nível: quanto mais raro, mais notas e mais longo. Não tem direção: é um aviso para o jogador. */
  revelar(nivel: Item['nivel']): void {
    const notas: Record<Item['nivel'], number[]> = {
      Kit: [220], C: [262], B: [392, 494], A: [440, 554, 659], S: [523, 659, 784, 1047], 'S+': [523, 659, 784, 1047, 1319, 1568],
    };
    const raro = nivel === 'S' || nivel === 'S+';
    const intervalo = nivel === 'S+' ? 0.11 : 0.075;
    notas[nivel].forEach((f, i, todas) => {
      const ultima = i === todas.length - 1;
      this.nota(f, i * intervalo, raro && ultima ? 1.6 : 0.22, raro ? 0.11 : 0.1);
      if (nivel === 'S+') this.nota(f / 2, i * intervalo, ultima ? 1.8 : 0.3, 0.1);
    });
    if (nivel === 'S+') for (const f of [1047, 1319, 1568, 2093]) this.nota(f, 0.72, 2, 0.06);
  }
  private nota(frequencia: number, atraso: number, duracao: number, volume: number): void {
    const { ctx } = this;
    if (!ctx || !this.pronto) return;
    const t = ctx.currentTime + atraso;
    const o = new OscillatorNode(ctx, { type: 'triangle', frequency: frequencia });
    const g = new GainNode(ctx, { gain: 0 });
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duracao);
    o.connect(g).connect(this.saida!);
    o.start(t);
    o.stop(t + duracao);
  }
  /** O golpe de perto do jogador; `esforco` só nas armas pesadas. */
  golpeNoAr(x: number, z: number, estilo: EstiloDePerto = 'equilibrada'): void { this.amostra(GOLPE[estilo].ar, 0.2, { x, z, y: 1.2 }); if (estilo === 'pesada') this.amostra('esforco', 0.13, { x, z, y: 1.5 }); }
  esquiva(x: number, z: number): void { this.amostra('pano', 0.22, { x, z }, { tom: 1.3 }); this.amostra('esforco', 0.08, { x, z, y: 1.5 }); }
  naParede(x: number, z: number): void { this.amostra('naParede', 0.7, { x, z }); }
  pancada(x: number, z: number, estilo?: EstiloDePerto): void {
    const g = estilo && GOLPE[estilo];
    this.amostra('soco', 0.9, { x, z, y: 1.2 });
    if (g) this.amostra(g.acerto, g.volume, { x, z, y: 1.2 });
    this.baque(x, z, 170, 0.5, 0.16);
  }
  /** O jogador levou o golpe: a pancada e a voz. */
  dor(x: number, z: number): void { this.amostra('soco', 0.8, { x, z, y: 1.2 }, { tom: 0.8 }); this.baque(x, z, 105, 0.8, 0.3); this.amostra('dor', 0.5, { x, z, y: 1.5 }, { atraso: 0.04 }); }
  morte(x: number, z: number): void { this.amostra('soco', 0.8, { x, z, y: 1.2 }, { tom: 0.8 }); this.baque(x, z, 105, 0.8, 0.3); this.amostra('morte', 0.9, { x, z, y: 1.4 }, { atraso: 0.1 }); this.amostra('corpo', 1, { x, z, y: 0.2 }, { atraso: 0.75 }); }
  tiro(x: number, z: number, estilo: EstiloDeFogo = 'revolver'): void {
    const onde = { x, z, y: 1.4 };
    if (estilo === 'pregos') { this.amostra('prego', 1.5, onde, { tom: 0.9 }); this.tocar(x, 1.4, z, 1.1, 2600, 0.05); return; }
    if (estilo === 'besta') { this.amostra('corda', 0.6, onde); this.amostra('virote', 0.6, onde, { atraso: 0.03 }); return; }
    const grande = estilo === 'espingarda';
    this.amostra('tiro', 2, onde, { tom: grande ? 0.68 : 1 });
    this.tocar(x, 1.4, z, grande ? 2.4 : 1.8, grande ? 1500 : 2200, grande ? 0.45 : 0.3);
    this.baque(x, z, grande ? 85 : 120, 1, grande ? 0.4 : 0.25);
  }
  semMunicao(x: number, z: number): void { this.amostra('seco', 0.6, { x, z }); }
  private baque(x: number, z: number, de: number, volume: number, duracao: number): void { this.sino(x, z, de, volume, duracao, de * 0.4, 'sine'); }
  /** Uma saída se fecha ou se abre: trava pesada, ouvida de longe. */
  mudaSaida(x: number, z: number, abriu: boolean): void { this.legenda('Trava pesada', x, z, 40); this.sino(x, z, abriu ? 392 : 294, 0.8, 1.4, abriu ? 392 : 262); this.amostra(abriu ? 'ferrolho' : 'portaDeFerro', 1.4, { x, z, alcance: 3 }); }
  saiu(x: number, z: number): void { this.amostra('ferrolho', 0.7, { x, z }); this.amostra('portaDeFerro', 0.8, { x, z }, { atraso: 0.4 }); }
  figura(x: number, z: number): void { this.legenda('A figura sussurra', x, z); for (const f of [82, 123]) this.sino(x, z, f, 0.35, 1.3, f * 0.97); this.amostra('sussurro', 0.3, { x, z, y: 1.6 }); }
  moedas(): void { this.amostra('moedas', 0.6); this.amostra('moedas', 0.4, undefined, { atraso: 0.12, tom: 1.15 }); }
  venda(): void { this.amostra('caixa', 0.35); this.moedas(); }
  compra(): void { this.amostra('compra', 0.12); this.amostra('moedas', 0.3, undefined, { atraso: 0.1 }); }
  /** O jogo não deixou: falta dinheiro, não cabe, não serve. */
  erro(): void { this.amostra('erro', 0.3); }
  clique(x: number, z: number): void { this.amostra('clique', 0.9, { x, z, y: 1.2 }); }
  /** `minha`: na porta do quarto onde o jogador está. As outras chegam fracas e abafadas. */
  batida(x: number, z: number, minha = true): void { this.legenda(minha ? 'Batidas na sua porta' : 'Batidas em outra porta', x, z, 18); for (const t of [0, 0.22, 0.44]) this.tocar(x, 1.3, z, minha ? 2.4 : 1.3, minha ? 420 : 190, 0.12, t); }
  escada(x: number, z: number): void { for (let k = 0; k < 5; k++) this.amostra('madeira', 0.26 - k * 0.03, { x, z, y: 0.2 }, { atraso: k * 0.2, tom: 0.9 }); }
  /** Cada um tem o seu passo: o Mensageiro, a sineta da farda; a Camareira, o molho de chaves e o peso; o Hóspede, os pés descalços. Através da parede, chegam abafados. */
  passoDele(tipo: TipoDeInimigo, x: number, z: number, corre: boolean, piso: Piso = 'tapete', abafado = false): void {
    this.legenda(abafado ? 'Passos abafados' : PASSOS[tipo], x, z, abafado ? 8 : corre ? 16 : 11);
    const [peso, tom] = ({ camareira: [0.85, 0.78], cirurgiao: [0.8, 0.74], hospede: [0.6, 1], interno: [0.55, 1.08], maqueiro: [0.85, 0.95], mensageiro: [1, 0.92] } as const)[tipo];
    const volume = (corre ? 0.55 : 0.34) * peso, onde = { x, z, y: 0.05, alcance: tipo === 'camareira' || tipo === 'cirurgiao' ? 3 : 2.4 };
    this.amostra(tipo === 'hospede' || tipo === 'interno' ? 'descalco' : piso, volume * Math.sqrt(SOLA[piso]) * (abafado ? 2.6 : 1), onde, { tom, ...(abafado && { corte: 480 }) });
    // o peso no chão é o que passa pela parede
    this.sino(x, z, 95 * tom, volume * (abafado ? 1.4 : 0.35), 0.12, 45 * tom, 'sine');
    if (abafado) return;
    if (tipo === 'camareira') { for (const f of [3100, 3720]) this.sino(x, z, f + Math.random() * 180, 0.025, 0.12); this.amostra('chaves', 0.12, { x, z }); }
    if (tipo === 'mensageiro') { this.sino(x, z, 2350 + Math.random() * 60, corre ? 0.09 : 0.05, 0.25); this.amostra('couro', 0.12, { x, z }); }
    // as rodas da maca rangem; os instrumentos do Cirurgião tilintam
    if (tipo === 'maqueiro') this.amostra('roda', corre ? 0.4 : 0.25, { x, z, y: 0.2 });
    if (tipo === 'cirurgiao') this.amostra('instrumento', 0.1, { x, z }, { tom: 1.5 });
  }
  /** Outro Mensageiro no lugar do que morreu: a sineta da recepção, duas vezes. */
  chegouOutro(x: number, z: number): void { this.legenda('Sineta: outro chegou', x, z, 40); this.sino(x, z, 1568, 0.7, 1.6); setTimeout(() => this.sino(x, z, 1568, 0.7, 1.8), 350); }
  /** O alto-falante do hospital: três notas avisam, e uma mais longa marca o número (D-61). */
  chamada(): void { this.legenda('Alto-falante: atenção'); [784, 659, 523].forEach((f, i) => { this.nota(f, i * 0.34, 0.9, 0.12); this.nota(f * 2, i * 0.34, 0.4, 0.03); }); }
  numero(n: number): void { this.legenda(`Alto-falante: senha ${String(n).padStart(3, '0')}`); this.nota(988, 0, 1.4, 0.13); [...String(n).padStart(3, '0')].forEach((d, i) => { const f = 150 + Number(d) * 9; this.nota(f, 0.5 + i * 0.42, 0.34, 0.09); this.nota(f * 3.02, 0.52 + i * 0.42, 0.2, 0.03); }); }
  acabou(): void { this.nota(523, 0, 0.5, 0.06); }
  /** Uma chamada do telefone antigo: duas campainhas que o martelo bate sem parar. `forca`: de 0 a 1, cresce até alguém atender (D-79). */
  telefone(x: number, z: number, forca: number): void {
    this.legenda('Telefone tocando', x, z, 60);
    const { ctx } = this;
    if (!ctx || !this.pronto) return;
    const t = ctx.currentTime, saida = new GainNode(ctx, { gain: 0 }), bate = new GainNode(ctx, { gain: 0.5 }), martelo = new OscillatorNode(ctx, { type: 'square', frequency: 21 }), quanto = new GainNode(ctx, { gain: 0.5 });
    const volume = 0.16 + forca * 0.3;
    saida.gain.setValueAtTime(volume, t);
    saida.gain.setValueAtTime(volume, t + 1.75);
    saida.gain.exponentialRampToValueAtTime(0.0001, t + 2.5);
    martelo.connect(quanto).connect(bate.gain);
    bate.connect(saida).connect(this.lugar(x, 1.45, z, 4 + forca * 5));
    martelo.start(t);
    martelo.stop(t + 1.75);
    for (const [f, v] of [[1246, 0.5], [1571, 0.42], [2790, 0.16], [3420, 0.1]] as const) { const o = new OscillatorNode(ctx, { type: 'triangle', frequency: f }); o.connect(new GainNode(ctx, { gain: v })).connect(bate); o.start(t); o.stop(t + 2.6); }
  }
  /** O gancho, e a voz do outro lado. */
  atendeu(x: number, z: number): void { this.amostra('clique', 1.1, { x, z, y: 1.4 }); this.figura(x, z); }
  /** O papelão da caixa, ao pegar e ao largar. */
  caixa(x: number, z: number, pegou: boolean): void { this.amostra('item', 0.35, { x, z, y: pegou ? 1 : 0.3 }, { tom: 0.7 }); if (!pegou) this.baque(x, z, 120, 0.4, 0.14); }
  /** O sino da hora de dormir. */
  recolher(): void { this.legenda('Sino de recolher'); for (let i = 0; i < 4; i++) { this.nota(622, i * 0.8, 2.2, 0.11); this.nota(1482, i * 0.8, 1.2, 0.035); } }
  murmura(x: number, z: number): void { this.legenda('Alguém murmura', x, z); for (const f of [128, 141, 119]) this.sino(x, z, f + Math.random() * 14, 0.4, 0.8, f * 0.9, 'sawtooth'); this.amostra('sussurro', 0.5, { x, z, y: 1.5 }); }
  grito(x: number, z: number): void { this.legenda('Grito', x, z, 30); for (const f of [620, 655, 930]) this.sino(x, z, f, 0.6, 1.1, f * 1.5, 'sawtooth'); this.tocar(x, 1.5, z, 1.6, 3400, 0.4); }
  /** A porta de uma ala: o zumbido da trava e o baque. */
  trava(x: number, z: number, abriu: boolean): void { this.legenda('Porta da ala', x, z, 20); if (abriu) this.sino(x, z, 118, 0.6, 0.55, 116, 'square'); this.tocar(x, 1, z, 2.4, abriu ? 900 : 380, 0.25, abriu ? 0.4 : 0); }
  /** Teclado do cofre: cada tecla tem o seu tom. */
  tecla(n: number): void { this.nota(560 + n * 46, 0, 0.09, 0.07); }
  codigoErrado(x: number, z: number): void { for (const f of [196, 208]) this.sino(x, z, f, 0.7, 0.6, f * 0.8, 'square'); this.tocar(x, 1, z, 2.2, 700, 0.25); }
  /** Correntes, a descida e o baque da chegada. */
  elevador(x: number, z: number): void { this.legenda('Elevador', x, z); this.sino(x, z, 74, 0.7, 1.3, 52, 'sawtooth'); for (let k = 0; k < 7; k++) this.tocar(x, 1.6, z, 0.9, 1500, 0.07, k * 0.13); this.amostra('portaDeFerro', 1, { x, z }, { atraso: 1.05 }); }
  chave(): void { this.amostra('molho', 0.4); [880, 1175, 1760].forEach((f, i) => this.nota(f, i * 0.09, 0.5, 0.07)); }
  destrancar(x: number, z: number): void { this.amostra('destranca', 0.6, { x, z }); }
  trancada(x: number, z: number): void { this.amostra('trancada', 0.35, { x, z }); }
  cofre(x: number, z: number): void { this.amostra('ferrolho', 0.9, { x, z }); this.amostra('ferroAbre', 0.7, { x, z }, { atraso: 0.35, tom: 0.7 }); }
  broca(x: number, z: number): void { this.amostra('broca', 0.55, { x, z, y: 0.6 }, { tom: 0.9 + Math.random() * 0.1 }); this.baque(x, z, 190, 0.35, 0.16); }
  /** Notou algo e vem olhar: ainda dá tempo de sumir. */
  estranhou(x: number, z: number): void { this.legenda('Alguém estranhou', x, z); this.sino(x, z, 880, 0.28, 0.5, 990); }
  /** Avisos dele, de onde ele está: ao perceber e antes de bater (D-34). O tom é o mesmo em todos; a voz é de cada um. */
  percebeu(x: number, z: number, tipo?: TipoDeInimigo): void { this.legenda('Percebeu você!', x, z, 20); this.sino(x, z, 1180, 0.28, 0.9); this.sino(x, z, 1251, 0.28, 0.9); if (tipo) this.amostra(`${tipo}Percebe`, 0.55, { x, z, y: 1.6, alcance: 2 }); }
  prepara(x: number, z: number, tipo?: TipoDeInimigo): void { this.legenda('Vai atacar!', x, z); this.sino(x, z, 330, 0.45, 0.6, 620); const s = tipo && O_QUE_BATE[tipo]; if (s) this.amostra(s, 0.3, { x, z }); }
  golpeDele(x: number, z: number, tipo: TipoDeInimigo): void { this.amostra(tipo === 'interno' || tipo === 'hospede' ? 'ventoRapido' : 'ventoPesado', 0.45, { x, z, y: 1.3 }); }
  sofre(x: number, z: number, tipo: TipoDeInimigo): void { this.amostra(`${tipo}Sofre`, 0.45, { x, z, y: 1.5 }, { atraso: 0.03 }); }
  cai(x: number, z: number, tipo: TipoDeInimigo): void {
    this.amostra(`${tipo}Sofre`, 0.7, { x, z, y: 1.4 }, { tom: 0.75 });
    this.amostra('corpo', 0.9, { x, z, y: 0.2 }, { atraso: 0.45, tom: tipo === 'camareira' || tipo === 'cirurgiao' ? 0.75 : 1 });
    const s = O_QUE_CAI[tipo];
    if (s) this.amostra(s, 0.6, { x, z, y: 0.2 }, { atraso: 0.4 });
  }
  /** A regra foi quebrada: um acorde errado, sem direção. */
  regraQuebrada(): void { this.legenda('Gongo: regra quebrada'); for (const f of [98, 104, 147, 208, 311]) this.nota(f, Math.random() * 0.08, 2.6, 0.075); this.amostra('gongo', 0.35); this.trecho('regra'); }

  private sino(x: number, z: number, frequencia: number, volume: number, duracao: number, ate = frequencia, tipo: OscillatorType = 'triangle'): void {
    const { ctx } = this;
    if (!ctx || !this.pronto) return;
    const t = ctx.currentTime;
    const o = new OscillatorNode(ctx, { type: tipo, frequency: frequencia });
    o.frequency.setValueAtTime(frequencia, t);
    o.frequency.exponentialRampToValueAtTime(ate, t + duracao);
    const g = new GainNode(ctx, { gain: volume });
    g.gain.exponentialRampToValueAtTime(0.0001, t + duracao);
    o.connect(g).connect(this.lugar(x, 1.4, z, 2));
    o.start(t);
    o.stop(t + duracao);
  }

  private compasso = 0;
  private proxima = 0;
  private passosEmCima = 6;
  private estalo = ESTALO.cada;
  /** As lavadoras da Lavanderia, que se ouvem do Salão e de parte do corredor. */
  private giroDasMaquinas = 0;
  maquinas(x: number, z: number, dt: number): void {
    const [mx, mz] = [-18, -87.5], d = Math.hypot(x - mx, z - mz);
    if (d > 16 || (this.giroDasMaquinas -= dt) > 0) return;
    this.giroDasMaquinas = 0.42;
    this.legenda('Máquinas de lavar', mx, mz, 9);
    this.tocar(mx, 0.6, mz, 2.6, 260, 0.4);
    this.baque(mx, mz, 58, 0.5, 0.2);
  }
  /** O fundo de onde o jogador está. No auge, tudo se cala (D-153). */
  ambiente(nivel: NivelDaAtencao, x: number, z: number, dt: number, area = 'corredor', lugar: Lugar = 'hotel'): void {
    const { ctx } = this;
    if (!ctx || !this.pronto) return;
    const aqui = nivel === 'auge' ? [] : FUNDO[area] ?? [];
    for (const nome of FUNDOS) this.laco(nome, aqui.find(([n]) => n === nome)?.[1] ?? 0, nivel === 'auge' ? 0.2 : 0.9);
    if (nivel === 'atento' && (this.passosEmCima -= dt) <= 0) {
      this.passosEmCima = 7 + Math.random() * 8;
      this.legenda('Passos no teto');
      const dx = Math.random() * 6 - 3;
      for (let i = 0; i < 5; i++) this.tocar(x + dx + i * 0.6, 4.5, z - 2, 1.3, 190, 0.2, i * 0.55);
    }
    // o prédio estala, sempre do teto: ninguém anda por lá
    if (nivel !== 'auge' && (this.estalo -= dt) <= 0) {
      this.estalo = ESTALO.cada + Math.random() * ESTALO.mais;
      const onde = { x: x + Math.random() * 8 - 4, y: 4, z: z + Math.random() * 8 - 4 };
      if (area === 'cozinha' || area === 'lavanderia') this.amostra('gota', 0.5, onde); else this.amostra(area === 'fundo' || area === 'hospital' ? 'longe' : 'estalo', 0.45, onde);
    }
    if (ctx.currentTime < this.proxima) return;
    this.proxima = Math.max(ctx.currentTime, this.proxima) + 0.42;
    const i = this.compasso++;
    if (area === 'saguao' && nivel === 'calmo' && i % 2 === 0) this.amostra('relogio', 0.12, { x: 0, y: 2.2, z: -4 }, { tom: i % 4 ? 0.8 : 1 });
    if (lugar !== 'hospital') return;
    // o zumbido das lâmpadas e um monitor distante, que perde o ritmo no atento e fica contínuo no auge
    if (i % 3 === 0) { this.nota(100, 0, 1.4, 0.022); this.nota(201, 0, 1.3, 0.008); }
    if (nivel === 'auge') this.nota(988, 0, 0.44, 0.012);
    else if (nivel === 'atento' ? Math.sin(i * 1.7) > 0.2 : i % 4 === 0) this.nota(988, 0, 0.12, 0.02);
  }
  /** O fundo da garagem, que não tem atenção. */
  naGaragem(): void { for (const nome of FUNDOS) this.laco(nome, nome === 'ar' ? 0.05 : 0); this.folego(1, false, false); }

  /** Chamada a cada quadro, também na pausa: é ela que escreve as próximas notas. */
  tema(qual: Tema | undefined, jeito?: Jeito): void { if (this.ctx && this.aceita(this.ctx)) this.musica!.tocar(qual, jeito); }
  get tocando(): Tema | undefined { return this.musica?.tema; }
  trecho(qual: Trecho): void { if (this.pronto) this.musica!.trecho(qual); }

  porta(x: number, z: number, abrindo: boolean): void {
    // a porta que o próprio jogador abre está na frente dele
    if (Math.hypot(x - this.ouvidos.x, z - this.ouvidos.z) > 4.5) this.legenda('Porta', x, z);
    this.amostra(abrindo ? 'portaAbre' : 'portaFecha', abrindo ? 0.28 : 0.42, { x, z });
    if (abrindo && Math.random() < 0.35) this.amostra('portaRange', 0.14, { x, z }, { atraso: 0.12 });
  }

  ouvir(c: Camera): void {
    this.ouvidos = { x: c.position.x, z: c.position.z };
    if (this.ctx) posicionarOuvinte(this.ctx.listener, c.position, c.getWorldDirection(new Vector3()));
  }
}

/** O Firefox não tem `positionX` nem `forwardX` no ouvinte: nele, só valem os métodos antigos. */
export function posicionarOuvinte(l: AudioListener, p: Vector3Like, d: Vector3Like): void {
  if (l.positionX) {
    l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z;
    l.forwardX.value = d.x; l.forwardY.value = d.y; l.forwardZ.value = d.z;
  } else {
    l.setPosition(p.x, p.y, p.z);
    l.setOrientation(d.x, d.y, d.z, 0, 1, 0);
  }
}

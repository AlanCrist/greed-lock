import type { EstiloDeFogo } from './regras/armas';
import type { TipoDeInimigo } from './regras/inimigo';
import type { Camera, Vector3Like } from 'three';
import { Vector3 } from 'three';
import type { NivelDaAtencao } from './regras/atencao';
import type { Lugar } from './regras/planta';
import type { Item } from './regras/itens';

/** Som direcional (D-154), ainda sem arquivos: ruídos e tons curtos, montados por tipo. */
export class Som {
  private ctx?: BaseAudioContext;
  private ruido?: AudioBuffer;
  /** Tudo passa por aqui: um compressor segura os picos, para nenhum efeito destoar. */
  private saida?: AudioNode;
  /** O que tem lugar no mundo também passa por uma sala curta. */
  private sala?: AudioNode;
  /** `aceita`: nos testes, o som é gravado sem tocar. */
  constructor(private aceita: (c: BaseAudioContext) => boolean = (c) => c.state === 'running') {}

  ligar(): void {
    if (this.ctx) { if (this.ctx instanceof AudioContext) void this.ctx.resume(); return; }
    this.montar(new AudioContext());
  }
  montar(ctx: BaseAudioContext): void {
    this.ctx = ctx;
    const compressor = new DynamicsCompressorNode(ctx, { threshold: -20, knee: 12, ratio: 5, attack: 0.002, release: 0.18 });
    compressor.connect(ctx.destination);
    this.saida = compressor;
    const eco = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 0.45), ctx.sampleRate);
    for (let k = 0; k < 2; k++) {
      const e = eco.getChannelData(k);
      for (let i = 0; i < e.length; i++) e[i] = (Math.random() * 2 - 1) * (1 - i / e.length) ** 4;
    }
    const convolve = new ConvolverNode(ctx, { buffer: eco });
    const quanto = new GainNode(ctx, { gain: 0.16 });
    convolve.connect(quanto).connect(compressor);
    this.sala = convolve;
    const n = Math.floor(ctx.sampleRate * 0.4);
    const b = (this.ruido = ctx.createBuffer(1, n, ctx.sampleRate));
    const d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }
  pausar(): void { if (this.ctx instanceof AudioContext) void this.ctx.suspend(); }
  private get pronto(): boolean { return !!this.ctx && this.aceita(this.ctx); }
  private lugar(x: number, y: number, z: number, alcance = 1.5): AudioNode {
    const p = new PannerNode(this.ctx!, { panningModel: 'HRTF', refDistance: alcance, rolloffFactor: 1.2, positionX: x, positionY: y, positionZ: z });
    p.connect(this.saida!);
    p.connect(this.sala!);
    return p;
  }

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
  /** Um passo é calcanhar, um baque grave que cai de tom, e depois sola, um raspar curto. No piso duro, estala; no tapete, abafa. */
  private pisada(x: number, z: number, o: { volume: number; duro: boolean; grave: number; alcance: number; abafado?: boolean }): void {
    const { ctx, ruido } = this;
    if (!ctx || !ruido || !this.pronto) return;
    const t = ctx.currentTime + 0.002;
    const varia = 0.9 + Math.random() * 0.2;
    const lugar = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: o.abafado ? 480 : 9000 });
    lugar.connect(this.lugar(x, 0.05, z, o.alcance));
    const envelope = (volume: number, em: number, sobe: number, dura: number) => {
      const g = new GainNode(ctx, { gain: 0.0001 });
      g.gain.setValueAtTime(0.0001, em);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), em + sobe);
      g.gain.exponentialRampToValueAtTime(0.0001, em + dura);
      g.connect(lugar);
      return g;
    };
    const baque = new OscillatorNode(ctx, { type: 'sine', frequency: o.grave * varia });
    baque.frequency.setValueAtTime(o.grave * varia, t);
    baque.frequency.exponentialRampToValueAtTime(o.grave * 0.45, t + 0.07);
    baque.connect(envelope(o.volume, t, 0.004, 0.11));
    baque.start(t);
    baque.stop(t + 0.12);
    const raspa = (tipo: BiquadFilterType, corte: number, volume: number, em: number, sobe: number, dura: number) => {
      const f = new AudioBufferSourceNode(ctx, { buffer: ruido });
      f.connect(new BiquadFilterNode(ctx, { type: tipo, frequency: corte * varia, Q: 0.8 })).connect(envelope(volume, em, sobe, dura));
      f.start(em, Math.random() * 0.2, dura);
    };
    if (o.duro) raspa('bandpass', 2300, o.volume * 0.9, t, 0.001, 0.035);
    else raspa('lowpass', 520, o.volume * 0.8, t, 0.006, 0.09);
    raspa('bandpass', o.duro ? 1500 : 800, o.volume * 0.35, t + 0.055 * varia, 0.012, 0.075);
  }
  passo(x: number, z: number, barulho: number, duro = false): void {
    this.pisada(x, z, { volume: 0.2 + barulho * 0.55, duro, grave: 130, alcance: 1.5 });
  }
  item(x: number, z: number): void { this.tocar(x, 1, z, 1.6, 1500, 0.09); }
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
  golpeNoAr(x: number, z: number): void { this.tocar(x, 1.2, z, 1.3, 1900, 0.14); }
  pancada(x: number, z: number): void { this.baque(x, z, 170, 0.8, 0.16); this.tocar(x, 1.2, z, 0.8, 1700, 0.08); }
  /** O jogador levou o golpe: mais grave e mais longo que a pancada que ele dá. */
  dor(x: number, z: number): void { this.baque(x, z, 105, 1, 0.3); this.tocar(x, 1.2, z, 0.9, 900, 0.14); }
  tiro(x: number, z: number, estilo: EstiloDeFogo = 'revolver'): void {
    if (estilo === 'pregos') { this.tocar(x, 1.4, z, 1.1, 2600, 0.05); this.baque(x, z, 210, 0.35, 0.06); return; }
    if (estilo === 'besta') { this.baque(x, z, 240, 0.5, 0.12); this.tocar(x, 1.4, z, 0.8, 1500, 0.12, 0.02); return; }
    const grande = estilo === 'espingarda';
    this.tocar(x, 1.4, z, grande ? 3.6 : 3, grande ? 2100 : 3200, grande ? 0.45 : 0.3);
    this.baque(x, z, grande ? 85 : 120, 1, grande ? 0.4 : 0.25);
  }
  private baque(x: number, z: number, de: number, volume: number, duracao: number): void { this.sino(x, z, de, volume, duracao, de * 0.4, 'sine'); }
  /** Uma saída se fecha ou se abre: trava pesada, ouvida de longe. */
  mudaSaida(x: number, z: number, abriu: boolean): void { this.sino(x, z, abriu ? 392 : 294, 0.8, 1.4, abriu ? 392 : 262); this.tocar(x, 1, z, 2.4, 500, 0.3); }
  figura(x: number, z: number): void { for (const f of [82, 123]) this.sino(x, z, f, 0.35, 1.3, f * 0.97); }
  moedas(): void { [1319, 1760, 2093, 2637].forEach((f, i) => this.nota(f, i * 0.05, 0.3, 0.06)); }
  clique(x: number, z: number): void { this.tocar(x, 1.2, z, 0.4, 3000, 0.04); }
  /** `minha`: na porta do quarto onde o jogador está. As outras chegam fracas e abafadas. */
  batida(x: number, z: number, minha = true): void { for (const t of [0, 0.22, 0.44]) this.tocar(x, 1.3, z, minha ? 2.4 : 1.3, minha ? 420 : 190, 0.12, t); }
  degrau(x: number, z: number, atraso: number): void { this.tocar(x, 0.2, z, 1.2, 420, 0.1, atraso); }
  /** Cada um tem o seu passo: o Mensageiro, a sineta da farda; a Camareira, o molho de chaves e o peso; o Hóspede, os pés descalços. Através da parede, chegam abafados. */
  passoDele(tipo: TipoDeInimigo, x: number, z: number, corre: boolean, duro = false, abafado = false): void {
    const [peso, grave] = ({ camareira: [1.25, 66], cirurgiao: [1.2, 60], hospede: [0.55, 118], interno: [0.5, 126], maqueiro: [0.85, 88], mensageiro: [1, 92] } as const)[tipo];
    this.pisada(x, z, { volume: (corre ? 0.85 : 0.6) * peso, duro, grave, alcance: tipo === 'camareira' || tipo === 'cirurgiao' ? 3 : 2.4, abafado });
    if (abafado) return;
    if (tipo === 'camareira') for (const f of [3100, 3720]) this.sino(x, z, f + Math.random() * 180, 0.035, 0.12);
    if (tipo === 'mensageiro') this.sino(x, z, 2350 + Math.random() * 60, corre ? 0.09 : 0.05, 0.25);
    // as rodas da maca rangem; os instrumentos do Cirurgião tilintam
    if (tipo === 'maqueiro') this.sino(x, z, 1450 + Math.random() * 260, corre ? 0.075 : 0.045, 0.22, 1900);
    if (tipo === 'cirurgiao') for (const f of [4200, 5100]) this.sino(x, z, f + Math.random() * 300, 0.03, 0.16);
  }
  /** Outro Mensageiro no lugar do que morreu: a sineta da recepção, duas vezes. */
  chegouOutro(x: number, z: number): void { this.sino(x, z, 1568, 0.7, 1.6); setTimeout(() => this.sino(x, z, 1568, 0.7, 1.8), 350); }
  /** O alto-falante do hospital: três notas avisam, e uma mais longa marca o número (D-61). */
  chamada(): void { [784, 659, 523].forEach((f, i) => { this.nota(f, i * 0.34, 0.9, 0.12); this.nota(f * 2, i * 0.34, 0.4, 0.03); }); }
  numero(n: number): void { this.nota(988, 0, 1.4, 0.13); [...String(n).padStart(3, '0')].forEach((d, i) => { const f = 150 + Number(d) * 9; this.nota(f, 0.5 + i * 0.42, 0.34, 0.09); this.nota(f * 3.02, 0.52 + i * 0.42, 0.2, 0.03); }); }
  acabou(): void { this.nota(523, 0, 0.5, 0.06); }
  /** O sino da hora de dormir. */
  recolher(): void { for (let i = 0; i < 4; i++) { this.nota(622, i * 0.8, 2.2, 0.11); this.nota(1482, i * 0.8, 1.2, 0.035); } }
  murmura(x: number, z: number): void { for (const f of [128, 141, 119]) this.sino(x, z, f + Math.random() * 14, 0.5, 0.8, f * 0.9, 'sawtooth'); }
  grito(x: number, z: number): void { for (const f of [620, 655, 930]) this.sino(x, z, f, 0.6, 1.1, f * 1.5, 'sawtooth'); this.tocar(x, 1.5, z, 1.6, 3400, 0.4); }
  /** A porta de uma ala: o zumbido da trava e o baque. */
  trava(x: number, z: number, abriu: boolean): void { if (abriu) this.sino(x, z, 118, 0.6, 0.55, 116, 'square'); this.tocar(x, 1, z, 2.4, abriu ? 900 : 380, 0.25, abriu ? 0.4 : 0); }
  /** Teclado do cofre: cada tecla tem o seu tom. */
  tecla(n: number): void { this.nota(560 + n * 46, 0, 0.09, 0.07); }
  codigoErrado(x: number, z: number): void { for (const f of [196, 208]) this.sino(x, z, f, 0.7, 0.6, f * 0.8, 'square'); this.tocar(x, 1, z, 2.2, 700, 0.25); }
  /** Correntes, a descida e o baque da chegada. */
  elevador(x: number, z: number): void { this.sino(x, z, 74, 0.7, 1.3, 52, 'sawtooth'); for (let k = 0; k < 7; k++) this.tocar(x, 1.6, z, 0.9, 1500, 0.07, k * 0.13); this.tocar(x, 0.2, z, 3, 320, 0.35, 1.05); }
  chave(): void { [880, 1175, 1760].forEach((f, i) => this.nota(f, i * 0.09, 0.5, 0.09)); }
  destrancar(x: number, z: number): void { this.tocar(x, 1, z, 1.2, 2600, 0.04); this.tocar(x, 1, z, 2, 700, 0.09, 0.14); }
  broca(x: number, z: number): void { this.tocar(x, 0.6, z, 1.5, 2400 + Math.random() * 500, 0.16); this.baque(x, z, 190, 0.35, 0.16); }
  /** Notou algo e vem olhar: ainda dá tempo de sumir. */
  estranhou(x: number, z: number): void { this.sino(x, z, 880, 0.28, 0.5, 990); }
  /** Avisos dele, de onde ele está: ao perceber e antes de bater (D-34). */
  percebeu(x: number, z: number): void { this.sino(x, z, 1180, 0.28, 0.9); this.sino(x, z, 1251, 0.28, 0.9); }
  prepara(x: number, z: number): void { this.sino(x, z, 330, 0.45, 0.6, 620); }
  /** A regra foi quebrada: um acorde errado, sem direção. */
  regraQuebrada(): void { for (const f of [98, 104, 147, 208, 311]) this.nota(f, Math.random() * 0.08, 2.6, 0.075); }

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
  /** A música do salão, distante: toca no calmo, falha no atento e para no auge (D-153). */
  private giroDasMaquinas = 0;
  /** As lavadoras da Lavanderia, que se ouvem do Salão e de parte do corredor. */
  maquinas(x: number, z: number, dt: number): void {
    const [mx, mz] = [-18, -87.5], d = Math.hypot(x - mx, z - mz);
    if (d > 16 || (this.giroDasMaquinas -= dt) > 0) return;
    this.giroDasMaquinas = 0.42;
    this.tocar(mx, 0.6, mz, 2.6, 260, 0.4);
    this.baque(mx, mz, 58, 0.5, 0.2);
  }
  /** `festa`: no Salão, a mesma valsa toca mais alto. */
  ambiente(nivel: NivelDaAtencao, x: number, z: number, dt: number, festa = false, lugar: Lugar = 'hotel'): void {
    const { ctx } = this;
    if (!ctx || !this.pronto) return;
    if (nivel === 'atento' && (this.passosEmCima -= dt) <= 0) {
      this.passosEmCima = 7 + Math.random() * 8;
      const dx = Math.random() * 6 - 3;
      for (let i = 0; i < 5; i++) this.tocar(x + dx + i * 0.6, 4.5, z - 2, 1.3, 190, 0.2, i * 0.55);
    }
    if (ctx.currentTime < this.proxima) return;
    const tempo = 0.42;
    this.proxima = Math.max(ctx.currentTime, this.proxima) + tempo;
    const i = this.compasso++;
    if (lugar === 'hospital') {
      // o zumbido das lâmpadas e um monitor distante, que perde o ritmo no atento e fica contínuo no auge
      if (i % 3 === 0) { this.nota(100, 0, 1.4, 0.022); this.nota(201, 0, 1.3, 0.008); }
      if (nivel === 'auge') this.nota(988, 0, 0.44, 0.012);
      else if (nivel === 'atento' ? Math.sin(i * 1.7) > 0.2 : i % 4 === 0) this.nota(988, 0, 0.12, 0.02);
      return;
    }
    if (nivel === 'auge' || (nivel === 'atento' && Math.sin(i * 0.61) > 0.1)) return;
    const baixo = [131, 110, 147, 98][Math.floor(i / 6) % 4]!;
    const canto = [523, 0, 494, 440, 0, 392, 440, 0, 523, 587, 0, 440, 494, 0, 440, 392, 0, 330, 392, 0, 0, 0, 0, 0][i % 24]!;
    const torto = nivel === 'atento' ? 0.965 + Math.random() * 0.04 : 1;
    const alto = festa ? 2.6 : 1;
    this.nota((i % 3 ? baixo * 2.5 : baixo) * torto, 0, 0.5, (i % 3 ? 0.014 : 0.028) * alto);
    if (canto) this.nota(canto * torto, 0, 0.9, 0.02 * alto);
  }

  porta(x: number, z: number, abrindo: boolean): void {
    this.tocar(x, 1, z, 1.7, abrindo ? 900 : 300, abrindo ? 0.3 : 0.16);
  }

  ouvir(c: Camera): void {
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

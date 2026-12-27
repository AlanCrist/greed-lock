import type { Camera, Vector3Like } from 'three';
import { Vector3 } from 'three';
import type { NivelDaAtencao } from './regras/atencao';
import type { Item } from './regras/itens';

/** Som direcional (D-154), ainda sem arquivos: ruídos curtos, filtrados por tipo. */
export class Som {
  private ctx?: AudioContext;
  private ruido?: AudioBuffer;

  ligar(): void {
    if (this.ctx) { void this.ctx.resume(); return; }
    const ctx = (this.ctx = new AudioContext());
    const n = Math.floor(ctx.sampleRate * 0.4);
    const b = (this.ruido = ctx.createBuffer(1, n, ctx.sampleRate));
    const d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }
  pausar(): void { void this.ctx?.suspend(); }

  private tocar(x: number, y: number, z: number, volume: number, corte: number, duracao: number, atraso = 0): void {
    const { ctx, ruido } = this;
    if (!ctx || !ruido || ctx.state !== 'running') return;
    const t = ctx.currentTime + atraso;
    const fonte = new AudioBufferSourceNode(ctx, { buffer: ruido });
    const filtro = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: corte * (0.9 + Math.random() * 0.2) });
    const ganho = new GainNode(ctx, { gain: volume });
    ganho.gain.setValueAtTime(volume, t);
    ganho.gain.exponentialRampToValueAtTime(0.0001, t + duracao);
    const lugar = new PannerNode(ctx, { panningModel: 'HRTF', refDistance: 1.5, rolloffFactor: 1.3, positionX: x, positionY: y, positionZ: z });
    fonte.connect(filtro).connect(ganho).connect(lugar).connect(ctx.destination);
    fonte.start(t, 0, duracao);
  }
  passo(x: number, z: number, barulho: number): void { this.tocar(x, 0, z, 0.15 + barulho * 0.7, 420, 0.13); }
  item(x: number, z: number): void { this.tocar(x, 1, z, 0.35, 1500, 0.09); }
  /** Um som por nível: quanto mais raro, mais notas e mais longo. Não tem direção: é um aviso para o jogador. */
  revelar(nivel: Item['nivel']): void {
    const notas: Record<Item['nivel'], number[]> = {
      Kit: [220], C: [262], B: [392, 494], A: [440, 554, 659], S: [523, 659, 784, 1047], 'S+': [523, 659, 784, 1047, 1319, 1568],
    };
    const raro = nivel === 'S' || nivel === 'S+';
    const intervalo = nivel === 'S+' ? 0.11 : 0.075;
    notas[nivel].forEach((f, i, todas) => {
      const ultima = i === todas.length - 1;
      this.nota(f, i * intervalo, raro && ultima ? 1.6 : 0.22, raro ? 0.16 : 0.1);
      if (nivel === 'S+') this.nota(f / 2, i * intervalo, ultima ? 1.8 : 0.3, 0.1);
    });
    if (nivel === 'S+') for (const f of [1047, 1319, 1568, 2093]) this.nota(f, 0.72, 2, 0.06);
  }
  private nota(frequencia: number, atraso: number, duracao: number, volume: number): void {
    const { ctx } = this;
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime + atraso;
    const o = new OscillatorNode(ctx, { type: 'triangle', frequency: frequencia });
    const g = new GainNode(ctx, { gain: 0 });
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duracao);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + duracao);
  }
  golpeNoAr(x: number, z: number): void { this.tocar(x, 1.2, z, 0.35, 1900, 0.12); }
  pancada(x: number, z: number): void { this.tocar(x, 1.2, z, 1.1, 260, 0.2); this.tocar(x, 1.2, z, 0.5, 1400, 0.06); }
  tiro(x: number, z: number): void { this.tocar(x, 1.4, z, 2.6, 2600, 0.38); this.tocar(x, 1.4, z, 2, 180, 0.4); }
  clique(x: number, z: number): void { this.tocar(x, 1.2, z, 0.4, 3000, 0.04); }
  batida(x: number, z: number): void { for (const t of [0, 0.22, 0.44]) this.tocar(x, 1.3, z, 1.2, 330, 0.12, t); }
  /** Passos do Mensageiro: mais secos que os do jogador, com a sineta da farda. */
  passoDele(x: number, z: number, corre: boolean): void {
    this.tocar(x, 0, z, corre ? 1 : 0.6, 750, 0.09);
    this.sino(x, z, 2350 + Math.random() * 60, corre ? 0.09 : 0.05, 0.25);
  }
  /** Avisos dele, de onde ele está: ao perceber e antes de bater (D-34). */
  percebeu(x: number, z: number): void { this.sino(x, z, 1180, 0.5, 0.9); this.sino(x, z, 1251, 0.5, 0.9); }
  prepara(x: number, z: number): void { this.sino(x, z, 330, 0.55, 0.6, 620); }
  /** A regra foi quebrada: um acorde errado, sem direção. */
  regraQuebrada(): void { for (const f of [98, 104, 147, 208, 311]) this.nota(f, Math.random() * 0.08, 2.6, 0.12); }

  private sino(x: number, z: number, frequencia: number, volume: number, duracao: number, ate = frequencia): void {
    const { ctx } = this;
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const o = new OscillatorNode(ctx, { type: 'triangle', frequency: frequencia });
    o.frequency.exponentialRampToValueAtTime(ate, t + duracao);
    const g = new GainNode(ctx, { gain: volume });
    g.gain.exponentialRampToValueAtTime(0.0001, t + duracao);
    const lugar = new PannerNode(ctx, { panningModel: 'HRTF', refDistance: 1.5, rolloffFactor: 1.1, positionX: x, positionY: 1.4, positionZ: z });
    o.connect(g).connect(lugar).connect(ctx.destination);
    o.start(t);
    o.stop(t + duracao);
  }

  private compasso = 0;
  private proxima = 0;
  private passosEmCima = 6;
  /** A música do salão, distante: toca no calmo, falha no atento e para no auge (D-153). */
  ambiente(nivel: NivelDaAtencao, x: number, z: number, dt: number): void {
    const { ctx } = this;
    if (!ctx || ctx.state !== 'running') return;
    if (nivel === 'atento' && (this.passosEmCima -= dt) <= 0) {
      this.passosEmCima = 7 + Math.random() * 8;
      const dx = Math.random() * 6 - 3;
      for (let i = 0; i < 5; i++) this.tocar(x + dx + i * 0.6, 4.5, z - 2, 1.3, 190, 0.2, i * 0.55);
    }
    if (ctx.currentTime < this.proxima) return;
    const tempo = 0.42;
    this.proxima = Math.max(ctx.currentTime, this.proxima) + tempo;
    const i = this.compasso++;
    if (nivel === 'auge' || (nivel === 'atento' && Math.sin(i * 0.61) > 0.1)) return;
    const baixo = [131, 110, 147, 98][Math.floor(i / 6) % 4]!;
    const canto = [523, 0, 494, 440, 0, 392, 440, 0, 523, 587, 0, 440, 494, 0, 440, 392, 0, 330, 392, 0, 0, 0, 0, 0][i % 24]!;
    const torto = nivel === 'atento' ? 0.965 + Math.random() * 0.04 : 1;
    this.nota((i % 3 ? baixo * 2.5 : baixo) * torto, 0, 0.5, i % 3 ? 0.008 : 0.016);
    if (canto) this.nota(canto * torto, 0, 0.9, 0.012);
  }

  porta(x: number, z: number, abrindo: boolean): void {
    this.tocar(x, 1, z, 0.8, abrindo ? 900 : 300, abrindo ? 0.3 : 0.16);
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

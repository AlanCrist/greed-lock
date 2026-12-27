import type { Camera, Vector3Like } from 'three';
import { Vector3 } from 'three';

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

  private tocar(x: number, y: number, z: number, volume: number, corte: number, duracao: number): void {
    const { ctx, ruido } = this;
    if (!ctx || !ruido || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const fonte = new AudioBufferSourceNode(ctx, { buffer: ruido });
    const filtro = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: corte * (0.9 + Math.random() * 0.2) });
    const ganho = new GainNode(ctx, { gain: volume });
    ganho.gain.exponentialRampToValueAtTime(0.0001, t + duracao);
    const lugar = new PannerNode(ctx, { panningModel: 'HRTF', refDistance: 1.5, rolloffFactor: 1.3, positionX: x, positionY: y, positionZ: z });
    fonte.connect(filtro).connect(ganho).connect(lugar).connect(ctx.destination);
    fonte.start(t, 0, duracao);
  }
  passo(x: number, z: number, barulho: number): void { this.tocar(x, 0, z, 0.15 + barulho * 0.7, 420, 0.13); }
  item(x: number, z: number): void { this.tocar(x, 1, z, 0.35, 1500, 0.09); }
  achado(x: number, z: number): void { this.tocar(x, 1, z, 0.25, 700, 0.12); }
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

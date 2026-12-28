/** As músicas do jogo (D-213): compostas aqui, em notas, e tocadas por instrumentos também calculados aqui. */
export type Tema = 'capa' | 'radio' | 'valsa' | 'valsaGrave' | 'fundo';
export type Trecho = 'saiu' | 'morreu' | 'regra' | 'montou';
type Instrumento = 'caixinha' | 'piano' | 'sanfona' | 'baixo' | 'sino' | 'coro';
interface Voz { com: Instrumento; volume: number; notas: string }
interface Peca { tempo: number; oitava?: number; vozes: Voz[] }

/** `C5:2` é um dó de dois tempos; `.` é silêncio; `C3+E3` soam juntas. */
interface Nota { em: number; dura: number; sons: number[] }
const SEMITOM: Record<string, number> = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
export const frequencia = (n: string): number => {
  const [, letra, sinal, oitava] = /^([A-G])([#b]?)(\d)$/.exec(n)!;
  return 440 * 2 ** ((SEMITOM[letra!]! + (sinal === '#' ? 1 : sinal === 'b' ? -1 : 0)) / 12 + Number(oitava) - 4);
};
export function ler(notas: string): { notas: Nota[]; total: number } {
  let em = 0;
  const lidas = notas.trim().split(/\s+/).flatMap((t) => {
    const [som, d] = t.split(':') as [string, string?], dura = Number(d ?? 1), nota = { em, dura, sons: som === '.' ? [] : som.split('+').map(frequencia) };
    em += dura;
    return nota.sons.length ? [nota] : [];
  });
  return { notas: lidas, total: em };
}

/** Baixo e as duas notas de cima de cada acorde. */
const ACORDES: Record<string, [string, string]> = {
  C: ['C3', 'E4+G4'], Am: ['A2', 'C4+E4'], Dm: ['D3', 'F4+A4'], G: ['G2', 'B3+F4'], F: ['F2', 'A3+C4'], E: ['E2', 'G#3+D4'],
};
const valsa = (acordes: string): { baixo: string; tum: string } => {
  const l = acordes.split(' ').map((a) => ACORDES[a]!);
  return { baixo: l.map(([b]) => `${b}:3`).join(' '), tum: l.map(([, p]) => `.:1 ${p}:1 ${p}:1`).join(' ') };
};
const DA_VALSA = valsa('C C Am Am Dm Dm G G C C Am Am Dm Dm G G Am Am F F Dm E Am Am C C Am Am Dm E Am Am');
const CANTO = 'C5:2 B4 A4:2 G4 A4:2 C5 D5:2 A4 B4:2 A4 G4:2 E4 G4:3 .:3'
  + ' C5:2 B4 A4:2 G4 A4:2 C5 D5:2 F5 E5:2 D5 B4:2 D5 G4:3 .:3'
  + ' E5:2 D5 C5:2 B4 A4:3 C5:2 E5 D5:2 C5 B4:2 G#4 A4:3 .:3'
  + ' C5:2 B4 A4:2 G4 A4:2 C5 E5:2 C5 D5:2 F5 E5:2 G#4 A4:3 .:3';

const PECAS: Record<Tema, Peca> = {
  // seis por oito, lento: uma caixinha de música sobre um coro
  capa: {
    tempo: 0.4, vozes: [
      { com: 'caixinha', volume: 0.5, notas: 'D4 A4 F4 D5 A4 F4 F4 C5 A4 F5 C5 A4 G4 D5 Bb4 G5 D5 Bb4 A4 E5 C#5 A5 E5 C#5 D4 A4 F4 D5 A4 F4 Bb3 F4 D4 Bb4 F4 D4 G4 D5 Bb4 G5 D5 Bb4 A3 E4 C#4 A4 E4 C#4' },
      { com: 'coro', volume: 0.42, notas: 'D3+A3:6 F3+C4:6 G3+Bb3:6 A3+E4:6 D3+A3:6 Bb2+F3:6 G2+D3:6 A2+C#4:6' },
      { com: 'baixo', volume: 0.5, notas: 'D2:6 F2:6 G2:6 A2:6 D2:6 Bb2:6 G2:6 A2:6' },
      { com: 'piano', volume: 0.55, notas: '.:48 A4:4 D5:2 F5:4 E5:2 D5:4 Bb4:2 A4:6 A4:4 D5:2 F5:4 G5:2 D5:3 Bb4:3 C#5:6' },
    ],
  },
  radio: {
    tempo: 0.5, vozes: [
      { com: 'baixo', volume: 0.7, notas: 'F2 A2 C3 E3 D3 A2 F2 D2 G2 Bb2 D3 F3 C3 G2 E2 C2 F2 A2 C3 E3 D3 A2 F2 D2 G2 Bb2 C3 E2 F2 C3 F2 . Bb2 D3 F3 D3 F2 A2 C3 A2 G2 Bb2 D3 G2 C3 Bb2 A2 G2' },
      { com: 'piano', volume: 0.34, notas: '. A3+C4+E4 . A3+C4+E4 . F3+A3+C4 . F3+A3+C4 . Bb3+D4+F4 . Bb3+D4+F4 . Bb3+E4+G4 . Bb3+E4+G4 . A3+C4+E4 . A3+C4+E4 . F3+A3+C4 . F3+A3+C4 . Bb3+D4+F4 . Bb3+E4+G4 . A3+C4+D4 . . . Bb3+D4+G4 . Bb3+D4+G4 . A3+C4+F4 . A3+C4+F4 . Bb3+D4+F4 . Bb3+D4+F4 . Bb3+E4+G4 . Bb3+E4+G4' },
      { com: 'sanfona', volume: 0.42, notas: 'A4:1.5 C5:.5 D5 C5 A4:1.5 F4:.5 A4:2 Bb4:1.5 D5:.5 F5 D5 C5:3 . A4:1.5 C5:.5 D5 F5 D5:1.5 C5:.5 A4:2 Bb4 A4 G4 E4 F4:3 . D5:2 Bb4:2 C5:2 A4:2 Bb4 A4 G4:2 C5:3 .' },
    ],
  },
  valsa: {
    tempo: 0.42, vozes: [
      { com: 'baixo', volume: 0.55, notas: DA_VALSA.baixo }, { com: 'sanfona', volume: 0.2, notas: DA_VALSA.tum }, { com: 'caixinha', volume: 0.75, notas: CANTO },
    ],
  },
  valsaGrave: {
    tempo: 0.58, oitava: -7 / 12, vozes: [
      { com: 'baixo', volume: 0.7, notas: DA_VALSA.baixo }, { com: 'piano', volume: 0.22, notas: DA_VALSA.tum }, { com: 'sanfona', volume: 0.6, notas: CANTO },
    ],
  },
  // a valsa que sobrou: três notas de cada vez, sobre um coro que nunca resolve
  fundo: {
    tempo: 1.1, vozes: [
      { com: 'coro', volume: 0.7, notas: 'D2+A2:8 Eb2+Bb2:8 D2+Ab2:8 C#2+A2:8' }, { com: 'baixo', volume: 0.5, notas: 'D2:4 .:4 Eb2:4 .:4 D2:4 .:4 C#2:4 .:4' },
      { com: 'sino', volume: 0.34, notas: '.:4 C5 .:.5 B4:.5 A4:6 .:6 E4 .:.5 F4:.5 E4:6 .:6' }, { com: 'caixinha', volume: 0.14, notas: '.:21 C6 B5 A5 .:24 G#5 .:15' },
    ],
  },
};
const TRECHOS: Record<Trecho, Peca> = {
  saiu: { tempo: 0.2, vozes: [{ com: 'caixinha', volume: 0.8, notas: 'C5 E5 G5 C6 . B5 C6:6' }, { com: 'piano', volume: 0.6, notas: 'C3+G3:2 F3+A3:2 G3+B3:2 C3+E4+G4:7' }, { com: 'coro', volume: 0.4, notas: '.:4 G3+D4:2 C4+E4+G4:8' }] },
  morreu: { tempo: 0.55, vozes: [{ com: 'sino', volume: 0.6, notas: 'A4 G4 F4 E4:5' }, { com: 'coro', volume: 0.7, notas: 'A2+E3:2 F2+C3:2 E2+B2+F3:5' }, { com: 'baixo', volume: 0.7, notas: 'A2:2 F2:2 E2:5' }] },
  // a caixa montada: a caixinha de música sobe e fecha com um brilho
  montou: { tempo: 0.16, vozes: [{ com: 'caixinha', volume: 0.85, notas: 'G4 C5 E5 G5 E5 G5 C6:2 E6:5' }, { com: 'piano', volume: 0.55, notas: 'C3+E3:2 F3+A3:2 G3+B3:2 C3+G3+E4:7' }, { com: 'sino', volume: 0.22, notas: '.:6 C6:7' }] },
  regra: { tempo: 0.12, vozes: [{ com: 'sino', volume: 0.55, notas: 'C#4:4 D4:8' }, { com: 'coro', volume: 0.75, notas: 'G2+C#3+D3:14' }] },
};
export const TODAS: Record<Tema | Trecho, Peca> = { ...PECAS, ...TRECHOS };

/** Uma nota de cada instrumento, em lá de 220 Hz; as outras saem dela, mais rápida ou mais lenta. */
const BASE = 220;
const TIMBRES: Record<Instrumento, { segundos: number; partes: [number, number, number][]; ataque: number; preso?: boolean }> = {
  // [múltiplo, volume, segundos até sumir]
  caixinha: { segundos: 2.4, ataque: 0.002, partes: [[2, 0.6, 1.1], [4, 0.14, 0.5], [6.02, 0.12, 0.25], [11.1, 0.05, 0.08]] },
  piano: { segundos: 2.6, ataque: 0.004, partes: [[1, 0.5, 1.4], [2.001, 0.28, 0.9], [3.003, 0.14, 0.6], [4.01, 0.09, 0.4], [5.02, 0.05, 0.25], [6.04, 0.03, 0.2]] },
  baixo: { segundos: 2.2, ataque: 0.01, partes: [[1, 0.7, 0.9], [2, 0.2, 0.5], [3, 0.08, 0.2]] },
  sino: { segundos: 4, ataque: 0.003, partes: [[0.5, 0.2, 3], [1, 0.4, 2.4], [1.19, 0.16, 1.8], [1.5, 0.1, 1.4], [2, 0.2, 1.2], [2.74, 0.12, 0.7], [4.1, 0.05, 0.4]] },
  sanfona: { segundos: 2.25, ataque: 0.05, preso: true, partes: [[1, 0.3, 0], [1.004, 0.24, 0], [2, 0.18, 0], [3, 0.12, 0], [3.012, 0.08, 0], [4, 0.06, 0], [5, 0.04, 0]] },
  coro: { segundos: 4.7, ataque: 0.5, preso: true, partes: [[0.997, 0.26, 0], [1, 0.26, 0], [1.004, 0.26, 0], [2.003, 0.1, 0], [2.99, 0.05, 0]] },
};
const NOTAS = new Map<Instrumento, AudioBuffer>();
function notaDe(qual: Instrumento): AudioBuffer {
  const pronta = NOTAS.get(qual);
  if (pronta) return pronta;
  const T = 32000, { segundos, partes, ataque, preso } = TIMBRES[qual], b = new AudioBuffer({ length: T * segundos, sampleRate: T, numberOfChannels: 1 }), d = b.getChannelData(0);
  // quem não some sozinho fica em volta: cada parte dá um número inteiro de ciclos por volta, e a emenda não estala
  const volta = segundos - ataque - 0.2, afina = (f: number) => (preso ? Math.round(f * volta) / volta : f);
  for (const [k, v, some] of partes) for (let i = 0, w = (2 * Math.PI * afina(BASE * k)) / T; i < d.length; i++) d[i]! += Math.sin(w * i + k) * v * (some ? Math.exp((-3 * i) / T / some) : 1);
  for (let i = 0; i < ataque * T; i++) d[i]! *= i / (ataque * T);
  NOTAS.set(qual, b);
  return b;
}

/** Quanto se escreve à frente do relógio do som, em segundos. */
const ADIANTE = 0.35;
interface Tocando { tema: Tema; volume?: number; corte?: number; ganho: GainNode; filtro: BiquadFilterNode; vozes: { voz: Voz; notas: Nota[]; total: number; i: number; volta: number }[]; inicio: number; peca: Peca }
export interface Jeito { volume?: number; /** Corta o que está acima, em Hz: a música que vem de longe. */ corte?: number; /** Falha e desafina, no lugar atento (D-153). */ falha?: boolean; /** De onde sai, se sai de algum lugar. */ de?: { x: number; y: number; z: number } }

export class Musica {
  private agora?: Tocando;
  private jeito: Jeito = {};
  constructor(private ctx: BaseAudioContext, private saida: AudioNode) {}
  get tema(): Tema | undefined { return this.agora?.tema; }

  /** A mesma música continua de onde está; outra entra enquanto esta some. */
  tocar(tema: Tema | undefined, jeito: Jeito = {}): void {
    const { ctx } = this, t = ctx.currentTime;
    this.jeito = jeito;
    if (this.agora?.tema !== tema) {
      if (this.agora) { const { ganho } = this.agora; ganho.gain.cancelScheduledValues(t); ganho.gain.setTargetAtTime(0, t, 0.25); setTimeout(() => ganho.disconnect(), 3000); }
      this.agora = undefined;
      if (!tema) return;
      const ganho = new GainNode(ctx, { gain: 0 }), filtro = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: jeito.corte ?? 12000 }), peca = PECAS[tema];
      let entrada: AudioNode = filtro;
      // o alto-falante pequeno do rádio não tem graves
      if (tema === 'radio') entrada = filtro.connect(new BiquadFilterNode(ctx, { type: 'highpass', frequency: 330 }));
      const fim = entrada.connect(ganho);
      (jeito.de ? fim.connect(new PannerNode(ctx, { panningModel: 'HRTF', refDistance: 1.6, positionX: jeito.de.x, positionY: jeito.de.y, positionZ: jeito.de.z })) : fim).connect(this.saida);
      this.agora = { tema, ganho, filtro, peca, inicio: t + 0.1, vozes: peca.vozes.map((voz) => ({ voz, ...ler(voz.notas), i: 0, volta: 0 })) };
    }
    const { agora: a } = this, { volume = 1, corte = 12000 } = jeito;
    if (!a) return;
    if (a.volume !== volume) a.ganho.gain.setTargetAtTime((a.volume = volume), t, 0.4);
    if (a.corte !== corte) a.filtro.frequency.setTargetAtTime((a.corte = corte), t, 0.4);
    this.escrever(a);
  }
  private escrever(a: Tocando): void {
    const { ctx, jeito } = this, ate = ctx.currentTime + ADIANTE, { tempo } = a.peca;
    for (const v of a.vozes) for (;;) {
      const n = v.notas[v.i]!, batida = v.volta * v.total + n.em, em = a.inicio + batida * tempo;
      if (em > ate) break;
      if (++v.i === v.notas.length) { v.i = 0; v.volta++; }
      // atrasada demais: o jogo travou por um instante
      if (em < ctx.currentTime - 0.1 || (jeito.falha && Math.sin(batida * 0.61) > 0.1)) continue;
      const torto = jeito.falha ? 0.965 + Math.random() * 0.04 : 1;
      for (const f of n.sons) this.nota(v.voz.com, f * torto * 2 ** (a.peca.oitava ?? 0), em, n.dura * tempo, v.voz.volume, a.filtro);
    }
  }
  /** Um trecho curto, inteiro de uma vez. */
  trecho(nome: Trecho, volume = 1): void {
    const { ctx } = this, p = TRECHOS[nome], ganho = new GainNode(ctx, { gain: volume });
    ganho.connect(this.saida);
    for (const v of p.vozes) for (const n of ler(v.notas).notas) for (const f of n.sons) this.nota(v.com, f, ctx.currentTime + 0.03 + n.em * p.tempo, n.dura * p.tempo, v.volume, ganho);
  }
  private nota(com: Instrumento, f: number, em: number, dura: number, volume: number, para: AudioNode): void {
    const { ctx } = this, { preso, ataque } = TIMBRES[com], t = Math.max(em, ctx.currentTime), rapidez = f / BASE;
    const fonte = new AudioBufferSourceNode(ctx, { buffer: notaDe(com), playbackRate: rapidez, loop: !!preso, loopStart: ataque + 0.2, loopEnd: TIMBRES[com].segundos });
    const g = new GainNode(ctx, { gain: preso ? 0 : volume * 0.3 }), fim = t + dura, some = preso ? Math.min(0.5, 0.06 + ataque) : 0.25;
    if (preso) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(volume * 0.3, t + ataque); }
    g.gain.setTargetAtTime(0, preso ? Math.max(t + ataque, fim - 0.05) : fim + 0.35, some / 2);
    fonte.connect(g).connect(para);
    fonte.start(t);
    fonte.stop(fim + 0.4 + some * 3);
  }
}

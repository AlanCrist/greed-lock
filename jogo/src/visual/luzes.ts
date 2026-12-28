import * as T from 'three';
import type { Ponto } from '../regras/geometria';
import type { NivelDaAtencao } from '../regras/atencao';
import type { Andar } from '../regras/mapa';
import type { Lampada } from './cenario';
import { opcoes } from '../opcoes';
import { LUMINOSO } from './quadrinho';

const VAGAS = 6;
const CORES: Record<Andar, { luz: number; ceu: number; chao: number; ar: number }> = {
  1: { luz: 0xffd3a0, ceu: 0xa89a88, chao: 0x30261f, ar: 0x1c110b },
  2: { luz: 0xb8ffd0, ceu: 0x7f9a90, chao: 0x1f2a28, ar: 0x0c1614 },
  3: { luz: 0xff9c84, ceu: 0x9a7670, chao: 0x2c1819, ar: 0x180809 },
  4: { luz: 0xe6fff0, ceu: 0x9aaaa4, chao: 0x2a322e, ar: 0x0f1816 },
  5: { luz: 0xe8f4b8, ceu: 0x8c9478, chao: 0x26291c, ar: 0x11140b },
  6: { luz: 0xffcfa0, ceu: 0x84776a, chao: 0x241c18, ar: 0x120d0a },
};

/** Só as lâmpadas mais próximas acendem. O custo é fixo, qualquer que seja o tamanho do hotel. */
export class Luzes {
  private vagas: { luz: T.PointLight; lampada?: Lampada | undefined }[];
  private ceu = new T.HemisphereLight(0xa89a88, 0x30261f, 2);
  private escuro = 0;
  private sombra = new T.DirectionalLight(0xffb866, 0.5);

  private neblina = new T.FogExp2(0x1c110b, 0.045);
  constructor(private cena: T.Scene, private lampadas: readonly Lampada[]) {
    this.vagas = Array.from({ length: VAGAS }, () => ({ luz: new T.PointLight(0xffd3a0, 0, 8.5, 1.6) }));
    cena.add(...this.vagas.map((v) => v.luz));
    cena.add(this.ceu);
    cena.fog = this.neblina;
    this.andar(1);
    const s = this.sombra;
    s.castShadow = true;
    s.shadow.mapSize.set(512, 512);
    Object.assign(s.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 0.1, far: 5 });
    s.shadow.bias = -0.004;
    s.shadow.normalBias = 0.03;
    cena.add(s, s.target);
  }

  /** A cor da luz muda com a profundidade: quente na entrada, esverdeada e fria no meio, vermelha no fundo (D-141). */
  andar(a: Andar): void {
    const { luz, ceu, chao, ar } = CORES[a];
    for (const v of this.vagas) { v.luz.color.set(luz); v.luz.intensity = 0; v.lampada = undefined; }
    this.ceu.color.set(ceu);
    this.ceu.groundColor.set(chao);
    this.neblina.color.set(ar);
    this.cena.background = new T.Color(ar);
  }

  /** `visiveis`: áreas que o jogador pode ver de onde está. */
  atualizar(p: Ponto, visiveis: ReadonlySet<string>, nivel: NivelDaAtencao, aviso: number, tempo: number, dt: number): void {
    // os sinais da atenção (D-153): no atento, luzes falham; no auge, quase tudo se apaga
    this.escuro += ((nivel === 'auge' ? 1 : nivel === 'atento' ? 0.3 : 0) - this.escuro) * (1 - Math.exp(-dt * 1.5));
    const brilho = opcoes.brilho / 100;
    this.ceu.intensity = (2 - this.escuro * 1.25) * brilho;
    LUMINOSO.color.setScalar(1 - this.escuro * 0.72);
    // ao quebrar uma regra, as luzes engasgam juntas por um segundo
    const engasgo = opcoes.menosLuzes ? 1 - Math.min(1, aviso) * 0.5 : aviso > 0.75 && Math.sin(tempo * 34) + Math.sin(tempo * 13) > -0.3 ? 0.05 : 1;
    LUMINOSO.color.multiplyScalar(engasgo < 0.5 ? 0.35 : engasgo);
    const quer = this.lampadas
      .filter((l) => visiveis.has(l.area) && !l.apagada)
      .map((l) => ({ l, d: Math.hypot(l.x - p.x, l.z - p.z) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, VAGAS)
      .map((x) => x.l);
    const emUso = new Set(this.vagas.map((v) => v.lampada));
    const espera = quer.filter((l) => !emUso.has(l));
    for (const v of this.vagas) {
      const fica = v.lampada !== undefined && quer.includes(v.lampada);
      if (!fica && v.luz.intensity < 0.05) {
        v.lampada = espera.shift();
        if (v.lampada) v.luz.position.set(v.lampada.x, v.lampada.y, v.lampada.z);
      }
      const alvo = v.lampada && quer.includes(v.lampada) ? v.lampada.forca * falha(v.lampada, nivel, tempo) * engasgo * brilho : 0;
      v.luz.intensity += (alvo - v.luz.intensity) * (1 - Math.exp(-dt * (nivel === 'calmo' || opcoes.menosLuzes ? 9 : aviso > 0.75 ? 60 : 22)));
    }
    this.sombra.position.set(p.x + 0.7, 2.95, p.z + 0.5);
    this.sombra.target.position.set(p.x, 0, p.z);
  }
}

/** Quanto a lâmpada acende agora, de 0 a 1. Cada uma falha a seu tempo, e algumas ficam apagadas. */
function falha(l: Lampada, nivel: NivelDaAtencao, t: number): number {
  if (nivel === 'calmo' || l.fixa) return 1;
  const sorte = Math.abs(Math.sin(l.x * 12.9 + l.z * 78.2) * 43758.5) % 1;
  if (sorte < (nivel === 'auge' ? 0.65 : 0.25)) return 0;
  const pisca = !opcoes.menosLuzes && Math.sin(t * 1.3 + sorte * 40) > 0.72 && Math.sin(t * 31 + sorte * 9) > -0.2;
  return pisca ? 0.1 : nivel === 'auge' ? 0.45 : 0.9;
}

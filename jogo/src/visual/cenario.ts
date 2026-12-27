import * as T from 'three';
import { ALTURA, AREAS, CAIXAS_DAS_PAREDES, CORREDOR, ESPESSURA, GUICHE, GUICHES, MOVEIS, PORTA, QUARTOS, SAGUAO, type Movel } from '../regras/mapa';
import { arrumado, type EstadoDoQuarto } from '../regras/quartos';
import { TEMAS, type Recipiente } from '../regras/recipientes';
import { Construtor, letreiro } from './quadrinho';

const COR = { parede: 0x27433f, faixa: 0x305049, madeira: 0x5a3a2a, escura: 0x3a241a, ouro: 0xa8843c, creme: 0xe8e2d4, tapete: 0x5a2429, teto: 0xb7a88c, porta: 0x6a4030, painel: 0x4f2d20 };
const COLCHAS = [0x39607a, 0x7a3b3b, 0x5f6a3a, 0x6a4a6a];

/** Uma lâmpada do cenário. `area` evita gastar luz em um quarto que não se vê. */
export interface Lampada { x: number; y: number; z: number; area: string; forca: number }

/** A mala do Mensageiro: a mesma na mão dele e no chão. */
export function mala(c: Construtor, x: number, y: number, z: number, deitada = false): Construtor {
  const giro: [number, number, number] = deitada ? [0, 0.4, Math.PI / 2] : [0, 0, 0];
  return c.caixa(0.2, 0.42, 0.62, 0x7a3b3b, x, y, z, { giro })
    .caixa(0.215, 0.44, 0.05, COR.escura, x, y, z, { giro, traco: 0 })
    .caixa(0.03, 0.05, 0.18, COR.ouro, x + (deitada ? -0.23 * Math.cos(0.4) : 0), y + (deitada ? 0 : 0.23), z + (deitada ? 0.23 * Math.sin(0.4) : 0), { giro });
}

export class Cenario {
  readonly grupo = new T.Group();
  readonly lampadas: Lampada[] = [];
  private portas = new Map<number, { folha: T.Group; fresta: T.Mesh; feita: T.Group; desfeita: T.Group }>();

  /** Partes que se abrem, na mesma ordem dos recipientes. `t` vai de 0, fechado, a 1. */
  private tampas: { t: number; abrir: (t: number) => void }[] = [];
  /** Portas que não estavam ali: só no auge da atenção (D-153). Não abrem nem têm número. */
  readonly intrusas = new T.Group();
  /** Placa de cada saída, acesa e apagada. */
  private placas: [T.Object3D, T.Object3D][] = [];
  private montes = new Map<number, T.Group>();
  /** Cada guichê, aberto e fechado. */
  private guiches: [T.Group, T.Group][] = [];

  constructor() {
    const c = new Construtor();
    this.pisos(c);
    this.paredes(c);
    this.saguao(c);
    for (const m of MOVEIS) {
      this.movel(c, m);
      if (m.tipo in TEMAS) this.tampa(m);
    }
    this.arandelas(c);
    this.quartos(c);
    this.portasIntrusas();
    for (const g of GUICHES) this.guiche(g);
    c.montar(this.grupo, false);
  }

  atualizar(es: readonly EstadoDoQuarto[], rs: readonly Recipiente[], saida: number, dt: number): void {
    this.atualizarRecipientes(es, rs, dt);
    this.placas.forEach(([aberta, fechada], i) => { aberta.visible = i === saida; fechada.visible = i !== saida; });
    for (const e of es) {
      const p = this.portas.get(e.quarto.numero)!;
      const suave = e.abertura * e.abertura * (3 - 2 * e.abertura);
      p.folha.rotation.y = e.quarto.lado * suave * 3.09;
      const pronto = arrumado(e);
      p.fresta.visible = pronto;
      // a cama só muda quando ninguém pode ver
      if (pronto) { p.feita.visible = true; p.desfeita.visible = false; }
    }
  }

  private atualizarRecipientes(es: readonly EstadoDoQuarto[], rs: readonly Recipiente[], dt: number): void {
    const noChao = new Set<number>();
    for (const r of rs) {
      if (r.tipo === 'chao' || r.tipo === 'malas') {
        noChao.add(r.id);
        if (!this.montes.has(r.id)) this.montes.set(r.id, this.monte((r.caixa.x0 + r.caixa.x1) / 2, (r.caixa.z0 + r.caixa.z1) / 2, r.tipo === 'malas'));
        continue;
      }
      const p = this.tampas[r.id];
      if (!p) continue;
      // o hotel arruma o quarto e fecha tudo (D-161)
      const quarto = es.find((e) => e.quarto.numero === r.quarto);
      const alvo = r.aberto && !(quarto && arrumado(quarto)) ? 1 : 0;
      if (p.t === alvo) continue;
      p.t += Math.max(-dt * 4, Math.min(dt * 4, alvo - p.t));
      p.abrir(p.t * p.t * (3 - 2 * p.t));
    }
    for (const [id, g] of this.montes) {
      if (noChao.has(id)) continue;
      this.grupo.remove(g);
      g.traverse((o) => { if (o instanceof T.Mesh) o.geometry.dispose(); });
      this.montes.delete(id);
    }
  }

  /** Trouxa provisória para o que foi largado. */
  private monte(x: number, z: number, malas: boolean): T.Group {
    const g = new T.Group();
    if (malas) mala(new Construtor(), 0, 0.1, 0, true).montar(g, false);
    else new Construtor().esfera(0.19, 0xa8682f, 0, 0.14, 0, { escala: [1, 0.8, 1] }).cilindro(0.09, 0.05, 0.1, 0x7a4a20, 0, 0.32, 0).montar(g, false);
    g.position.set(x, 0, z);
    this.grupo.add(g);
    return g;
  }

  private tampa(m: Movel): void {
    const { x, z, largura: l, profundidade: p, altura: a, lado } = m;
    const parte = (px: number, py: number, pz: number, monta: (c: Construtor) => void): T.Group => {
      const g = new T.Group();
      g.position.set(px, py, pz);
      const c = new Construtor();
      monta(c);
      c.montar(g, false);
      this.grupo.add(g);
      return g;
    };
    let abrir: (t: number) => void = () => {};
    if (m.tipo === 'guardaRoupa') {
      const folhas = [-1, 1].map((d) => parte(x + d * (l / 2 - 0.03), a / 2, z - p / 2 - 0.02, (c) => {
        const f = l / 2 - 0.05;
        c.caixa(f, a - 0.25, 0.04, COR.porta, (-d * f) / 2, 0, 0).esfera(0.03, COR.ouro, -d * (f - 0.08), 0, -0.04);
      }));
      abrir = (t) => folhas.forEach((f, i) => (f.rotation.y = (i ? -1 : 1) * t * 1.9));
    } else if (m.tipo === 'frigobar') {
      const g = parte(x - lado * (l / 2 + 0.03), a / 2, z + p / 2, (c) => c.caixa(0.06, a - 0.04, p, 0xc9c2ae, 0, 0, -p / 2).caixa(0.03, 0.3, 0.04, 0x8b8f94, -lado * 0.05, 0.12, -p + 0.1));
      abrir = (t) => (g.rotation.y = lado * t * 1.8);
    } else if (m.tipo === 'criadoMudo') {
      const g = parte(x - lado * (l / 2), a * 0.65, z, (c) => c.caixa(0.04, 0.2, p - 0.08, COR.porta, 0, 0, 0).caixa(0.3, 0.14, p - 0.14, COR.escura, lado * 0.17, 0, 0, { traco: 0 }).esfera(0.025, COR.ouro, -lado * 0.04, 0, 0));
      abrir = (t) => (g.position.x = x - lado * (l / 2 + t * 0.22));
    } else if (m.tipo === 'balcao') {
      const g = parte(x + l / 2 + 0.02, a - 0.28, z, (c) => c.caixa(0.05, 0.22, 0.8, COR.porta, 0, 0, 0).caixa(0.4, 0.16, 0.72, COR.escura, -0.22, 0, 0, { traco: 0 }).esfera(0.03, COR.ouro, 0.05, 0, 0));
      abrir = (t) => (g.position.x = x + l / 2 + 0.02 + t * 0.3);
    } else if (m.tipo === 'carrinho') {
      const g = parte(x + lado * 0.25, 0.78, z, (c) => c.caixa(0.5, 0.1, 0.72, 0x7a3b3b, -lado * 0.25, 0.05, 0).caixa(0.04, 0.05, 0.16, COR.ouro, -lado * 0.51, 0.02, 0));
      abrir = (t) => (g.rotation.z = -lado * t * 1.5);
    }
    this.tampas.push({ t: 0, abrir });
  }

  /** O guichê com a figura fica iluminado e com a placa acesa. Os outros, de persiana baixa. */
  abrirGuiche(qual: number): void {
    this.guiches.forEach(([aberto, fechado], i) => { aberto.visible = i === qual; fechado.visible = i !== qual; });
    const g = GUICHES[qual]!;
    this.lampadas.push({ x: g.x - Math.sin(g.giro) * 0.55, y: 2.1, z: g.z - Math.cos(g.giro) * 0.55, area: g.z < 0 ? CORREDOR.id : SAGUAO.id, forca: 5 });
  }
  /** Desenhado com a frente para -z, e depois virado para o lado certo. */
  private guiche(g: { x: number; z: number; giro: number }): void {
    const { largura: l, base, topo, fundo, balcao } = GUICHE;
    const meio = (base + topo) / 2, face = -ESPESSURA / 2;
    const novo = (monta: (c: Construtor) => void, placa?: T.Mesh) => {
      const grupo = new T.Group();
      const c = new Construtor();
      monta(c);
      c.montar(grupo, false);
      if (placa) { placa.position.set(0, 2.47, face - 0.09); placa.rotation.y = Math.PI; grupo.add(placa); }
      grupo.position.set(g.x, 0, g.z);
      grupo.rotation.y = g.giro;
      this.grupo.add(grupo);
      return grupo;
    };
    const moldura = (c: Construtor) => {
      for (const d of [-1, 1]) c.caixa(0.1, topo - base + 0.1, 0.08, COR.ouro, d * (l / 2 + 0.03), meio, face - 0.02);
      c.caixa(l + 0.16, 0.1, 0.08, COR.ouro, 0, topo + 0.04, face - 0.02);
      c.caixa(l + 0.24, 0.4, 0.08, COR.escura, 0, 2.47, face - 0.04);
    };
    const aberto = novo((c) => {
      moldura(c);
      // o interior: fundo, lados, teto e uma lâmpada
      c.caixa(l + 0.1, topo, 0.04, 0x3d2418, 0, topo / 2, fundo - 0.02, { traco: 0 }).caixa(l, 0.04, fundo, 0x24140d, 0, topo + 0.02, fundo / 2, { traco: 0 });
      for (const d of [-1, 1]) c.caixa(0.04, topo, fundo, 0x2f1b12, d * (l / 2 + 0.02), topo / 2, fundo / 2, { traco: 0 });
      for (const y of [1.45, 1.8]) c.caixa(l, 0.03, 0.16, COR.madeira, 0, y, fundo - 0.12, { traco: 0.008 });
      [0x39607a, 0x7a3b3b, 0xa8843c, 0x5f6a3a].forEach((cor, i) => c.caixa(0.13, 0.16, 0.1, cor, -0.42 + i * 0.28, i % 2 ? 1.55 : 1.9, fundo - 0.12, { traco: 0.008 }));
      c.cilindro(0.05, 0.12, 0.1, 0xffe8c0, 0.36, topo - 0.1, 0.25, { luminoso: true });
      // balcão, com a campainha e a gaveta de moedas
      c.caixa(l + 0.16, 0.07, balcao + 0.24, COR.madeira, 0, base + 0.01, face - balcao / 2 + 0.1).caixa(l, base - 0.05, balcao, COR.painel, 0, (base - 0.05) / 2, face - balcao / 2);
      c.cilindro(0.02, 0.08, 0.06, COR.ouro, 0.38, base + 0.08, face - 0.12).caixa(0.3, 0.05, 0.18, COR.ouro, -0.3, base + 0.07, face - 0.12);
      for (let i = 0; i < 7; i++) for (const y of [2.29, 2.65]) c.esfera(0.028, 0xffefcf, -0.6 + i * 0.2, y, face - 0.09, { luminoso: true });
    }, letreiro('VENDA', 1.15, 0.29, '#ffcf3f', '#3a1206'));
    const fechado = novo((c) => {
      moldura(c);
      for (let i = 0; i < 10; i++) c.caixa(l, (topo - base) / 10 - 0.012, 0.05, i % 2 ? 0x4d5a5c : 0x435052, 0, base + ((i + 0.5) * (topo - base)) / 10, 0, { traco: 0.006 });
      c.caixa(l + 0.1, 0.06, 0.12, COR.madeira, 0, base, face - 0.02);
    }, letreiro('FECHADO', 1.15, 0.29, '#3a3532', '#8a817a'));
    aberto.visible = false;
    this.guiches.push([aberto, fechado]);
  }

  private portasIntrusas(): void {
    const c = new Construtor();
    for (const lado of [-1, 1]) for (const z of [-5.95, -8.15]) {
      const x = lado * (2 - ESPESSURA / 2 - 0.03);
      c.caixa(0.1, PORTA.altura + 0.1, PORTA.largura + 0.1, COR.ouro, x, (PORTA.altura + 0.1) / 2, z);
      c.caixa(0.14, PORTA.altura, PORTA.largura - 0.08, 0x2a1214, x, PORTA.altura / 2, z);
      for (const y of [0.6, 1.5]) c.caixa(0.17, 0.7, 0.7, 0x1c0b0d, x, y, z, { traco: 0.008 });
      c.esfera(0.05, COR.ouro, x - lado * 0.1, 1.05, z + 0.4);
    }
    c.montar(this.intrusas, false);
    this.intrusas.visible = false;
    this.grupo.add(this.intrusas);
  }

  private pisos(c: Construtor): void {
    for (const a of AREAS) {
      const l = a.x1 - a.x0;
      const p = a.z1 - a.z0;
      const x = (a.x0 + a.x1) / 2;
      const z = (a.z0 + a.z1) / 2;
      c.caixa(l, 0.1, p, COR.teto, x, ALTURA + 0.05, z, { traco: 0 });
      if (a === SAGUAO) {
        for (let i = 0; i < l; i++) for (let j = 0; j < p; j++)
          c.caixa(1, 0.1, 1, (i + j) % 2 ? 0x3a3f3c : 0xa89c80, a.x0 + i + 0.5, -0.05, a.z0 + j + 0.5, { traco: 0 });
        c.caixa(2.2, 0.012, 9.4, COR.tapete, 0, 0.006, 5, { traco: 0 });
        for (const d of [-1, 1]) c.caixa(0.07, 0.012, 9.4, COR.ouro, d * 1, 0.009, 5, { traco: 0 });
      } else {
        c.caixa(l, 0.1, p, a === CORREDOR ? COR.tapete : 0x4a3a3f, x, -0.05, z, { traco: 0 });
        if (a === CORREDOR) for (const d of [-1.5, 1.5]) c.caixa(0.07, 0.012, p, COR.ouro, d, 0.006, z, { traco: 0 });
      }
    }
  }

  private paredes(c: Construtor): void {
    for (const p of CAIXAS_DAS_PAREDES) {
      const l = p.x1 - p.x0;
      const d = p.z1 - p.z0;
      const x = (p.x0 + p.x1) / 2;
      const z = (p.z0 + p.z1) / 2;
      const a = p.y1 - p.y0;
      c.caixa(l, a, d, COR.parede, x, (p.y0 + p.y1) / 2, z, { traco: 0 });
      if (p.y1 === ALTURA) c.caixa(l + 0.06, 0.1, d + 0.06, COR.ouro, x, ALTURA - 0.05, z, { traco: 0.008 });
      if (p.y0 > 0) continue;
      // avança para os lados, e quase nada no comprimento: nos vãos, os batentes o cobrem
      const deitada = l > d;
      const forro = (lado: number, ponta: number): [number, number] => (deitada ? [l + ponta, d + lado] : [l + lado, d + ponta]);
      const [l1, d1] = forro(0.03, 0.01);
      const [l2, d2] = forro(0.07, 0.024);
      const [l3, d3] = forro(0.06, 0.018);
      c.caixa(l1, 1, d1, COR.madeira, x, 0.5, z, { traco: 0 });
      c.caixa(l2, 0.12, d2, COR.escura, x, 0.06, z, { traco: 0 });
      c.caixa(l3, 0.06, d3, COR.ouro, x, 1.03, z, { traco: 0.008 });
      if (p.y1 < ALTURA) continue;
      const tamanho = Math.max(l, d);
      const n = Math.floor(tamanho / 1.25);
      for (let i = 1; i < n; i++) {
        const s = -tamanho / 2 + (i * tamanho) / n;
        c.caixa(deitada ? 0.03 : l + 0.03, 1.75, deitada ? d + 0.03 : 0.03, COR.ouro, x + (deitada ? s : 0), 1.98, z + (deitada ? 0 : s), { traco: 0 });
      }
    }
  }

  private saguao(c: Construtor): void {
    // recepção: quadro de chaves, relógio e sineta
    c.caixa(0.1, 1.2, 3, COR.escura, -5.84, 1.95, 4);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) {
      c.caixa(0.06, 0.28, 0.28, 0x1f130c, -5.78, 1.55 + j * 0.38, 2.75 + i * 0.36, { traco: 0 });
      if ((i * 3 + j) % 4) c.caixa(0.03, 0.12, 0.05, COR.ouro, -5.74, 1.53 + j * 0.38, 2.75 + i * 0.36, { traco: 0.006 });
    }
    c.cilindro(0.02, 0.09, 0.07, COR.ouro, -4.3, 1.16, 3.6);
    c.cilindro(0.04, 0.08, 0.32, COR.ouro, -4.45, 1.28, 5.4).cilindro(0.12, 0.2, 0.2, 0xffe8c0, -4.45, 1.52, 5.4, { luminoso: true });
    c.cilindro(0.34, 0.34, 0.07, COR.ouro, 5.86, 2.1, 5.6, { giro: [0, 0, Math.PI / 2] }).cilindro(0.28, 0.28, 0.09, COR.creme, 5.85, 2.1, 5.6, { giro: [0, 0, Math.PI / 2], traco: 0 });
    c.caixa(0.03, 0.2, 0.025, 0x111111, 5.79, 2.19, 5.6, { traco: 0 }).caixa(0.03, 0.025, 0.14, 0x111111, 5.79, 2.1, 5.54, { traco: 0 });
    // escada principal, interditada só na primeira visita (D-121)
    c.caixa(0.08, 2.5, 2.7, 0x0d0806, 5.88, 1.25, 2.4);
    for (let i = 0; i < 4; i++) c.caixa(0.2, 0.18 * (i + 1), 2.5, i % 2 ? COR.madeira : COR.tapete, 5.25 + i * 0.2, 0.09 * (i + 1), 2.4);
    // lustre
    c.cilindro(0.02, 0.02, 0.5, COR.ouro, 0, 2.75, 5).cilindro(0.5, 0.35, 0.08, COR.ouro, 0, 2.48, 5);
    for (let i = 0; i < 8; i++) {
      const g = (i * Math.PI) / 4;
      c.esfera(0.07, 0xffefcf, Math.cos(g) * 0.45, 2.58, 5 + Math.sin(g) * 0.45, { luminoso: true });
    }
    this.lampadas.push({ x: 0, y: 2.3, z: 5, area: 'saguao', forca: 13 }, { x: -4.3, y: 1.9, z: 5.1, area: 'saguao', forca: 5 });

    const aviso = (texto: string, l: number, a: number, x: number, y: number, z: number, giro: number, fundo?: string) => {
      const t = letreiro(texto, l, a, fundo);
      t.position.set(x, y, z);
      t.rotation.y = giro;
      this.grupo.add(t);
    };
    aviso('RECEPÇÃO', 1.5, 0.26, -5.76, 2.7, 4, Math.PI / 2);
    aviso('CORREDOR 100', 1.7, 0.24, 0, 2.77, 0.12, 0);
    aviso('ESCADA\nINTERDITADA', 0.9, 0.42, 4.97, 0.72, 2.4, -Math.PI / 2, '#e8e2d4');
    aviso('POR FAVOR,\nMANTENHA A PORTA FECHADA', 1.3, 0.5, 3.1, 1.75, 0.13, 0, '#e8e2d4');
    aviso('MANTENHA A\nPORTA FECHADA', 0.8, 0.36, -1.86, 1.75, -11, Math.PI / 2, '#e8e2d4');
    // porta de entregas, no fundo do corredor
    c.caixa(1.1, 2.2, 0.08, COR.ouro, -0.75, 1.1, -13.88).caixa(0.96, 2.1, 0.12, 0x4d5a5c, -0.75, 1.05, -13.86);
    c.caixa(0.8, 0.12, 0.08, COR.ouro, -0.75, 1, -13.8).caixa(0.8, 0.4, 0.13, 0x39464a, -0.75, 0.3, -13.86, { traco: 0.008 });
    const placa = (x: number, y: number, z: number, giro: number) => {
      const par = (['#2f9d4c', '#3a3532'] as const).map((fundo, i) => {
        const t = letreiro(i ? 'TRANCADA' : 'SAÍDA', 0.8, 0.24, fundo, i ? '#8a817a' : '#f2fff0');
        t.position.set(x, y, z);
        t.rotation.y = giro;
        this.grupo.add(t);
        return t;
      });
      this.placas.push([par[0]!, par[1]!]);
    };
    placa(0, 2.8, 8.9, Math.PI);
    placa(-0.75, 2.42, -13.86, 0);
  }

  private arandelas(c: Construtor): void {
    const uma = (x: number, z: number, lado: number, area: string) => {
      c.caixa(0.08, 0.32, 0.12, COR.ouro, x - lado * 0.04, 1.85, z);
      c.cilindro(0.09, 0.16, 0.24, 0xffe8c0, x - lado * 0.2, 2.05, z, { luminoso: true });
      this.lampadas.push({ x: x - lado * 0.5, y: 2.15, z, area, forca: 6 });
    };
    for (const lado of [-1, 1]) {
      for (const z of [-2, -7, -12]) if (lado < 0 || z !== -7) uma(lado * 1.9, z, lado, CORREDOR.id);
      uma(lado * 5.9, 8.8, lado, SAGUAO.id);
    }
  }

  private movel(c: Construtor, m: Movel): void {
    const { x, z, largura: l, profundidade: p, altura: a, lado } = m;
    switch (m.tipo) {
      case 'balcao':
        c.caixa(l, a - 0.08, p, COR.madeira, x, (a - 0.08) / 2, z).caixa(l + 0.14, 0.08, p + 0.14, COR.escura, x, a - 0.04, z);
        for (let i = 0; i < 4; i++) c.caixa(0.03, 0.7, 0.75, COR.painel, x + l / 2 + 0.01, 0.52, z - p / 2 + 0.5 + i * 1, { traco: 0.008 });
        break;
      case 'cama':
        c.caixa(l, 0.36, p, COR.escura, x, 0.18, z).caixa(l - 0.06, 0.2, p - 0.06, COR.creme, x, 0.45, z);
        c.caixa(0.1, 1.15, p + 0.1, COR.madeira, x + lado * (l / 2 - 0.03), 0.58, z);
        break;
      case 'criadoMudo':
        c.caixa(l, a, p, COR.madeira, x, a / 2, z);
        c.cilindro(0.03, 0.07, 0.24, COR.ouro, x, a + 0.12, z).cilindro(0.09, 0.16, 0.18, 0xffe8c0, x, a + 0.31, z, { luminoso: true });
        break;
      case 'guardaRoupa':
        c.caixa(l, a, p, COR.painel, x, a / 2, z).caixa(l + 0.1, 0.08, p + 0.08, COR.escura, x, a, z);
        c.caixa(l - 0.12, a - 0.25, 0.02, 0x120b07, x, a / 2, z - p / 2, { traco: 0 }).caixa(l - 0.12, 0.04, 0.03, COR.madeira, x, a * 0.62, z - p / 2 - 0.005, { traco: 0 });
        break;
      case 'armario': {
        // portas de veneziana: é por elas que se espia
        const deLado = Math.abs(Math.sin(m.frente ?? 0)) > 0.5;
        const fx = -Math.sin(m.frente ?? 0), fz = -Math.cos(m.frente ?? 0);
        const larg = deLado ? p : l, fundo = (deLado ? l : p) / 2;
        const face = (u: number, y: number, sai: number, lu: number, h: number, e: number, cor: number, traco = 0.008) =>
          c.caixa(deLado ? e : lu, h, deLado ? lu : e, cor, x + fx * (fundo + sai) + (deLado ? 0 : u), y, z + fz * (fundo + sai) + (deLado ? u : 0), { traco });
        c.caixa(l, a, p, 0x35544e, x, a / 2, z).caixa(l + 0.08, 0.08, p + 0.08, COR.ouro, x, a, z).caixa(l + 0.05, 0.12, p + 0.05, COR.escura, x, 0.06, z);
        for (const d of [-1, 1]) {
          const u = (d * larg) / 4;
          face(u, a / 2 + 0.03, 0.015, larg / 2 - 0.05, a - 0.24, 0.03, 0x47705f);
          for (let i = 0; i < 9; i++) face(u, 1.05 + i * 0.1, 0.035, larg / 2 - 0.16, 0.04, 0.02, 0x16211f, 0);
          face(d * 0.05, 0.95, 0.06, 0.03, 0.14, 0.04, COR.ouro);
        }
        break;
      }
      case 'frigobar':
        c.caixa(l, a, p, 0xc9c2ae, x, a / 2, z).caixa(0.02, a - 0.12, p - 0.1, 0xe4eeee, x - lado * (l / 2 + 0.002), a / 2, z, { traco: 0 }).caixa(0.03, 0.03, p - 0.1, 0x8b8f94, x - lado * (l / 2 + 0.006), a / 2, z, { traco: 0 });
        break;
      case 'sofa':
        c.caixa(l, 0.42, p, 0x7a2b30, x, 0.21, z).caixa(0.25, a, p, 0x7a2b30, x + l / 2 - 0.12, a / 2, z);
        for (const d of [-1, 1]) c.caixa(l, 0.6, 0.22, 0x6a2328, x, 0.3, z + d * (p / 2 - 0.11));
        break;
      case 'mesa':
        c.caixa(l, 0.06, p, COR.escura, x, a - 0.03, z).caixa(l * 0.5, a - 0.06, p * 0.5, COR.ouro, x, (a - 0.06) / 2, z).caixa(0.3, 0.02, 0.22, COR.creme, x, a + 0.01, z + 0.2, { giro: [0, 0.4, 0] });
        break;
      case 'corda':
        for (const d of [-1, 1]) c.cilindro(0.03, 0.03, a, COR.ouro, x, a / 2, z + d * (p / 2 - 0.05)).cilindro(0.12, 0.14, 0.05, COR.ouro, x, 0.03, z + d * (p / 2 - 0.05)).esfera(0.05, COR.ouro, x, a, z + d * (p / 2 - 0.05));
        c.caixa(0.05, 0.05, p - 0.1, 0x9a2a2a, x, a - 0.1, z);
        break;
      case 'coluna':
        c.cilindro(0.2, 0.2, a, 0x8f8468, x, a / 2, z).caixa(l, 0.25, p, COR.ouro, x, 0.125, z).caixa(l, 0.2, p, COR.ouro, x, a - 0.12, z);
        break;
      case 'portaGiratoria': // por onde se entrou
        c.cilindro(l / 2, l / 2, 0.2, COR.ouro, x, a - 0.1, z + 0.55);
        for (const g of [0.5, 2.07]) c.caixa(l - 0.3, a - 0.25, 0.05, 0x5f7f80, x, (a - 0.2) / 2, z + 0.55, { giro: [0, g, 0] });
        c.cilindro(0.06, 0.06, a - 0.2, COR.ouro, x, (a - 0.2) / 2, z + 0.55);
        break;
      case 'carrinho':
        c.caixa(l, 0.08, p, COR.ouro, x, 0.22, z).caixa(l - 0.06, 0.03, p - 0.06, COR.tapete, x, 0.27, z);
        for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
          c.esfera(0.08, 0x1a1412, x + dx * (l / 2 - 0.08), 0.09, z + dz * (p / 2 - 0.1));
          c.cilindro(0.02, 0.02, 1.4, COR.ouro, x + dx * (l / 2 - 0.03), 0.95, z + dz * (p / 2 - 0.03), { traco: 0.008 });
        }
        for (const dz of [-1, 1]) c.caixa(l, 0.04, 0.04, COR.ouro, x, 1.65, z + dz * (p / 2 - 0.03), { traco: 0.008 });
        c.caixa(0.52, 0.22, 0.85, 0x5a4a2c, x, 0.4, z).caixa(0.5, 0.26, 0.72, 0x7a3b3b, x, 0.64, z).caixa(0.44, 0.02, 0.64, 0x1c0f0c, x, 0.772, z, { traco: 0 });
        break;
      case 'vaso':
        c.cilindro(0.2, 0.13, 0.5, 0x3f6a8a, x, 0.25, z);
        for (let i = 0; i < 6; i++) c.caixa(0.06, 0.75, 0.02, 0x3f6a3a, x + Math.cos(i) * 0.1, 0.8, z + Math.sin(i) * 0.1, { giro: [Math.sin(i) * 0.5, i, -Math.cos(i) * 0.5], traco: 0.008 });
        break;
    }
  }

  private quartos(c: Construtor): void {
    QUARTOS.forEach((q, i) => {
      const { lado, porta } = q;
      for (const d of [-1, 1]) c.caixa(ESPESSURA + 0.1, PORTA.altura, 0.1, COR.ouro, porta.x, PORTA.altura / 2, porta.z + d * (PORTA.largura / 2 + 0.035));
      c.caixa(ESPESSURA + 0.1, 0.1, PORTA.largura + 0.2, COR.ouro, porta.x, PORTA.altura + 0.035, porta.z);
      const cx = (q.x0 + q.x1) / 2;
      c.cilindro(0.3, 0.2, 0.14, 0xffe8c0, cx, ALTURA - 0.1, porta.z, { luminoso: true });
      this.lampadas.push({ x: cx, y: 2.5, z: porta.z, area: q.id, forca: 9 });

      // dobradiça na face de dentro: aberta, a folha encosta na parede e não tapa a câmera
      const folha = new T.Group();
      folha.position.set(porta.x + lado * (ESPESSURA / 2 + 0.05), 0, porta.z - PORTA.largura / 2 + 0.01);
      const f = new Construtor();
      const l = PORTA.largura - 0.03;
      f.caixa(0.08, 2.2, l, COR.porta, 0, 1.11, l / 2);
      for (const y of [0.6, 1.5]) f.caixa(0.1, 0.7, 0.7, COR.painel, 0, y, l / 2, { traco: 0.008 });
      for (const d of [-1, 1]) f.esfera(0.05, COR.ouro, d * 0.1, 1.05, l - 0.11);
      f.montar(folha);
      for (const d of [-1, 1]) {
        const n = letreiro(String(q.numero), 0.32, 0.16);
        n.position.set(d * 0.065, 2, l / 2);
        n.rotation.y = (d * Math.PI) / 2;
        folha.add(n);
      }
      const fresta = new T.Mesh(new T.BoxGeometry(ESPESSURA + 0.16, 0.035, PORTA.largura - 0.06), new T.MeshBasicMaterial({ color: 0xffdf9a }));
      fresta.position.set(porta.x, 0.02, porta.z);

      const cama = MOVEIS.find((m) => m.tipo === 'cama' && m.quarto === q.numero)!;
      const cor = COLCHAS[i % COLCHAS.length]!;
      const feita = new T.Group();
      new Construtor()
        .caixa(1.4, 0.1, 1.64, cor, cama.x - lado * 0.3, 0.57, cama.z)
        .caixa(0.36, 0.14, 0.62, COR.creme, cama.x + lado * 0.68, 0.62, cama.z - 0.38)
        .caixa(0.36, 0.14, 0.62, COR.creme, cama.x + lado * 0.68, 0.62, cama.z + 0.38)
        .montar(feita, false);
      feita.visible = false;
      const desfeita = new T.Group();
      new Construtor()
        .caixa(1.05, 0.16, 1.2, cor, cama.x - lado * 0.4, 0.6, cama.z + 0.22, { giro: [0.06, 0.5, 0.05] })
        .caixa(0.5, 0.12, 0.7, cor, cama.x - lado * 0.95, 0.38, cama.z + 0.72, { giro: [0.5, 0.2, 0.3] })
        .caixa(0.36, 0.14, 0.62, COR.creme, cama.x + lado * 0.62, 0.62, cama.z - 0.3, { giro: [0, 0.6, 0.1] })
        .caixa(0.36, 0.14, 0.62, COR.creme, cama.x + lado * 0.2, 0.64, cama.z - 0.42, { giro: [0.1, -0.7, 0] })
        .montar(desfeita, false);
      this.grupo.add(folha, fresta, feita, desfeita);
      this.portas.set(q.numero, { folha, fresta, feita, desfeita });
    });
  }
}

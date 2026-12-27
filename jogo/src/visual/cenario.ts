import * as T from 'three';
import { ALTURA, AREAS, CAIXAS_DAS_PAREDES, CORREDOR, ESPESSURA, MOVEIS, PORTA, QUARTOS, SAGUAO, type Movel } from '../regras/mapa';
import { arrumado, type EstadoDoQuarto } from '../regras/quartos';
import { Construtor, letreiro } from './quadrinho';

const COR = { parede: 0x27433f, faixa: 0x305049, madeira: 0x5a3a2a, escura: 0x3a241a, ouro: 0xa8843c, creme: 0xe8e2d4, tapete: 0x5a2429, teto: 0xb7a88c, porta: 0x6a4030, painel: 0x4f2d20 };
const COLCHAS = [0x39607a, 0x7a3b3b, 0x5f6a3a, 0x6a4a6a];

/** Uma lâmpada do cenário. `area` evita gastar luz em um quarto que não se vê. */
export interface Lampada { x: number; y: number; z: number; area: string; forca: number }

export class Cenario {
  readonly grupo = new T.Group();
  readonly lampadas: Lampada[] = [];
  private portas = new Map<number, { folha: T.Group; fresta: T.Mesh; feita: T.Group; desfeita: T.Group }>();

  constructor() {
    const c = new Construtor();
    this.pisos(c);
    this.paredes(c);
    this.saguao(c);
    for (const m of MOVEIS) this.movel(c, m);
    this.arandelas(c);
    this.quartos(c);
    c.montar(this.grupo, false);
  }

  atualizar(es: readonly EstadoDoQuarto[]): void {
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
      c.caixa(l + 0.06, 0.1, d + 0.06, COR.ouro, x, ALTURA - 0.05, z, { traco: 0.008 });
      if (p.y0 > 0) continue;
      c.caixa(l + 0.03, 1, d + 0.03, COR.madeira, x, 0.5, z, { traco: 0 });
      c.caixa(l + 0.07, 0.12, d + 0.07, COR.escura, x, 0.06, z, { traco: 0 });
      c.caixa(l + 0.06, 0.06, d + 0.06, COR.ouro, x, 1.03, z, { traco: 0.008 });
      const aoLongoDeX = l > d;
      const tamanho = Math.max(l, d);
      const n = Math.floor(tamanho / 1.25);
      for (let i = 1; i < n; i++) {
        const s = -tamanho / 2 + (i * tamanho) / n;
        c.caixa(aoLongoDeX ? 0.03 : l + 0.03, 1.75, aoLongoDeX ? d + 0.03 : 0.03, COR.ouro, x + (aoLongoDeX ? s : 0), 1.98, z + (aoLongoDeX ? 0 : s), { traco: 0 });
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
    aviso('MANTENHA A\nPORTA FECHADA', 0.8, 0.36, 0, 1.75, -13.87, 0, '#e8e2d4');
  }

  private arandelas(c: Construtor): void {
    const uma = (x: number, z: number, lado: number, area: string) => {
      c.caixa(0.08, 0.32, 0.12, COR.ouro, x - lado * 0.04, 1.85, z);
      c.cilindro(0.09, 0.16, 0.24, 0xffe8c0, x - lado * 0.2, 2.05, z, { luminoso: true });
      this.lampadas.push({ x: x - lado * 0.5, y: 2.15, z, area, forca: 6 });
    };
    for (const lado of [-1, 1]) {
      for (const z of [-2, -7, -12]) uma(lado * 1.9, z, lado, CORREDOR.id);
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
        c.caixa(l, a, p, COR.madeira, x, a / 2, z).esfera(0.025, COR.ouro, x - lado * (l / 2 + 0.01), a * 0.65, z);
        c.cilindro(0.03, 0.07, 0.24, COR.ouro, x, a + 0.12, z).cilindro(0.09, 0.16, 0.18, 0xffe8c0, x, a + 0.31, z, { luminoso: true });
        break;
      case 'guardaRoupa':
        c.caixa(l, a, p, COR.painel, x, a / 2, z).caixa(l + 0.1, 0.08, p + 0.08, COR.escura, x, a, z);
        for (const d of [-1, 1]) c.caixa(l / 2 - 0.08, a - 0.3, 0.03, COR.porta, x + (d * l) / 4, a / 2, z - p / 2).esfera(0.03, COR.ouro, x + d * 0.07, a / 2, z - p / 2 - 0.04);
        break;
      case 'frigobar':
        c.caixa(l, a, p, 0xc9c2ae, x, a / 2, z).caixa(0.03, 0.3, 0.04, 0x8b8f94, x - lado * (l / 2 + 0.02), a * 0.65, z - 0.2);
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
      case 'vaso':
        c.cilindro(0.2, 0.13, 0.5, 0x3f6a8a, x, 0.25, z);
        for (let i = 0; i < 6; i++) c.caixa(0.06, 0.75, 0.02, 0x3f6a3a, x + Math.cos(i) * 0.1, 0.8, z + Math.sin(i) * 0.1, { giro: [Math.sin(i) * 0.5, i, -Math.cos(i) * 0.5], traco: 0.008 });
        break;
    }
  }

  private quartos(c: Construtor): void {
    QUARTOS.forEach((q, i) => {
      const { lado, porta } = q;
      for (const d of [-1, 1]) c.caixa(ESPESSURA + 0.1, PORTA.altura, 0.1, COR.ouro, porta.x, PORTA.altura / 2, porta.z + d * (PORTA.largura / 2 + 0.05));
      c.caixa(ESPESSURA + 0.1, 0.1, PORTA.largura + 0.2, COR.ouro, porta.x, PORTA.altura + 0.05, porta.z);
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

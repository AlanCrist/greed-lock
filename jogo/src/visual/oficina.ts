import * as T from 'three';
import { DEPOSITO, type Casa } from '../regras/casa';
import { naVitrine, temEstacao, temMelhoria, TODAS_AS_ESTACOES, TODAS_AS_MELHORIAS, type Estacao, type Melhoria } from '../regras/oficio';
import { desenho } from '../interface/desenhos';
import { opcoes } from '../opcoes';
import { caixaDaColecao } from './caixa';
import { abajur, arandelaDeVidro, vasoComPlanta } from './pecas';
import type { Caixa } from '../regras/geometria';
import type { Lampada } from './cenario';
import type { Lugar } from '../regras/planta';
import { maquete, prontuario } from './maquete';
import { Construtor, indexada, letreiro } from './quadrinho';

const COR = { parede: 0x94856f, tijolo: 0xa8705a, piso: 0x8a857a, madeira: 0x7a5230, escura: 0x3a2a20, metal: 0x7f888c, ferro: 0x4b5357, papelao: 0xb98a55, caqui: 0x6f6d4c };

/** O rádio, sobre as caixas de papelão do canto. */
export const RADIO = { x: 4.42, y: 0.97, z: -3.4 };

/** As luminárias compradas, com o lado para onde apontam. */
const ARANDELAS: readonly [number, number, number][] = [[-0.75, -3.88, Math.PI], [2.58, -3.88, Math.PI], [4.88, 3.2, -Math.PI / 2], [-4.88, 2.75, Math.PI / 2]];
/** A garagem (D-152): começa quase vazia, e o que se compra aparece nela. */
export class Oficina {
  readonly grupo = new T.Group();
  readonly lampadas: Lampada[] = [{ x: 0, y: 2.35, z: 0.3, area: 'garagem', forca: 12 }, { x: 1.7, y: 1.5, z: -2.9, area: 'garagem', forca: 4 },
    ...ARANDELAS.map(([x, z]): Lampada => ({ x: x * 0.94, y: 1.95, z: z * 0.92, area: 'garagem', forca: 3.2, apagada: true }))];
  private caixas: T.Group[] = [];
  private segunda = new T.Group();
  /** O lugar de honra: a maquete, depois de trazida (D-104). */
  private exposta = new T.Group();
  private quadro = new T.Group();
  private rumos: Record<Lugar, T.Object3D>;

  constructor(paredes: readonly Caixa[]) {
    const c = new Construtor();
    c.caixa(10, 0.1, 8, COR.piso, 0, -0.05, 0, { traco: 0, estampa: 'concreto', mundo: true }).caixa(10, 0.1, 8, 0x68412a, 0, 3.05, 0, { traco: 0, estampa: 'tabuas', mundo: true });
    for (const p of paredes) {
      const l = p.x1 - p.x0, d = p.z1 - p.z0, x = (p.x0 + p.x1) / 2, z = (p.z0 + p.z1) / 2;
      c.caixa(l, 3, d, COR.tijolo, x, 1.5, z, { traco: 0, estampa: 'tijolo', mundo: true }).caixa(l + 0.04, 0.9, d + 0.04, COR.parede, x, 0.45, z, { traco: 0, estampa: 'concreto', mundo: true }).caixa(l + 0.06, 0.05, d + 0.06, COR.escura, x, 0.92, z, { traco: 0.006 });
    }
    // vigas, mancha de óleo e o portão por onde se sai
    for (const z of [-2, 0.3, 2.6]) c.caixa(10, 0.18, 0.16, COR.escura, 0, 2.91, z);
    c.cilindro(0.75, 0.75, 0.01, 0x3d3a37, 0.4, 0.006, 0.7, { escala: [1, 1, 0.7], traco: 0 });
    c.caixa(3.5, 2.6, 0.08, COR.ferro, 0, 1.3, 3.88);
    for (let i = 0; i < 9; i++) c.caixa(3.3, 0.22, 0.06, COR.metal, 0, 0.18 + i * 0.28, 3.83, { traco: 0.008 });
    c.caixa(0.4, 0.05, 0.08, COR.escura, 0, 0.75, 3.78);
    // lâmpada pendurada
    c.cilindro(0.01, 0.01, 0.5, 0x111111, 0, 2.75, 0.3).torno([[0.03, 0.2], [0.05, 0.16], [0.07, 0.1], [0.2, 0.03], [0.23, 0]], COR.ferro, 0, 2.44, 0.3).esfera(0.07, 0xffefcf, 0, 2.42, 0.3, { luminoso: true });
    // mesa com o computador: a loja
    c.caixa(1.7, 0.07, 0.75, COR.madeira, 1.7, 0.78, -3.4);
    for (const x of [0.95, 2.45]) for (const z of [-3.68, -3.12]) c.caixa(0.07, 0.75, 0.07, COR.escura, x, 0.375, z);
    c.caixa(0.52, 0.44, 0.3, 0xc9c2ae, 1.6, 1.05, -3.44, { macio: 0.04 }).caixa(0.38, 0.34, 0.2, 0xb5ae9a, 1.6, 1.04, -3.66, { macio: 0.05 }).caixa(0.4, 0.31, 0.02, 0x9fe0b0, 1.6, 1.07, -3.285, { luminoso: true }).caixa(0.5, 0.04, 0.18, 0xb5ae9a, 1.6, 0.83, -3.13);
    c.caixa(0.3, 0.07, 0.22, 0x7a2b30, 2.2, 0.85, -3.4).caixa(0.26, 0.05, 0.06, 0x5a1f24, 2.2, 0.92, -3.4);
    c.cilindro(0.17, 0.17, 0.06, COR.escura, 1.6, 0.48, -2.55).cilindro(0.03, 0.03, 0.45, COR.metal, 1.6, 0.23, -2.55);
    // cama de campanha, caixas e pneus
    c.caixa(0.85, 0.1, 2, COR.caqui, 4.3, 0.42, 1.4, { macio: 0.04, estampa: 'tecido' }).caixa(0.6, 0.15, 0.4, 0xd8cdb4, 4.3, 0.53, 0.65, { macio: 0.06, estampa: 'tecido' });
    for (const z of [0.6, 2.2]) for (const x of [3.95, 4.65]) c.caixa(0.05, 0.42, 0.05, COR.metal, x, 0.21, z);
    c.caixa(0.6, 0.5, 0.6, COR.papelao, 4.5, 0.25, -3.4).caixa(0.45, 0.35, 0.45, COR.papelao, 4.45, 0.68, -3.42, { giro: [0, 0.3, 0] });
    const { x: rx, y: ry, z: rz } = RADIO;
    c.caixa(0.38, 0.22, 0.15, COR.madeira, rx, ry, rz, { macio: 0.035 }).caixa(0.19, 0.15, 0.012, 0xd8c79a, rx - 0.07, ry, rz + 0.078, { traco: 0.006 }).caixa(0.1, 0.06, 0.012, 0xffd890, rx + 0.1, ry + 0.04, rz + 0.078, { luminoso: true, traco: 0.006 });
    for (const d of [-0.045, 0, 0.045]) c.caixa(0.17, 0.012, 0.008, COR.escura, rx - 0.07, ry + d, rz + 0.087, { traco: 0 });
    for (const d of [0.075, 0.125]) c.cilindro(0.018, 0.018, 0.02, 0xc0923f, rx + d, ry - 0.05, rz + 0.083, { giro: [Math.PI / 2, 0, 0], traco: 0.005 });
    c.cilindro(0.005, 0.005, 0.42, COR.metal, rx + 0.2, ry + 0.28, rz - 0.04, { giro: [0, 0, -0.35], traco: 0.004 });
    for (let i = 0; i < 3; i++) c.peca(new T.TorusGeometry(0.27, 0.11, 14, 32), 0x1c1a1a, -4.35, 0.12 + i * 0.22, 3.2, { giro: [Math.PI / 2, 0, 0] });
    this.estante(c, -1.2, 3);
    c.montar(this.grupo, false);

    const s = new Construtor();
    this.estante(s, 1.45, 1.9);
    for (const y of [0.5, 1.2]) s.caixa(0.45, 0.34, 0.55, COR.papelao, -4.55, y, 1.2);
    s.montar(this.segunda, false);
    this.grupo.add(this.segunda);
    const e = new Construtor();
    e.caixa(0.95, 0.06, 0.6, COR.madeira, -1.6, 0.86, -3.55);
    for (const x of [-2, -1.2]) for (const z of [-3.78, -3.32]) e.caixa(0.06, 0.83, 0.06, COR.escura, x, 0.415, z);
    maquete(e, -1.6, 0.89, -3.55);
    e.montar(this.exposta, false);
    // mesa de mapas, com a planta aberta, uma bússola e o quadro de cortiça
    const b = new Construtor();
    b.caixa(0.8, 0.07, 1.6, COR.madeira, 4.48, 0.8, -1.3).caixa(0.62, 0.01, 1.2, 0xe6dcc0, 4.46, 0.842, -1.3, { giro: [0, 0.05, 0], traco: 0.005 });
    for (const x of [4.15, 4.8]) for (const z of [-2.02, -0.58]) b.caixa(0.07, 0.77, 0.07, COR.escura, x, 0.385, z);
    for (const [x, z, l, p] of [[4.4, -1.7, 0.26, 0.02], [4.5, -1.3, 0.02, 0.8], [4.4, -1.1, 0.3, 0.02], [4.3, -1.45, 0.02, 0.5], [4.6, -0.95, 0.24, 0.02]] as const) b.caixa(l, 0.004, p, 0x3a5a7a, x, 0.85, z, { traco: 0 });
    b.cilindro(0.06, 0.06, 0.03, 0xc0923f, 4.66, 0.86, -1.8).cilindro(0.045, 0.045, 0.034, COR.parede, 4.66, 0.86, -1.8, { traco: 0 }).cilindro(0.02, 0.02, 0.5, COR.papelao, 4.72, 0.87, -0.75, { giro: [Math.PI / 2, 0, 0.2] });
    b.caixa(0.04, 0.9, 1.7, COR.papelao, 4.87, 1.72, -1.3).caixa(0.05, 0.05, 1.8, COR.escura, 4.86, 2.19, -1.3).caixa(0.05, 0.05, 1.8, COR.escura, 4.86, 1.25, -1.3);
    for (const [y, z, cor] of [[1.85, -1.75, 0xe8e2d4], [1.6, -0.85, 0xe8e2d4], [1.9, -0.9, 0xb8d0c8]] as const) b.caixa(0.012, 0.3, 0.42, cor, 4.845, y, z, { traco: 0.006 }).esfera(0.018, 0xb02a2a, 4.83, y + 0.12, z);
    b.montar(this.grupo, false);
    // o espelho de corpo inteiro e a arara das roupas
    const v = new Construtor();
    v.caixa(0.78, 1.86, 0.07, COR.madeira, 2.5, 0.97, 3.66, { giro: [0.07, 0, 0] }).caixa(0.64, 1.7, 0.02, 0xa9c6c8, 2.5, 0.97, 3.62, { giro: [0.07, 0, 0], traco: 0.006 });
    for (const [x, y, l] of [[2.42, 1.2, 0.05], [2.53, 1.16, 0.02], [2.5, 0.6, 0.03]] as const) v.caixa(l, 0.62, 0.008, 0xdff0ee, x, y, 3.607 + (y - 0.97) * 0.07, { giro: [0.07, 0, -0.5], traco: 0 });
    for (const x of [2.15, 2.85]) v.caixa(0.06, 0.06, 0.5, COR.escura, x, 0.04, 3.6);
    v.cilindro(0.018, 0.018, 0.95, COR.metal, 3.45, 1.62, 3.6, { giro: [0, 0, Math.PI / 2] });
    for (const x of [3.0, 3.9]) v.cilindro(0.018, 0.018, 1.6, COR.metal, x, 0.82, 3.6).caixa(0.05, 0.04, 0.46, COR.metal, x, 0.03, 3.6);
    for (const [i, cor] of [0x4a6f8c, 0xa83a30, 0xc06a2c, 0x5d4a78, 0xb08a5a].entries()) { const x = 3.14 + i * 0.155, a = i === 4 ? 0.95 : 0.66; v.caixa(0.075, a, 0.4, cor, x, 1.5 - a / 2, 3.6, { macio: 0.03, estampa: 'tecido' }).cilindro(0.006, 0.006, 0.12, COR.ferro, x, 1.56, 3.6); }
    v.montar(this.grupo, false);
    // o prontuário, na parede
    const p = new Construtor().caixa(0.56, 0.72, 0.05, COR.escura, -0.35, 1.62, -3.87);
    prontuario(p, -0.35, 1.62, -3.835, 1.5);
    p.montar(this.quadro, false);
    this.grupo.add(this.exposta, this.quadro);
    for (let i = 0; i < 8; i++) {
      const g = new T.Group();
      new Construtor().caixa(0.5, 0.38, 0.55, i % 3 ? COR.papelao : 0x7a3b3b, -4.55, 0.42 + Math.floor(i / 4) * 0.72, -2.25 + (i % 4) * 0.7).montar(g, false);
      this.caixas.push(g);
      this.grupo.add(g);
    }
    const placa = (texto: string, l: number, a: number, x: number, y: number, z: number, giro: number, fundo?: string) => {
      const t = letreiro(texto, l, a, fundo);
      t.position.set(x, y, z);
      t.rotation.y = giro;
      this.grupo.add(t);
      return t;
    };
    placa('DEPÓSITO', 1.1, 0.22, -4.86, 2.5, -1.2, Math.PI / 2);
    placa('LOJA', 0.6, 0.2, 1.7, 1.9, -3.87, 0);
    placa('MAPAS', 0.7, 0.2, 4.86, 2.36, -1.3, -Math.PI / 2);
    placa('ROUPAS', 0.8, 0.2, 2.9, 2.18, 3.87, Math.PI);
    this.montarMesas(placa);
    this.montarMelhorias();
    this.rumos = { hotel: placa('HOTEL', 0.8, 0.24, 0, 2.78, 3.8, Math.PI), hospital: placa('HOSPITAL', 1.1, 0.24, 0, 2.78, 3.8, Math.PI, '#b8d8cc') };
  }

  private mesas = {} as Record<Estacao, T.Group>;
  private enfeites = {} as Record<Melhoria, T.Group>;
  private serra = new T.Group();
  /** O que está na mesa de abertura, e as caixas prontas. */
  private naMesa = new T.Group();
  private prontas = new T.Group();
  private maisCaixas = [new T.Group(), new T.Group()];
  private janelaSuja = new T.Group();
  private quadros: T.Mesh[] = [];
  private montarMesas(placa: (t: string, l: number, a: number, x: number, y: number, z: number, giro: number) => T.Mesh): void {
    const mesa = (c: Construtor, x: number, z: number, l: number, p: number, cor: number = COR.madeira) => {
      c.caixa(l, 0.08, p, cor, x, 0.86, z).caixa(l - 0.2, 0.05, p - 0.16, COR.escura, x, 0.28, z);
      for (const dx of [-1, 1]) for (const dz of [-1, 1]) c.caixa(0.08, 0.82, 0.08, COR.escura, x + dx * (l / 2 - 0.07), 0.41, z + dz * (p / 2 - 0.07));
    };
    // a bancada: morsa, martelo, lâmina em andamento e o quadro de ferramentas
    const b = new Construtor();
    mesa(b, -3.05, -3.5, 1.7, 0.75);
    b.caixa(0.24, 0.1, 0.2, COR.ferro, -3.65, 0.95, -3.3).caixa(0.07, 0.13, 0.2, COR.metal, -3.73, 1.06, -3.3).caixa(0.07, 0.13, 0.2, COR.metal, -3.58, 1.06, -3.3).cilindro(0.014, 0.014, 0.26, COR.metal, -3.44, 1.03, -3.3, { giro: [0, 0, Math.PI / 2] });
    b.caixa(0.62, 0.02, 0.09, 0xe4dcf5, -2.9, 0.915, -3.32, { giro: [0, 0.25, 0] }).caixa(0.2, 0.045, 0.07, 0x4c2c78, -2.55, 0.925, -3.41, { giro: [0, 0.25, 0] });
    b.cilindro(0.02, 0.02, 0.36, COR.madeira, -2.4, 0.92, -3.62, { giro: [Math.PI / 2, 0, 0.5] }).caixa(0.18, 0.07, 0.07, COR.ferro, -2.31, 0.94, -3.77);
    b.caixa(1.6, 0.85, 0.04, 0x8a6a44, -3.05, 1.72, -3.87).caixa(1.68, 0.05, 0.06, COR.escura, -3.05, 2.16, -3.86).caixa(1.68, 0.05, 0.06, COR.escura, -3.05, 1.28, -3.86);
    for (const [x, a, cor] of [[-3.65, 0.5, COR.metal], [-3.45, 0.42, 0xc23038], [-3.25, 0.55, COR.ferro], [-3.05, 0.36, 0xd0a040]] as const) b.caixa(0.05, a, 0.025, cor, x, 2 - a / 2, -3.83).caixa(0.075, a * 0.38, 0.035, COR.madeira, x, 1.98 - a * 0.85, -3.825);
    b.peca(new T.TorusGeometry(0.17, 0.035, 10, 28), COR.metal, -2.72, 1.78, -3.82).esfera(0.02, 0xc0923f, -2.45, 2, -3.83).cilindro(0.09, 0.09, 0.02, 0xc9cdd2, -2.45, 1.75, -3.83, { giro: [Math.PI / 2, 0, 0] });
    // a mesa de abertura, com a serra de disco em um braço
    const a = new Construtor();
    mesa(a, -2.85, 3.45, 1.4, 0.75, COR.ferro);
    a.caixa(0.1, 0.62, 0.12, 0xc23038, -3.42, 1.2, 3.62).caixa(0.5, 0.09, 0.1, 0xc23038, -3.2, 1.5, 3.62).caixa(0.2, 0.16, 0.18, COR.metal, -2.98, 1.46, 3.6).caixa(0.09, 0.05, 0.05, 0x3ddc68, -2.35, 0.93, 3.2, { luminoso: true });
    const d = new Construtor(), dentes = new T.Shape();
    for (let i = 0; i < 36; i++) { const r = i % 2 ? 0.2 : 0.245, k = (i * Math.PI) / 18; if (i) dentes.lineTo(Math.cos(k) * r, Math.sin(k) * r); else dentes.moveTo(r, 0); }
    d.peca(indexada(new T.ExtrudeGeometry(dentes, { depth: 0.014, bevelEnabled: false })), 0xc9cdd2, 0, 0, -0.007, { traco: 0.006 }).cilindro(0.05, 0.05, 0.06, 0xd8343a, 0, 0, 0, { giro: [Math.PI / 2, 0, 0] });
    d.montar(this.serra, false);
    this.serra.position.set(-2.85, 1.36, 3.5);
    // a mesa de coleção: papel, fita e tesoura
    const k = new Construtor();
    mesa(k, -1.95, 0.5, 1.5, 0.85);
    k.caixa(1.3, 0.012, 0.7, 0x5f8a6a, -1.95, 0.906, 0.5, { traco: 0.004 }).cilindro(0.06, 0.06, 0.09, 0xc23038, -1.38, 0.96, 0.25).cilindro(0.025, 0.025, 0.1, 0xe8e2d4, -1.38, 0.96, 0.25, { traco: 0 }).cilindro(0.06, 0.06, 0.09, 0xd0a040, -1.36, 0.96, 0.42);
    k.cilindro(0.035, 0.035, 0.75, 0xc09258, -2.52, 0.95, 0.5, { giro: [Math.PI / 2, 0, 0] });
    for (const s of [-1, 1]) k.caixa(0.02, 0.01, 0.22, 0xc9cdd2, -1.55 + s * 0.012, 0.92, 0.75, { giro: [0, s * 0.12, 0] }).peca(new T.TorusGeometry(0.035, 0.01, 8, 20), 0xd8343a, -1.55 + s * 0.04, 0.92, 0.89, { giro: [Math.PI / 2, 0, 0] });
    for (const [e, c] of [['bancada', b], ['abertura', a], ['colecao', k]] as const) { const g = (this.mesas[e] = new T.Group()); c.montar(g, false); this.grupo.add(g); }
    this.mesas.abertura.add(this.serra, this.naMesa, placa('ABERTURA', 0.95, 0.2, -2.85, 2.06, 3.87, Math.PI));
    this.mesas.bancada.add(placa('BANCADA', 0.9, 0.2, -3.05, 2.36, -3.86, 0));
    this.mesas.colecao.add(this.prontas);
    // o depósito cresce para cima: caixas sobre as estantes e, no fim, uma prateleira alta
    const m = new Construtor(), n = new Construtor();
    for (const [z, l] of [[-2.35, 0.6], [-0.05, 0.6], [0.85, 0.55], [2, 0.7]] as const) m.caixa(0.55, 0.4, l, z > 1 ? 0x7a3b3b : COR.papelao, -4.55, 2.41, z, { giro: [0, z * 0.05, 0] });
    for (const z of [-1.9, 1.2]) n.caixa(0.5, 0.05, 2.3, COR.madeira, -3.75, 2.42, z).caixa(0.04, 0.45, 0.04, COR.ferro, -3.55, 2.65, z - 1).caixa(0.04, 0.45, 0.04, COR.ferro, -3.55, 2.65, z + 1);
    for (const [z, cor] of [[-2.6, COR.papelao], [-1.95, 0x5a6f7a], [-1.3, COR.papelao], [0.5, 0x7a3b3b], [1.2, COR.papelao], [1.9, 0x5a6f7a]] as const) n.caixa(0.42, 0.32, 0.5, cor, -3.75, 2.61, z);
    [m, n].forEach((c, i) => { c.montar(this.maisCaixas[i]!, false); this.grupo.add(this.maisCaixas[i]!); });
  }

  private montarMelhorias(): void {
    const de = (m: Melhoria, faz: (c: Construtor, g: T.Group) => void) => { const c = new Construtor(), g = (this.enfeites[m] = new T.Group()); faz(c, g); c.montar(g, false); this.grupo.add(g); };
    const CREME = 0xe9dcbc, VERDE = 0x5f8a6a, OURO = 0xc0923f;
    de('paredes', (c) => {
      // um painel fino na frente de cada parede; o que está pendurado fica por cima
      for (const [x, z, l, p] of [[0, -3.893, 9.78, 0.012], [0, 3.893, 9.78, 0.012], [-4.893, 0, 0.012, 7.78], [4.893, 0, 0.012, 7.78]] as const) {
        c.caixa(l, 2.04, p, CREME, x, 1.97, z, { traco: 0 }).caixa(l + 0.03, 0.88, p + 0.03, VERDE, x, 0.44, z, { traco: 0 }).caixa(l + 0.07, 0.07, p + 0.07, 0xf4ecd8, x, 0.93, z, { traco: 0.005 }).caixa(l + 0.07, 0.12, p + 0.07, 0xf4ecd8, x, 0.06, z, { traco: 0.005 });
        // listras bem claras, do lambril ao teto
        for (let i = -9; i <= 9; i++) if (l > p) c.caixa(0.12, 1.98, 0.004, 0xdfcfa8, x + i * 0.51, 1.98, z - Math.sign(z) * 0.008, { traco: 0 }); else if (Math.abs(i) < 8) c.caixa(0.004, 1.98, 0.12, 0xdfcfa8, x - Math.sign(x) * 0.008, 1.98, z + i * 0.51, { traco: 0 });
      }
    });
    de('piso', (c) => { c.caixa(9.78, 0.012, 7.78, 0x9a6236, 0, 0.007, 0, { traco: 0, estampa: 'tabuas', mundo: true }); });
    de('luzes', (c) => { for (const [x, z, g] of ARANDELAS) c.em(x, z, g, (d) => arandelaDeVidro(d, 0, -0.02)); });
    de('valsa', (c) => {
      // um gramofone ao lado do rádio: a valsa sai dele
      c.caixa(0.3, 0.14, 0.3, 0x74482b, 4.45, 0.93, -3.42, { macio: 0.02 }).cilindro(0.13, 0.13, 0.015, 0x1c1a1c, 4.45, 1.01, -3.42).cilindro(0.045, 0.045, 0.018, 0xc23038, 4.45, 1.012, -3.42, { traco: 0 });
      c.tubo([[4.56, 1.0, -3.52], [4.6, 1.16, -3.56], [4.53, 1.28, -3.52], [4.45, 1.32, -3.42]], 0.018, OURO, 0, 0, 0);
      c.torno([[0.02, 0], [0.04, 0.08], [0.09, 0.16], [0.19, 0.24], [0.2, 0.25], [0.1, 0.17], [0.03, 0.08]], OURO, 4.45, 1.32, -3.42, { giro: [1.05, 0, 0.5] });
    });
    de('plantas', (c) => {
      vasoComPlanta(c, -4.5, -3.5, 0x3f7fa8);
      vasoComPlanta(c, 4.55, 2.85, 0xc0603a);
      // a janela, com a rua à noite
      this.janela(c, true);
      c.caixa(0.95, 0.05, 0.16, 0xf4ecd8, 3.55, 1.31, -3.82);
      for (const x of [3.25, 3.85]) c.cilindro(0.07, 0.05, 0.1, 0xc0603a, x, 1.385, -3.8).esfera(0.09, 0x4c8a4a, x, 1.48, -3.8).esfera(0.03, x > 3.5 ? 0xffd34a : 0xe86a8a, x + 0.04, 1.55, -3.75);
    });
    const suja = new Construtor();
    this.janela(suja, false);
    suja.montar(this.janelaSuja, false);
    this.grupo.add(this.janelaSuja);
    de('vitrine', (c, g) => {
      // na parede, por cima da cama
      c.caixa(0.05, 0.98, 1.7, 0x4a2c1c, 4.87, 1.68, 1.4);
      for (const y of [1.2, 1.68, 2.16]) c.caixa(0.2, 0.035, 1.7, 0x74482b, 4.8, y, 1.4);
      for (const z of [0.55, 2.25]) c.caixa(0.2, 0.98, 0.035, 0x74482b, 4.8, 1.68, z);
      for (const y of [1.6, 2.09]) c.caixa(0.03, 0.02, 1.6, 0xffe9b8, 4.73, y + 0.04, 1.4, { luminoso: true, traco: 0 });
      for (let i = 0; i < 6; i++) {
        const q = new T.Mesh(new T.PlaneGeometry(0.4, 0.4), new T.MeshBasicMaterial({ transparent: true, alphaTest: 0.05 }));
        q.position.set(4.755, i < 3 ? 1.9 : 1.42, 0.86 + (i % 3) * 0.54);
        q.rotation.y = -Math.PI / 2;
        q.visible = false;
        this.quadros.push(q);
        g.add(q);
      }
    });
    de('sala', (c) => {
      c.caixa(2.5, 0.016, 1.9, 0x8f2f3a, 2.05, 0.018, -0.55, { estampa: 'tecido', traco: 0.006 }).caixa(2.2, 0.018, 1.6, 0xd8b06a, 2.05, 0.019, -0.55, { estampa: 'tecido', traco: 0 }).caixa(2.05, 0.02, 1.45, 0x7a2430, 2.05, 0.02, -0.55, { estampa: 'tecido', traco: 0 });
      // a poltrona olha para a mesa de centro
      const cor = 0x3f7f6a;
      c.caixa(0.62, 0.2, 0.62, cor, 2.72, 0.32, -0.55, { macio: 0.05, estampa: 'tecido' }).caixa(0.5, 0.12, 0.5, 0x4f9680, 2.68, 0.46, -0.55, { macio: 0.05, estampa: 'tecido' }).caixa(0.18, 0.75, 0.68, cor, 3.05, 0.66, -0.55, { macio: 0.07, estampa: 'tecido', giro: [0, 0, -0.12] });
      for (const d of [-1, 1]) c.caixa(0.62, 0.22, 0.14, cor, 2.76, 0.52, -0.55 + d * 0.36, { macio: 0.05, estampa: 'tecido' });
      for (const x of [2.48, 2.98]) for (const z of [-0.82, -0.28]) c.cilindro(0.03, 0.02, 0.2, 0x3a2a20, x, 0.12, z);
      c.cilindro(0.33, 0.33, 0.04, 0x74482b, 1.55, 0.42, -0.55).cilindro(0.035, 0.05, 0.38, 0x50301e, 1.55, 0.21, -0.55).cilindro(0.18, 0.2, 0.03, 0x50301e, 1.55, 0.04, -0.55);
      c.caixa(0.2, 0.035, 0.15, 0x2f4f7a, 1.48, 0.458, -0.48, { giro: [0, 0.4, 0] });
      abajur(c, 1.66, 0.44, -0.66, 0.75);
    });
    de('neon', (c, g) => {
      const t = document.createElement('canvas');
      t.width = 1024; t.height = 240;
      const k = t.getContext('2d')!;
      k.font = 'bold 150px Georgia';
      k.textAlign = 'center'; k.textBaseline = 'middle';
      k.lineJoin = 'round';
      for (const [cor, l, borra] of [['#ff2f92', 16, 46], ['#ff6ab4', 9, 18], ['#fff0f8', 3.5, 0]] as const) { k.strokeStyle = k.shadowColor = cor; k.lineWidth = l; k.shadowBlur = borra; k.strokeText('GREEDLOCK', 512, 124); }
      const mapa = new T.CanvasTexture(t);
      mapa.colorSpace = T.SRGBColorSpace;
      const q = new T.Mesh(new T.PlaneGeometry(2.5, 0.586), new T.MeshBasicMaterial({ map: mapa, transparent: true, depthWrite: false }));
      q.position.set(-0.55, 2.42, -3.84);
      g.add(q);
      this.brilho = q.material as T.MeshBasicMaterial;
      c.caixa(2.3, 0.02, 0.02, COR.ferro, -0.55, 2.71, -3.86, { traco: 0.004 }).caixa(2.3, 0.02, 0.02, COR.ferro, -0.55, 2.14, -3.86, { traco: 0.004 });
    });
  }
  private brilho: T.MeshBasicMaterial | undefined;
  private janela(c: Construtor, limpa: boolean): void {
    c.caixa(1, 0.9, 0.05, limpa ? 0xf4ecd8 : COR.escura, 3.55, 1.8, -3.88).caixa(0.86, 0.76, 0.02, limpa ? 0x24406a : 0x6f6a58, 3.55, 1.8, -3.855, { traco: 0.004, luminoso: limpa });
    if (limpa) {
      // a lua e os prédios, com algumas janelas acesas
      c.esfera(0.06, 0xfff6d8, 3.83, 2.05, -3.845, { escala: [1, 1, 0.15], luminoso: true, traco: 0 });
      for (const [x, a] of [[3.2, 0.34], [3.37, 0.5], [3.56, 0.27], [3.73, 0.42], [3.9, 0.22]] as const) { c.caixa(0.15, a, 0.008, 0x101b30, x, 1.43 + a / 2, -3.842, { traco: 0, luminoso: true }); for (let i = 0; i < a / 0.12 - 1; i++) c.caixa(0.03, 0.035, 0.004, 0xffd98a, x + (i % 2 ? 0.035 : -0.03), 1.5 + i * 0.11, -3.836, { traco: 0, luminoso: true }); }
    } else for (const [x, y, l] of [[3.35, 1.95, 0.3], [3.7, 1.65, 0.36], [3.5, 1.72, 0.2]] as const) c.caixa(l, 0.12, 0.004, 0x5c5746, x, y, -3.843, { traco: 0, giro: [0, 0, 0.5] });
    c.caixa(0.04, 0.8, 0.03, limpa ? 0xf4ecd8 : COR.escura, 3.55, 1.8, -3.835, { traco: 0.004 }).caixa(0.9, 0.04, 0.03, limpa ? 0xf4ecd8 : COR.escura, 3.55, 1.8, -3.835, { traco: 0.004 });
  }

  private posto = '';
  private exibidos = '';
  private mostrarMesas(casa: Casa, tempo: number): void {
    for (const e of TODAS_AS_ESTACOES) this.mesas[e].visible = temEstacao(casa, e);
    for (const m of TODAS_AS_MELHORIAS) this.enfeites[m].visible = temMelhoria(casa, m);
    this.janelaSuja.visible = !temMelhoria(casa, 'plantas');
    for (const l of this.lampadas.slice(2)) l.apagada = !temMelhoria(casa, 'luzes');
    this.maisCaixas.forEach((g, i) => (g.visible = casa.nivel >= i + 2));
    if (this.brilho) this.brilho.opacity = opcoes.menosLuzes || Math.sin(tempo * 0.9) + Math.sin(tempo * 23) < 1.93 ? 1 : 0.45;
    const { abertura: a, caixas = [] } = casa;
    this.serra.visible = !!a?.faltam;
    this.serra.rotation.z = tempo * 9;
    const posto = `${a?.item.id} ${a?.faltam === 0} ${caixas.join()}`;
    if (posto !== this.posto) {
      this.posto = posto;
      const solta = (g: T.Group) => { g.traverse((o) => { if (o instanceof T.Mesh) o.geometry.dispose(); }); g.clear(); };
      solta(this.naMesa);
      solta(this.prontas);
      // o item fechado: uma mala do tamanho dele, aberta quando a serra termina
      if (a) {
        const l = Math.min(0.62, 0.22 + a.item.largura * 0.13), h = Math.min(0.36, 0.1 + a.item.altura * 0.09), cor = { C: 0x8a6a44, B: 0x378f4e, A: 0x2f69cf, S: 0x8446bd, 'S+': 0xb9860f, Kit: 0x8a6a44 }[a.item.nivel];
        const c = new Construtor().caixa(l, h, 0.34, cor, -2.85, 0.9 + h / 2, 3.45).caixa(l + 0.02, 0.03, 0.36, 0xd0a040, -2.85, 0.9 + h * 0.62, 3.45);
        if (!a.faltam) c.caixa(l - 0.06, 0.03, 0.26, 0xffe58a, -2.85, 0.92 + h, 3.45, { luminoso: true });
        c.montar(this.naMesa, false);
      }
      caixas.slice(0, 6).forEach((q, i) => { const g = caixaDaColecao(q); if (i < 2) g.position.set(-2.18 + i * 0.5, 1.02, 0.6); else g.position.set(-2.35 + (i - 2) % 2 * 0.7, 0.45, 0.5); g.scale.setScalar(i < 2 ? 0.62 : 0.55); g.visible = i < 4; this.prontas.add(g); });
    }
    if (!temMelhoria(casa, 'vitrine')) return;
    const itens = naVitrine(casa), chave = itens.map((i) => i.id).join();
    if (chave === this.exibidos) return;
    this.exibidos = chave;
    this.quadros.forEach((q, i) => {
      const item = itens[i], m = q.material as T.MeshBasicMaterial;
      m.map?.dispose();
      m.map = null;
      q.visible = false;
      const url = item && desenho(item);
      if (!url) return;
      const img = new Image();
      img.onload = () => {
        if (this.exibidos !== chave) return;
        const t = document.createElement('canvas'), k = 128 / Math.max(item.largura, item.altura);
        t.width = t.height = 128;
        t.getContext('2d')!.drawImage(img, (128 - item.largura * k) / 2, 128 - item.altura * k, item.largura * k, item.altura * k);
        m.map = new T.CanvasTexture(t);
        m.map.colorSpace = T.SRGBColorSpace;
        m.needsUpdate = true;
        q.visible = true;
      };
      img.src = url;
    });
  }
  private estante(c: Construtor, z: number, larg: number): void {
    for (const y of [0.2, 0.92, 1.64, 2.18]) c.caixa(0.66, 0.05, larg, COR.madeira, -4.55, y, z);
    for (const dz of [-1, 1]) for (const x of [-4.85, -4.25]) c.caixa(0.06, 2.2, 0.06, COR.ferro, x, 1.1, z + dz * (larg / 2 - 0.03));
  }
  atualizar(casa: Casa, tempo = 0): void {
    this.mostrarMesas(casa, tempo);
    this.segunda.visible = casa.nivel > 0;
    this.exposta.visible = !!casa.maquete;
    this.quadro.visible = !!casa.prontuario;
    for (const l of ['hotel', 'hospital'] as const) this.rumos[l].visible = (casa.destino ?? 'hotel') === l;
    const { grade } = casa.deposito;
    const cheio = grade.pilhas.reduce((n, p) => n + p.item.largura * p.item.altura, 0) / (DEPOSITO[0]!.grade[0] * DEPOSITO[0]!.grade[1]);
    this.caixas.forEach((g, i) => (g.visible = cheio > i / this.caixas.length));
  }
}

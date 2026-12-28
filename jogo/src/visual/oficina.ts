import * as T from 'three';
import { DEPOSITO, type Casa } from '../regras/casa';
import type { Caixa } from '../regras/geometria';
import type { Lampada } from './cenario';
import type { Lugar } from '../regras/planta';
import { maquete, prontuario } from './maquete';
import { Construtor, letreiro } from './quadrinho';

const COR = { parede: 0x94856f, tijolo: 0xa8705a, piso: 0x8a857a, madeira: 0x7a5230, escura: 0x3a2a20, metal: 0x7f888c, ferro: 0x4b5357, papelao: 0xb98a55, caqui: 0x6f6d4c };

/** A garagem (D-152): começa quase vazia, e o que se compra aparece nela. */
export class Oficina {
  readonly grupo = new T.Group();
  readonly lampadas: Lampada[] = [{ x: 0, y: 2.35, z: 0.3, area: 'garagem', forca: 12 }, { x: 1.7, y: 1.5, z: -2.9, area: 'garagem', forca: 4 }];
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
    const p = new Construtor().caixa(0.56, 0.72, 0.05, COR.escura, -2.75, 1.7, -3.87);
    prontuario(p, -2.75, 1.7, -3.835, 1.5);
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
    this.rumos = { hotel: placa('HOTEL', 0.8, 0.24, 0, 2.78, 3.8, Math.PI), hospital: placa('HOSPITAL', 1.1, 0.24, 0, 2.78, 3.8, Math.PI, '#b8d8cc') };
  }
  private estante(c: Construtor, z: number, larg: number): void {
    for (const y of [0.2, 0.92, 1.64, 2.18]) c.caixa(0.66, 0.05, larg, COR.madeira, -4.55, y, z);
    for (const dz of [-1, 1]) for (const x of [-4.85, -4.25]) c.caixa(0.06, 2.2, 0.06, COR.ferro, x, 1.1, z + dz * (larg / 2 - 0.03));
  }
  atualizar(casa: Casa): void {
    this.segunda.visible = casa.nivel > 0;
    this.exposta.visible = !!casa.maquete;
    this.quadro.visible = !!casa.prontuario;
    for (const l of ['hotel', 'hospital'] as const) this.rumos[l].visible = (casa.destino ?? 'hotel') === l;
    const { grade } = casa.deposito;
    const cheio = grade.pilhas.reduce((n, p) => n + p.item.largura * p.item.altura, 0) / (DEPOSITO[0]!.grade[0] * DEPOSITO[0]!.grade[1]);
    this.caixas.forEach((g, i) => (g.visible = cheio > i / this.caixas.length));
  }
}

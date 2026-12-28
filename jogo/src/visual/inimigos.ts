import * as T from 'three';
import { TIPOS, giroDoCorpo, type Inimigo, type TipoDeInimigo } from '../regras/inimigo';
import { mala } from './cenario';
import { Construtor } from './quadrinho';

const COR = { farda: 0x8a2530, calca: 0x1f1a22, ouro: 0xd0a040, pele: 0xd9c2ae, vestido: 0x231e28, avental: 0xe8e4d2, roupao: 0x3d5480, pijama: 0xb09a78, cabelo: 0x4a3c30 };
/** O que muda no esqueleto de cada um. `braco`: comprimento em relação ao do Mensageiro. */
const FORMA: Record<TipoDeInimigo, { escala: [number, number]; braco: number; manga: number; mao: number; perna: number }> = {
  mensageiro: { escala: [1, 1], braco: 1, manga: COR.farda, mao: 0xf0ebe0, perna: COR.calca },
  camareira: { escala: [1.12, 1.22], braco: 0.86, manga: COR.vestido, mao: COR.pele, perna: COR.calca },
  hospede: { escala: [1, 0.94], braco: 0.72, manga: COR.roupao, mao: COR.pele, perna: COR.pijama },
};

const TRONCO: Record<TipoDeInimigo, (c: Construtor) => void> = {
  mensageiro(corpo) {
    corpo.capsula(0.19, 0.4, COR.farda, 0, 0.36, 0, { escala: [1.05, 1, 0.75] })
      .cilindro(0.055, 0.06, 0.16, COR.pele, 0, 0.76, 0)
      .esfera(0.155, COR.pele, 0, 0.96, 0, { escala: [0.95, 1.12, 0.95] })
      .cilindro(0.15, 0.15, 0.13, COR.farda, 0, 1.13, 0).cilindro(0.153, 0.153, 0.03, COR.ouro, 0, 1.08, 0);
    for (let i = 0; i < 4; i++) for (const d of [-1, 1]) corpo.esfera(0.018, COR.ouro, d * 0.06, 0.2 + i * 0.12, -0.15, { traco: 0.004 });
    for (const d of [-1, 1]) corpo.caixa(0.12, 0.03, 0.14, COR.ouro, d * 0.22, 0.64, 0);
  },
  camareira(c) {
    c.capsula(0.19, 0.42, COR.vestido, 0, 0.36, 0, { escala: [1, 1, 0.78] }).cilindro(0.2, 0.46, 1.02, COR.vestido, 0, -0.42, 0)
      .caixa(0.24, 0.34, 0.03, COR.avental, 0, 0.42, -0.15).caixa(0.34, 0.8, 0.03, COR.avental, 0, -0.36, -0.36, { giro: [0.25, 0, 0] })
      .caixa(0.42, 0.05, 0.36, COR.avental, 0, 0.12, 0, { traco: 0.006 })
      .cilindro(0.05, 0.06, 0.16, COR.pele, 0, 0.76, 0).esfera(0.15, COR.pele, 0, 0.96, 0, { escala: [0.92, 1.2, 0.95] })
      .esfera(0.158, COR.cabelo, 0, 1, 0.035, { escala: [0.95, 1.1, 0.9] })
      .cilindro(0.17, 0.13, 0.1, COR.avental, 0, 1.14, 0).caixa(0.1, 0.018, 0.02, 0x120b0b, 0, 0.88, -0.14, { traco: 0 });
    for (const d of [-1, 1]) c.esfera(0.032, 0xf8f6ea, d * 0.055, 0.99, -0.128, { traco: 0.004 });
  },
  hospede(c) {
    c.capsula(0.2, 0.4, COR.roupao, 0, 0.36, 0, { escala: [1.05, 1, 0.78] }).cilindro(0.22, 0.33, 0.6, COR.roupao, 0, -0.2, 0)
      .caixa(0.05, 0.62, 0.03, COR.avental, -0.03, 0.3, -0.155, { traco: 0.005 }).caixa(0.44, 0.05, 0.36, 0x2b3c60, 0, 0.08, 0, { traco: 0.006 })
      .cilindro(0.055, 0.06, 0.16, COR.pele, 0, 0.76, 0).esfera(0.155, COR.pele, 0, 0.96, 0, { escala: [0.95, 1.12, 0.95] })
      .esfera(0.165, COR.cabelo, 0, 1.02, -0.035, { escala: [0.98, 1.05, 0.92] })
      // o rosto fica nas costas
      .caixa(0.09, 0.016, 0.02, 0x120b0b, 0, 0.88, 0.14, { traco: 0 });
    for (const d of [-1, 1]) c.esfera(0.028, 0xf8f6ea, d * 0.055, 0.98, 0.135, { traco: 0.004 }).esfera(0.012, 0x120b0b, d * 0.055, 0.98, 0.16, { traco: 0 });
  },
};

/** Humanos com um detalhe errado (D-159): o Mensageiro tem braços longos e nenhum rosto; a Camareira é alta demais; o Hóspede tem a cabeça para trás. */
export class CorpoDoInimigo {
  readonly grupo = new T.Group();
  private tronco = new T.Group();
  private pernas: T.Group[] = [];
  private bracos: T.Group[] = [];
  private cotovelos: T.Group[] = [];
  private mala: T.Group | undefined;
  private tintas: T.MeshToonMaterial[] = [];
  private fase = 0;
  private queda = 0;
  passadas = 0;

  constructor(private tipo: TipoDeInimigo) {
    const forma = FORMA[tipo];
    const b = forma.braco;
    const osso = (pai: T.Object3D, x: number, y: number, monta: (c: Construtor) => void): T.Group => {
      const g = new T.Group();
      g.position.set(x, y, 0);
      const c = new Construtor();
      monta(c);
      c.montar(g);
      pai.add(g);
      return g;
    };
    for (const d of [-1, 1]) this.pernas.push(osso(this.grupo, d * 0.11, 0.98, (c) => c.capsula(0.08, 0.72, forma.perna, 0, -0.45, 0).caixa(0.13, 0.1, 0.28, 0x0c0a0c, 0, -0.92, -0.05)));
    const corpo = new Construtor();
    TRONCO[tipo](corpo);
    corpo.montar(this.tronco);
    this.tronco.position.y = 0.98;
    this.grupo.add(this.tronco);
    for (const d of [-1, 1]) {
      const braco = osso(this.tronco, d * 0.27, 0.6, (c) => c.capsula(0.055, 0.46 * b, forma.manga, 0, -0.26 * b, 0));
      const ante = osso(braco, 0, -0.55 * b, (c) => c.capsula(0.045, 0.46 * b, forma.manga, 0, -0.25 * b, 0).esfera(0.065, forma.mao, 0, -0.56 * b, 0).caixa(0.09, 0.16, 0.05, forma.mao, 0, -0.56 * b - 0.1, 0));
      if (d < 0 && tipo === 'mensageiro') this.mala = osso(ante, 0, -0.72, (c) => mala(c, 0, -0.23, 0));
      this.bracos.push(braco);
      this.cotovelos.push(ante);
    }
    this.grupo.scale.set(forma.escala[0], forma.escala[1], forma.escala[0]);
    // material só dele: o clarão do golpe não pode acender o cenário inteiro
    const proprias = new Map<T.Material, T.MeshToonMaterial>();
    this.grupo.traverse((o) => {
      if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshToonMaterial)) return;
      if (!proprias.has(o.material)) proprias.set(o.material, o.material.clone());
      o.material = proprias.get(o.material)!;
    });
    this.tintas = [...proprias.values()];
  }

  atualizar(i: Inimigo, dt: number): void {
    this.grupo.position.set(i.x, 0, i.z);
    this.grupo.rotation.y = giroDoCorpo(i);
    const dados = TIPOS[i.tipo];
    const antes = Math.floor(this.fase / Math.PI);
    this.fase += i.rapidez * dt * 2.7;
    if (Math.floor(this.fase / Math.PI) > antes) this.passadas++;
    const onda = Math.sin(this.fase) * Math.min(0.6, i.rapidez * 0.3);
    this.pernas.forEach((p, k) => (p.rotation.x = k ? onda : -onda));

    const calmo = i.situacao === 'ronda' || i.situacao === 'investiga' || i.situacao === 'procura';
    // o Hóspede luta de costas: os braços se dobram para o lado errado
    const frente = this.tipo === 'hospede' && !calmo ? -1 : 1;
    // leva a mala na mão esquerda até cair, e luta com a direita
    if (this.mala) this.mala.visible = i.situacao !== 'morto' && !i.semMala;
    for (const t of this.tintas) t.emissive.setScalar(i.ferido > 0.4 ? 0.85 : 0);
    // ergue um braço enquanto prepara e o desce de uma vez no golpe
    let ombro = calmo ? 0 : 0.5;
    if (i.situacao === 'prepara') ombro = 0.5 + 2.3 * Math.min(1, (1 - i.tempo / dados.prepara) * 1.8);
    if (i.situacao === 'recupera') ombro = 0.7 + 0.6 * Math.max(0, 1 - (dados.recupera - i.tempo) * 5);
    const ligeiro = 1 - Math.exp(-dt * (i.situacao === 'recupera' ? 40 : 14));
    this.bracos.forEach((b, k) => {
      const alvo = (k ? ombro : calmo ? 0 : 0.15) * frente + (k ? -onda : onda) * (k ? 0.5 : 0.2);
      b.rotation.x += (alvo - b.rotation.x) * ligeiro;
      b.rotation.z = (k ? 1 : -1) * 0.12;
      this.cotovelos[k]!.rotation.x = calmo || !k ? 0 : 0.35 * frente;
    });
    const inclina = i.situacao === 'prepara' ? 0.12 : i.situacao === 'recupera' ? -0.35 : i.situacao === 'atordoado' ? 0.6 : i.situacao === 'persegue' ? -0.2 : 0;
    this.tronco.rotation.x += (inclina * frente - this.tronco.rotation.x) * ligeiro;
    // inclina a cabeça e o corpo para o lado quando percebe
    this.tronco.rotation.z += ((i.situacao === 'percebeu' ? 0.3 : 0) - this.tronco.rotation.z) * ligeiro;
    this.tronco.rotation.y = Math.sin(i.ferido * Math.PI) * 0.5;
    // derrubado por uma arma pesada, cai para trás e se levanta
    const caiu = i.situacao === 'atordoado' && i.tempo > 0.3;
    this.queda = i.situacao === 'morto' ? Math.min(1, this.queda + dt * 2.2) : caiu ? Math.min(0.8, this.queda + dt * 5) : Math.max(0, this.queda - dt * 3.5);
    const q = this.queda * this.queda;
    this.grupo.rotation.x = q * 1.5;
    this.grupo.position.y = q * 0.14;
  }
}

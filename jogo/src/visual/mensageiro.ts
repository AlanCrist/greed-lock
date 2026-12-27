import * as T from 'three';
import { MENSAGEIRO, type Inimigo } from '../regras/inimigo';
import { mala } from './cenario';
import { Construtor } from './quadrinho';

const COR = { farda: 0x8a2530, calca: 0x1f1a22, ouro: 0xd0a040, pele: 0xd9c2ae };

/** Humano com um detalhe errado: braços longos demais e nenhum rosto (D-159). */
export class CorpoDoMensageiro {
  readonly grupo = new T.Group();
  private tronco = new T.Group();
  private pernas: T.Group[] = [];
  private bracos: T.Group[] = [];
  private cotovelos: T.Group[] = [];
  private mala!: T.Group;
  private tintas: T.MeshToonMaterial[] = [];
  private fase = 0;
  private queda = 0;
  passadas = 0;

  constructor() {
    const osso = (pai: T.Object3D, x: number, y: number, monta: (c: Construtor) => void): T.Group => {
      const g = new T.Group();
      g.position.set(x, y, 0);
      const c = new Construtor();
      monta(c);
      c.montar(g);
      pai.add(g);
      return g;
    };
    for (const d of [-1, 1]) this.pernas.push(osso(this.grupo, d * 0.11, 0.98, (c) => c.capsula(0.08, 0.72, COR.calca, 0, -0.45, 0).caixa(0.13, 0.1, 0.28, 0x0c0a0c, 0, -0.92, -0.05)));
    const corpo = new Construtor()
      .capsula(0.19, 0.4, COR.farda, 0, 0.36, 0, { escala: [1.05, 1, 0.75] })
      .cilindro(0.055, 0.06, 0.16, COR.pele, 0, 0.76, 0)
      .esfera(0.155, COR.pele, 0, 0.96, 0, { escala: [0.95, 1.12, 0.95] })
      .cilindro(0.15, 0.15, 0.13, COR.farda, 0, 1.13, 0).cilindro(0.153, 0.153, 0.03, COR.ouro, 0, 1.08, 0);
    for (let i = 0; i < 4; i++) for (const d of [-1, 1]) corpo.esfera(0.018, COR.ouro, d * 0.06, 0.2 + i * 0.12, -0.15, { traco: 0.004 });
    for (const d of [-1, 1]) corpo.caixa(0.12, 0.03, 0.14, COR.ouro, d * 0.22, 0.64, 0);
    corpo.montar(this.tronco);
    this.tronco.position.y = 0.98;
    this.grupo.add(this.tronco);
    for (const d of [-1, 1]) {
      const braco = osso(this.tronco, d * 0.27, 0.6, (c) => c.capsula(0.055, 0.46, COR.farda, 0, -0.26, 0));
      const ante = osso(braco, 0, -0.55, (c) => c.capsula(0.045, 0.46, COR.farda, 0, -0.25, 0).esfera(0.065, 0xf0ebe0, 0, -0.56, 0).caixa(0.09, 0.16, 0.05, 0xf0ebe0, 0, -0.66, 0));
      if (d < 0) this.mala = osso(ante, 0, -0.72, (c) => mala(c, 0, -0.23, 0));
      this.bracos.push(braco);
      this.cotovelos.push(ante);
    }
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
    this.grupo.rotation.y = i.giro;
    const antes = Math.floor(this.fase / Math.PI);
    this.fase += i.rapidez * dt * 2.7;
    if (Math.floor(this.fase / Math.PI) > antes) this.passadas++;
    const onda = Math.sin(this.fase) * Math.min(0.6, i.rapidez * 0.3);
    this.pernas.forEach((p, k) => (p.rotation.x = k ? onda : -onda));

    const calmo = i.situacao === 'ronda' || i.situacao === 'investiga';
    // leva a mala na mão esquerda até cair, e luta com a direita
    this.mala.visible = i.situacao !== 'morto';
    for (const t of this.tintas) t.emissive.setScalar(i.ferido > 0.4 ? 0.85 : 0);
    // ergue um braço enquanto prepara e o desce de uma vez no golpe
    let ombro = calmo ? 0 : 0.5;
    if (i.situacao === 'prepara') ombro = 0.5 + 2.3 * Math.min(1, (1 - i.tempo / MENSAGEIRO.prepara) * 1.8);
    if (i.situacao === 'recupera') ombro = 0.7 + 0.6 * Math.max(0, 1 - (MENSAGEIRO.recupera - i.tempo) * 5);
    const ligeiro = 1 - Math.exp(-dt * (i.situacao === 'recupera' ? 40 : 14));
    this.bracos.forEach((b, k) => {
      const alvo = (k ? ombro : calmo ? 0 : 0.15) + (k ? -onda : onda) * (k ? 0.5 : 0.2);
      b.rotation.x += (alvo - b.rotation.x) * ligeiro;
      b.rotation.z = (k ? 1 : -1) * 0.12;
      this.cotovelos[k]!.rotation.x = calmo || !k ? 0 : 0.35;
    });
    const inclina = i.situacao === 'prepara' ? 0.12 : i.situacao === 'recupera' ? -0.35 : i.situacao === 'atordoado' ? 0.6 : i.situacao === 'persegue' ? -0.2 : 0;
    this.tronco.rotation.x += (inclina - this.tronco.rotation.x) * ligeiro;
    // inclina a cabeça e o corpo para o lado quando percebe
    this.tronco.rotation.z += ((i.situacao === 'percebeu' ? 0.3 : 0) - this.tronco.rotation.z) * ligeiro;
    this.tronco.rotation.y = Math.sin(i.ferido * Math.PI) * 0.5;
    this.queda = i.situacao === 'morto' ? Math.min(1, this.queda + dt * 2.2) : 0;
    const q = this.queda * this.queda;
    this.grupo.rotation.x = q * 1.5;
    this.grupo.position.y = q * 0.14;
  }
}

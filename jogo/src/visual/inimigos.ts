import * as T from 'three';
import { TIPOS, giroDoCorpo, type Inimigo, type TipoDeInimigo } from '../regras/inimigo';
import { Corpo3D } from './corpo';

/** O que muda em cada um. `joelho`: -1 dobra para o lado errado. `levado`: o que carrega ou empurra. */
const FORMA: Record<TipoDeInimigo, { escala: [number, number]; joelho: 1 | -1; passada: number }> = {
  mensageiro: { escala: [1, 1], joelho: 1, passada: 1 },
  camareira: { escala: [1.08, 1.2], joelho: 1, passada: 0.7 },
  hospede: { escala: [1, 1], joelho: 1, passada: 1 },
  maqueiro: { escala: [1.02, 1.04], joelho: -1, passada: 0.9 },
  cirurgiao: { escala: [1.1, 1.18], joelho: 1, passada: 0.6 },
  interno: { escala: [0.97, 0.97], joelho: 1, passada: 1.1 },
};

/** Humanos com um detalhe errado (D-159, D-217): o Mensageiro não tem rosto; a Camareira é alta demais; o Hóspede tem a cabeça para trás; o Maqueiro dobra os joelhos ao contrário; o Cirurgião tem seis mãos; a boca do interno nunca se abre. */
export class CorpoDoInimigo {
  private corpo: Corpo3D;
  readonly grupo: T.Group;
  private levado: Corpo3D | undefined;
  private fase = 0;
  private tempo = Math.random() * 20;
  private queda = 0;
  private quadril: number;
  passadas = 0;
  /** Quanto se curva para a frente. */
  private dobra = 0;

  constructor(private tipo: TipoDeInimigo) {
    const forma = FORMA[tipo];
    this.corpo = new Corpo3D(tipo);
    this.grupo = this.corpo.grupo;
    this.quadril = this.corpo.osso('quadril').position.y;
    this.grupo.scale.set(forma.escala[0], forma.escala[1], forma.escala[0]);
    if (tipo === 'mensageiro') {
      this.levado = new Corpo3D('mala');
      this.levado.grupo.position.copy(this.corpo.palma('E')).add(new T.Vector3(0, -0.24, 0));
      this.corpo.osso('anteE').add(this.levado.grupo);
    } else if (tipo === 'maqueiro') {
      this.levado = new Corpo3D('maca');
      this.levado.grupo.scale.z = 0.7;
      this.grupo.add(this.levado.grupo);
    }
  }

  private danca(i: Inimigo): boolean { return this.tipo === 'hospede' && !!i.posto && i.situacao === 'ronda' && i.rapidez < 0.2; }
  atualizar(i: Inimigo, dt: number): void {
    const { corpo: c, tipo } = this, forma = FORMA[tipo], dados = TIPOS[tipo];
    const osso = (n: string) => c.osso(n);
    this.tempo += dt;
    this.grupo.position.set(i.x, 0, i.z);
    this.grupo.rotation.y = giroDoCorpo(i);
    const antes = Math.floor(this.fase / Math.PI);
    this.fase += i.rapidez * dt * 2.7;
    if (Math.floor(this.fase / Math.PI) > antes) this.passadas++;
    const forca = Math.min(0.62, i.rapidez * 0.32) * forma.passada, onda = Math.sin(this.fase), vai = Math.cos(this.fase);
    const calmo = i.situacao === 'ronda' || i.situacao === 'investiga' || i.situacao === 'procura', dorme = !!i.dorme;
    const errado = forma.joelho < 0;
    for (const [l, s] of [['E', -1], ['D', 1]] as const) {
      const ergue = Math.max(0, vai * s) * forca;
      osso(`coxa${l}`).rotation.x = onda * s * forca + (errado ? -0.36 - ergue * 0.5 : ergue * 0.5);
      osso(`canela${l}`).rotation.x = errado ? 0.72 + ergue * 1.2 : -0.05 - ergue * 1.5;
    }
    const altura = this.quadril * (errado ? 0.945 : 1) + Math.abs(vai) * forca * 0.05;
    for (const n of ['quadril', 'tronco', 'coxaE', 'coxaD']) osso(n).position.y = altura;

    // o Hóspede luta de costas: os braços se dobram para o lado errado
    const frente = tipo === 'hospede' && !calmo ? -1 : 1;
    if (this.levado) this.levado.grupo.visible = tipo === 'mensageiro' ? i.situacao !== 'morto' && !i.semMala : i.situacao !== 'morto';
    const clarao = i.ferido > 0.4 ? 0.85 : 0;
    c.tinta.emissive.setScalar(clarao);
    this.levado?.tinta.emissive.setScalar(clarao);
    // ergue um braço enquanto prepara e o desce de uma vez no golpe
    let ombro = calmo ? 0 : 0.5;
    if (i.situacao === 'prepara') ombro = 0.5 + 2.3 * Math.min(1, (1 - i.tempo / dados.prepara) * 1.8);
    if (i.situacao === 'recupera') ombro = 0.7 + 0.6 * Math.max(0, 1 - (dados.recupera - i.tempo) * 5);
    const ligeiro = 1 - Math.exp(-dt * (i.situacao === 'recupera' ? 40 : 14));
    const leva = (o: T.Bone, alvo: number, z = o.rotation.z) => { o.rotation.x += (alvo - o.rotation.x) * ligeiro; o.rotation.z += (z - o.rotation.z) * ligeiro; };
    if (tipo === 'maqueiro') {
      // empurra a maca, e é com ela que bate
      const bate = i.situacao === 'prepara' ? -0.35 * Math.min(1, (1 - i.tempo / dados.prepara) * 2) : i.situacao === 'recupera' ? 0.55 * Math.max(0, 1 - (dados.recupera - i.tempo) * 2.2) : 0;
      const m = this.levado!.grupo;
      m.position.z += (-bate - m.position.z) * ligeiro;
      m.rotation.x += ((i.situacao === 'prepara' ? 0.16 : 0) - m.rotation.x) * ligeiro;
      for (const l of ['E', 'D']) { leva(osso(`braco${l}`), 0.42 + bate * 0.9, l === 'E' ? 0.05 : -0.05); leva(osso(`ante${l}`), 0.8 - bate * 0.7); }
    } else if (tipo !== 'interno') for (const [l, s] of [['E', -1], ['D', 1]] as const) {
      const bate = s > 0;
      leva(osso(`braco${l}`), (bate ? ombro : calmo ? 0 : 0.15) * frente + -s * onda * forca * (bate ? 0.8 : tipo === 'mensageiro' ? 0.25 : 0.7), s * 0.04);
      leva(osso(`ante${l}`), (calmo ? 0.12 : bate ? 0.35 : 0.3) * frente);
    }
    // cada um tem o seu: bater na porta, fazer a cama, dançar sozinho (D-211)
    if (i.batendo > 0 && i.situacao !== 'morto' && tipo !== 'interno' && tipo !== 'maqueiro') {
      const toc = Math.max(0, Math.sin(this.tempo * 13));
      osso('bracoD').rotation.x = 1.55 + toc * 0.12;
      osso('anteD').rotation.x = 0.95 - toc * 0.5;
    } else if (i.fazCama && i.situacao === 'ronda' && i.espera > 0) {
      const t = this.tempo * 2.1;
      for (const [l, s] of [['E', -1], ['D', 1]] as const) { leva(osso(`braco${l}`), 1.25 + Math.sin(t + s * 0.5) * 0.32, Math.sin(t * 0.5) * 0.3); leva(osso(`ante${l}`), 0.35 + Math.cos(t) * 0.18); }
      this.dobra = 0.62 + Math.sin(t) * 0.1;
    } else if (this.danca(i)) {
      // valsa: três tempos, um braço na cintura de ninguém, o outro na mão de ninguém
      const t = this.tempo * 2.4, passo = Math.sin(t);
      leva(osso('bracoE'), -1.15 + passo * 0.05, -0.75); leva(osso('anteE'), -0.55);
      leva(osso('bracoD'), -0.95, -0.15); leva(osso('anteD'), -1.15);
      for (const [l, s] of [['E', -1], ['D', 1]] as const) { const e = Math.max(0, Math.sin(t + (s > 0 ? 0 : Math.PI))); osso(`coxa${l}`).rotation.x = -e * 0.3; osso(`canela${l}`).rotation.x = -e * 0.55; }
      for (const n of ['quadril', 'tronco', 'coxaE', 'coxaD']) osso(n).position.y = this.quadril + Math.abs(Math.cos(t)) * 0.035;
      this.grupo.position.x += Math.cos(i.giro) * passo * 0.12;
      this.grupo.position.z -= Math.sin(i.giro) * passo * 0.12;
    }
    if (!(i.fazCama && i.situacao === 'ronda' && i.espera > 0)) this.dobra = 0;
    if (tipo === 'cirurgiao') for (const k of [2, 3]) for (const [l, s] of [['E', -1], ['D', 1]] as const) {
      // as outras mãos nunca param
      const t = this.tempo * (calmo ? 1.1 : 3.4) + k * 1.9 + s;
      leva(osso(`braco${k}${l}`), Math.sin(t) * 0.16 + (calmo ? 0 : 0.25) + (ombro > 1 ? ombro * 0.45 : 0));
      leva(osso(`ante${k}${l}`), Math.sin(t * 1.3 + 1) * 0.28 + (calmo ? -0.1 : 0.2));
    }
    const tronco = osso('tronco'), cabeca = osso('cabeca');
    const respira = Math.sin(this.tempo * (dorme ? 1.1 : 1.8)) * (dorme ? 0.03 : 0.008);
    const inclina = i.situacao === 'prepara' ? (tipo === 'interno' ? 0.35 : 0.12) : i.situacao === 'recupera' ? (tipo === 'interno' ? -0.75 : -0.35) : i.situacao === 'atordoado' ? 0.6 : i.situacao === 'persegue' ? -0.2 : dorme ? -0.12 : 0;
    tronco.rotation.x += (inclina * frente + respira - this.dobra - tronco.rotation.x) * ligeiro;
    // inclina a cabeça e o corpo para o lado quando percebe
    tronco.rotation.z += ((i.situacao === 'percebeu' ? 0.3 : dorme ? Math.sin(this.tempo * 0.55) * 0.05 : this.danca(i) ? Math.sin(this.tempo * 2.4) * 0.09 : 0) - tronco.rotation.z) * ligeiro;
    tronco.rotation.y = Math.sin(i.ferido * Math.PI) * 0.5 + onda * forca * 0.12;
    // quem dorme tem a cabeça caída, e a ergue conforme o sono fica leve
    const caida = dorme ? -0.62 * (1 - (i.sono ?? 0) * 0.8) : tipo === 'interno' && !calmo ? Math.sin(this.tempo * 31) * 0.12 : 0;
    cabeca.rotation.x += (caida - tronco.rotation.x * 0.5 - cabeca.rotation.x) * Math.min(1, ligeiro * 0.6);
    cabeca.rotation.y = calmo && !dorme && tipo !== 'hospede' ? Math.sin(this.tempo * 0.9) * 0.28 : tipo === 'interno' && !calmo ? Math.sin(this.tempo * 23) * 0.25 : 0;
    cabeca.rotation.z = tipo === 'cirurgiao' ? Math.sin(this.tempo * 0.7) * 0.12 : 0;
    // derrubado por uma arma pesada, cai para trás e se levanta
    const caiu = i.situacao === 'atordoado' && i.tempo > 0.3;
    this.queda = i.situacao === 'morto' ? Math.min(1, this.queda + dt * 2.2) : caiu ? Math.min(0.8, this.queda + dt * 5) : Math.max(0, this.queda - dt * 3.5);
    const q = this.queda * this.queda;
    this.grupo.rotation.x = q * 1.5;
    this.grupo.position.y = q * 0.14;
  }
}

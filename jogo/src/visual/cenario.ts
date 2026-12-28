import * as T from 'three';
import { ALTURA, ANDARES_DO, AREAS, BILHETES, CAIXAS_DAS_PAREDES, GERENCIA, CORREDOR, COZINHA, ESPESSURA, LAVANDERIA, RESTAURANTE, SALAO, GUICHE, GUICHES, MOVEIS, PORTA, QUARTOS, SAGUAO, andarEm, areaEm, doAndar, lugarEm, placaDe, porAndar, type Andar, type Area, type Lugar, type Movel, type Quarto } from '../regras/mapa';
import type { Alas } from '../regras/alas';
import type { Ponto } from '../regras/geometria';
import { ITEM_MAQUETE } from '../regras/fundo';
import { ehDeColeta, type Coleta } from '../regras/coleta';
import { CIRURGIA, NECROTERIO } from '../regras/hospital';
import type { Chamada } from '../regras/senha';
import { comLuz, type EstadoDoQuarto } from '../regras/quartos';
import { TEMAS, type Recipiente } from '../regras/recipientes';
import { SAIDAS, funciona, type Saidas } from '../regras/saidas';
import { CORES } from '../interface/icones';
import { conteudoDaColeta, movelDeColeta } from './coleta';
import { Corpo3D } from './corpo';
import { DecoracaoDoHospital, PINTURA, carga, folhaDeQuarto, gavetaFinal, movelDoHospital, sacola, tampaDoHospital, type Ajuda } from './hospital';
import { maquete } from './maquete';
import { Telefones } from './telefone';
import { TELEFONES } from '../regras/telefone';
import { abajur, arandelaDeVidro, cadeira, folhaEntalhada, macaneta, peTorneado, vasoComPlanta } from './pecas';
import { Construtor, ehMadeira, letreiro } from './quadrinho';

const COR = { parede: 0x386a5e, madeira: 0x74482b, escura: 0x50301e, ouro: 0xc0923f, creme: 0xe8e2d4, tapete: 0x6a2a30, teto: 0xb7a88c, porta: 0x855030, painel: 0x68412a };
/** A cor das paredes escurece com a profundidade. */
const PAREDE: Record<Andar, number> = { 1: COR.parede, 2: COR.parede, 3: 0x6a3038, 4: PINTURA[4].parede, 5: PINTURA[5].parede, 6: PINTURA[6].parede };
const doHospital = (a: Andar): a is 4 | 5 | 6 => a > 3;
const DE_LADRILHO = new Set([CIRURGIA, NECROTERIO, 'raio-x', 'farmacia', 'refeitorio', 'vestiario']);
const COLCHAS = [0x39607a, 0x7a3b3b, 0x5f6a3a, 0x6a4a6a];

const LADRILHOS = new Map<Area, [number, number]>([[COZINHA, [0xd2ccba, 0x5a6864]], [LAVANDERIA, [0xc4d0c8, 0x92a69e]], [SALAO, [0x855030, 0]], [RESTAURANTE, [0x74482b, 0]], [GERENCIA, [0x50301e, 0]]]);
/** No que se pisa ali: muda o som do passo. O Saguão é de mármore, com um tapete no meio. */
export function pisoDe(p: Ponto): 'tapete' | 'madeira' | 'ladrilho' {
  const a = areaEm(p), cor = a && LADRILHOS.get(a);
  if (cor) return ehMadeira(cor[0]) ? 'madeira' : 'ladrilho';
  if (a === SAGUAO) return Math.abs(p.x) < 1.1 && p.z > 0.3 && p.z < 9.7 ? 'tapete' : 'ladrilho';
  return !doHospital(andarEm(p)) ? 'tapete' : a?.id === 'capela' ? 'madeira' : 'ladrilho';
}
/** Comprimento e fundo de um móvel virado: o mapa guarda as medidas já giradas. */
const medidas = (m: Movel): [number, number] => (Math.abs(Math.sin(m.frente ?? 0)) > 0.5 ? [m.profundidade, m.largura] : [m.largura, m.profundidade]);

/** Uma lâmpada do cenário. `area` evita gastar luz em um quarto que não se vê. */
export interface Lampada { x: number; y: number; z: number; area: string; forca: number;
  /** Não falha nem se apaga com a atenção do lugar. */
  fixa?: true;
  /** No hospital, a luz de um quarto só acende com o movimento (D-225). */
  apagada?: boolean }

/** Cada andar é desenhado em duas partes, para que a que está fora da tela não custe nada. */
type Parte = 0 | 1;
const parteDe = ({ x, z }: { x: number; z: number }): Parte => (z < -400 ? (z < -411 ? 1 : 0) : z < -280 ? (z < -314.5 && z > -380 ? 1 : 0) : z < -180 ? (z < -211 ? 1 : 0) : z < -100 ? (z < -130.5 ? 1 : 0) : z < -76.9 || (z > -40 && (x < -7.1 || (x < -6.05 && z > -0.2) || (z < -12.7 && z > -14.5 && x < -2.1))) ? 1 : 0);

export class Cenario {
  readonly grupo = new T.Group();
  readonly lampadas: Lampada[] = [];
  private portas = new Map<number, { folha: T.Group; fresta: T.Mesh; feita: T.Group; desfeita: T.Group; luz?: { malha: T.Object3D; lampada: Lampada } }>();

  /** Partes que se abrem, na mesma ordem dos recipientes. `t` vai de 0, fechado, a 1. */
  private tampas: { t: number; abrir: (t: number) => void }[] = [];
  /** Portas que não estavam ali: só no auge da atenção (D-153). Não abrem nem têm número. */
  readonly intrusas = new T.Group();
  /** Placa de cada saída, acesa e apagada. */
  private placas: [T.Object3D, T.Object3D][] = [];
  private cadeados = new Map<number, T.Group>();
  private cofres = new Map<number, { t: number; porta: T.Group; anda?: (t: number) => void }>();
  private montes = new Map<number, T.Group>();
  /** Cada guichê, aberto e fechado. */
  private guiches: [T.Group, T.Group][] = [];

  /** Cada andar tem o seu grupo, e só se desenha aquele em que o jogador está. */
  private andares: Record<Andar, T.Group> = porAndar(() => new T.Group());
  private onde = this.andares[1];
  private decoracao: DecoracaoDoHospital | undefined;
  /** A primeira das saídas deste lugar. */
  private primeiraSaida: number;
  /** A corda e a placa que interditam a escada na primeira expedição (D-121). */
  readonly interdicao = new T.Group();
  readonly escadaLivre = new T.Group();

  constructor(readonly lugar: Lugar = 'hotel') {
    this.primeiraSaida = SAIDAS.findIndex((s) => lugarEm(s.ponto) === lugar);
    if (lugar === 'hospital') this.decoracao = new DecoracaoDoHospital();
    for (const andar of ANDARES_DO[lugar]) {
      this.onde = this.andares[andar];
      this.grupo.add(this.onde);
      const partes = [new Construtor(), new Construtor()] as const;
      const [c, longe] = partes;
      this.pisos(partes, andar);
      this.paredes(partes, andar);
      if (doHospital(andar)) this.decorarHospital(partes, andar); else if (andar === 1) { this.saguao(c); this.servico(longe); } else if (andar === 2) { this.meio(c); this.baile(longe); } else { this.zero(c, longe); this.gerencia(longe); }
      for (const m of MOVEIS) {
        if (andarEm(m) !== andar) continue;
        if (m.tipo === 'corda') { const d = new Construtor(); this.movel(d, m); d.montar(this.interdicao, false); continue; }
        this.movel(partes[parteDe(m)], m);
        if (m.tipo in TEMAS) this.tampa(m);
      }
      if (andar === 1) { this.arandelas(c); this.portasIntrusas([-1, 1].flatMap((lado) => [-5.95, -8.15].map((z) => [lado * (2 - ESPESSURA / 2 - 0.03), z, lado] as const))); }
      // no hospital, do lado de dentro dos corredores laterais
      if (andar === 4) this.portasIntrusas([-1, 1].flatMap((lado) => [-202.4, -209.2].map((z) => [lado * (7 + ESPESSURA / 2 + 0.03), z, -lado] as const)));
      this.quartos(partes, andar);
      for (const g of GUICHES) if (andarEm(g) === andar) this.guiche(g);
      // do Corredor 200 para baixo há paredes atrás de paredes
      for (const parte of partes) parte.montar(this.onde, false, andar > 1);
    }
    this.andares[1].add(this.interdicao, this.escadaLivre);
  }
  mostrarAndar(a: Andar): void { for (const n of ANDARES_DO[this.lugar]) this.andares[n].visible = n === a; }
  liberarEscada(livre: boolean): void { this.interdicao.visible = !livre; this.escadaLivre.visible = livre; }

  /** Só existem nos quartos trancados: a placa com o número da chave, na cor do nível, a bagagem e o cofre (D-75, D-76, D-111). */
  porTesouros(rs: readonly Recipiente[], es: readonly EstadoDoQuarto[]): void {
    for (const { tranca, quarto: q } of es) {
      if (!tranca) continue;
      const g = new T.Group();
      const sai = -q.lado;
      const l = PORTA.largura / 2 - 0.015;
      new Construtor().caixa(0.05, 0.34, 0.3, COR.ouro, sai * 0.06, 1.05, l * 2 - 0.17).caixa(0.06, 0.16, 0.13, 0x8b8f94, sai * 0.11, 0.98, l * 2 - 0.17)
        .cilindro(0.05, 0.05, 0.03, 0x8b8f94, sai * 0.11, 1.09, l * 2 - 0.17, { giro: [0, 0, Math.PI / 2] }).montar(g, false);
      const placa = letreiro(`CHAVE ${placaDe(q.numero)}`, 0.62, 0.2, CORES[tranca], '#ffffff');
      placa.position.set(sai * 0.075, 1.72, l);
      placa.rotation.y = (sai * Math.PI) / 2;
      g.add(placa);
      this.portas.get(q.numero)!.folha.add(g);
      this.cadeados.set(q.numero, g);
    }
    for (const r of rs) {
      if (r.tipo === 'cofreFinal') this.portaDoCofreFinal(r);
      if (r.tipo === 'gavetaFinal') this.portaDaGaveta(r);
      if (r.tipo !== 'cofre' && r.tipo !== 'bagagem' && r.tipo !== 'sacola') continue;
      const { x0, x1, z0, z1, y1 } = r.caixa;
      const x = (x0 + x1) / 2, z = (z0 + z1) / 2, l = x1 - x0, p = z1 - z0;
      const g = new T.Group();
      g.position.set(x, 0, z);
      const c = new Construtor();
      this.andares[andarEm({ z })].add(g);
      if (r.tipo === 'sacola') { sacola(c, l, p); c.montar(g, false); continue; }
      if (r.tipo === 'bagagem') {
        c.caixa(l, 0.26, p, 0x7a3b3b, 0, 0.13, 0).caixa(l * 0.86, 0.2, p * 0.9, 0x5f6a3a, 0.02, 0.36, 0.01, { giro: [0, 0.12, 0] }).caixa(l * 0.6, 0.14, p * 0.7, 0xa8682f, -0.03, 0.53, 0, { giro: [0, -0.2, 0] });
        for (const d of [-1, 1]) c.caixa(0.05, 0.27, p + 0.01, COR.escura, d * l * 0.3, 0.13, 0, { traco: 0 });
        c.caixa(0.16, 0.05, 0.03, COR.ouro, 0, 0.17, -p / 2 - 0.02).montar(g, false);
        continue;
      }
      // caixa oca, com a porta virada para o meio do quarto
      const aco = 0x46535a;
      c.caixa(l, 0.07, p, aco, 0, 0.035, 0).caixa(l, 0.07, p, aco, 0, y1 - 0.035, 0).caixa(l, y1, 0.07, aco, 0, y1 / 2, -p / 2 + 0.035);
      for (const d of [-1, 1]) c.caixa(0.07, y1, p, aco, d * (l / 2 - 0.035), y1 / 2, 0);
      c.caixa(l - 0.14, 0.03, p - 0.12, COR.madeira, 0, y1 / 2, -0.02, { traco: 0 }).montar(g, false);
      const porta = new T.Group();
      porta.position.set(l / 2 - 0.05, 0, p / 2 - 0.01);
      const w = l - 0.1;
      const f = new Construtor().caixa(w, y1 - 0.1, 0.07, 0x5b6a72, -w / 2, y1 / 2, 0).cilindro(0.11, 0.11, 0.04, COR.ouro, -w / 2 - 0.08, y1 * 0.6, 0.05, { giro: [Math.PI / 2, 0, 0] })
        .cilindro(0.045, 0.045, 0.06, 0x1a1714, -w / 2 - 0.08, y1 * 0.6, 0.06, { giro: [Math.PI / 2, 0, 0] }).caixa(0.05, 0.2, 0.05, COR.ouro, -w / 2 + 0.17, y1 * 0.58, 0.06);
      f.montar(porta, false);
      g.add(porta);
      this.cofres.set(r.id, { t: 0, porta });
    }
  }

  /** A porta grossa do cofre da Gerência, com o volante e o teclado. */
  private portaDoCofreFinal(r: Recipiente): void {
    const m = MOVEIS.find((o) => o.tipo === 'cofreFinal')!;
    const [l, p] = medidas(m), a = m.altura;
    const g = new T.Group(), porta = new T.Group();
    g.position.set(m.x, 0, m.z);
    g.rotation.y = m.frente!;
    porta.position.set(l / 2 - 0.06, 0, -p / 2);
    const w = l - 0.12, x = -w / 2, deFrente: [number, number, number] = [Math.PI / 2, 0, 0];
    const c = new Construtor().caixa(w, a - 0.2, 0.12, 0x5b6a72, x, a / 2, 0).caixa(w - 0.16, a - 0.36, 0.03, 0x46535a, x, a / 2, -0.07, { traco: 0.008 })
      .cilindro(0.19, 0.19, 0.04, COR.ouro, x + 0.12, a * 0.5, -0.11, { giro: deFrente }).cilindro(0.13, 0.13, 0.05, 0x2a3238, x + 0.12, a * 0.5, -0.115, { giro: deFrente, traco: 0 })
      .caixa(0.24, 0.32, 0.05, 0x1a2024, x - 0.3, a * 0.62, -0.1).caixa(0.18, 0.06, 0.02, 0x8fe0a8, x - 0.3, a * 0.62 + 0.1, -0.13, { luminoso: true, traco: 0 });
    for (let i = 0; i < 9; i++) c.caixa(0.045, 0.045, 0.02, COR.creme, x - 0.36 + (i % 3) * 0.06, a * 0.62 + 0.03 - Math.floor(i / 3) * 0.06, -0.13, { traco: 0 });
    for (const d of [0, 1, 2]) c.caixa(0.34, 0.035, 0.035, COR.ouro, x + 0.12, a * 0.5, -0.14, { giro: [0, 0, (d * Math.PI) / 3], traco: 0.006 });
    c.montar(porta, false);
    g.add(porta);
    this.andares[3].add(g);
    this.cofres.set(r.id, { t: r.aberto ? 1 : 0, porta });
  }
  private portaDaGaveta(r: Recipiente): void {
    const m = MOVEIS.find((o) => o.tipo === 'gavetaFinal')!, [l, p] = medidas(m), g = new T.Group();
    g.position.set(m.x, 0, m.z);
    g.rotation.y = m.frente!;
    this.andares[andarEm(m)].add(g);
    this.cofres.set(r.id, { t: r.aberto ? 1 : 0, porta: g, anda: gavetaFinal(g, l, p, m.altura) });
  }
  private decorarHospital(partes: readonly [Construtor, Construtor], andar: 4 | 5 | 6): void {
    const h: Ajuda = {
      aviso: (...a) => this.aviso(...a), escada: (...a) => this.escada(...a), elevador: (...a) => this.elevador(...a), portaDeSaida: (...a) => this.portaDeSaida(...a),
      lampada: (x, y, z, area, forca, fixa) => void this.lampadas.push({ x, y, z, area, forca, ...(fixa && { fixa }) }), por: (o) => void this.onde.add(o), de: (p) => partes[parteDe(p)],
    };
    this.decoracao!.montar(andar, doAndar(AREAS, andar), MOVEIS.filter((m) => andarEm(m) === andar), h);
  }
  atualizarHospital(alas: Alas, chamada: Chamada, dt: number): void { this.decoracao?.atualizar(alas, chamada, dt); }
  private conteudos = new Map<number, T.Group>();
  /** O que há em cada móvel de coleta, à vista até alguém levar. */
  porColetas(cs: readonly Coleta[]): void {
    for (const { id, tipo, item, caixa: o } of cs) {
      // pelo lugar: em uma gravação antiga, o móvel pode não existir mais
      const m = MOVEIS.find((q) => q.tipo === tipo && Math.hypot(q.x - (o.x0 + o.x1) / 2, q.z - (o.z0 + o.z1) / 2) < 0.1);
      if (!m) continue;
      const [l, p] = medidas(m), g = new T.Group(), c = new Construtor();
      c.em(m.x, m.z, m.frente!, (d) => conteudoDaColeta(d, tipo, item, l, p));
      c.montar(g, false);
      this.andares[andarEm(m)].add(g);
      this.conteudos.set(id, g);
    }
    this.atualizarColetas(cs);
  }
  atualizarColetas(cs: readonly Coleta[]): void { for (const { id, n } of cs) { const g = this.conteudos.get(id); if (g) g.visible = n > 0; } }
  private maquete = new T.Group();
  private papel = new T.Group();
  /** O bilhete com o código, ou nada depois de lido. */
  private telefones: Telefones | undefined;
  /** `toca`: o que está tocando. */
  atualizarTelefones(toca: number | undefined, tempo: number, quieto: boolean): void {
    if (this.lugar === 'hotel') (this.telefones ??= new Telefones((i, g) => this.andares[andarEm(TELEFONES[i]!)].add(g))).atualizar(toca, tempo, quieto);
  }
  porBilhete(i: number | undefined): void {
    this.papel.visible = i !== undefined;
    if (i === undefined) return;
    const b = BILHETES[i]!;
    if (!this.papel.children.length) {
      const c = new Construtor().caixa(0.26, 0.34, 0.01, 0xfff6dc, 0, 0, 0, { luminoso: true }).esfera(0.022, 0xb02a2a, 0, 0.14, 0.012);
      for (let k = 0; k < 4; k++) c.caixa(k === 1 ? 0.18 : 0.14, k === 1 ? 0.06 : 0.012, 0.004, 0x2a1a12, 0, 0.09 - k * 0.055, 0.007, { traco: 0 });
      c.montar(this.papel, false);
      this.andares[3].add(this.papel);
    }
    this.papel.position.set(b.x, b.y, b.z);
    this.papel.rotation.set(b.y < 1 ? -Math.PI / 2 : 0, b.giro, 0, 'YXZ');
  }

  /** Sapatos deixados para fora: ali há um Hóspede. */
  porSapatos(quartos: readonly number[]): void {
    for (const n of quartos) {
      const c = new Construtor();
      const q = QUARTOS.find((o) => o.numero === n)!;
      const x = q.porta.x - q.lado * 0.27, z = q.porta.z + 0.72;
      for (const d of [-0.07, 0.07]) c.caixa(0.26, 0.07, 0.1, 0x1c100b, x, 0.045, z + d).caixa(0.11, 0.12, 0.1, 0x1c100b, x + q.lado * 0.08, 0.09, z + d);
      c.montar(this.andares[andarEm(q.porta)], false);
    }
  }

  atualizar(es: readonly EstadoDoQuarto[], rs: readonly Recipiente[], saidas: Saidas, dt: number): void {
    this.atualizarRecipientes(rs, dt);
    this.placas.forEach(([aberta, fechada], i) => { aberta.visible = funciona(saidas, i + this.primeiraSaida); fechada.visible = !aberta.visible; });
    for (const e of es) {
      const p = this.portas.get(e.quarto.numero)!;
      const suave = e.abertura * e.abertura * (3 - 2 * e.abertura);
      p.folha.rotation.y = e.quarto.lado * suave * 3.09;
      p.fresta.visible = p.luz ? (e.luz ?? 0) > 0 && !e.dentro && e.abertura === 0 : comLuz(e);
      if (p.luz) { const acesa = (e.luz ?? 0) > 0; p.luz.malha.visible = acesa; p.luz.lampada.apagada = !acesa; }
      const cadeado = this.cadeados.get(e.quarto.numero);
      if (cadeado) cadeado.visible = !!e.tranca;
      p.feita.visible = !!e.cama;
      p.desfeita.visible = !e.cama;
    }
  }

  private atualizarRecipientes(rs: readonly Recipiente[], dt: number): void {
    const noChao = new Set<number>();
    for (const r of rs) {
      if (r.tipo === 'chao' || r.tipo === 'malas' || r.tipo === 'carga') {
        noChao.add(r.id);
        if (!this.montes.has(r.id)) this.montes.set(r.id, this.monte((r.caixa.x0 + r.caixa.x1) / 2, (r.caixa.z0 + r.caixa.z1) / 2, r.tipo));
        continue;
      }
      if (r.tipo === 'leitoril') { this.decoracao!.unico.visible = r.grade.pilhas.length > 0; continue; }
      if (r.tipo === 'pedestal') { this.maquete.visible = r.grade.pilhas.some((p) => p.item === ITEM_MAQUETE); continue; }
      const p = this.tampas[r.id];
      const cofre = this.cofres.get(r.id);
      if (cofre) { cofre.t += Math.max(-dt * 2, Math.min(dt * 2, (r.aberto ? 1 : 0) - cofre.t)); if (cofre.anda) cofre.anda(cofre.t); else cofre.porta.rotation.y = -cofre.t * 1.9; continue; }
      if (!p) continue;
      const alvo = r.aberto ? 1 : 0;
      if (p.t === alvo) continue;
      p.t += Math.max(-dt * 4, Math.min(dt * 4, alvo - p.t));
      p.abrir(p.t * p.t * (3 - 2 * p.t));
    }
    for (const [id, g] of this.montes) {
      if (noChao.has(id)) continue;
      this.grupo.remove(g);
      g.traverse((o) => { if (o instanceof T.Mesh && !(o instanceof T.SkinnedMesh)) o.geometry.dispose(); });
      this.montes.delete(id);
    }
  }

  /** Trouxa provisória para o que foi largado. */
  private monte(x: number, z: number, tipo: Recipiente['tipo']): T.Group {
    const g = new T.Group();
    if (tipo === 'carga') { const c = new Construtor(); carga(c); c.montar(g, false); } else if (tipo === 'malas') {
      // a mesma que ele levava, deitada
      const m = new Corpo3D('mala').grupo;
      m.rotation.set(0, 0.4, Math.PI / 2, 'YXZ');
      m.position.y = 0.1;
      g.add(m);
    } else new Construtor().esfera(0.19, 0xa8682f, 0, 0.14, 0, { escala: [1, 0.8, 1] }).cilindro(0.09, 0.05, 0.1, 0x7a4a20, 0, 0.32, 0).montar(g, false);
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
      this.onde.add(g);
      return g;
    };
    let abrir: (t: number) => void = () => {};
    if (m.frente !== undefined) abrir = this.tampaVirada(m);
    else if (m.tipo === 'guardaRoupa') {
      const folhas = [-1, 1].map((d) => parte(x + d * (l / 2 - 0.03), a / 2, z - p / 2 - 0.02, (c) => {
        const f = l / 2 - 0.05;
        folhaEntalhada(c, f, a - 0.25, 0.04, (-d * f) / 2, 0, 0, { colunas: 1 });
        c.esfera(0.026, COR.ouro, -d * (f - 0.05), 0, -0.05);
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

  /** As partes que se abrem dos móveis virados para `frente`. Desenhadas com a frente para -z. */
  private tampaVirada(m: Movel): (t: number) => void {
    const [l, p] = medidas(m), a = m.altura, frente = -p / 2;
    const raiz = new T.Group();
    raiz.position.set(m.x, 0, m.z);
    raiz.rotation.y = m.frente!;
    this.onde.add(raiz);
    const parte = (x: number, y: number, z: number, monta: (c: Construtor) => void): T.Group => {
      const g = new T.Group();
      g.position.set(x, y, z);
      const c = new Construtor();
      monta(c);
      c.montar(g, false);
      raiz.add(g);
      return g;
    };
    const doOutro = tampaDoHospital(m.tipo, l, p, a, parte);
    if (doOutro) return doOutro;
    if (m.tipo === 'aparador') {
      const g = parte(0, a - 0.2, frente, (c) => c.caixa(l - 0.2, 0.2, 0.04, COR.porta, 0, 0, 0).caixa(l - 0.3, 0.14, 0.3, COR.escura, 0, 0, 0.17, { traco: 0 }).esfera(0.03, COR.ouro, -0.3, 0, -0.04).esfera(0.03, COR.ouro, 0.3, 0, -0.04));
      return (t) => (g.position.z = frente - t * 0.24);
    }
    if (m.tipo === 'geladeira') {
      const g = parte(l / 2, a / 2, frente - 0.03, (c) => c.caixa(l, a - 0.06, 0.06, 0xd9d2be, -l / 2, 0, 0).caixa(0.04, 0.5, 0.05, 0x8b8f94, -l + 0.1, 0.1, -0.05));
      return (t) => (g.rotation.y = -t * 1.8);
    }
    if (m.tipo === 'vitrine') {
      const folhas = [-1, 1].map((d) => parte(d * (l / 2 - 0.03), 1.05, frente - 0.02, (c) => {
        const f = l / 2 - 0.05;
        for (const y of [-0.38, 0.38]) c.caixa(f, 0.05, 0.04, COR.ouro, (-d * f) / 2, y, 0);
        for (const x of [0.02, f - 0.02]) c.caixa(0.04, 0.76, 0.04, COR.ouro, -d * x, 0, 0);
      }));
      return (t) => folhas.forEach((f, i) => (f.rotation.y = (i ? -1 : 1) * t * 1.9));
    }
    if (m.tipo === 'cesto') {
      const g = parte(0, a - 0.06, p / 2 - 0.05, (c) => c.caixa(l - 0.04, 0.06, p - 0.04, 0xc9b48a, 0, 0, -p / 2 + 0.05));
      return (t) => (g.rotation.x = t * 1.5);
    }
    if (m.tipo === 'escrivaninha') {
      const g = parte(-l / 2 + 0.36, a - 0.2, frente, (c) => c.caixa(0.5, 0.2, 0.04, COR.porta, 0, 0, 0).caixa(0.42, 0.14, 0.4, COR.escura, 0, 0, 0.2, { traco: 0 }).esfera(0.03, COR.ouro, 0, 0, -0.04));
      return (t) => (g.position.z = frente - t * 0.3);
    }
    // na adega e na arara não há o que abrir
    return () => {};
  }

  /** O guichê com a figura fica iluminado e com a placa acesa. Os outros, de persiana baixa. */
  abrirGuiches(quais: readonly number[]): void {
    this.guiches.forEach(([aberto, fechado], i) => { aberto.visible = quais.includes(i); fechado.visible = !aberto.visible; });
    for (const k of quais) {
      const g = GUICHES[k]!;
      const p = { x: g.x - Math.sin(g.giro) * 0.55, z: g.z - Math.cos(g.giro) * 0.55 };
      this.lampadas.push({ ...p, y: 2.1, area: areaEm(p)!.id, forca: 5 });
    }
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
      this.onde.add(grupo);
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

  private portasIntrusas(onde: readonly (readonly [x: number, z: number, lado: number])[]): void {
    const c = new Construtor();
    for (const [x, z, lado] of onde) {
      c.caixa(0.1, PORTA.altura + 0.1, PORTA.largura + 0.1, COR.ouro, x, (PORTA.altura + 0.1) / 2, z);
      c.caixa(0.14, PORTA.altura, PORTA.largura - 0.08, 0x2a1214, x, PORTA.altura / 2, z);
      for (const y of [0.6, 1.5]) c.caixa(0.17, 0.7, 0.7, 0x1c0b0d, x, y, z, { traco: 0.008 });
      c.esfera(0.05, COR.ouro, x - lado * 0.1, 1.05, z + 0.4);
    }
    c.montar(this.intrusas, false);
    this.intrusas.visible = false;
    this.onde.add(this.intrusas);
  }

  private pisos(partes: readonly [Construtor, Construtor], andar: Andar): void {
    for (const a of AREAS) {
      if (andarEm({ z: a.z0 }) !== andar) continue;
      const l = a.x1 - a.x0;
      const p = a.z1 - a.z0;
      const x = (a.x0 + a.x1) / 2;
      const z = (a.z0 + a.z1) / 2;
      const c = partes[parteDe({ x, z })];
      if (doHospital(andar)) {
        const P = PINTURA[andar], madeira = a.id === 'capela', ladrilho = DE_LADRILHO.has(a.id), bruto = andar === 6 && !ladrilho && a.tipo !== 'quarto';
        c.caixa(l, 0.1, p, P.teto, x, ALTURA + 0.05, z, { traco: 0, ...(andar === 6 && { estampa: 'concreto' as const, mundo: true }) });
        c.caixa(l, 0.1, p, madeira ? 0x74482b : ladrilho ? 0xb6c4ba : P.piso, x, -0.05, z, { traco: 0, estampa: madeira ? 'tabuas' : ladrilho ? 'ladrilho' : bruto ? 'concreto' : 'linoleo', mundo: true });
        continue;
      }
      c.caixa(l, 0.1, p, COR.teto, x, ALTURA + 0.05, z, { traco: 0 });
      const ladrilho = LADRILHOS.get(a);
      if (ladrilho && ehMadeira(ladrilho[0])) { c.caixa(l, 0.1, p, ladrilho[0], x, -0.05, z, { traco: 0, estampa: 'tabuas', mundo: true }); continue; }
      if (ladrilho) {
        const n = Math.round(l), k = Math.round(p);
        for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) c.caixa(l / n, 0.1, p / k, ladrilho[(i + j) % 2]!, a.x0 + ((i + 0.5) * l) / n, -0.05, a.z0 + ((j + 0.5) * p) / k, { traco: 0, estampa: 'ladrilho', mundo: true });
        continue;
      }
      if (a === SAGUAO) {
        for (let i = 0; i < l; i++) for (let j = 0; j < p; j++)
          c.caixa(1, 0.1, 1, (i + j) % 2 ? 0x4a5652 : 0xb8ab8c, a.x0 + i + 0.5, -0.05, a.z0 + j + 0.5, { traco: 0, estampa: 'marmore', mundo: true });
        c.caixa(2.2, 0.012, 9.4, 0xffffff, 0, 0.006, 5, { traco: 0, estampa: 'tapete', mundo: true });
        for (const d of [-1, 1]) c.caixa(0.07, 0.016, 9.4, COR.ouro, d * 1.08, 0.008, 5, { traco: 0 });
      } else {
        if (a.tipo === 'quarto') c.caixa(l, 0.1, p, 0x6e5560, x, -0.05, z, { traco: 0, estampa: 'tapeteDoQuarto', mundo: true });
        else c.caixa(l, 0.1, p, andar === 3 ? 0xd8b0b0 : 0xffffff, x, -0.05, z, { traco: 0, estampa: 'tapete', mundo: true });
        if (andar === 3) continue;
        if (a === CORREDOR) for (const d of [-1.5, 1.5]) c.caixa(0.07, 0.012, p, COR.ouro, d, 0.006, z, { traco: 0 });
        else if (a.tipo === 'corredor') for (const d of [-1, 1]) {
          // os frisos seguem a volta, sem cortar os cantos
          if (l > p) c.caixa(l + (d * Math.sign(z + 68.4) < 0 ? 0.8 : 5.2), 0.012, 0.07, COR.ouro, x, 0.006, z + d * (p / 2 - 0.4), { traco: 0 });
          else c.caixa(0.07, 0.012, p - (d * Math.sign(x) < 0 ? 4.8 : 0.8), COR.ouro, x + d * (l / 2 - 0.4), 0.006, z, { traco: 0 });
        }
      }
    }
  }

  private paredes(partes: readonly [Construtor, Construtor], andar: Andar): void {
    for (const p of doAndar(CAIXAS_DAS_PAREDES, andar)) {
      const l = p.x1 - p.x0;
      const d = p.z1 - p.z0;
      const x = (p.x0 + p.x1) / 2;
      const z = (p.z0 + p.z1) / 2;
      const a = p.y1 - p.y0;
      const c = partes[parteDe({ x, z })];
      if (doHospital(andar)) {
        const P = PINTURA[andar], emX = l > d;
        c.caixa(l, a, d, P.parede, x, (p.y0 + p.y1) / 2, z, { traco: 0, ...(andar === 6 ? { estampa: 'concreto' as const, mundo: true } : {}) });
        const faixa = (h: number, y: number, sai: number, ponta: number, cor: number, o: Parameters<Construtor['caixa']>[7]) => c.caixa(l + (emX ? ponta : sai), h, d + (emX ? sai : ponta), cor, x, y, z, o);
        if (p.y1 === ALTURA) faixa(0.06, ALTURA - 0.03, 0.05, 0.05, P.friso, { traco: 0 });
        if (p.y0 > 0) continue;
        const alto = Math.min(1.4, p.y1);
        faixa(alto, alto / 2, 0.03, 0.01, P.barra, { traco: 0, estampa: 'azulejo', mundo: true });
        faixa(0.1, 0.05, 0.06, 0.02, 0x4a5a56, { traco: 0.006 });
        if (alto === 1.4) faixa(0.045, 1.42, 0.06, 0.018, P.friso, { traco: 0.006 });
        // corrimão de borracha, para as macas não marcarem a parede
        if (alto === 1.4 && (emX ? l : d) > 1) faixa(0.11, 0.86, 0.09, -0.12, andar === 6 ? 0x5a5048 : 0x5f7f78, { traco: 0.006 });
        continue;
      }
      c.caixa(l, a, d, PAREDE[andar], x, (p.y0 + p.y1) / 2, z, { traco: 0, estampa: 'papel', mundo: true });
      const deitada = l > d;
      const forro = (lado: number, ponta: number): [number, number] => (deitada ? [l + ponta, d + lado] : [l + lado, d + ponta]);
      const faixa = (a: number, y: number, lado: number, ponta: number, cor: number, traco = 0) => { const [fl, fd] = forro(lado, ponta); c.caixa(fl, a, fd, cor, x, y, z, { traco }); };
      // cimalha em três degraus
      if (p.y1 === ALTURA) { faixa(0.05, ALTURA - 0.025, 0.2, 0.2, COR.ouro, 0.007); faixa(0.07, ALTURA - 0.085, 0.12, 0.12, COR.ouro, 0.006); faixa(0.03, ALTURA - 0.17, 0.05, 0.05, COR.escura); }
      if (p.y0 > 0) continue;
      // avança para os lados, e quase nada no comprimento: nos vãos, os batentes o cobrem
      const [l1, d1] = forro(0.03, 0.01);
      c.caixa(l1, 1, d1, COR.painel, x, 0.5, z, { traco: 0, estampa: 'lambri', mundo: true });
      faixa(0.13, 0.065, 0.08, 0.026, COR.escura, 0.006);
      faixa(0.03, 0.145, 0.055, 0.022, COR.escura);
      faixa(0.03, 0.985, 0.055, 0.016, COR.escura);
      faixa(0.05, 1.03, 0.09, 0.02, COR.madeira, 0.006);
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
    // escada principal, que desce
    this.escada(c, 6.1, 2.4, -Math.PI / 2, -1);
    // lustre
    c.cilindro(0.02, 0.02, 0.5, COR.ouro, 0, 2.75, 5).cilindro(0.5, 0.35, 0.08, COR.ouro, 0, 2.48, 5);
    for (let i = 0; i < 8; i++) {
      const g = (i * Math.PI) / 4;
      c.esfera(0.07, 0xffefcf, Math.cos(g) * 0.45, 2.58, 5 + Math.sin(g) * 0.45, { luminoso: true });
    }
    this.lampadas.push({ x: 0, y: 2.3, z: 5, area: 'saguao', forca: 13 }, { x: -4.3, y: 1.9, z: 5.1, area: 'saguao', forca: 5 });

    const aviso = (...a: Parameters<Cenario['aviso']>) => this.aviso(...a);
    aviso('RECEPÇÃO', 1.5, 0.26, -5.76, 2.7, 4, Math.PI / 2);
    aviso('CORREDOR 100', 1.7, 0.24, 0, 2.77, 0.12, 0);
    this.interdicao.add(this.aviso('ESCADA\nINTERDITADA', 0.9, 0.42, 4.97, 0.72, 2.4, -Math.PI / 2, '#e8e2d4'));
    this.escadaLivre.add(this.aviso('CORREDOR 200  ▼', 1.8, 0.26, 5.87, 2.68, 2.4, -Math.PI / 2));
    aviso('POR FAVOR,\nMANTENHA A PORTA FECHADA', 1.3, 0.5, 3.1, 1.75, 0.13, 0, '#e8e2d4');
    aviso('MANTENHA A\nPORTA FECHADA', 0.8, 0.36, -1.86, 1.75, -11, Math.PI / 2, '#e8e2d4');
    aviso('RESTAURANTE', 1.7, 0.26, -5.87, 2.66, 7.1, Math.PI / 2);
    aviso('SERVIÇO', 1.1, 0.22, -1.87, 2.45, -13.6, Math.PI / 2);
    aviso('MANTENHA A\nPORTA FECHADA', 0.8, 0.36, 0, 1.75, -27.07, 0, '#e8e2d4');
    this.interdicao.add(this.aviso('INTERDITADO', 0.9, 0.24, 0, 0.66, -12.36, 0, '#e8e2d4'), this.aviso('INTERDITADO', 0.9, 0.24, -5.66, 0.66, 7.1, Math.PI / 2, '#e8e2d4'));
    this.placa(0, 2.8, 8.9, Math.PI);
  }

  /** Uma saída embutida na parede, com a placa em cima. `giro`: para onde ela olha. */
  private portaDeSaida(c: Construtor, x: number, z: number, giro: number, cor: number, vidro = false): void {
    c.em(x, z, giro, (d) => {
      d.caixa(1.1, 2.2, 0.08, COR.ouro, 0, 1.1, -0.12).caixa(0.96, 2.1, 0.12, cor, 0, 1.05, -0.14).caixa(0.8, 0.12, 0.08, COR.ouro, 0, 1, -0.21);
      if (vidro) for (const l of [-0.24, 0.24]) d.caixa(0.38, 0.85, 0.13, 0x9fc4d8, l, 1.55, -0.145, { traco: 0.008, luminoso: true });
    });
    this.placa(x - Math.sin(giro) * 0.14, 2.42, z - Math.cos(giro) * 0.14, giro + Math.PI);
  }
  /** Moldura de uma passagem sem porta. `giro` 0: atravessa-se ao longo de z. */
  private moldura(c: Construtor, x: number, z: number, giro: number, largura: number, altura: number): void {
    c.em(x, z, giro, (d) => {
      for (const l of [-1, 1]) d.caixa(0.1, altura, ESPESSURA + 0.1, COR.madeira, l * (largura / 2 + 0.03), altura / 2, 0);
      d.caixa(largura + 0.16, 0.1, ESPESSURA + 0.1, COR.madeira, 0, altura + 0.03, 0);
    });
  }
  /** Restaurante, Cozinha e passagem de serviço. */
  private servico(c: Construtor): void {
    this.escada(c, -14.1, -6, Math.PI / 2, -1);
    for (const [x, z, giro, l, a] of [[-6, 7.1, Math.PI / 2, 1.8, 2.4], [-11, 0, 0, 1.4, 2.25], [-8.2, -9, 0, 1.6, 2.25], [-2, -13.6, Math.PI / 2, 1.6, 2.25]] as const) this.moldura(c, x, z, giro, l, a);
    this.aviso('COZINHA', 1.2, 0.24, -11, 2.5, 0.13, 0);
    this.aviso('RESTAURANTE', 1.4, 0.24, -11, 2.5, -0.13, Math.PI);
    this.aviso('SAGUÃO', 1.2, 0.24, -6.13, 2.66, 7.1, -Math.PI / 2);
    this.aviso('CORREDOR 100', 1.4, 0.22, -2.13, 2.45, -13.6, -Math.PI / 2);
    this.escadaLivre.add(this.aviso('LAVANDERIA  ▼', 1.6, 0.26, -13.87, 2.68, -6, Math.PI / 2));
    this.portaDeSaida(c, -14, -2, -Math.PI / 2, 0x4d5a5c);
    c.caixa(8.4, 0.012, 1.8, COR.tapete, -11.6, 0.006, 5.3, { traco: 0 });
    // lustres baixos sobre as mesas
    for (const x of [-9, -12.2, -15.4]) for (const z of [3, 7.6]) c.cilindro(0.015, 0.015, 0.6, COR.ouro, x, 2.7, z).cilindro(0.1, 0.3, 0.2, 0xffe0a8, x, 2.32, z, { luminoso: true });
    for (const [x, z] of [[-9, 3], [-12.2, 7.6], [-15.4, 3], [-9, 7.6], [-15.4, 7.6]] as const) this.lampadas.push({ x, y: 2.1, z, area: RESTAURANTE.id, forca: 6 });
    // coifa, panelas penduradas sobre a bancada e tubos de luz
    c.caixa(0.8, 0.5, 1.9, 0x8b8f94, -7.5, 2.1, -2).caixa(0.4, 0.7, 0.6, 0x8b8f94, -7.35, 2.65, -2);
    c.caixa(0.05, 0.05, 2.6, 0x8b8f94, -10.2, 2.25, -4.4);
    for (let i = 0; i < 6; i++) c.cilindro(0.13, 0.1, 0.12, i % 2 ? 0xa8683c : 0x6a7074, -10.2, 1.98, -5.5 + i * 0.44).caixa(0.02, 0.16, 0.02, 0x8b8f94, -10.2, 2.14, -5.5 + i * 0.44, { traco: 0 });
    for (const z of [-1.8, -7]) { c.caixa(1.5, 0.08, 0.2, 0xf2f6e8, -11, ALTURA - 0.06, z, { luminoso: true }); this.lampadas.push({ x: -11, y: 2.6, z, area: COZINHA.id, forca: 8 }); }
    for (const [x, z, area] of [[-8.2, -12.2, 'passagem-oeste'], [-4.5, -13.6, 'passagem']] as const) { c.cilindro(0.16, 0.1, 0.14, 0xffe8c0, x, ALTURA - 0.08, z, { luminoso: true }); this.lampadas.push({ x, y: 2.5, z, area, forca: 5 }); }
  }
  /** Salão de baile, onde a festa acabou há um minuto, e Lavanderia, com as máquinas ligadas. */
  private baile(c: Construtor): void {
    this.escada(c, -17, -76.7, Math.PI, 1);
    this.escada(c, 1.1, -90.1, 0, -1, true);
    this.aviso('CORREDOR 000  ▼', 1.8, 0.26, 1.1, 2.68, -89.87, 0);
    this.elevador(c, -21, -79.2, -Math.PI / 2, 'CORREDOR 000  ▼');
    this.moldura(c, 0, -76.8, 0, 2.4, 2.6);
    this.moldura(c, -10, -82, Math.PI / 2, 1.6, 2.25);
    this.aviso('LAVANDERIA', 1.3, 0.24, -9.87, 2.5, -82, Math.PI / 2);
    this.aviso('SALÃO DE BAILE', 1.6, 0.24, -10.13, 2.5, -82, -Math.PI / 2);
    this.aviso('CORREDOR 200', 1.6, 0.24, 0, 2.78, -76.93, Math.PI);
    this.aviso('COZINHA  ▲', 1.4, 0.26, -17, 2.68, -76.93, Math.PI);
    this.portaDeSaida(c, -21, -85, -Math.PI / 2, 0x7a6a2f);
    this.portaDeSaida(c, -3.5, -90, Math.PI, 0x3a5a6a, true);
    // janelas altas dos lados da varanda, com cortinas
    for (const x of [-5.65, -1.35]) {
      c.caixa(1.3, 2.1, 0.06, 0x7f9fc0, x, 1.65, -89.88, { luminoso: true }).caixa(0.05, 2.1, 0.08, COR.ouro, x, 1.65, -89.86).caixa(1.3, 0.05, 0.08, COR.ouro, x, 1.9, -89.86);
      for (const d of [-1, 1]) c.caixa(0.35, 2.5, 0.12, 0x7a2b30, x + d * 0.78, 1.55, -89.82);
      c.caixa(2.1, 0.22, 0.16, 0x7a2b30, x, 2.78, -89.8);
    }
    // pista encerada, com friso, e confetes que ninguém varreu
    const pista = { x: -3.5, z: -83.3 };
    for (const d of [-1, 1]) c.caixa(7.4, 0.012, 0.08, COR.ouro, pista.x, 0.006, pista.z + d * 3.1, { traco: 0 }).caixa(0.08, 0.012, 6.2, COR.ouro, pista.x + d * 3.7, 0.006, pista.z, { traco: 0 });
    for (let i = 0; i < 70; i++) c.caixa(0.06, 0.01, 0.04, [0xd8b25a, 0xa84a52, 0x5a8aa0, 0xe8e2d4][i % 4]!, -9.4 + ((i * 7.31) % 11.8), 0.008, -89.4 + ((i * 4.77) % 11.6), { giro: [0, i, 0], traco: 0 });
    // tapeçarias
    for (const [x, z, giro, cor] of [[2.88, -86, Math.PI / 2, 0x6a2a3a], [-9.88, -87, -Math.PI / 2, 0x2a4a5a]] as const) c.em(x, z, giro, (d) => {
      d.caixa(1.1, 1.7, 0.04, cor, 0, 1.75, 0).caixa(0.9, 1.5, 0.02, COR.ouro, 0, 1.75, -0.03, { traco: 0 }).caixa(0.8, 1.4, 0.02, cor, 0, 1.75, -0.045, { traco: 0 }).caixa(0.4, 0.4, 0.02, COR.ouro, 0, 1.8, -0.06, { giro: [0, 0, Math.PI / 4], traco: 0 }).cilindro(0.03, 0.03, 1.3, COR.ouro, 0, 2.62, 0, { giro: [0, 0, Math.PI / 2] });
    });
    // dois lustres grandes
    for (const x of [-5.4, -1.6]) {
      c.cilindro(0.02, 0.02, 0.4, COR.ouro, x, 2.8, pista.z).cilindro(0.65, 0.45, 0.08, COR.ouro, x, 2.58, pista.z).cilindro(0.35, 0.15, 0.1, COR.ouro, x, 2.46, pista.z);
      for (let i = 0; i < 10; i++) { const g = (i * Math.PI) / 5; c.esfera(0.06, 0xf4fff0, x + Math.cos(g) * 0.58, 2.68, pista.z + Math.sin(g) * 0.58, { luminoso: true }); }
      this.lampadas.push({ x, y: 2.3, z: pista.z, area: SALAO.id, forca: 11 });
    }
    for (const [x, z] of [[-8.6, -78.2], [1.6, -78.6], [-8.4, -87], [1.4, -88.8]] as const) { c.cilindro(0.14, 0.09, 0.12, 0xe8fff0, x, ALTURA - 0.07, z, { luminoso: true }); this.lampadas.push({ x, y: 2.5, z, area: SALAO.id, forca: 6 }); }
    // Lavanderia: canos, varal com lençóis e tubos de luz
    for (const z of [-87.7, -87.4]) c.cilindro(0.06, 0.06, 10.6, 0x8b8f94, -15.5, z < -87.5 ? 2.5 : 2.2, z, { giro: [0, 0, Math.PI / 2] });
    for (const x of [-19.8, -18, -16.2]) c.cilindro(0.05, 0.05, 1.2, 0x8b8f94, x, 1.7, -87.7);
    c.cilindro(0.012, 0.012, 6.4, 0x1a1412, -16.5, 2.55, -80, { giro: [0, 0, Math.PI / 2], traco: 0 });
    for (let i = 0; i < 4; i++) c.caixa(1.2, 0.62, 0.03, i % 2 ? 0xd8dcd0 : COR.creme, -18.9 + i * 1.6, 2.26, -80, { giro: [0.04, 0, 0] });
    for (const [x, z] of [[-18, -84.8], [-13, -84.8], [-18, -79], [-13, -79.4]] as const) { c.caixa(1.5, 0.08, 0.2, 0xe4fff0, x, ALTURA - 0.06, z, { luminoso: true }); this.lampadas.push({ x, y: 2.6, z, area: LAVANDERIA.id, forca: 7 }); }
  }

  private aviso(texto: string, l: number, a: number, x: number, y: number, z: number, giro: number, fundo?: string): T.Mesh {
    const t = letreiro(texto, l, a, fundo);
    t.position.set(x, y, z);
    t.rotation.y = giro;
    this.onde.add(t);
    return t;
  }
  private placa(x: number, y: number, z: number, giro: number): void {
    const par = (['#2f9d4c', '#3a3532'] as const).map((fundo, i) => {
      const t = letreiro(i ? 'TRANCADA' : 'SAÍDA', 0.8, 0.24, fundo, i ? '#8a817a' : '#f2fff0');
      t.position.set(x, y, z);
      t.rotation.y = giro;
      this.onde.add(t);
      return t;
    });
    this.placas.push([par[0]!, par[1]!]);
  }
  /** Lance de escada atrás de um vão. `giro`: para onde se anda ao usá-la. `sobe`: 1 ou -1. */
  private escada(c: Construtor, x: number, z: number, giro: number, sobe: 1 | -1, aoFundo = false): void {
    const fx = -Math.round(Math.sin(giro)), fz = -Math.round(Math.cos(giro));
    const parte = (larg: number, a: number, fundo: number, cor: number, lado: number, y: number, longe: number, o = { traco: 0 }) =>
      c.caixa(fx ? fundo : larg, a, fx ? larg : fundo, cor, x + fx * longe + (fx ? 0 : lado), y, z + fz * longe + (fx ? lado : 0), o);
    for (let i = 0; i < 8; i++) {
      const y = sobe > 0 ? 0.18 * (i + 1) : -0.12 * i;
      const base = sobe > 0 ? 0 : -1.7;
      parte(2.4, y - base, 0.3, andarEm({ z }) > 3 ? 0x8f9a94 : COR.madeira, 0, (y + base) / 2, 0.1 + i * 0.3, { traco: 0.006 });
      parte(andarEm({ z }) > 3 ? 2.3 : 1.5, 0.02, andarEm({ z }) > 3 ? 0.06 : 0.3, andarEm({ z }) > 3 ? 0xd8a83a : COR.tapete, 0, y + 0.01, 0.1 + i * 0.3);
    }
    for (const d of [-1, 1]) parte(0.1, 6, 2.6, PAREDE[andarEm({ z })], d * 1.25, 1, 1.25);
    parte(2.6, 6, 0.1, 0x070504, 0, 1, 2.55);
    // lá embaixo, uma luz da cor do andar de baixo
    if (sobe < 0) for (const [l, a, cor] of (andarEm({ z }) > 3 ? [[1.7, 1.5, 0x24382f], [1.2, 1.15, 0x5f8a78], [0.7, 0.8, 0xd8f4e4]] : aoFundo ? [[1.7, 1.5, 0x3a0d10], [1.2, 1.15, 0x7a1f20], [0.7, 0.8, 0xff7a5c]] : [[1.7, 1.5, 0x0f2a22], [1.2, 1.15, 0x1f5a45], [0.7, 0.8, 0x7fcfa8]]) as [number, number, number][]) c.caixa(fx ? 0.02 : l, a, fx ? l : 0.02, cor, x + fx * (2.48 - (1.7 - l) * 0.03), a / 2 - 0.75, z + fz * (2.48 - (1.7 - l) * 0.03), { traco: 0, luminoso: true });
    parte(2.6, 0.1, 2.6, 0x0d0a08, 0, sobe > 0 ? 3.2 : 2.45, 1.25);
    for (const d of [-1, 1]) parte(0.12, 2.45, 0.1, COR.ouro, d * 1.24, 1.22, -0.22, { traco: 0.008 });
    parte(2.6, 0.12, 0.1, COR.ouro, 0, 2.44, -0.22, { traco: 0.008 });
  }

  /** O mesmo quadro de paisagem. No fundo, de cabeça para baixo. */
  private quadro(c: Construtor, x: number, z: number, nx: number, nz: number, virado = false): void {
    const peca = (l: number, a: number, e: number, cor: number, u: number, y: number, sai: number, traco = 0) =>
      c.caixa(nx ? e : l, a, nx ? l : e, cor, x + nx * sai + (nx ? 0 : u), virado ? 3.6 - y : y, z + nz * sai + (nx ? u : 0), { traco });
    peca(0.86, 0.64, 0.05, COR.ouro, 0, 1.8, 0.03, 0.01);
    peca(0.72, 0.5, 0.02, 0x23384a, 0, 1.8, 0.06);
    peca(0.72, 0.14, 0.02, 0x27301f, 0, 1.62, 0.07);
    peca(0.34, 0.3, 0.02, 0x8a7a5a, 0, 1.78, 0.075);
    peca(0.05, 0.06, 0.02, 0xffe9a8, 0.08, 1.84, 0.085);
  }
  /** Luz de parede, com a lâmpada dela. `nx`, `nz`: para onde a parede olha. */
  private arandela(c: Construtor, x: number, z: number, nx: number, nz: number, cor: number): void {
    c.em(x, z, Math.atan2(-nx, -nz), (d) => arandelaDeVidro(d, 0, -0.02, cor));
    this.lampadas.push({ x: x + nx * 0.5, y: 2.15, z: z + nz * 0.5, area: areaEm({ x: x + nx * 0.5, z: z + nz * 0.5 })!.id, forca: 6 });
  }
  /** Porta pantográfica do elevador de carga. */
  private elevador(c: Construtor, x: number, z: number, giro: number, destino: string): void {
    c.em(x, z, giro, (d) => {
      d.caixa(1.7, 2.3, 0.06, 0x6a7074, 0, 1.15, -0.11).caixa(1.46, 2.12, 0.08, 0x0d0a08, 0, 1.08, -0.115, { traco: 0 });
      d.caixa(0.5, 0.7, 0.02, 0x7a1f20, 0, 1.75, -0.16, { traco: 0, luminoso: true });
      for (let i = 0; i < 9; i++) d.caixa(0.03, 2.12, 0.04, 0xa08a58, -0.68 + i * 0.17, 1.08, -0.2, { traco: 0.006 });
      for (let i = 0; i < 8; i++) for (const y of [0.55, 1.1, 1.65]) for (const g of [-1, 1]) d.caixa(0.02, 0.32, 0.02, 0x8a7648, -0.595 + i * 0.17, y, -0.22, { giro: [0, 0, g * 0.6], traco: 0 });
      d.caixa(0.14, 0.24, 0.05, COR.ouro, 1.05, 1.2, -0.12).esfera(0.035, 0xff7a5c, 1.05, 1.24, -0.15, { luminoso: true });
    });
    this.aviso(destino, 1.6, 0.26, x - Math.sin(giro) * 0.14, 2.6, z - Math.cos(giro) * 0.14, giro + Math.PI);
  }
  /** O Corredor 000: o mesmo hotel, no vermelho, com o que devia estar no chão preso ao teto. */
  private zero(c: Construtor, longe: Construtor): void {
    this.escada(c, 0, -111.9, Math.PI, 1);
    this.aviso('SALÃO DE BAILE  ▲', 1.8, 0.26, 0, 2.68, -112.13, Math.PI);
    this.aviso('CORREDOR 000', 1.7, 0.24, 0, 2.77, -115.88, 0);
    this.elevador(c, -7, -128.8, -Math.PI / 2, 'LAVANDERIA  ▲');
    this.portaDeSaida(longe, 13, -138.4, Math.PI / 2, 0x8a7a55);
    longe.em(13, -138.4, Math.PI / 2, (d) => d.caixa(0.03, 2.1, 0.14, COR.escura, 0, 1.05, -0.14, { traco: 0 }).caixa(0.12, 0.22, 0.05, COR.ouro, 0.8, 1.2, -0.12).esfera(0.03, 0xffe066, 0.8, 1.24, -0.15, { luminoso: true }));
    this.aviso('POR FAVOR,\nMANTENHA A PORTA FECHADA', 1.3, 0.5, 0, 1.75, -130.27, 0, '#e8e2d4').rotation.z = Math.PI;
    // frisos do tapete, seguindo as duas curvas
    for (const [x0, z0, x1, z1] of [[-1.6, -127.6, -1.6, -116], [1.6, -127.6, 1.6, -116], [-6.6, -127.6, -1.6, -127.6], [1.6, -127.6, 12.6, -127.6], [-6.6, -130, 9.4, -130], [-6.6, -130, -6.6, -127.6], [12.6, -141.6, 12.6, -127.6], [9.4, -141.6, 9.4, -130]] as const)
      (z0 < -131 ? longe : c).caixa(x1 - x0 || 0.07, 0.012, z1 - z0 || 0.07, COR.ouro, (x0 + x1) / 2, 0.006, (z0 + z1) / 2, { traco: 0 });
    for (const [x, z, nx, nz] of [[-1.9, -117, 1, 0], [1.9, -117.3, -1, 0], [-1.9, -123, 1, 0], [1.9, -120.3, -1, 0], [-1.9, -126.4, 1, 0], [-2.4, -112.8, 1, 0],
      [-3.4, -127.3, 0, -1], [7.4, -127.3, 0, -1], [-1.5, -130.3, 0, 1], [1.5, -130.3, 0, 1], [8.2, -130.3, 0, 1], [12.9, -130, -1, 0]] as const) this.arandela(c, x, z, nx, nz, 0xffb29a);
    for (const [x, z, nx, nz] of [[9.1, -131.6, 1, 0], [9.1, -137.2, 1, 0], [12.9, -134.2, -1, 0], [12.9, -136.9, -1, 0]] as const) this.arandela(longe, x, z, nx, nz, 0xffb29a);
    for (const [x, z, nx, nz] of [[1.9, -126.3, -1, 0], [-1.9, -120.4, 1, 0], [2.4, -113.4, -1, 0], [10, -127.3, 0, -1], [-4.6, -127.3, 0, -1]] as const) this.quadro(c, x, z, nx, nz, true);
    this.quadro(longe, 9.1, -135.1, 1, 0, true);
    // no teto, poltronas e uma mesa posta, de cabeça para baixo
    for (const [x, z, giro] of [[-1.35, -122.1, 0.3], [6.3, -128, 2.8], [8.4, -129.6, 1.2], [3.6, -129.5, -0.2]] as const) c.em(x, z, giro, (d) => {
      d.caixa(0.52, 0.1, 0.5, 0x7a2b30, 0, ALTURA - 0.42, 0).caixa(0.52, 0.5, 0.08, 0x7a2b30, 0, ALTURA - 0.68, 0.22);
      for (const e of [-1, 1]) for (const f of [-1, 1]) d.caixa(0.05, 0.38, 0.05, COR.escura, e * 0.2, ALTURA - 0.19, f * 0.19, { traco: 0.006 });
    });
    c.cilindro(0.45, 0.45, 0.04, COR.creme, -0.2, ALTURA - 0.62, -129.75).cilindro(0.2, 0.05, 0.6, COR.escura, -0.2, ALTURA - 0.3, -129.75).cilindro(0.05, 0.02, 0.14, COR.ouro, -0.2, ALTURA - 0.71, -129.75).cilindro(0.1, 0.12, 0.02, 0xf4efe0, 0.05, ALTURA - 0.65, -129.65, { traco: 0.006 });
  }
  /** A Gerência: escrivaninha, cofre, o quadro com todas as chaves e a maquete no meio (D-70, D-122). */
  private gerencia(c: Construtor): void {
    this.moldura(c, 11, -141.6, 0, 1.8, 2.4);
    this.aviso('GERÊNCIA', 1.4, 0.26, 11, 2.68, -141.47, 0);
    this.aviso('CORREDOR 000', 1.4, 0.24, 11, 2.68, -141.73, Math.PI);
    c.caixa(6.4, 0.012, 5.4, COR.tapete, 11, 0.006, -147.2, { traco: 0 });
    for (const d of [-1, 1]) c.caixa(6, 0.012, 0.07, COR.ouro, 11, 0.012, -147.2 + d * 2.5, { traco: 0 }).caixa(0.07, 0.012, 5.07, COR.ouro, 11 + d * 3, 0.012, -147.2, { traco: 0 });
    // cadeira de quem gerencia, vazia e virada para a porta
    c.caixa(0.7, 0.14, 0.62, 0x5a1a22, 11, 0.5, -150.35).caixa(0.74, 1, 0.14, 0x5a1a22, 11, 1.02, -150.68).caixa(0.8, 0.08, 0.16, COR.ouro, 11, 1.55, -150.68).cilindro(0.06, 0.3, 0.42, COR.escura, 11, 0.22, -150.35);
    for (const d of [-1, 1]) c.caixa(0.1, 0.1, 0.5, COR.escura, 11 + d * 0.36, 0.72, -150.35);
    // quadro de chaves: todas penduradas, menos uma
    c.em(16.4, -150.2, Math.PI / 2, (d) => {
      d.caixa(1.9, 1.3, 0.08, COR.escura, 0, 1.75, -0.02);
      for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) if (i !== 6 || j !== 2) d.caixa(0.05, 0.12, 0.03, COR.ouro, -0.8 + i * 0.178, 1.25 + j * 0.2, -0.08, { traco: 0.005 });
    });
    // molduras vazias
    for (const [x, z, giro] of [[7.4, -141.7, 0], [14.4, -141.7, 0], [5.6, -146.1, -Math.PI / 2]] as const) c.em(x, z, giro, (d) => d.caixa(0.8, 1, 0.05, COR.ouro, 0, 1.8, -0.03).caixa(0.66, 0.86, 0.02, 0x140a0a, 0, 1.8, -0.06, { traco: 0 }));
    for (const [x, z] of [[8.2, -145], [13.8, -145], [11, -149.4]] as const) {
      c.cilindro(0.02, 0.02, 0.4, COR.ouro, x, 2.8, z).cilindro(0.34, 0.2, 0.07, COR.ouro, x, 2.58, z);
      for (let i = 0; i < 6; i++) { const g = (i * Math.PI) / 3; c.esfera(0.055, 0xffc0a0, x + Math.cos(g) * 0.3, 2.67, z + Math.sin(g) * 0.3, { luminoso: true }); }
      this.lampadas.push({ x, y: 2.35, z, area: GERENCIA.id, forca: 11 });
    }
    // luz fixa sobre a maquete, que nunca falha
    c.caixa(0.5, 0.05, 0.5, COR.ouro, 11, ALTURA - 0.03, -146).cilindro(0.1, 0.16, 0.1, 0xffe8c0, 11, ALTURA - 0.1, -146, { luminoso: true });
    this.lampadas.push({ x: 11, y: 2.5, z: -145.2, area: GERENCIA.id, forca: 9, fixa: true }, { x: 11.95, y: 1.5, z: -148.9, area: GERENCIA.id, forca: 4, fixa: true }, { x: 15.2, y: 2.2, z: -147, area: GERENCIA.id, forca: 5 });
    // a estante que corre para o lado e mostra a passagem
    this.portaDeSaida(c, 8, -152, Math.PI, 0x0d0a08);
    const [placaAberta, placaFechada] = this.placas.pop()!;
    this.placas.push([[9.9, placaAberta], [8, placaFechada]].map(([x, placa]) => {
      const g = new T.Group(), livros = new Construtor();
      livros.em(x as number, -151.76, Math.PI, (d) => this.livros(d, 1.8, 0.26, 2.2));
      livros.montar(g, false);
      g.add(placa as T.Object3D);
      this.onde.add(g);
      return g;
    }) as [T.Group, T.Group]);
    const m = new Construtor();
    maquete(m, 11, 0.95, -146);
    m.montar(this.maquete, false);
    this.maquete.visible = false;
    this.onde.add(this.maquete);
  }
  /** Estante cheia, com a frente para -z. */
  private livros(c: Construtor, l: number, p: number, a: number): void {
    c.caixa(l, a, 0.04, COR.escura, 0, a / 2, p / 2 - 0.02).caixa(l + 0.05, 0.07, p + 0.04, COR.madeira, 0, a, 0);
    for (const d of [-1, 1]) c.caixa(0.06, a, p, COR.madeira, d * (l / 2 - 0.03), a / 2, 0);
    for (let j = 0; j < 5; j++) {
      const y = 0.12 + (j * (a - 0.15)) / 5;
      c.caixa(l - 0.1, 0.04, p, COR.madeira, 0, y, 0, { traco: 0.006 });
      let x = -l / 2 + 0.1;
      for (let i = 0; x < l / 2 - 0.14; i++) {
        const s = Math.abs(Math.sin(i * 7.3 + j * 3.1)), larg = 0.05 + s * 0.05, alto = 0.24 + s * 0.09;
        if ((i * 5 + j * 7) % 11) c.caixa(larg - 0.008, alto, p * 0.7, [0x6a2328, 0x2f4a45, 0x4a3a5a, 0x8a7040, 0x27384a][(i + j * 2) % 5]!, x + larg / 2, y + 0.02 + alto / 2, 0, { traco: 0 });
        x += larg;
      }
    }
  }

  /** O Corredor 200: tudo se repete a cada trecho, e só os números mudam. */
  private meio(c: Construtor): void {
    this.escada(c, 0, -55.9, Math.PI, 1);
    this.aviso('SAGUÃO  ▲', 1.4, 0.26, 0, 2.68, -56.13, Math.PI);
    this.aviso('CORREDOR 200', 1.7, 0.24, 0, 2.77, -59.88, 0);
    // escada de incêndio
    this.portaDeSaida(c, 4.6, -76.8, Math.PI, 0x7a2f2a);
    this.aviso('SALÃO DE BAILE', 1.7, 0.24, 0, 2.78, -76.67, 0);
    this.aviso('POR FAVOR,\nMANTENHA A PORTA FECHADA', 1.3, 0.5, 0, 1.75, -62.67, 0, '#e8e2d4');
    // sempre o mesmo quadro, nos mesmos lugares
    const quadro = (x: number, z: number, nx: number, nz: number) => this.quadro(c, x, z, nx, nz);
    for (const lado of [-1, 1]) {
      for (const z of [-64.6, -70.2, -75.8]) quadro(lado * 7.9, z, -lado, 0);
      quadro(lado * 5.1, -68.4 + 0.9, lado, 0);
      quadro(lado * 3.6, -62.7, 0, 1);
      quadro(lado * 3.6, -74.1, 0, -1);
    }
    const luz = (x: number, z: number, nx: number, nz: number) => this.arandela(c, x, z, nx, nz, 0xe8fff0);
    for (const lado of [-1, 1]) {
      // longe do eixo das portas da frente: ali fica a câmera de quem sai do quarto
      for (const z of [-64.35, -69.75, -72.5]) luz(lado * 5.1, z, lado, 0);
      luz(lado * 2.2, -62.7, 0, 1);
      luz(lado * 2.2, -74.1, 0, -1);
    }
    luz(-2.4, -58.6, 1, 0);
  }

  private arandelas(c: Construtor): void {
    const uma = (x: number, z: number, lado: number, area: string) => {
      c.em(x, z, (lado * Math.PI) / 2, (d) => arandelaDeVidro(d, 0, -0.02));
      this.lampadas.push({ x: x - lado * 0.5, y: 2.15, z, area, forca: 6 });
    };
    for (const lado of [-1, 1]) {
      for (const z of [-2, -7, -12, -20.2, -26]) if (lado < 0 || z !== -7) uma(lado * 1.9, z, lado, CORREDOR.id);
      uma(lado * 5.9, 8.8, lado, SAGUAO.id);
    }
  }

  private movel(c: Construtor, m: Movel): void {
    const { x, z, largura: l, profundidade: p, altura: a, lado } = m;
    if (m.tipo === 'leito') { c.em(x, z, (lado * Math.PI) / 2, (d) => movelDoHospital(d, m, p, l)); return; }
    if (m.frente !== undefined && m.tipo !== 'armario' && m.tipo !== 'vaso') { c.em(x, z, m.frente, (d) => this.movelVirado(d, m)); return; }
    switch (m.tipo) {
      case 'mesaPosta':
        c.cilindro(0.52, 0.52, 0.04, COR.creme, x, a - 0.04, z).cilindro(0.53, 0.46, 0.4, 0xd8cfba, x, a - 0.25, z, { traco: 0.008 }).cilindro(0.06, 0.2, 0.5, COR.escura, x, 0.25, z);
        for (const d of [-1, 1]) cadeira(c, x, z + d * 0.8, d < 0 ? Math.PI : 0, 0x8a323a);
        for (const d of [-1, 1]) {
          c.cilindro(0.13, 0.1, 0.02, 0xf4efe0, x, a - 0.005, z + d * 0.3, { traco: 0.006 }).caixa(0.02, 0.01, 0.18, COR.ouro, x + 0.18, a - 0.01, z + d * 0.3, { traco: 0 }).cilindro(0.035, 0.02, 0.12, 0x9fc4c8, x - 0.18, a + 0.04, z + d * 0.22, { traco: 0.006 });
        }
        c.cilindro(0.02, 0.05, 0.16, COR.ouro, x, a + 0.06, z).cilindro(0.015, 0.015, 0.1, 0xffefcf, x, a + 0.18, z, { luminoso: true });
        break;
      case 'bancada':
        c.caixa(l - 0.08, a - 0.1, p - 0.08, 0x4d5a5c, x, (a - 0.1) / 2, z).caixa(l, 0.08, p, m.z < -40 ? 0xb8c4b8 : 0x9a7a50, x, a - 0.04, z);
        if (m.z < -40) for (let i = 0; i < 4; i++) c.caixa(0.5, 0.05 + (i % 3) * 0.05, 0.4, i % 2 ? COR.creme : 0x8fa8b0, x - 1.15 + i * 0.75, a + 0.05, z, { giro: [0, i * 0.2, 0] });
        else c.caixa(0.36, 0.03, 0.5, 0x5a3a2a, x, a + 0.02, z - 0.6).cilindro(0.16, 0.12, 0.12, 0xd8cfba, x, a + 0.06, z + 0.2).esfera(0.06, 0xa84a32, x, a + 0.13, z + 0.2).caixa(0.03, 0.02, 0.3, 0xc8ccd0, x + 0.1, a + 0.045, z - 0.6, { giro: [0, 0.4, 0], traco: 0.006 });
        break;
      case 'pedestal':
        c.caixa(l, 0.12, p, COR.escura, x, 0.06, z).caixa(l - 0.2, a - 0.2, p - 0.2, COR.painel, x, a / 2, z).caixa(l + 0.04, 0.08, p + 0.04, COR.ouro, x, a - 0.04, z);
        for (const d of [-1, 1]) c.caixa(0.4, 0.4, p - 0.18, COR.ouro, x, a / 2, z + d * 0.005, { traco: 0 });
        break;
      case 'piano':
        c.caixa(l, 0.34, p, 0x14100e, x, 0.8, z).caixa(l, 0.04, p, 0x241a16, x - 0.08, 1.35, z, { giro: [0, 0, 0.7] });
        for (const [dx, dz] of [[-1, -1], [-1, 1], [1, 0]] as const) c.cilindro(0.06, 0.04, 0.64, 0x14100e, x + dx * (l / 2 - 0.15), 0.32, z + dz * (p / 2 - 0.2));
        c.caixa(0.22, 0.04, p - 0.2, COR.creme, x + l / 2 + 0.04, 0.86, z, { traco: 0.008 });
        for (let i = 0; i < 12; i++) c.caixa(0.12, 0.03, 0.05, 0x0a0807, x + l / 2, 0.89, z - p / 2 + 0.2 + i * 0.11, { traco: 0 });
        break;

      case 'balcao':
        c.caixa(l, a - 0.08, p, COR.madeira, x, (a - 0.08) / 2, z).caixa(l + 0.14, 0.08, p + 0.14, COR.escura, x, a - 0.04, z);
        for (let i = 0; i < 4; i++) c.caixa(0.02, 0.74, 0.86, COR.escura, x + l / 2 + 0.005, 0.52, z - p / 2 + 0.5 + i * 1, { traco: 0.007 }).caixa(0.04, 0.62, 0.74, COR.porta, x + l / 2 + 0.008, 0.52, z - p / 2 + 0.5 + i * 1, { traco: 0.007 });
        break;
      case 'cama':
        c.caixa(l, 0.2, p, COR.madeira, x, 0.26, z).caixa(l - 0.04, 0.24, p - 0.04, COR.creme, x, 0.45, z, { macio: 0.07, estampa: 'tecido' });
        for (const dz of [-1, 1]) {
          const cz = z + dz * (p / 2 - 0.02);
          c.torno([[0, 0], [0.045, 0], [0.05, 0.05], [0.03, 0.12], [0.04, 0.3], [0.045, 0.8], [0.03, 1.1], [0.05, 1.16], [0.03, 1.2], [0.055, 1.26], [0.03, 1.32], [0, 1.33]], COR.madeira, x + lado * (l / 2 - 0.02), 0, cz, { traco: 0.008 });
          c.torno([[0, 0], [0.045, 0], [0.05, 0.05], [0.03, 0.12], [0.045, 0.4], [0.03, 0.5], [0.05, 0.56], [0, 0.6]], COR.madeira, x - lado * (l / 2 - 0.02), 0, cz, { traco: 0.008 });
        }
        c.em(x + lado * (l / 2 - 0.02), z, (lado * Math.PI) / 2, (d) => folhaEntalhada(d, p - 0.1, 0.7, 0.05, 0, 0.82, 0, { colunas: 3, linhas: [1], cor: COR.madeira }));
        break;
      case 'criadoMudo':
        c.caixa(l - 0.04, a - 0.26, p - 0.04, COR.madeira, x, a - 0.15, z).caixa(l + 0.05, 0.035, p + 0.05, COR.escura, x, a - 0.017, z);
        for (const dx of [-1, 1]) for (const dz of [-1, 1]) peTorneado(c, 0.28, x + dx * (l / 2 - 0.05), z + dz * (p / 2 - 0.05), COR.madeira, 0.9);
        abajur(c, x, a, z);
        break;
      case 'guardaRoupa':
        c.caixa(l, a, p, COR.painel, x, a / 2, z).caixa(l + 0.12, 0.05, p + 0.12, COR.escura, x, a + 0.02, z).caixa(l + 0.06, 0.05, p + 0.06, COR.madeira, x, a - 0.03, z).caixa(l + 0.04, 0.12, p + 0.03, COR.escura, x, 0.06, z);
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
        c.caixa(l - 0.06, 0.24, p - 0.1, 0x7a2b36, x, 0.24, z, { macio: 0.05, estampa: 'tecido' }).caixa(0.26, a - 0.1, p - 0.06, 0x7a2b36, x + l / 2 - 0.13, a / 2 + 0.08, z, { macio: 0.1, estampa: 'tecido' });
        for (const d of [-1, 1]) {
          c.caixa(l - 0.24, 0.16, p / 2 - 0.24, 0x8f3842, x - 0.1, 0.44, z + d * (p / 4 - 0.11), { macio: 0.06, estampa: 'tecido' });
          c.caixa(l - 0.02, 0.5, 0.2, 0x6a2430, x, 0.34, z + d * (p / 2 - 0.1), { macio: 0.09, estampa: 'tecido' });
          for (const e of [-1, 1]) peTorneado(c, 0.14, x + e * (l / 2 - 0.1), z + d * (p / 2 - 0.12), COR.escura, 1.3);
        }
        break;
      case 'mesa':
        c.caixa(l, 0.045, p, COR.madeira, x, a - 0.022, z).caixa(l - 0.14, 0.08, p - 0.14, COR.escura, x, a - 0.08, z).caixa(0.3, 0.02, 0.22, COR.creme, x, a + 0.01, z + 0.2, { giro: [0, 0.4, 0] });
        break;
      case 'corda':
        if (l > p) {
          for (const d of [-1, 1]) c.cilindro(0.03, 0.03, a, COR.ouro, x + d * (l / 2 - 0.05), a / 2, z).cilindro(0.12, 0.14, 0.05, COR.ouro, x + d * (l / 2 - 0.05), 0.03, z).esfera(0.05, COR.ouro, x + d * (l / 2 - 0.05), a, z);
          c.caixa(l - 0.1, 0.05, 0.05, 0x9a2a2a, x, a - 0.1, z);
          break;
        }
        for (const d of [-1, 1]) c.cilindro(0.03, 0.03, a, COR.ouro, x, a / 2, z + d * (p / 2 - 0.05)).cilindro(0.12, 0.14, 0.05, COR.ouro, x, 0.03, z + d * (p / 2 - 0.05)).esfera(0.05, COR.ouro, x, a, z + d * (p / 2 - 0.05));
        c.caixa(0.05, 0.05, p - 0.1, 0x9a2a2a, x, a - 0.1, z);
        break;
      case 'coluna':
        c.torno([[0.24, 0.12], [0.25, 0.18], [0.2, 0.24], [0.21, 0.3], [0.185, 0.36], [0.19, 1.4], [0.17, a - 0.42], [0.2, a - 0.38], [0.17, a - 0.34], [0.24, a - 0.16]], 0xa89a78, x, 0, z, { estampa: 'marmore' });
        c.caixa(l, 0.14, p, COR.ouro, x, 0.07, z).caixa(l, 0.14, p, COR.ouro, x, a - 0.09, z);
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
        vasoComPlanta(c, x, z);
        break;
    }
  }

  /** Móveis da etapa 5C, com a frente para -z. */
  private movelVirado(c: Construtor, m: Movel): void {
    const [l, p] = medidas(m), a = m.altura, frente = -p / 2;
    if (ehDeColeta(m.tipo)) { movelDeColeta(c, m.tipo, l, p, a); return; }
    if (lugarEm(m) === 'hospital') { movelDoHospital(c, m, l, p); return; }
    switch (m.tipo) {
      case 'aparador':
        c.caixa(l, a - 0.06, p, COR.madeira, 0, (a - 0.06) / 2, 0).caixa(l + 0.08, 0.06, p + 0.06, COR.creme, 0, a - 0.03, 0);
        for (const d of [-1, 1]) c.caixa(l / 2 - 0.12, 0.5, 0.03, COR.painel, (d * l) / 4, 0.35, frente - 0.01, { traco: 0.008 });
        for (let i = 0; i < 4; i++) c.cilindro(0.11, 0.08, 0.03, COR.creme, -l / 2 + 0.25, a + 0.02 + i * 0.03, 0.05, { traco: 0.006 });
        c.cilindro(0.05, 0.1, 0.18, COR.ouro, 0, a + 0.09, 0.04).cilindro(0.02, 0.06, 0.3, COR.ouro, l / 2 - 0.25, a + 0.15, 0.05).cilindro(0.02, 0.02, 0.14, 0xffefcf, l / 2 - 0.25, a + 0.36, 0.05, { luminoso: true });
        break;
      case 'adega':
        c.caixa(l, a, 0.05, COR.escura, 0, a / 2, p / 2 - 0.03).caixa(l + 0.06, 0.08, p + 0.04, COR.escura, 0, a, 0).caixa(l, 0.1, p, COR.escura, 0, 0.05, 0);
        for (const d of [-1, 1]) c.caixa(0.06, a, p, COR.madeira, d * (l / 2 - 0.03), a / 2, 0);
        for (let j = 0; j < 5; j++) {
          c.caixa(l - 0.1, 0.03, p - 0.04, COR.madeira, 0, 0.3 + j * 0.36, 0, { traco: 0.006 });
          for (let i = 0; i < 6; i++) if ((i * 5 + j * 3) % 7) c.cilindro(0.05, 0.05, 0.34, [0x2f4a35, 0x4a1c22, 0x2a3040][(i + j) % 3]!, -l / 2 + 0.2 + i * 0.2, 0.37 + j * 0.36, 0.02, { giro: [Math.PI / 2, 0, 0], traco: 0.006 }).cilindro(0.02, 0.02, 0.1, COR.ouro, -l / 2 + 0.2 + i * 0.2, 0.37 + j * 0.36, -0.2, { giro: [Math.PI / 2, 0, 0], traco: 0 });
        }
        break;
      case 'geladeira':
        c.caixa(l, a, p, 0xc9c2ae, 0, a / 2, 0).caixa(l - 0.1, a - 0.14, 0.02, 0xe4eeee, 0, a / 2, frente - 0.002, { traco: 0 });
        for (const y of [0.55, 1, 1.4]) c.caixa(l - 0.1, 0.03, 0.03, 0x8b8f94, 0, y, frente - 0.006, { traco: 0 });
        break;
      case 'fogao':
        c.caixa(l, a, p, 0x3a3f42, 0, a / 2, 0).caixa(l + 0.04, 0.05, p + 0.04, 0x8b8f94, 0, a, 0);
        for (const x of [-0.6, -0.1, 0.45]) c.cilindro(0.15, 0.15, 0.03, 0x15120f, x, a + 0.03, 0);
        for (const x of [-0.45, 0.45]) c.caixa(0.7, 0.45, 0.03, 0x24282a, x, 0.45, frente - 0.01, { traco: 0.008 }).caixa(0.6, 0.04, 0.04, 0x8b8f94, x, 0.72, frente - 0.04);
        // a comida ainda está morna
        c.cilindro(0.17, 0.15, 0.24, 0xa8683c, -0.6, a + 0.16, 0).cilindro(0.16, 0.16, 0.02, 0xd8a050, -0.6, a + 0.28, 0, { traco: 0 }).cilindro(0.18, 0.12, 0.07, 0x24282a, 0.45, a + 0.07, 0);
        break;
      case 'lavadora':
        c.caixa(l, a, p, 0xb9bfb4, 0, a / 2, 0).caixa(l - 0.08, 0.14, 0.02, 0x5b6a72, 0, a - 0.12, frente - 0.01, { traco: 0.006 });
        c.cilindro(0.29, 0.29, 0.05, 0x8b8f94, 0, 0.48, frente - 0.02, { giro: [Math.PI / 2, 0, 0] }).cilindro(0.22, 0.22, 0.07, 0x3f7f8f, 0, 0.48, frente - 0.02, { giro: [Math.PI / 2, 0, 0], traco: 0, luminoso: true });
        c.esfera(0.025, 0xffd050, 0.3, a - 0.12, frente - 0.03, { luminoso: true });
        break;
      case 'vitrine':
        c.caixa(l, 0.6, p, COR.madeira, 0, 0.3, 0).caixa(l, 0.06, p, COR.ouro, 0, 0.63, 0).caixa(l, 0.06, p, COR.ouro, 0, a - 0.03, 0).caixa(l - 0.06, a - 0.7, 0.03, 0x23383a, 0, 1.05, p / 2 - 0.03, { traco: 0 });
        for (const x of [-1, 1]) for (const z of [-1, 1]) c.caixa(0.04, a - 0.66, 0.04, COR.ouro, x * (l / 2 - 0.02), 1.05, z * (p / 2 - 0.02));
        c.caixa(l - 0.1, 0.02, p - 0.1, 0x8fb0b0, 0, 1.05, 0, { traco: 0 }).caixa(l - 0.14, 0.02, 0.05, 0xf4fff0, 0, a - 0.08, 0.1, { luminoso: true, traco: 0 });
        c.capsula(0.05, 0.14, COR.ouro, -0.35, 0.78, 0.02).esfera(0.05, COR.ouro, -0.35, 0.93, 0.02).cilindro(0.09, 0.05, 0.14, 0x5f8fa0, 0.05, 0.74, 0.04).capsula(0.05, 0.12, 0xe8e2d4, 0.35, 1.18, 0.02).cilindro(0.1, 0.1, 0.03, COR.ouro, -0.1, 1.17, 0.06, { giro: [Math.PI / 2, 0, 0] });
        break;
      case 'estante': this.livros(c, l, p, a); break;
      case 'cofreFinal': {
        const aco = 0x3a454b;
        c.caixa(l, 0.1, p, aco, 0, 0.05, 0).caixa(l, 0.1, p, aco, 0, a - 0.05, 0).caixa(l, a, 0.1, aco, 0, a / 2, p / 2 - 0.05);
        for (const d of [-1, 1]) c.caixa(0.1, a, p, aco, d * (l / 2 - 0.05), a / 2, 0);
        c.caixa(l - 0.2, 0.04, p - 0.2, COR.ouro, 0, a * 0.5, 0.02, { traco: 0 }).caixa(l - 0.2, 0.02, p - 0.2, COR.tapete, 0, 0.11, 0.02, { traco: 0 });
        break;
      }
      case 'escrivaninha':
        c.caixa(l + 0.08, 0.07, p + 0.08, COR.escura, 0, a - 0.035, 0).caixa(l - 0.2, 0.01, p - 0.3, 0x2f4a35, 0, a + 0.005, 0, { traco: 0 });
        for (const d of [-1, 1]) c.caixa(0.62, a - 0.07, p, COR.madeira, d * (l / 2 - 0.33), (a - 0.07) / 2, 0).caixa(0.5, 0.22, 0.03, COR.porta, d * (l / 2 - 0.36), 0.28, frente - 0.01, { traco: 0.008 });
        c.caixa(l - 1.3, 0.5, 0.04, COR.painel, 0, 0.45, p / 2 - 0.1);
        // abajur, telefone, livro de hóspedes e tinteiro
        c.cilindro(0.03, 0.1, 0.26, COR.ouro, -0.95, a + 0.13, 0.15).cilindro(0.1, 0.2, 0.18, 0xffc89a, -0.95, a + 0.34, 0.15, { luminoso: true });
        c.caixa(0.24, 0.08, 0.2, 0x15120f, 0.9, a + 0.04, 0.12).caixa(0.3, 0.05, 0.06, 0x15120f, 0.9, a + 0.12, 0.12).cilindro(0.06, 0.06, 0.02, COR.ouro, 0.9, a + 0.09, 0.03, { giro: [Math.PI / 2 - 0.3, 0, 0] });
        c.caixa(0.5, 0.04, 0.34, COR.creme, 0, a + 0.03, 0.12, { giro: [0, 0.08, 0] }).caixa(0.02, 0.045, 0.34, COR.escura, 0, a + 0.032, 0.12, { giro: [0, 0.08, 0], traco: 0 }).cilindro(0.04, 0.05, 0.07, 0x23384a, 0.4, a + 0.04, 0.2);
        break;
      case 'cesto':
        c.caixa(l, a - 0.1, p, 0xb09a6c, 0, (a - 0.1) / 2 + 0.04, 0);
        for (const y of [0.2, 0.4, 0.6]) c.caixa(l + 0.03, 0.04, p + 0.03, 0x7a6640, 0, y, 0, { traco: 0 });
        c.caixa(l - 0.12, 0.05, p - 0.12, COR.creme, 0, a - 0.1, 0, { traco: 0 });
        break;
      case 'arara':
        for (const d of [-1, 1]) c.cilindro(0.025, 0.025, a, 0x8b8f94, d * (l / 2 - 0.05), a / 2, 0).caixa(0.06, 0.06, p, 0x8b8f94, d * (l / 2 - 0.05), 0.05, 0);
        c.cilindro(0.02, 0.02, l - 0.1, 0x8b8f94, 0, a - 0.04, 0, { giro: [0, 0, Math.PI / 2] });
        for (let i = 0; i < 7; i++) c.caixa(0.09, 0.95, 0.42, [0x8a2630, COR.creme, 0x24303a][i % 3]!, -l / 2 + 0.22 + i * 0.19, a - 0.62, 0, { traco: 0.008 }).caixa(0.03, 0.08, 0.03, 0x8b8f94, -l / 2 + 0.22 + i * 0.19, a - 0.1, 0, { traco: 0 });
        break;
    }
  }

  private quartos(partes: readonly [Construtor, Construtor], andar: Andar): void {
    QUARTOS.forEach((q, i) => {
      if (andarEm(q.porta) !== andar) return;
      const { lado, porta } = q, c = partes[parteDe(porta)];
      if (doHospital(andar)) { this.quartoDoHospital(c, q, andar); return; }
      for (const d of [-1, 1]) c.caixa(ESPESSURA + 0.12, PORTA.altura, 0.11, COR.madeira, porta.x, PORTA.altura / 2, porta.z + d * (PORTA.largura / 2 + 0.04)).caixa(ESPESSURA + 0.16, 0.24, 0.14, COR.escura, porta.x, 0.12, porta.z + d * (PORTA.largura / 2 + 0.055), { traco: 0.008 });
      c.caixa(ESPESSURA + 0.12, 0.13, PORTA.largura + 0.2, COR.madeira, porta.x, PORTA.altura + 0.05, porta.z).caixa(ESPESSURA + 0.22, 0.05, PORTA.largura + 0.32, COR.escura, porta.x, PORTA.altura + 0.14, porta.z).caixa(ESPESSURA + 0.15, 0.09, 0.26, COR.ouro, porta.x, PORTA.altura + 0.05, porta.z, { traco: 0.007 });
      const cx = (q.x0 + q.x1) / 2;
      c.cilindro(0.3, 0.2, 0.14, 0xffe8c0, cx, ALTURA - 0.1, porta.z, { luminoso: true });
      this.lampadas.push({ x: cx, y: 2.5, z: porta.z, area: q.id, forca: 9 });

      // dobradiça na face de dentro: aberta, a folha encosta na parede e não tapa a câmera
      const folha = new T.Group();
      folha.position.set(porta.x + lado * (ESPESSURA / 2 + 0.05), 0, porta.z - PORTA.largura / 2 + 0.01);
      const f = new Construtor();
      const l = PORTA.largura - 0.03;
      f.em(0, l / 2, Math.PI / 2, (d) => { folhaEntalhada(d, l, 2.2, 0.06, 0, 1.11, 0, { costas: true }); for (const s of [-1, 1]) macaneta(d, -(l / 2 - 0.1), 1.05, s * 0.03, s); });
      f.montar(folha);
      for (const d of [-1, 1]) {
        const n = letreiro(placaDe(q.numero), 0.32, 0.16);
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
        .caixa(1.4, 0.1, 1.64, cor, cama.x - lado * 0.3, 0.57, cama.z, { macio: 0.04, estampa: 'tecido' })
        .caixa(0.36, 0.14, 0.62, COR.creme, cama.x + lado * 0.68, 0.62, cama.z - 0.38, { macio: 0.065 })
        .caixa(0.36, 0.14, 0.62, COR.creme, cama.x + lado * 0.68, 0.62, cama.z + 0.38, { macio: 0.065 })
        .montar(feita, false);
      feita.visible = false;
      const desfeita = new T.Group();
      new Construtor()
        .caixa(1.05, 0.16, 1.2, cor, cama.x - lado * 0.4, 0.6, cama.z + 0.22, { giro: [0.06, 0.5, 0.05], macio: 0.05, estampa: 'tecido' })
        .caixa(0.5, 0.12, 0.7, cor, cama.x - lado * 0.95, 0.38, cama.z + 0.72, { giro: [0.5, 0.2, 0.3], macio: 0.05, estampa: 'tecido' })
        .caixa(0.36, 0.14, 0.62, COR.creme, cama.x + lado * 0.62, 0.62, cama.z - 0.3, { giro: [0, 0.6, 0.1], macio: 0.065 })
        .caixa(0.36, 0.14, 0.62, COR.creme, cama.x + lado * 0.2, 0.64, cama.z - 0.42, { giro: [0.1, -0.7, 0], macio: 0.065 })
        .montar(desfeita, false);
      this.onde.add(folha, fresta, feita, desfeita);
      this.portas.set(q.numero, { folha, fresta, feita, desfeita });
    });
  }

  /** Batente, porta com visor, a lâmpada que só acende com movimento e a cortina entre os leitos. */
  private quartoDoHospital(c: Construtor, q: Quarto, andar: 4 | 5 | 6): void {
    const { lado, porta } = q, P = PINTURA[andar], cx = (q.x0 + q.x1) / 2, l = PORTA.largura - 0.03;
    for (const d of [-1, 1]) c.caixa(ESPESSURA + 0.12, PORTA.altura, 0.09, P.friso, porta.x, PORTA.altura / 2, porta.z + d * (PORTA.largura / 2 + 0.035));
    c.caixa(ESPESSURA + 0.12, 0.1, PORTA.largura + 0.16, P.friso, porta.x, PORTA.altura + 0.04, porta.z);
    c.caixa(0.7, 0.07, 0.7, 0xb4beb4, cx, ALTURA - 0.04, porta.z, { traco: 0.008 });
    const malha = new T.Group();
    new Construtor().caixa(0.6, 0.02, 0.6, 0xf2fff6, cx, ALTURA - 0.085, porta.z, { luminoso: true, traco: 0 }).montar(malha, false);
    const lampada: Lampada = { x: cx, y: 2.2, z: porta.z, area: q.id, forca: 8, apagada: true };
    this.lampadas.push(lampada);
    // trilho e cortina recolhida
    const tx = porta.x + lado * 3.8, tz = porta.z - 0.95;
    c.caixa(2, 0.025, 0.025, 0xa4aeb0, tx, 2.3, tz, { traco: 0.005 });
    for (let i = 0; i < 5; i++) c.cilindro(0.045, 0.055, 1.75, i % 2 ? 0x9cc0b8 : 0xaccec4, tx + lado * (0.95 - i * 0.075), 1.4, tz + (i % 2 ? 0.03 : -0.03), { traco: 0.005 });
    const folha = new T.Group();
    folha.position.set(porta.x + lado * (ESPESSURA / 2 + 0.05), 0, porta.z - PORTA.largura / 2 + 0.01);
    const f = new Construtor();
    f.em(0, l / 2, Math.PI / 2, (d) => folhaDeQuarto(d, l, andar === 6));
    f.montar(folha);
    for (const d of [-1, 1]) {
      const n = letreiro(placaDe(q.numero), 0.34, 0.17, andar === 6 ? '#b8b4a8' : '#bcd8d4');
      n.position.set(d * 0.05, 2, l / 2);
      n.rotation.y = (d * Math.PI) / 2;
      folha.add(n);
    }
    const fresta = new T.Mesh(new T.BoxGeometry(ESPESSURA + 0.16, 0.035, PORTA.largura - 0.06), new T.MeshBasicMaterial({ color: 0xeafff0 }));
    fresta.position.set(porta.x, 0.02, porta.z);
    this.onde.add(folha, fresta, malha);
    this.portas.set(q.numero, { folha, fresta, feita: new T.Group(), desfeita: new T.Group(), luz: { malha, lampada } });
  }
}

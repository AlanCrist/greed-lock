import * as T from 'three';
import type { Entrada } from './entrada';
import { Painel } from './interface/painel';
import type { Aba, Casa } from './regras/casa';
import type { Classe } from './regras/itens';
import type { Ponto } from './regras/geometria';
import { equipar, executar, guardar, planejar, podeEquipar, tirar, type Jogador, type Mochila, type Pilha, type PilhaNaGrade, type Plano } from './regras/mochila';
import { novoCorpo, type Corpo } from './regras/movimento';
import { devolver, visivel, type Recipiente } from './regras/recipientes';
import type { Encomenda } from './regras/telefone';
import { vendavel } from './regras/venda';
import type { Jeito, Tema } from './musica';
import type { Som } from './som';
import { CameraDoOmbro } from './visual/camera';

/** Onde um item pode estar com o painel aberto. */
export type Lado = 'mochila' | 'recipiente';

/** Uma pergunta com poucas respostas: o painel das alas, a mesa de mapas. */
export interface Escolha { titulo: string; texto: string; opcoes: { nome: string; nota: string; pode: boolean; atual?: boolean }[] }

/** O que o hotel e a garagem têm em comum: um corpo, uma câmera, a mochila e o painel que mexe nela. */
export abstract class Local {
  abstract readonly nome: 'hotel' | 'garagem';
  readonly cena = new T.Scene();
  readonly ombro = new CameraDoOmbro(new T.PerspectiveCamera(60, 1, 0.06, 45));
  readonly corpo: Corpo;
  readonly painel: Painel;
  painelAberto = false;
  aberto: Recipiente | undefined;
  /** A loja da garagem ocupa o lado do recipiente. */
  loja = false;
  escolha: Escolha | undefined;
  /** Último item que apareceu, para a animação. */
  revelado: { pilha: PilhaNaGrade; quando: number } | undefined;
  aviso = { texto: '', ate: 0 };
  /** Sobe quando a mochila ou um recipiente muda: diz à interface quando redesenhar. */
  versao = 0;
  /** Item fechado que a ferramenta está abrindo, e quantos segundos já se passaram. */
  abrindo: { pilha: PilhaNaGrade; tempo: number; total: number } | undefined;
  /** De 0 a 1: quanto falta para a ação que pede para segurar E. */
  segurando = 0;

  constructor(protected entrada: Entrada, protected som: Som, readonly casa: Casa, inicio: Ponto) {
    this.corpo = novoCorpo(inicio);
    this.painel = new Painel(this);
    entrada.aoApontar = (x, y) => this.painel.apontar(x, y);
  }
  abstract quadro(dt: number): void;
  /** A música daqui, agora, e como ela se ouve. */
  abstract readonly trilha: Jeito & { tema?: Tema };
  /** Texto da ação disponível, ou vazio. */
  abstract readonly acao: string;
  /** Largar sem nenhum recipiente aberto. Devolve quantos sobraram. */
  protected abstract semRecipiente(p: Pilha): number;
  protected aoFechar(): void {}
  /** A resposta à pergunta aberta, a partir de 0. */
  escolher(_i: number): void {}
  /** Com uma pergunta aberta, as teclas só servem para responder. */
  protected teclasDaEscolha(): boolean {
    const { entrada: e, escolha } = this;
    if (!escolha) return false;
    if (e.tocou('mochila') || e.tocou('usar')) { this.escolha = undefined; e.digitos(); return true; }
    for (const d of e.digitos()) if (escolha.opcoes[Number(d) - 1]) { this.escolher(Number(d) - 1); break; }
    return true;
  }

  get jogador(): Jogador { return this.casa.jogador; }
  get mouse(): { x: number; y: number } { return this.entrada.mouse; }
  get vivo(): boolean { return this.jogador.saude > 0; }

  /** Solta a memória da placa de vídeo ao trocar de lugar. */
  sair(): void {
    this.fechar();
    this.painel.atualizar();
    this.cena.traverse((o) => {
      if (o instanceof T.Light) o.dispose();
      if (!(o instanceof T.Mesh)) return;
      (o.geometry as T.BufferGeometry).dispose();
      const { map } = o.material as T.MeshBasicMaterial;
      if (map) { map.dispose(); (o.material as T.Material).dispose(); }
    });
  }

  /** Tab abre a mochila e fecha o que estiver aberto (D-233). Com a pergunta do limbo na tela, só desiste dela. */
  protected teclaMochila(): void {
    if (!this.entrada.tocou('mochila')) return;
    if (!this.painelAberto) this.painelAberto = true; else if (!this.painel.desistir()) this.fechar();
  }
  fechar(): void {
    this.painelAberto = false;
    this.escolha = undefined;
    this.aoFechar();
    this.aberto = this.abrindo = undefined;
  }

  grade(lado: Lado): Mochila | undefined { return lado === 'mochila' ? this.jogador.mochila : this.aberto?.grade; }

  /** Do recipiente para o primeiro espaço livre da mochila. */
  pegar(p: PilhaNaGrade): void {
    const r = this.aberto;
    if (!r || !visivel(r, p)) return;
    const sobrou = guardar(this.jogador.mochila, p);
    if (sobrou === p.n) { this.negar('Não cabe na mochila'); return; }
    if (sobrou) p.n = sobrou; else tirar(r.grade, p);
    this.mudou();
  }

  /** O que aconteceria ao soltar ali: é o que define a borda verde ou vermelha (D-184). */
  planejar(de: Lado, p: PilhaNaGrade, para: Lado, x: number, y: number): Plano | undefined {
    const a = this.grade(de);
    const b = this.grade(para);
    const plano = a && b && planejar(a, p, b, x, y, para === 'recipiente' ? this.aberto!.ocultos : []);
    if (!plano || de === para) return plano;
    // a figura só fica com o que compra, inclusive o que iria para a mesa em uma troca
    const vaoParaLa = para === 'recipiente' ? [p] : plano.tipo === 'trocar' ? plano.trocas.map((t) => t.pilha) : [];
    return this.aberto && vaoParaLa.some((o) => !this.aceita(this.aberto!, o)) ? undefined : plano;
  }
  soltar(plano: Plano, de: Lado, p: PilhaNaGrade, para: Lado, x: number, y: number): void {
    executar(plano, this.grade(de)!, p, this.grade(para)!, x, y);
    this.mudou();
  }

  protected aceita(r: Recipiente, p: Pilha): boolean { return r.tipo !== 'comprador' || vendavel(p.item); }

  /** Da mochila para o recipiente aberto, se couber, ou para o chão. */
  tirarDaMochila(p: PilhaNaGrade): void {
    if (this.aberto && !this.aceita(this.aberto, p)) { this.negar('A figura não compra isso'); return; }
    const sobrou = this.aberto ? devolver(this.aberto, p) : this.semRecipiente(p);
    if (sobrou === p.n) { this.negar('Não cabe nesse lugar'); return; }
    if (sobrou) p.n = sobrou; else tirar(this.jogador.mochila, p);
    this.mudou();
  }

  /** Joga no limbo: o item deixa de existir (D-185). Quem chama já confirmou com o jogador. */
  destruir(de: Lado, p: PilhaNaGrade): void {
    const g = this.grade(de);
    if (!g?.pilhas.includes(p)) return;
    tirar(g, p);
    this.mudou();
  }

  podeEquipar(de: Lado, p: PilhaNaGrade): boolean { const g = this.grade(de); return !!g && podeEquipar(this.jogador, g, p); }
  equiparPeca(de: Lado, p: PilhaNaGrade): void {
    const g = this.grade(de);
    if (!g) return;
    const { ok, noChao } = equipar(this.jogador, g, p, this.aberto?.ocultos);
    if (!ok) { this.negar('Os itens não cabem nessa mochila'); return; }
    if (noChao) { this.deixar({ item: noChao, n: 1 }); this.avisar(`${noChao.tipo}: sem espaço, ficou para trás`); }
    this.som.veste(this.corpo.x, this.corpo.z);
    this.versao++;
  }

  protected deixar(p: Pilha): void { if (!this.aberto || devolver(this.aberto, p) > 0) this.semRecipiente(p); }
  /** Só na garagem: a parte da loja que está na tela. */
  readonly aba?: { atual: Aba };
  /** Só na garagem: comprar, guardar o que está em uso, melhorar o depósito. */
  comprar(_oferta: string): void {}
  guardarEquipado?(classe: Classe): void;
  /** Só no hotel: abre um item fechado da mochila (D-134). */
  abrir?(p: PilhaNaGrade): void;
  /** Só no hotel: o que o telefone pediu, e quanto a mesa rende a mais por isso (D-90). */
  get pedido(): Encomenda | undefined { return undefined; }
  get bonus(): number { return 0; }
  /** Só no hotel: fecha a venda do que está sobre a mesa. */
  vender(): void {}
  protected mudou(): void { this.versao++; this.som.item(this.corpo.x, this.corpo.z); }
  /** O jogo não deixou: o aviso vem com o som de erro. */
  protected negar(texto: string): void { this.avisar(texto); this.som.erro(); }
  private ouvido: { aberto: boolean; r?: Recipiente | undefined; loja: boolean } = { aberto: false, loja: false };
  private mexer = 0;
  /** Abrir, fechar e revirar: cada móvel tem os seus sons. Vale para qualquer jeito de fechar. */
  protected sonsDoPainel(dt: number): void {
    const { x, z } = this.corpo, { ouvido: o, aberto: r, loja } = this;
    if (this.painelAberto !== o.aberto || r !== o.r) {
      if (o.aberto) { if (o.r) this.som.movel(x, z, o.r.tipo, false); else if (o.loja) this.som.clique(x, z); else this.som.mochila(x, z, false); }
      if (this.painelAberto) { if (r) this.som.movel(x, z, r.tipo, true); else if (loja) this.som.clique(x, z); else this.som.mochila(x, z, true); }
      this.ouvido = { aberto: this.painelAberto, r, loja };
      this.mexer = 0.35;
    }
    if (!r?.ocultos.length || (this.mexer -= dt) > 0) return;
    this.mexer = 0.4 + Math.random() * 0.5;
    this.som.mexe(x, z, r.tipo);
  }
  protected avisar(texto: string): void { this.aviso = { texto, ate: performance.now() + 1800 }; }
}

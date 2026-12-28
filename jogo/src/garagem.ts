import type { Entrada } from './entrada';
import { Local } from './local';
import { OFERTAS, TAXA_DO_LUGAR, comprar, desequipar, escolherLugar, limparKit, lugarLiberado, melhorarDeposito, type Aba, type Casa } from './regras/casa';
import { novoTraje, vestir, ROUPAS, type Rosto, type Roupa, type Traje } from './regras/roupas';
import { caixa, distanciaDaCaixa, type Caixa } from './regras/geometria';
import { CLASSES, type Classe } from './regras/itens';
import { guardar, type Pilha, type PilhaNaGrade } from './regras/mochila';
import { barulho, mover, rapidez } from './regras/movimento';
import { LUGARES } from './regras/planta';
import type { Lado } from './local';
import type { Som } from './som';
import { Luzes } from './visual/luzes';
import { Oficina } from './visual/oficina';
import { Personagem } from './visual/personagem';

const PASSO = 1 / 60;
const IR = 0.7;
const PAREDES: Caixa[] = [caixa(0, -4, 10, 0.2), caixa(0, 4, 10, 0.2), caixa(-5, 0, 0.2, 8), caixa(5, 0, 0.2, 8)];
const PISO_E_TETO = [caixa(0, 0, 30, 30, 1, -1), caixa(0, 0, 30, 30, 1, 3)];
const MESA = caixa(1.7, -3.4, 1.7, 0.75, 1.3);
const PORTAO = caixa(0, 3.9, 3.3, 0.2);
const MAPAS = caixa(4.48, -1.3, 0.8, 1.6, 0.85);
const ESPELHO = caixa(2.95, 3.62, 1.9, 0.5, 1.9);
/** Onde o catador fica enquanto se olha no espelho, e de onde se vê. */
const PROVA = { x: 2.35, z: 0.95, de: { x: 1.62, y: 1.18, z: 3.25 } };
const MOVEIS = [MESA, MAPAS, ESPELHO, caixa(4.3, 1.4, 0.85, 2, 0.5), caixa(4.5, -3.4, 0.6, 0.6, 0.9), caixa(-4.35, 3.2, 0.7, 0.7, 0.7)];
const SEGUNDA = caixa(-4.55, 1.45, 0.7, 1.9, 2.2);
type Alvo = 'deposito' | 'loja' | 'portao' | 'mapas' | 'espelho';
const VAZIO = { golpe: 0, impacto: 0.4, esquiva: 0, mira: false, ferido: 0, morto: false, arma: null };

/** A base do jogador, por onde se anda com a mesma câmera (D-151). Aqui nada se perde. */
export class Garagem extends Local {
  readonly nome = 'garagem';
  /** O jogador abriu o portão: a página começa a expedição. */
  partiu = false;
  /** Diante do espelho: a roupa que está experimentando. */
  provador: Roupa | undefined;
  private vira = 0;
  private oficina = new Oficina(PAREDES);
  private luzes = new Luzes(this.cena, this.oficina.lampadas);
  private personagem = new Personagem();
  private sobra = 0;
  private tempo = 0;
  private passadas = 0;

  constructor(entrada: Entrada, som: Som, casa: Casa) {
    super(entrada, som, casa, { x: 0, z: 2.4 });
    this.cena.add(this.oficina.grupo, this.personagem.grupo);
    entrada.aoMoverMouse = (dx, dy) => { if (!this.painelAberto && !this.escolha && !this.provador) this.ombro.olhar(dx, dy); };
    entrada.aoClicar = (botao, apertou, quando) => { if (this.painelAberto) this.painel.botao(botao, apertou, quando); };
  }

  override readonly aba = { atual: 'perto' as Aba };
  private get solidos(): Caixa[] { return [...PAREDES, ...MOVEIS, this.casa.deposito.caixa, ...(this.casa.nivel ? [SEGUNDA] : [])]; }

  private alvo(): Alvo | undefined {
    const { corpo: c, ombro } = this;
    const lugares: [Alvo, Caixa][] = [['deposito', this.casa.deposito.caixa], ['loja', MESA], ['portao', PORTAO], ['mapas', MAPAS], ['espelho', ESPELHO]];
    if (this.casa.nivel) lugares.push(['deposito', SEGUNDA]);
    for (const [nome, b] of lugares) {
      if (distanciaDaCaixa(c, b) > 1.1) continue;
      const dx = Math.max(b.x0, Math.min(c.x, b.x1)) - c.x, dz = Math.max(b.z0, Math.min(c.z, b.z1)) - c.z;
      if (-Math.sin(ombro.giro) * dx - Math.cos(ombro.giro) * dz > 0.3 * Math.hypot(dx, dz)) return nome;
    }
    return undefined;
  }
  get acao(): string {
    if (this.painelAberto || this.escolha || this.provador) return '';
    const a = this.alvo();
    return a === 'deposito' ? 'Abrir o depósito' : a === 'loja' ? 'Abrir a loja' : a === 'portao' ? `Segure: ir para o ${this.casa.destino ?? 'hotel'}` : a === 'mapas' ? 'Olhar a mesa de mapas' : a === 'espelho' ? 'Olhar-se no espelho: rosto e roupas' : '';
  }

  quadro(dt: number): void {
    this.comandos(dt);
    this.sobra = Math.min(this.sobra + dt, 0.25);
    const { corpo: c } = this;
    while (this.sobra >= PASSO) {
      this.sobra -= PASSO;
      this.tempo += PASSO;
      const cmd = this.entrada.comando();
      if (this.provador) this.vira += cmd.lado * PASSO * 2.6;
      if (this.painelAberto || this.escolha || this.provador) Object.assign(cmd, { frente: 0, lado: 0 });
      mover(c, cmd, this.ombro.giro, PASSO, this.solidos);
    }
    this.oficina.atualizar(this.casa);
    const { provador } = this;
    this.personagem.vestir(provador ? { ...this.traje, roupa: provador } : this.traje, this.jogador.equipado.mochila?.peca?.nivel);
    if (provador) this.personagem.atualizar(PROVA.x, PROVA.z, Math.PI - 0.35 + this.vira, 0, false, VAZIO, dt);
    else this.personagem.atualizar(c.x, c.z, this.ombro.giro, rapidez(c), c.agachado, { ...VAZIO, vasculha: this.painelAberto && !!this.aberto }, dt);
    if (this.personagem.passadas !== this.passadas) { this.passadas = this.personagem.passadas; this.som.passo(c.x, c.z, barulho(c), true); }
    const longe = this.ombro.atualizar(c.x, c.z, c.agachado, false, [...PAREDES, ...PISO_E_TETO, this.casa.deposito.caixa, ...(this.casa.nivel ? [SEGUNDA] : [])], dt);
    this.personagem.grupo.visible = longe > 0.62 || !!provador;
    if (provador) { this.ombro.camera.position.set(PROVA.de.x, PROVA.de.y, PROVA.de.z); this.ombro.camera.rotation.set(-0.07, 0, 0, 'YXZ'); }
    this.luzes.atualizar(provador ? PROVA : c, new Set(['garagem']), 'calmo', 0, this.tempo, dt);
    this.som.ouvir(this.ombro.camera);
  }

  private comandos(dt: number): void {
    const { entrada: e } = this;
    if (this.teclasDaEscolha()) return;
    if (this.provador) { if (e.tocou('mochila') || e.tocou('usar')) this.fechar(); e.digitos(); return; }
    this.teclaMochila();
    if (e.tocou('ombro')) this.ombro.lado = this.ombro.lado === 1 ? -1 : 1;
    if (e.tocou('usar')) {
      if (this.painelAberto) { this.fechar(); return; }
      const a = this.alvo();
      if (a === 'deposito') { this.aberto = this.casa.deposito; this.painelAberto = true; this.som.porta(this.corpo.x, this.corpo.z, true); }
      if (a === 'loja') { this.loja = this.painelAberto = true; this.som.clique(this.corpo.x, this.corpo.z); }
      if (a === 'mapas') this.abrirMapas();
      if (a === 'espelho') { this.provador = this.traje.roupa; this.vira = 0; this.som.item(this.corpo.x, this.corpo.z); }
      if (a === 'portao') this.segurando = 0.001;
    }
    if (!this.segurando) return;
    if (!e.segura('usar') || this.alvo() !== 'portao') { this.segurando = 0; return; }
    this.segurando += dt / IR;
    if (this.segurando >= 1) { this.segurando = 0; this.partiu = true; }
  }

  /** A mesa de mapas (D-45, D-218): escolhe para onde o portão leva, e libera o próximo lugar. */
  private abrirMapas(): void {
    const { casa } = this, taxa = `$ ${TAXA_DO_LUGAR.toLocaleString('pt-BR')}`;
    this.som.item(this.corpo.x, this.corpo.z);
    this.escolha = {
      titulo: 'Mesa de mapas', texto: `Você tem $ ${casa.dinheiro.toLocaleString('pt-BR')}`,
      opcoes: LUGARES.map((l) => {
        const atual = (casa.destino ?? 'hotel') === l, livre = lugarLiberado(casa, l), pago = casa.dinheiro >= TAXA_DO_LUGAR;
        const nota = livre ? (atual ? 'É para onde o portão leva' : 'Liberado') : !casa.maquete ? `Pede a maquete do hotel e ${taxa}` : pago ? `Liberar por ${taxa}. A maquete continua aqui` : `A maquete está aqui. Faltam $ ${(TAXA_DO_LUGAR - casa.dinheiro).toLocaleString('pt-BR')}`;
        return { nome: l === 'hotel' ? 'Hotel' : 'Hospital', nota, atual, pode: !atual && (livre || (!!casa.maquete && pago)) };
      }),
    };
  }
  override escolher(i: number): void {
    const l = LUGARES[i];
    if (!l || !this.escolha?.opcoes[i]?.pode) return;
    const como = escolherLugar(this.casa, l);
    if (como !== 'escolhido' && como !== 'liberado') return;
    this.escolha = undefined;
    if (como === 'liberado') this.som.revelar('S'); else this.som.clique(this.corpo.x, this.corpo.z);
    this.avisar(como === 'liberado' ? 'Hospital liberado. O portão já leva para lá' : `O portão agora leva ao ${l}`);
  }

  get traje(): Traje { return (this.casa.traje ??= novoTraje()); }
  trocarRosto(rosto: Rosto): void { this.traje.rosto = rosto; this.som.clique(this.corpo.x, this.corpo.z); }
  /** Veste o que já é seu; o que não é, só mostra como fica. */
  experimentar(roupa: Roupa): void {
    if (this.traje.tem.includes(roupa)) vestir(this.casa, roupa); else if (ROUPAS[roupa].preco === undefined) return;
    this.provador = roupa;
    this.som.item(this.corpo.x, this.corpo.z);
  }
  vestirRoupa(roupa: Roupa): void { if (vestir(this.casa, roupa) === 'comprada') this.som.moedas(); }

  protected override aoFechar(): void { this.loja = false; this.provador = undefined; }
  /** Sem nada aberto, o que sai da mochila vai para o depósito: na garagem nada fica no chão. */
  protected override semRecipiente(p: Pilha): number { return guardar(this.casa.deposito.grade, p); }
  override equiparPeca(de: Lado, p: PilhaNaGrade): void { super.equiparPeca(de, p); limparKit(this.casa); }

  override guardarEquipado = (classe: Classe): void => {
    if (this.jogador.equipado[classe]?.nivel === 'Kit') { this.avisar('O kit é grátis: não precisa guardar'); return; }
    if (!desequipar(this.casa, classe)) { this.avisar(classe === 'mochila' ? 'Esvazie a mochila antes de guardá-la' : 'Não cabe no depósito'); return; }
    this.avisar(`${CLASSES[classe].nome}: guardado no depósito`);
    this.mudou();
  };

  override comprar(id: string): void {
    if (id === 'deposito') {
      if (!melhorarDeposito(this.casa)) { this.avisar('Falta dinheiro'); return; }
      this.avisar('Depósito maior');
    } else {
      const oferta = OFERTAS.find((o) => o.id === id)!;
      const onde = comprar(this.casa, oferta);
      if (onde === 'sem dinheiro' || onde === 'sem espaço') { this.avisar(onde === 'sem dinheiro' ? 'Falta dinheiro' : 'Não há espaço'); return; }
      this.avisar(`${oferta.item.tipo}: ${onde}`);
    }
    this.som.moedas();
    this.versao++;
  }
}

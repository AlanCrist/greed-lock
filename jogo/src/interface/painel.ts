import type { Lado, Local } from '../local';
import { DEPOSITO, OFERTAS, type Aba } from '../regras/casa';
import { ESTACOES, MELHORIAS, TODAS_AS_ESTACOES, TODAS_AS_MELHORIAS, casaCompleta, liberada, temEstacao, temMelhoria } from '../regras/oficio';
import { serve } from '../regras/telefone';
import { DE_FOGO } from '../regras/armas';
import { CLASSES, ORDEM_DAS_CLASSES, danoDaArma, efeito, estiloDeFogo, melhorQue, type Classe, type Item } from '../regras/itens';
import { pilhaEm, valorTotal, type PilhaNaGrade } from '../regras/mochila';
import { NOMES, visivel } from '../regras/recipientes';
import { consegueAbrir, fechado, tempoDeAbrir } from '../regras/tesouros';
import { kbd, tecla } from '../opcoes';
import { desenho } from './desenhos';
import { CORES, DA_CASA, icone } from './icones';

const usar = (u: NonNullable<Item['uso']>): string => ({ curativo: `Tecla ${tecla('curativo')}: usar · `, calmante: `Tecla ${tecla('calmante')}: usar · `, municao: `Tecla ${tecla('recarregar')}: recarregar · `, dinheiro: '', chave: '', broca: `Segure ${tecla('usar')} em um cofre: usar · ` })[u];
const ABAS: [Aba, string][] = [['perto', 'De perto'], ['distancia', 'À distância'], ['equipamento', 'Equipamento'], ['casa', 'Casa']];
/** Grades maiores que isto rolam, para os espaços não ficarem pequenos demais. */
const LINHAS_A_VISTA = 12;
const el = (id: string) => document.getElementById(id)!;
const texto = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const dinheiro = (v: number) => `$ ${v.toLocaleString('pt-BR')}`;

interface Casa { lado: Lado; x: number; y: number }
type Origem = { de: Lado; pilha: PilhaNaGrade } | { de: 'equipado'; classe: Classe; pilha: PilhaNaGrade };
/** Resultado de soltar o item onde o cursor está. */
interface Destino { vale: boolean; limbo?: boolean; area?: Casa; acao?: () => void }
/** Duração do brilho de um item que acabou de aparecer. */
const BRILHO = 700;
const DUPLO_CLIQUE = 500;
interface Arrasto { origem: Origem; x: number; y: number; coluna: number; linha: number; moveu: boolean }

/** Em toda tela aberta, a tecla que a fecha. */
const fechar = () => `<button class="fechar" data-fechar="1">${kbd('mochila')} Fechar</button>`;
/**
 * Mochila em parte da tela (D-169), em estilo de quadrinho (D-171).
 * O mouse fica solto enquanto ele está aberto. Tab o fecha (D-233). O cursor é desenhado aqui, no lugar do do sistema.
 */
export class Painel {
  private raiz = el('painel');
  private cursor = el('cursor');
  private fantasma = el('fantasma');
  private marca = el('marca');
  private x = 0;
  private y = 0;
  private arrasto: Arrasto | undefined;
  private sobre: PilhaNaGrade | undefined;
  private ultimo: { pilha: PilhaNaGrade; quando: number } | undefined;
  /** Item à espera da confirmação para ir ao limbo. */
  private condenado: { de: Lado; pilha: PilhaNaGrade } | undefined;
  private desenhado = '';
  private miolado = '';
  private estavaAberto = false;

  /** Quanto a grade grande já rolou. */
  private rolagem = 0;
  constructor(private jogo: Local) { document.onwheel = (e) => this.rolar(e.deltaY); }
  private get janela(): HTMLElement | null { return this.raiz.querySelector('.rola'); }
  private rolar(quanto: number): void {
    const j = this.janela;
    if (!j || !this.jogo.painelAberto) return;
    j.scrollTop += quanto;
    this.rolagem = j.scrollTop;
    this.apontar(this.x, this.y);
  }

  apontar(x: number, y: number): void {
    this.x = Math.max(0, Math.min(innerWidth - 1, x));
    this.y = Math.max(0, Math.min(innerHeight - 1, y));
    const a = this.arrasto;
    if (a && Math.hypot(this.x - a.x, this.y - a.y) > 6) a.moveu = true;
    // com um item na mão, a descrição é a dele
    this.sobre = this.condenado ? undefined : a?.moveu ? a.origem.pilha : this.origemNoCursor()?.pilha;
  }

  botao(botao: number, apertou: boolean, quando: number): void {
    if (this.condenado) {
      if (botao !== 0 || !apertou) return;
      const resposta = document.elementFromPoint(this.x, this.y)?.closest<HTMLElement>('[data-resposta]')?.dataset.resposta;
      if (resposta === 'sim') this.jogo.destruir(this.condenado.de, this.condenado.pilha);
      if (resposta) this.condenado = undefined;
      return;
    }
    const origem = this.origemNoCursor();
    if (botao === 2) {
      if (apertou && !this.arrasto && origem?.de === 'mochila') this.jogo.tirarDaMochila(origem.pilha);
      if (apertou && !this.arrasto && origem?.de === 'equipado') this.jogo.guardarEquipado?.(origem.classe);
      return;
    }
    if (botao !== 0) return;
    if (apertou) {
      const alvo = document.elementFromPoint(this.x, this.y)?.closest<HTMLElement>('[data-comprar], [data-vender], [data-aba], [data-fechar]');
      if (alvo?.dataset.fechar) { this.jogo.fechar(); return; }
      if (alvo?.dataset.aba) { this.jogo.aba!.atual = alvo.dataset.aba as Aba; return; }
      if (alvo?.dataset.comprar) this.jogo.comprar(alvo.dataset.comprar);
      else if (alvo) this.jogo.vender();
      if (!origem) return;
      const c = this.casa();
      this.arrasto = { origem, x: this.x, y: this.y, moveu: false, coluna: c ? c.x - origem.pilha.x : 0, linha: c ? c.y - origem.pilha.y : 0 };
      return;
    }
    const a = this.arrasto;
    this.arrasto = undefined;
    if (!a) return;
    if (a.moveu) { const d = this.destino(a); if (d.vale) d.acao?.(); }
    else this.clicar(a.origem, quando);
  }

  /** Fecha a pergunta do limbo, se ela estiver na tela. */
  desistir(): boolean {
    const havia = !!this.condenado;
    this.condenado = undefined;
    return havia;
  }

  /** Duplo clique: pega do recipiente ou equipa o que está na mochila. */
  private clicar(o: Origem, agora: number): void {
    const duplo = this.ultimo?.pilha === o.pilha && agora - this.ultimo.quando < DUPLO_CLIQUE;
    this.ultimo = duplo ? undefined : { pilha: o.pilha, quando: agora };
    if (!duplo) return;
    if (o.de === 'recipiente') this.jogo.pegar(o.pilha);
    else if (o.de === 'mochila' && o.pilha.item.peca) this.jogo.equiparPeca('mochila', o.pilha);
    else if (o.de === 'mochila' && this.jogo.aberto) this.jogo.tirarDaMochila(o.pilha);
    else if (o.de === 'mochila' && fechado(o.pilha.item)) this.jogo.abrir?.(o.pilha);
  }

  private destino(a: Arrasto): Destino {
    const o = a.origem;
    const { pilha } = o;
    const { jogo } = this;
    const c = this.casa();
    if (c) {
      if (o.de === 'equipado') {
        // o equipado só sai em troca de outra peça do mesmo tipo
        const outra = pilhaEm(jogo.grade(c.lado)!, c.x, c.y);
        if (!outra && c.lado === 'recipiente' && jogo.guardarEquipado) return { vale: pilha.item.nivel !== 'Kit', area: { lado: c.lado, x: c.x, y: c.y }, acao: () => jogo.guardarEquipado!(o.classe) };
        const vale = !!outra && this.aVista(c.lado, outra) && outra.item.peca?.classe === o.classe && jogo.podeEquipar(c.lado, outra);
        return { vale, area: outra ? { lado: c.lado, x: outra.x, y: outra.y } : c, acao: () => jogo.equiparPeca(c.lado, outra!) };
      }
      const area = { lado: c.lado, x: c.x - a.coluna, y: c.y - a.linha };
      const plano = jogo.planejar(o.de, pilha, area.lado, area.x, area.y);
      return { vale: !!plano, area, acao: () => jogo.soltar(plano!, o.de, pilha, area.lado, area.x, area.y) };
    }
    const alvo = document.elementFromPoint(this.x, this.y);
    if (o.de === 'equipado') return { vale: false };
    const classe = alvo?.closest<HTMLElement>('[data-classe]')?.dataset.classe;
    if (classe) return { vale: pilha.item.peca?.classe === classe && jogo.podeEquipar(o.de, pilha), acao: () => jogo.equiparPeca(o.de, pilha) };
    // fora dos quadros, venha da mochila ou do loot: limbo, depois de confirmar (D-185)
    if (!alvo?.closest('section')) return { vale: true, limbo: true, acao: () => { this.condenado = { de: o.de, pilha }; } };
    return { vale: false };
  }

  private aVista(lado: Lado, p: PilhaNaGrade): boolean { return lado === 'mochila' || visivel(this.jogo.aberto!, p); }

  /** Espaço sob o cursor, na mochila ou no recipiente. */
  private casa(): Casa | undefined {
    for (const lado of ['mochila', 'recipiente'] as const) {
      const g = document.getElementById(`grade-${lado}`);
      const m = this.jogo.grade(lado);
      if (!g || !m) continue;
      // o que rolou para fora da vista não está sob o cursor
      const v = g.closest('.rola')?.getBoundingClientRect();
      if (v && (this.y < v.top || this.y >= v.bottom)) continue;
      const r = g.getBoundingClientRect();
      const x = Math.floor(((this.x - r.left) / r.width) * m.largura);
      const y = Math.floor(((this.y - r.top) / r.height) * m.altura);
      if (x >= 0 && y >= 0 && x < m.largura && y < m.altura) return { lado, x, y };
    }
    return undefined;
  }

  private origemNoCursor(): Origem | undefined {
    if (!this.jogo.painelAberto) return undefined;
    const c = this.casa();
    if (c) {
      const pilha = pilhaEm(this.jogo.grade(c.lado)!, c.x, c.y);
      return pilha && this.aVista(c.lado, pilha) ? { de: c.lado, pilha } : undefined;
    }
    const classe = document.elementFromPoint(this.x, this.y)?.closest<HTMLElement>('[data-classe]')?.dataset.classe as Classe | undefined;
    const item = classe && this.jogo.jogador.equipado[classe];
    return item ? { de: 'equipado', classe, pilha: { item, n: 1, x: 0, y: 0 } } : undefined;
  }

  atualizar(): void {
    const { jogo } = this;
    const aberto = jogo.painelAberto;
    if (aberto !== this.estavaAberto) {
      this.estavaAberto = aberto;
      this.raiz.hidden = this.cursor.hidden = !aberto;
      document.body.classList.toggle('painel', aberto);
      // a mochila ocupa o lugar da HUD e do mapa
      el('hud').hidden = el('mapa').hidden = aberto;
      this.arrasto = this.sobre = this.condenado = undefined;
      this.rolagem = 0;
      this.desenhado = '';
      if (aberto) this.apontar(jogo.mouse.x, jogo.mouse.y);
    }
    if (!aberto) { this.fantasma.hidden = this.marca.hidden = true; return; }

    const r = jogo.aberto;
    // um item que saiu de onde estava não pode continuar na mão
    const a = this.arrasto;
    if (a && !this.existe(a.origem)) this.arrasto = undefined;
    if (this.condenado && !this.existe(this.condenado)) this.condenado = undefined;
    // com um item na mão, encostar na borda da grade a faz rolar
    const v = this.arrasto?.moveu ? this.janela?.getBoundingClientRect() : undefined;
    if (v && this.x > v.left && this.x < v.right) { if (this.y > v.top - 30 && this.y < v.top + 26) this.rolar(-7); else if (this.y > v.bottom - 26 && this.y < v.bottom + 30) this.rolar(7); }
    const chave = [jogo.versao, jogo.abrindo?.pilha.x, jogo.abrindo?.pilha.y, jogo.loja, jogo.aba?.atual, this.oferta(), r?.id, r?.ocultos.length, r?.conferido, this.sobre?.item.id, this.sobre?.x, this.sobre?.y, this.sobre?.n, this.arrasto?.moveu, !!this.condenado, innerWidth, innerHeight].join();
    if (chave !== this.desenhado) {
      this.desenhado = chave;
      this.desenhar();
    }
    if (r) document.getElementById('grade-recipiente')?.style.setProperty('--p', r.progresso.toFixed(3));
    if (jogo.abrindo) this.raiz.querySelector<HTMLElement>('.abrindo')?.style.setProperty('--p', (jogo.abrindo.tempo / jogo.abrindo.total).toFixed(3));
    this.cursor.style.transform = `translate(${this.x}px, ${this.y}px)`;
    const levando = this.arrasto?.moveu ? this.arrasto : undefined;
    this.fantasma.hidden = !levando;
    this.marca.hidden = true;
    if (!levando) return;
    const { item, n } = levando.origem.pilha;
    const lado = (l: Lado) => {
      const g = document.getElementById(`grade-${l}`)!.getBoundingClientRect();
      return { g, casa: g.width / jogo.grade(l)!.largura };
    };
    const { vale, area, limbo } = this.destino(levando);
    const casa = lado(area?.lado ?? 'mochila').casa;
    const cor = limbo ? '#b061ff' : vale ? '#3ddc68' : '#ff3b3b';
    this.fantasma.classList.toggle('limbo', !!limbo);
    const miolo = this.miolo(item, n);
    if (miolo !== this.miolado) this.fantasma.innerHTML = this.miolado = miolo;
    Object.assign(this.fantasma.style, {
      width: `${item.largura * casa}px`, height: `${item.altura * casa}px`, backgroundColor: CORES[item.nivel], borderColor: cor,
      transform: `translate(${this.x - (levando.coluna + 0.5) * casa}px, ${this.y - (levando.linha + 0.5) * casa}px)`,
    });
    if (!area) return;
    // marca na grade os espaços que o item ocuparia
    const { g } = lado(area.lado);
    const m = jogo.grade(area.lado)!;
    const x0 = Math.max(0, area.x), y0 = Math.max(0, area.y);
    const x1 = Math.min(m.largura, area.x + item.largura), y1 = Math.min(m.altura, area.y + item.altura);
    const corte = area.lado === 'recipiente' ? this.janela?.getBoundingClientRect() : undefined, alto = g.top + y0 * casa, baixo = g.top + y1 * casa;
    if (corte && (baixo <= corte.top || alto >= corte.bottom)) return;
    this.marca.hidden = false;
    Object.assign(this.marca.style, {
      width: `${(x1 - x0) * casa}px`, height: `${(y1 - y0) * casa}px`, borderColor: cor, background: `${cor}44`,
      transform: `translate(${g.left + x0 * casa}px, ${g.top + y0 * casa}px)`,
    });
  }

  private existe(o: Origem): boolean {
    if (o.de === 'equipado') return this.jogo.jogador.equipado[o.classe] === o.pilha.item;
    return !!this.jogo.grade(o.de)?.pilhas.includes(o.pilha) && this.aVista(o.de, o.pilha);
  }

  private miolo(item: Item, n: number): string {
    if (item.uso === 'dinheiro') return `${icone(item)}<em>${dinheiro(n)}</em>`;
    if (item.uso === 'chave') return `<b>${item.nivel}</b>${icone(item)}<em>${item.tipo.replace('Chave ', '')}</em>`;
    return `<b>${item.nivel}</b>${item.peca || item.uso ? icone(item) : `<img src="${desenho(item)}" alt="${texto(item.nome)}" decoding="sync" draggable="false">`}${n > 1 ? `<em>×${n}</em>` : ''}`;
  }

  private desenharGrade(lado: Lado, casa: number): string {
    const m = this.jogo.grade(lado)!;
    const r = lado === 'recipiente' ? this.jogo.aberto : undefined;
    const itens = m.pilhas.map((p) => {
      const { item } = p;
      const lugar = `left:${p.x * casa}px;top:${p.y * casa}px;width:${item.largura * casa}px;height:${item.altura * casa}px`;
      if (r?.ocultos.includes(p)) return `<div class="item oculto ${r.ocultos[0] === p ? 'buscando' : ''}" style="${lugar}"></div>`;
      const novo = this.jogo.revelado?.pilha === p ? performance.now() - this.jogo.revelado.quando : BRILHO;
      const classes = ['item', p === this.jogo.abrindo?.pilha && 'abrindo', p === this.sobre && 'sobre', this.arrasto?.moveu && this.arrasto.origem.pilha === p && 'saindo',
        novo < BRILHO && 'novo', novo < BRILHO && item.nivel.startsWith('S') && 'raro'].filter(Boolean).join(' ');
      // o atraso negativo continua a animação de onde estava quando a tela é redesenhada
      return `<div class="${classes}" data-nivel="${item.nivel}" style="${lugar};background-color:${CORES[item.nivel]};animation-delay:-${Math.round(novo)}ms">${this.miolo(item, p.n)}</div>`;
    }).join('');
    return `<div id="grade-${lado}" class="grade" style="width:${m.largura * casa}px;height:${m.altura * casa}px;--casa:${casa}px">${itens}</div>`;
  }

  private desenhar(): void {
    const { jogador, aberto } = this.jogo;
    const { mochila, equipado } = jogador;
    const casa = Math.min(72, 504 / mochila.largura, 440 / mochila.altura);
    const escala = Math.min(1.5, innerHeight / 720, innerWidth / 1280);
    this.raiz.style.setProperty('--escala', String(escala));

    const pecas = ORDEM_DAS_CLASSES.map((c: Classe) => {
      const i = equipado[c];
      return `<div class="peca" data-classe="${c}" data-nivel="${i?.nivel ?? ''}" style="background-color:${i ? CORES[i.nivel] : '#2a221c'}"><b>${i?.nivel ?? ''}</b>${i ? icone(i) : ''}<span>${CLASSES[c].nome}</span></div>`;
    }).join('');
    let achados = '';
    if (aberto) {
      const { grade } = aberto;
      const rola = grade.altura > LINHAS_A_VISTA, lado = Math.min(casa, 60, 400 / grade.largura, 480 / Math.min(grade.altura, LINHAS_A_VISTA));
      const mesa = valorTotal(grade) + this.jogo.bonus, { bonus } = this.jogo;
      const fim = aberto.tipo === 'comprador' ? (mesa ? `<button data-vender="1">Vender por ${dinheiro(mesa)}</button>${bonus ? `<p class="melhor">A encomenda rende ${dinheiro(bonus)} a mais</p>` : ''}` : '<p>Ponha aqui o que quer vender: duplo clique, ou arraste</p>')
        : aberto.tipo === 'deposito' ? `<p>Duplo clique ou arraste: guardar e pegar${rola ? ' · Roda do mouse: ver o resto' : ''}</p>` : !aberto.conferido ? '<p class="busca">Vasculhando…</p>' : grade.pilhas.length ? '<p>Duplo clique ou arraste: pegar</p>' : '<p>Vazio</p>';
      achados = `<section id="achados"><h2>${NOMES[aberto.tipo]}</h2>${rola ? `<div class="rola" style="width:${grade.largura * lado + 20}px;height:${LINHAS_A_VISTA * lado}px">${this.desenharGrade('recipiente', lado)}</div>` : this.desenharGrade('recipiente', lado)}${fim}${fechar()}</section>`;
    }
    if (this.jogo.loja) achados = this.desenharLoja();
    this.raiz.innerHTML = `${achados}<section id="bolsa">
      <div id="equipado"><h2>Equipado</h2>${pecas}</div>
      <div><header><h2>${equipado.mochila!.tipo}</h2><strong>Valor total ${dinheiro(valorTotal(mochila))}</strong></header>
      ${this.desenharGrade('mochila', casa)}
      <div id="detalhe">${this.detalhe()}</div></div>${fechar()}</section>${this.confirmacao()}`;
    if (this.janela) this.janela.scrollTop = this.rolagem;
  }

  /** Oferta sob o cursor. */
  private oferta(): string | undefined { return this.jogo.loja && this.jogo.painelAberto ? document.elementFromPoint(this.x, this.y)?.closest<HTMLElement>('[data-comprar]')?.dataset.comprar : undefined; }
  private desenharLoja(): string {
    const { casa } = this.jogo;
    const sobre = this.oferta();
    const cartao = (id: string, desenho: string, nome: string, preco: number, cor: string, nivel: string, detalhe = '') =>
      `<div class="oferta ${casa.dinheiro < preco ? 'cara' : ''} ${sobre === id ? 'sobre' : ''}" data-comprar="${id}" data-nivel="${nivel}" style="background-color:${cor}">${desenho}<span>${nome}</span><small>${detalhe}</small><strong>${dinheiro(preco)}</strong></div>`;
    const aba = this.jogo.aba!.atual;
    const cartoes = OFERTAS.filter((o) => o.aba === aba).map(({ id, item, preco }) => cartao(id, icone(item), item.tipo, preco, CORES[item.nivel], item.nivel, !item.peca ? item.nome : item.peca.classe === 'fogo' ? `dano ${danoDaArma(item.peca)}, ${DE_FOGO[estiloDeFogo(item)].carregador} ${DE_FOGO[estiloDeFogo(item)].carregador > 1 ? 'tiros' : 'tiro'}` : efeito(item.peca)));
    const peca = OFERTAS.find((o) => o.id === sobre)?.item.peca;
    const maior = DEPOSITO[casa.nivel + 1], completa = casaCompleta(casa);
    // o que já é seu e o que ainda não se pode comprar não têm preço
    const fixo = (desenho: string, nome: string, nota: string, minha: boolean) => `<div class="oferta ${minha ? 'minha' : 'cara'}" style="background-color:#3f3a37">${desenho}<span>${nome}</span><small>${nota}</small></div>`;
    if (aba === 'casa') {
      cartoes.push(maior ? cartao('deposito', DA_CASA.deposito, 'Depósito maior', maior.preco, '#3f3a37', '', `${maior.grade[0] * maior.grade[1]} espaços`) : fixo(DA_CASA.deposito, 'Depósito', 'No maior tamanho', true));
      for (const e of TODAS_AS_ESTACOES) { const { nome, preco, nota, pede } = ESTACOES[e]; cartoes.push(temEstacao(casa, e) ? fixo(DA_CASA[e], nome, 'Na garagem', true) : liberada(casa, e) ? cartao(e, DA_CASA[e], nome, preco, '#6b4a2c', '', nota) : fixo(DA_CASA[e], nome, pede, false)); }
      for (const m of TODAS_AS_MELHORIAS) { const { nome, preco, nota } = MELHORIAS[m]; cartoes.push(temMelhoria(casa, m) ? fixo(DA_CASA[m], nome, 'Na garagem', true) : completa ? cartao(m, DA_CASA[m], nome, preco, '#4a3a5c', '', nota) : fixo(DA_CASA[m], nome, dinheiro(preco), false)); }
    }
    return `<section id="achados" class="loja"><h2>Loja <strong>${dinheiro(casa.dinheiro)}</strong></h2><nav>${ABAS.map(([id, nome]) => `<b data-aba="${id}" class="${id === aba ? 'atual' : ''}">${nome}</b>`).join('')}</nav><div class="ofertas ${aba}">${cartoes.join('')}</div><p>${peca?.classe === 'fogo' ? efeito(peca) : aba === 'casa' && !completa ? 'Os enfeites, sem vantagem no jogo, esperam a casa completa: o maior depósito e as três mesas' : 'Clique: comprar'}</p>${fechar()}</section>`;
  }

  private confirmacao(): string {
    if (!this.condenado) return '';
    const { item, n } = this.condenado.pilha;
    const valor = item.valor * n;
    return `<div id="certeza"><section role="alertdialog"><h2>Jogar no limbo?</h2>
      <p><b>${texto(item.tipo)}</b>, ${texto(item.nome)}${n > 1 ? ` ×${n}` : ''}, nível ${item.nivel}${valor ? `, ${dinheiro(valor)}` : ''}</p>
      <p>O item some para sempre.</p>
      <div><button data-resposta="nao">Cancelar</button><button data-resposta="sim">Jogar fora</button></div></section></div>`;
  }

  /** Um item fechado: vender assim, ou gastar tempo para ver o que há dentro (D-39). */
  private comoAbrir(item: Item): string {
    if (!this.jogo.abrir) return 'Fechado: a ferramenta abre no hotel · ';
    const f = this.jogo.jogador.equipado.ferramenta!;
    if (this.jogo.abrindo?.pilha === this.sobre) return 'Abrindo… Duplo clique: parar · ';
    if (!consegueAbrir(f.peca!.nivel, item)) return `Fechado: precisa de uma ferramenta ${item.nivel} · `;
    return this.jogo.aberto ? 'Fechado: só com a mochila sozinha dá para abrir · ' : `Duplo clique: abrir em ${tempoDeAbrir(f.peca!.nivel)} s · `;
  }
  private detalhe(): string {
    const p = this.sobre;
    const largar = this.jogo.aberto?.tipo === 'comprador' ? 'oferecer' : this.jogo.nome === 'garagem' ? 'guardar no depósito' : this.jogo.aberto ? 'devolver' : 'largar';
    if (!p) return `<p class="ajuda">Arraste para arrumar, ou sobre outro item para trocar</p><p class="ajuda">Botão direito: ${largar} · Arrastar para fora: jogar no limbo</p>`;
    const { item, n } = p;
    if (item.uso === 'dinheiro') return `<h3>Dinheiro<small>${item.nome}</small></h3><p><strong>${dinheiro(n)}</strong></p><p class="ajuda">Só conta depois que você sair vivo</p>`;
    const naMochila = this.jogo.jogador.mochila.pilhas.includes(p);
    let linhas = `<h3>${texto(item.tipo)}<small>${item.peca ? `${item.nome}, nível ${item.nivel}` : texto(item.nome)}</small></h3>
      <p><strong>${item.valor ? `Venda ${dinheiro(item.valor)}` : 'Sem valor de venda'}</strong>${n > 1 ? ` cada, ${dinheiro(item.valor * n)} no total` : ''}`;
    if (item.peca) {
      const atual = this.jogo.jogador.equipado[item.peca.classe];
      const loja = CLASSES[item.peca.classe].loja[item.peca.nivel as 'A'];
      if (loja) linhas += ` <small>Na loja ${dinheiro(loja)}</small>`;
      linhas += `</p><p class="${melhorQue(item, atual) ? 'melhor' : ''}">${efeito(item.peca)}${atual && atual !== item ? `, e o equipado ${efeito(atual.peca!)}` : ''}</p>`;
    } else linhas += '</p>';
    const { pedido } = this.jogo;
    if (pedido && serve(pedido, item)) linhas += `<p class="melhor">É a encomenda do telefone: rende mais ${dinheiro(pedido.bonus)}</p>`;
    const emUso = Object.values(this.jogo.jogador.equipado).includes(item) && !naMochila && !this.jogo.aberto?.grade.pilhas.includes(p);
    const ajuda = emUso && this.jogo.guardarEquipado && item.nivel !== 'Kit' ? 'Em uso · Botão direito: guardar no depósito' : emUso ? 'Em uso · Arraste sobre outra peça do mesmo tipo: trocar' : !naMochila ? 'Duplo clique ou arraste: pegar' : `${item.peca ? 'Duplo clique: equipar · ' : item.uso ? usar(item.uso) : ''}Botão direito: ${largar}`;
    return `${linhas}<p class="ajuda">${naMochila && fechado(item) ? this.comoAbrir(item) : ''}${ajuda}</p>`;
  }
}

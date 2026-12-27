import type { Jogo } from '../jogo';
import { CLASSES, ORDEM_DAS_CLASSES, efeito, melhorQue, type Classe, type Item } from '../regras/itens';
import { pilhaEm, valorTotal, type Pilha, type PilhaNaGrade } from '../regras/mochila';
import { NOMES, vistos } from '../regras/recipientes';
import { icone } from './icones';

const CORES: Record<Item['nivel'], string> = { Kit: '#5d5348', C: '#7f848a', B: '#378f4e', A: '#2f69cf', S: '#8446bd', 'S+': '#b9860f' };
const el = (id: string) => document.getElementById(id)!;
const texto = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const dinheiro = (v: number) => `$ ${v.toLocaleString('pt-BR')}`;

type Origem = { de: 'mochila'; pilha: PilhaNaGrade } | { de: 'recipiente'; pilha: Pilha };
interface Arrasto { origem: Origem; x: number; y: number; coluna: number; linha: number; moveu: boolean }

/**
 * Mochila em parte da tela (D-169), em estilo de quadrinho (D-171).
 * O mouse continua preso ao jogo, e por isso o cursor é desenhado aqui: Esc segue sendo só a pausa.
 */
export class Painel {
  private raiz = el('painel');
  private cursor = el('cursor');
  private fantasma = el('fantasma');
  private x = 0;
  private y = 0;
  private arrasto: Arrasto | undefined;
  private sobre: Pilha | undefined;
  private ultimo: { pilha: Pilha; quando: number } | undefined;
  private desenhado = '';
  private estavaAberto = false;

  constructor(private jogo: Jogo) {}

  mover(dx: number, dy: number): void { this.apontar(this.x + dx, this.y + dy); }

  apontar(x: number, y: number): void {
    this.x = Math.max(0, Math.min(innerWidth - 1, x));
    this.y = Math.max(0, Math.min(innerHeight - 1, y));
    const a = this.arrasto;
    if (a && Math.hypot(this.x - a.x, this.y - a.y) > 6) a.moveu = true;
    this.sobre = this.origemNoCursor()?.pilha;
  }

  botao(botao: number, apertou: boolean): void {
    const origem = this.origemNoCursor();
    if (botao === 2) {
      if (apertou && !this.arrasto && origem?.de === 'mochila') this.jogo.tirarDaMochila(origem.pilha);
      return;
    }
    if (botao !== 0) return;
    if (apertou) {
      if (!origem) return;
      const c = this.casa();
      const p = origem.de === 'mochila' ? origem.pilha : undefined;
      this.arrasto = { origem, x: this.x, y: this.y, moveu: false, coluna: p && c ? c.x - p.x : 0, linha: p && c ? c.y - p.y : 0 };
      return;
    }
    const a = this.arrasto;
    this.arrasto = undefined;
    if (!a) return;
    if (a.moveu) this.soltar(a);
    else this.clicar(a.origem);
  }

  private clicar(o: Origem): void {
    if (o.de === 'recipiente') { this.jogo.pegar(o.pilha); return; }
    const agora = performance.now();
    if (o.pilha.item.peca && this.ultimo?.pilha === o.pilha && agora - this.ultimo.quando < 400) {
      this.ultimo = undefined;
      this.jogo.equiparPeca(o.pilha);
    } else this.ultimo = { pilha: o.pilha, quando: agora };
  }

  private soltar(a: Arrasto): void {
    const alvo = document.elementFromPoint(this.x, this.y);
    const o = a.origem;
    const c = this.casa();
    if (c) {
      if (o.de === 'mochila') this.jogo.arrumar(o.pilha, c.x - a.coluna, c.y - a.linha);
      else this.jogo.pegar(o.pilha, c);
    } else if (o.de === 'mochila') {
      if (alvo?.closest('#equipado') && o.pilha.item.peca) this.jogo.equiparPeca(o.pilha);
      // fora do painel da mochila: vai para o recipiente aberto ou para o chão
      else if (!alvo?.closest('#bolsa')) this.jogo.tirarDaMochila(o.pilha);
    }
  }

  /** Espaço da grade sob o cursor. */
  private casa(): { x: number; y: number } | undefined {
    const g = document.getElementById('grade');
    if (!g) return undefined;
    const r = g.getBoundingClientRect();
    const m = this.jogo.jogador.mochila;
    const x = Math.floor(((this.x - r.left) / r.width) * m.largura);
    const y = Math.floor(((this.y - r.top) / r.height) * m.altura);
    return x >= 0 && y >= 0 && x < m.largura && y < m.altura ? { x, y } : undefined;
  }

  private origemNoCursor(): Origem | undefined {
    if (!this.jogo.painelAberto) return undefined;
    const c = this.casa();
    if (c) {
      const pilha = pilhaEm(this.jogo.jogador.mochila, c.x, c.y);
      return pilha && { de: 'mochila', pilha };
    }
    const linha = document.elementFromPoint(this.x, this.y)?.closest<HTMLElement>('[data-achado]');
    const r = this.jogo.aberto;
    const pilha = linha && r ? vistos(r)[Number(linha.dataset.achado)] : undefined;
    return pilha && { de: 'recipiente', pilha };
  }

  atualizar(): void {
    const { jogo } = this;
    const aberto = jogo.painelAberto;
    if (aberto !== this.estavaAberto) {
      this.estavaAberto = aberto;
      this.raiz.hidden = this.cursor.hidden = !aberto;
      // a mochila ocupa o lugar da HUD e do mapa
      el('hud').hidden = el('mapa').hidden = aberto;
      this.arrasto = this.sobre = undefined;
      this.desenhado = '';
      if (aberto) { this.x = innerWidth * (jogo.aberto ? 0.14 : 0.62); this.y = innerHeight * 0.42; }
    }
    if (!aberto) { this.fantasma.hidden = true; return; }

    const r = jogo.aberto;
    const quantos = r ? vistos(r).length : 0;
    const buscando = r ? r.visto < Math.max(1, r.itens.length) : false;
    // um item que saiu de onde estava não pode continuar na mão
    const a = this.arrasto;
    if (a && !(a.origem.de === 'mochila' ? jogo.jogador.mochila.pilhas.includes(a.origem.pilha) : r && vistos(r).includes(a.origem.pilha))) this.arrasto = undefined;
    const chave = [jogo.versao, r?.id, quantos, buscando, this.sobre?.item.id, this.sobre?.n, a?.moveu, innerWidth, innerHeight].join();
    if (chave !== this.desenhado) {
      this.desenhado = chave;
      this.desenhar(quantos, buscando);
    }
    this.cursor.style.transform = `translate(${this.x}px, ${this.y}px)`;
    this.fantasma.hidden = !this.arrasto?.moveu;
    if (this.arrasto?.moveu) {
      const { item, n } = this.arrasto.origem.pilha;
      const casa = document.getElementById('grade')!.getBoundingClientRect().width / jogo.jogador.mochila.largura;
      this.fantasma.innerHTML = this.miolo(item, n);
      Object.assign(this.fantasma.style, {
        width: `${item.largura * casa}px`, height: `${item.altura * casa}px`, background: CORES[item.nivel],
        transform: `translate(${this.x - (this.arrasto.coluna + 0.5) * casa}px, ${this.y - (this.arrasto.linha + 0.5) * casa}px)`,
      });
    }
  }

  private miolo(item: Item, n: number): string {
    return `<b>${item.nivel}</b>${item.peca ? icone(item) : `<span>${texto(item.curto)}</span>`}${n > 1 ? `<em>×${n}</em>` : ''}`;
  }

  private desenhar(quantos: number, buscando: boolean): void {
    const { jogador, aberto } = this.jogo;
    const { mochila, equipado } = jogador;
    const casa = Math.min(72, 504 / mochila.largura, 440 / mochila.altura);
    const escala = Math.min(1.5, innerHeight / 720, innerWidth / 1280);
    this.raiz.style.setProperty('--escala', String(escala));

    const pecas = ORDEM_DAS_CLASSES.map((c: Classe) => {
      const i = equipado[c];
      return `<div class="peca" style="background:${i ? CORES[i.nivel] : '#2a221c'}"><b>${i?.nivel ?? ''}</b>${i ? icone(i) : ''}<span>${CLASSES[c].nome}</span></div>`;
    }).join('');
    const itens = mochila.pilhas.map((p) => `<div class="item ${p === this.sobre ? 'sobre' : ''} ${this.arrasto?.moveu && this.arrasto.origem.pilha === p ? 'saindo' : ''}"
      style="left:${p.x * casa}px;top:${p.y * casa}px;width:${p.item.largura * casa}px;height:${p.item.altura * casa}px;background:${CORES[p.item.nivel]}">${this.miolo(p.item, p.n)}</div>`).join('');

    let achados = '';
    if (aberto) {
      const linhas = vistos(aberto).map((p, i) => `<li data-achado="${i}" class="${p === this.sobre ? 'sobre' : ''}" style="background:${CORES[p.item.nivel]}">
        <b>${p.item.nivel}</b><span>${texto(p.item.tipo)}${p.n > 1 ? ` ×${p.n}` : ''}<small>${texto(p.item.nome)} · ${p.item.largura}×${p.item.altura}</small></span><i>${dinheiro(p.item.valor * p.n)}</i></li>`).join('');
      const fim = buscando ? '<p class="busca">Vasculhando…</p>' : quantos ? '<p>Clique para pegar</p>' : '<p>Vazio</p>';
      achados = `<section id="achados"><h2>${NOMES[aberto.tipo]}</h2><ul>${linhas}</ul>${fim}</section>`;
    }
    this.raiz.innerHTML = `${achados}<section id="bolsa">
      <div id="equipado"><h2>Equipado</h2>${pecas}</div>
      <div><header><h2>${equipado.mochila!.tipo}</h2><strong>Valor total ${dinheiro(valorTotal(mochila))}</strong></header>
      <div id="grade" style="width:${mochila.largura * casa}px;height:${mochila.altura * casa}px;--casa:${casa}px">${itens}</div>
      <div id="detalhe">${this.detalhe()}</div></div></section>`;
  }

  private detalhe(): string {
    const p = this.sobre;
    const largar = this.jogo.aberto ? 'devolver' : 'largar';
    if (!p) return `<p class="ajuda">Arraste para arrumar · Botão direito: ${largar} · Tab: fechar</p>`;
    const { item, n } = p;
    const naMochila = this.jogo.jogador.mochila.pilhas.includes(p as PilhaNaGrade);
    let linhas = `<h3>${texto(item.tipo)}<small>${item.peca ? `${item.nome}, nível ${item.nivel}` : texto(item.nome)}</small></h3>
      <p><strong>${item.valor ? `Venda ${dinheiro(item.valor)}` : 'Sem valor de venda'}</strong>${n > 1 ? ` cada, ${dinheiro(item.valor * n)} no total` : ''}`;
    if (item.peca) {
      const atual = this.jogo.jogador.equipado[item.peca.classe];
      const loja = CLASSES[item.peca.classe].loja[item.peca.nivel];
      if (loja) linhas += ` <small>Na loja ${dinheiro(loja)}</small>`;
      linhas += `</p><p class="${melhorQue(item, atual) ? 'melhor' : ''}">${efeito(item.peca)}${atual ? `, e o equipado ${efeito(atual.peca!)}` : ''}</p>`;
    } else linhas += '</p>';
    const ajuda = !naMochila ? 'Clique: pegar' : `${item.peca ? 'Duplo clique: equipar · ' : ''}Botão direito: ${largar}`;
    return `${linhas}<p class="ajuda">${ajuda}</p>`;
  }
}

import type { Garagem } from '../garagem';
import { kbd } from '../opcoes';
import { DE_FOGO, DE_PERTO, ESTILOS_DE_FOGO, ESTILOS_DE_PERTO, type Estilo } from '../regras/armas';
import { CAIXAS, TODAS_AS_CAIXAS, temPara, type NomeDaCaixa } from '../regras/caixas';
import { CLASSES, GRADE, ORDEM_DAS_CLASSES, PROTECAO, TEMPO_DE_ABRIR, danoDaArma, estiloDeFogo, estiloDePerto, type Classe, type Item, type Nivel, type NivelDaBancada } from '../regras/itens';
import { IDAS, RECEITA, escolhidos, fechados, ordemDasCaixas, pecaDaBancada, servemPara, type Estacao } from '../regras/oficio';
import { MAIOR_SORTE } from '../regras/tesouros';
import { desenho } from './desenhos';
import { CORES, icone } from './icones';

const cifrao = (v: number) => `$ ${v.toLocaleString('pt-BR')}`;
const idas = (n: number) => `${n} ${n === 1 ? 'ida' : 'idas'}`;
const imagem = (i: Item) => `<img src="${desenho(i)}" alt="" draggable="false">`;
const JEITO: Record<Estilo, string> = { equilibrada: 'Equilibrada', rapida: 'Rápida', pesada: 'Pesada', longa: 'Longa', revolver: 'Revólver', espingarda: 'Espingarda', pregos: 'Pregos', besta: 'Besta' };

/** Só o número que muda de uma peça para outra. */
function medida({ classe, nivel, estilo }: NonNullable<Item['peca']>): string {
  switch (classe) {
    case 'corpo': case 'fogo': return String(danoDaArma({ classe, nivel, ...(estilo && { estilo }) }));
    case 'protecao': return `${PROTECAO[nivel]}%`;
    case 'ferramenta': return `${String(TEMPO_DE_ABRIR[nivel]).replace('.', ',')} s`;
    case 'mochila': return `${GRADE[nivel][0]} × ${GRADE[nivel][1]}`;
  }
}
const MEDE: Record<Classe, string> = { corpo: 'dano', fogo: 'dano por tiro', protecao: 'evita do dano', ferramenta: 'abre um item em', mochila: 'espaços' };

/** As três mesas da garagem, cada uma em uma página inteira (D-43, D-126, D-127). */
export class Estacoes {
  private raiz = document.getElementById('estacao')!;
  private atual = '';
  private classe: Classe = 'corpo';
  private estilo: { corpo: Estilo; fogo: Estilo } = { corpo: 'equilibrada', fogo: 'revolver' };
  private nivel: NivelDaBancada = 'S';
  /** Quantos dos mais baratos o jogador pulou, em cada nível pedido. */
  private pula: Partial<Record<Nivel, number>> = {};

  constructor(private garagem: () => Garagem | undefined) {
    this.raiz.addEventListener('mousedown', (e) => {
      const d = (e.target as HTMLElement).closest('button')?.dataset, g = this.garagem();
      if (!d || e.button !== 0 || !g) return;
      if (d.fechar) { g.fechar(); return; }
      if (d.classe) { this.classe = d.classe as Classe; const usa = g.jogador.equipado; if (usa.corpo) this.estilo.corpo = estiloDePerto(usa.corpo); if (usa.fogo) this.estilo.fogo = estiloDeFogo(usa.fogo); }
      if (d.estilo) this.estilo[this.classe as 'corpo' | 'fogo'] = d.estilo as Estilo;
      if (d.nivel) { this.nivel = d.nivel as NivelDaBancada; this.pula = {}; }
      if (d.pula) this.pula[d.pula as Nivel] = (this.pula[d.pula as Nivel] ?? 0) + 1;
      if (d.fazer) { g.fazer(this.peca, this.nivel, this.pula); this.pula = {}; }
      if (d.por) g.porNaMesa(Number(d.por));
      if (d.recolher) g.recolher();
      if (d.montar) g.montar(d.montar as NomeDaCaixa);
      if (d.levar) g.escolherCaixa(d.levar as NomeDaCaixa);
      this.atual = '';
    });
  }
  private get peca(): Item { const { classe: c } = this; return pecaDaBancada(c, this.nivel, c === 'corpo' || c === 'fogo' ? this.estilo[c] : undefined); }

  atualizar(): void {
    const g = this.garagem(), e = g?.estacao, chave = g && e ? `${e} ${g.versao}` : '';
    if (chave === this.atual) return;
    const mesma = !!this.raiz.firstElementChild && !this.raiz.hidden, { scrollTop } = this.raiz;
    this.atual = chave;
    this.raiz.hidden = !e;
    if (!g || !e) return;
    const telas: Record<Estacao, () => [string, string, string]> = { bancada: () => this.bancada(g), abertura: () => this.abertura(g), colecao: () => this.colecao(g) };
    const [nome, canto, corpo] = telas[e]();
    this.raiz.innerHTML = `<section class="${e}"><header><h2>${nome}</h2><strong>${canto}</strong></header>${corpo}<footer><button data-fechar="1">${kbd('mochila')} Fechar</button></footer></section>`;
    this.raiz.scrollTop = mesma ? scrollTop : 0;
  }

  private bancada(g: Garagem): [string, string, string] {
    const { casa } = g, { classe, nivel, peca: nova } = this, { itens, taxa } = RECEITA[nivel];
    const estilos = classe === 'corpo' ? ESTILOS_DE_PERTO : classe === 'fogo' ? ESTILOS_DE_FOGO : [];
    const usa = g.jogador.equipado[classe], falta: string[] = [];
    const pedidos = itens.map(([n, q]) => {
      const tem = servemPara(casa, n).length, quais = escolhidos(casa, n, q, this.pula[n]);
      if (tem < q) falta.push(`Falta${q - tem > 1 ? 'm' : ''} ${q - tem} ${q - tem > 1 ? 'itens' : 'item'} ${n}`);
      return `<button class="pedido" data-pula="${n}" data-nivel="${n}" style="background-color:${CORES[n]}"${tem > q ? '' : ' disabled'}><b>${n}</b><span>${q === 1 ? `1 item ${n}, qualquer` : `${q} itens ${n}, quaisquer`}<small>${quais.length ? quais.map((i) => `${i.tipo} · ${i.nome}`).join('<br>') : 'nenhum no depósito'}</small></span>${quais.map(imagem).join('')}<em>${tem >= q ? '✔' : '✘'}</em></button>`;
    }).join('');
    if (casa.dinheiro < taxa) falta.push(`Faltam ${cifrao(taxa - casa.dinheiro)}`);
    const antes = usa?.peca ? `${medida(usa.peca)} → ` : '';
    const resumo = classe === 'corpo' ? DE_PERTO[this.estilo.corpo as keyof typeof DE_PERTO].resumo : classe === 'fogo' ? DE_FOGO[this.estilo.fogo as keyof typeof DE_FOGO].resumo : '';
    return ['BANCADA', cifrao(casa.dinheiro), `<div class="tres">
      <nav>${ORDEM_DAS_CLASSES.map((c) => `<button data-classe="${c}" class="${c === classe ? 'atual' : ''}">${CLASSES[c].nome}</button>`).join('')}</nav>
      <div class="nova"><div class="niveis">${(['S', 'S+'] as const).map((n) => `<button data-nivel="${n}" class="${n === nivel ? 'atual' : ''}" style="background-color:${CORES[n]}">${n}</button>`).join('')}</div>
        ${estilos.length ? `<div class="estilos">${estilos.map((s) => `<button data-estilo="${s}" class="${s === this.estilo[classe as 'corpo' | 'fogo'] ? 'atual' : ''}">${JEITO[s]}</button>`).join('')}</div>` : ''}
        <figure data-nivel="${nivel}" style="background-color:${CORES[nivel]}"><b>${nivel}</b>${icone(nova)}</figure>
        <div class="ficha"><h3>${nova.tipo}</h3><p>${MEDE[classe]} ${antes}${medida(nova.peca!)}</p>${resumo ? `<small>${resumo}</small>` : ''}<small>Fica no depósito. A antiga não se perde</small></div>
        <button class="agir" data-fazer="1"${falta.length ? ' disabled' : ''}>${falta[0] ?? 'Fazer'}</button></div>
      <div class="pede"><h3>O que pede</h3>${pedidos}<div class="pedido taxa"><span>Taxa: ${cifrao(taxa)}</span><em>${casa.dinheiro >= taxa ? '✔' : '✘'}</em></div>
        <p>Os itens saem do depósito.</p><p>Clique em um deles para trocar qual será usado.</p></div></div>`];
  }

  private abertura(g: Garagem): [string, string, string] {
    const { casa } = g, a = casa.abertura, todos = fechados(casa), total = a ? IDAS[a.item.nivel as Nivel] : 0, pronta = a?.faltam === 0;
    const serra = `<svg viewBox="0 0 640 400" class="${a && !pronta ? 'serrando' : ''}"><g stroke="#000" stroke-width="7" stroke-linejoin="round">
      ${a ? `<image href="${desenho(a.item)}" x="200" y="112" width="240" height="190"/>` : ''}<rect x="60" y="300" width="520" height="38" fill="#8a5a34"/>
      ${pronta ? '<g class="brilha" fill="#ffdb5c"><path d="M320 40l16 44 46 2-36 28 13 45-39-26-39 26 13-45-36-28 46-2z"/></g>' : `<g class="lamina" transform="translate(${a ? 330 : 520} ${a ? 96 : 200})"><path d="${Array.from({ length: 32 }, (_, i) => { const r = i % 2 ? 62 : 80, k = (i * Math.PI) / 16; return `${i ? 'L' : 'M'}${(Math.cos(k) * r).toFixed(1)} ${(Math.sin(k) * r).toFixed(1)}`; }).join('')}Z" fill="#c9cdd2"/><circle r="17" fill="#d8343a"/></g>`}</g>
      ${a && !pronta ? '<text x="425" y="110" translate="no">RRRRRR</text>' : ''}</svg>`;
    const marcas = a ? `<div class="idas">${Array.from({ length: total }, (_, i) => `<i class="${i < total - a.faltam ? 'foi' : ''}"></i>`).join('')}</div><p>${total - a.faltam} de ${idas(total)}</p>` : '<p>A mesa está livre</p>';
    const mesa = a ? `<div class="pedido" data-nivel="${a.item.nivel}" style="background-color:${CORES[a.item.nivel]}"><b>${a.item.nivel}</b><span>${a.item.tipo}<small>${a.item.nome}</small><small>fechado vale ${cifrao(a.item.valor)}</small></span></div>
      <p>${pronta ? `Dentro havia ${cifrao(a.valor)}` : `Dentro: de ${cifrao(a.item.valor)} a ${cifrao(a.item.valor * MAIOR_SORTE)}`}</p>${pronta ? '<button class="agir" data-recolher="1">Recolher o dinheiro</button>' : ''}` : '<p>Escolha um item fechado do depósito</p>';
    return ['MESA DE ABERTURA', a ? (pronta ? 'Aberto!' : `Volta: ${idas(a.faltam)}`) : cifrao(casa.dinheiro), `<div class="dois"><div class="serra">${serra}${marcas}</div>
      <div class="pede"><h3>Na mesa</h3>${mesa}<h3>No depósito</h3>${todos.length ? todos.map((p, i) => `<button class="pedido" data-por="${i}" data-nivel="${p.item.nivel}" style="background-color:${CORES[p.item.nivel]}"${a ? ' disabled' : ''}><b>${p.item.nivel}</b><span>${p.item.tipo}${p.n > 1 ? ` ×${p.n}` : ''}<small>${p.item.nome}</small></span>${imagem(p.item)}<em>${idas(IDAS[p.item.nivel as Nivel])}</em></button>`).join('') : '<p>Nenhum item fechado</p>'}
      <p>Um por vez. Só conta a ida em que você volta vivo, depois de mudar de andar ou de vender algo.</p></div></div>`];
  }

  private colecao(g: Garagem): [string, string, string] {
    const { casa } = g, linhas = ordemDasCaixas(casa).map((c) => {
      const { nome, valor, itens } = CAIXAS[c], tem = temPara(casa.deposito.grade, c), n = tem.filter(Boolean).length, prontas = casa.caixas?.filter((o) => o === c).length ?? 0, vai = casa.levar === c;
      return `<div class="linha ${n === itens.length ? 'completa' : ''}"><div><h3>${nome}</h3><p>Caixa: ${cifrao(valor)}</p><small>${n} / ${itens.length}</small></div>
        <ul>${itens.map((i, k) => `<li class="${tem[k] ? '' : 'falta'}"${tem[k] ? ` data-nivel="${i.nivel}" style="background-color:${CORES[i.nivel]}"` : ''}>${imagem(i)}<span>${tem[k] ? i.nome : i.tipo}</span></li>`).join('')}</ul>
        <div class="fim">${prontas ? `<button data-levar="${c}" class="${vai ? 'vai' : ''}">${vai ? 'Vai com você' : 'Levar na próxima'}</button><small>${prontas} em casa</small>` : ''}${n === itens.length ? `<button class="agir" data-montar="${c}">Montar</button>` : prontas ? '' : `<em>${itens.length - n === 1 ? 'falta 1' : `faltam ${itens.length - n}`}</em>`}</div></div>`;
    }).join('');
    return ['MESA DE COLEÇÃO', `${casa.montadas?.length ?? 0} de ${TODAS_AS_CAIXAS.length} montadas`, `<div class="linhas">${linhas}</div><p>Os itens saem do depósito. Uma caixa por expedição, nos braços: com ela não se corre, não se luta e não se vasculha. Quem compra é a figura.</p>`];
  }
}

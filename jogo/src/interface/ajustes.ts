import { ACOES, RESOLUCOES, TAMANHOS, TECLAS_PADRAO, VALORES, gravarOpcoes, nomeDoCodigo, opcoes, tecla, trocarTecla, type Acao, type Opcoes } from '../opcoes';
import { idiomaAtual, type Idioma } from '../idioma';

type Aba = 'Som' | 'Imagem' | 'Controles' | 'Leitura';
const ABAS: Aba[] = ['Som', 'Imagem', 'Controles', 'Leitura'];
const TAMANHO = ['normal', 'grande', 'muito grande'];
const DA_ACAO: Record<Acao, string> = {
  frente: 'Andar para a frente', tras: 'Andar para trás', esquerda: 'Andar para a esquerda', direita: 'Andar para a direita', correr: 'Correr', agachar: 'Agachar', esquiva: 'Esquivar', usar: 'Usar', mochila: 'Mochila, e fechar telas',
  arma1: 'Arma de perto', arma2: 'Arma de fogo', recarregar: 'Recarregar', curativo: 'Usar curativo', calmante: 'Usar calmante', mapa: 'Mapa', ombro: 'Trocar o ombro', medidor: 'Mostrar o desempenho',
};
type Numero = keyof typeof VALORES;
type Chave = { [K in keyof Opcoes]: Opcoes[K] extends boolean ? K : never }[keyof Opcoes];

/** A tela de opções, em quatro abas (D-209). Abre na capa e na pausa; tudo vale na hora. */
export class Ajustes {
  private raiz = document.getElementById('ajustes')!;
  private aba: Aba = 'Som';
  private esperando: Acao | undefined;
  /** `aplicar`: põe em prática o que mudou. `trocarIdioma`: só fora de uma expedição, porque recarrega a página. */
  constructor(private o: { aplicar: () => void; podeTrocarIdioma: () => boolean; trocarIdioma: (i: Idioma) => void }) {
    this.raiz.addEventListener('click', (e) => { e.stopPropagation(); this.clicar(e.target as HTMLElement); });
    this.raiz.addEventListener('input', (e) => {
      const b = e.target as HTMLInputElement;
      opcoes[b.dataset.numero as Numero] = Number(b.value);
      b.nextElementSibling!.textContent = `${b.value}%`;
      this.mudou();
    });
    document.addEventListener('fullscreenchange', () => { if (this.aberta) this.desenhar(); });
    // a tecla escolhida não pode agir no jogo nem no navegador
    addEventListener('keydown', (e) => {
      if (!this.aberta) return;
      if (!this.esperando) { if (e.code === 'Escape') this.fechar(); return; }
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.code !== 'Escape' && !trocarTecla(opcoes.teclas, this.esperando, e.code)) return;
      this.esperando = undefined;
      this.mudou();
      this.desenhar();
    }, true);
  }
  get aberta(): boolean { return !this.raiz.hidden; }
  abrir(): void { this.raiz.hidden = false; this.desenhar(); }
  fechar(): void { this.raiz.hidden = true; this.esperando = undefined; }
  private mudou(): void { gravarOpcoes(); this.o.aplicar(); }

  private clicar(alvo: HTMLElement): void {
    const d = alvo.closest('button')?.dataset;
    if (!d) return;
    this.esperando = undefined;
    if (d.voltar) { this.fechar(); return; }
    if (d.aba) this.aba = d.aba as Aba;
    if (d.chave) opcoes[d.chave as Chave] = !opcoes[d.chave as Chave];
    if (d.textos) opcoes.textos = (opcoes.textos + 1) % TAMANHOS.length;
    if (d.resolucao) opcoes.resolucao = RESOLUCOES[(RESOLUCOES.indexOf(opcoes.resolucao) + 1) % RESOLUCOES.length]!;
    if (d.tela) void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
    if (d.tecla) this.esperando = d.tecla as Acao;
    if (d.teclas) Object.assign(opcoes.teclas, TECLAS_PADRAO);
    if (d.idioma) { this.o.trocarIdioma(d.idioma as Idioma); return; }
    this.mudou();
    this.desenhar();
  }

  private desenhar(): void {
    const linha = (nome: string, controle: string) => `<div class="linha"><span>${nome}</span>${controle}</div>`;
    const botao = (dado: string, texto: string, sim = true, extra = '') => `<button ${dado} class="${sim ? 'sim' : ''}"${extra}>${texto}</button>`;
    const chave = (nome: string, c: Chave, sim = 'ligado', nao = 'desligado') => linha(nome, botao(`data-chave="${c}"`, opcoes[c] ? sim : nao, opcoes[c]));
    const numero = (nome: string, c: Numero) => {
      const [menor, maior, passo] = VALORES[c];
      return linha(nome, `<label><input type="range" aria-label="${nome}" data-numero="${c}" min="${menor}" max="${maior}" step="${passo}" value="${opcoes[c]}"><output>${opcoes[c]}%</output></label>`);
    };
    const pode = this.o.podeTrocarIdioma();
    const idioma = (i: Idioma, nome: string) => `<button translate="no" data-idioma="${i}" class="${idiomaAtual() === i ? 'sim' : ''}"${pode ? '' : ' disabled'}>${nome}</button>`;
    const conteudo: Record<Aba, () => string> = {
      Som: () => numero('Volume geral', 'geral') + numero('Música', 'musica') + numero('Efeitos', 'efeitos'),
      Imagem: () => linha(`Idioma${pode ? '' : '<small>Só dá para trocar fora de uma expedição</small>'}`, `<div class="dois">${idioma('pt', 'Português')}${idioma('en', 'English')}</div>`)
        + linha('Resolução', botao('data-resolucao="1"', opcoes.resolucao ? `${opcoes.resolucao}%` : 'automática', true)) + numero('Brilho', 'brilho') + linha('Tela cheia', botao('data-tela="1"', document.fullscreenElement ? 'ligado' : 'desligado', !!document.fullscreenElement)),
      Controles: () => `${numero('Sensibilidade do mouse', 'sensibilidade')}<div class="teclas">${(Object.keys(DA_ACAO) as Acao[]).map((a) => linha(DA_ACAO[a], botao(`data-tecla="${a}"${this.esperando === a ? '' : ' translate="no"'}`, this.esperando === a ? 'aperte uma tecla' : nomeDoCodigo(opcoes.teclas[a]), this.esperando === a))).join('')}</div>`
        + linha('Voltar às teclas padrão', botao('data-teclas="1"', 'restaurar', false, ACOES.every((a) => opcoes.teclas[a] === TECLAS_PADRAO[a]) ? ' disabled' : '')),
      Leitura: () => linha('Tamanho dos textos', botao('data-textos="1"', TAMANHO[opcoes.textos]!)) + chave('Legendas dos sons, com a direção', 'legendas') + chave('Reduzir luzes que piscam', 'menosLuzes')
        + chave('Reduzir tremor e balanço da câmera', 'menosTremor') + chave('Letra e padrão em cada nível, além da cor', 'padroes') + chave(`Segurar ${tecla('usar')}`, 'alternar', 'alternar com um toque', 'manter pressionado'),
    };
    this.raiz.innerHTML = `<section><header><h2>OPÇÕES</h2><nav>${ABAS.map((a) => `<button data-aba="${a}" class="${a === this.aba ? 'atual' : ''}">${a}</button>`).join('')}</nav></header>
      <div class="linhas">${conteudo[this.aba]()}</div><footer><span>Vale na hora, e fica gravado neste navegador.</span><button data-voltar="1">Voltar</button></footer></section>`;
  }
}

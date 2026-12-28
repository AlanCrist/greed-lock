import { quantos, reserva } from '../regras/combate';
import type { Jogador } from '../regras/mochila';
import type { NivelDaChave } from '../regras/tesouros';
import { CORES, ICONES, icone } from './icones';

const el = (id: string) => document.getElementById(id)!;

/** Arma à esquerda, atalhos no centro e saúde à direita (D-167). Só mexe na página quando algo muda. */
export class Hud {
  private antes = '';
  constructor() {
    el('estado').innerHTML = ([['sanidade', 'Sanidade', ICONES.sanidade], ['saude', 'Saúde', ICONES.coracao]] as const)
      .map(([id, nome, desenho]) => `<div id="${id}">${desenho}<div role="meter" aria-label="${nome}" aria-valuemin="0" aria-valuemax="100"><s></s><i></i></div></div>`).join('');
  }
  private valores: Record<string, number> = {};
  /** A parte perdida fica clara por um instante antes de sumir, e a barra treme. */
  private barra(id: string, valor: number): void {
    const antes = this.valores[id];
    if (antes === valor) return;
    this.valores[id] = valor;
    const barra = el(id).querySelector<HTMLElement>('[role=meter]')!;
    barra.ariaValueNow = String(Math.round(valor));
    for (const f of barra.children) (f as HTMLElement).style.transform = `scaleX(${valor / 100})`;
    if (antes !== undefined && valor < antes) el(id).animate([0, 7, -6, 4, -2, 0].map((x) => ({ transform: `translateX(${x}px)` })), 380);
  }
  atualizar(j: Jogador, sanidade: number, chaves: readonly NivelDaChave[], codigo: string): void {
    const { naMao, tiros, saude } = j;
    const municao = reserva(j);
    const curativos = quantos(j, 'curativo');
    const calmantes = quantos(j, 'calmante');
    const fogo = j.equipado.fogo;
    const chave = [naMao, tiros, municao, curativos, calmantes, saude, sanidade, fogo?.id, j.equipado.corpo?.id, codigo, ...chaves].join();
    if (chave === this.antes) return;
    this.antes = chave;
    const arma = j.equipado[naMao];
    el('arma').innerHTML = `${arma ? icone(arma) : ''}<span>${naMao === 'fogo' ? `<b>${tiros}</b> / ${municao}` : arma?.tipo ?? ''}</span>`;
    el('chaves').innerHTML = chaves.map((n) => `<span class="chave" style="background:${CORES[n]}">${ICONES.chave}${n}</span>`).join('') + (codigo && `<span class="chave codigo">CÓDIGO ${codigo}</span>`);
    const atalho = (n: number, icone: string, ativo: boolean, tem: boolean, extra = '') =>
      `<div class="${ativo ? 'ativo' : ''} ${tem ? '' : 'falta'}"><kbd>${n}</kbd>${icone}<small>${extra}</small></div>`;
    el('atalhos').innerHTML = atalho(1, icone(j.equipado.corpo!), naMao === 'corpo', true)
      + atalho(2, fogo ? icone(fogo) : ICONES.fogo, naMao === 'fogo', !!fogo)
      + atalho(3, ICONES.curativo, false, curativos > 0, `×${curativos}`)
      + atalho(4, ICONES.calmante, false, calmantes > 0, `×${calmantes}`);
    this.barra('saude', saude);
    this.barra('sanidade', sanidade);
  }
}

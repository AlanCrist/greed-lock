import { quantos, reserva } from '../regras/combate';
import type { Jogador } from '../regras/mochila';
import { ICONES, icone } from './icones';

const el = (id: string) => document.getElementById(id)!;

/** Arma à esquerda, atalhos no centro e saúde à direita (D-167). Só mexe na página quando algo muda. */
export class Hud {
  private antes = '';
  atualizar(j: Jogador): void {
    const { naMao, tiros, saude } = j;
    const municao = reserva(j);
    const curativos = quantos(j, 'curativo');
    const fogo = j.equipado.fogo;
    const chave = [naMao, tiros, municao, curativos, saude, fogo?.id, j.equipado.corpo?.id].join();
    if (chave === this.antes) return;
    this.antes = chave;
    const arma = j.equipado[naMao];
    el('arma').innerHTML = `${arma ? icone(arma) : ''}<span>${naMao === 'fogo' ? `<b>${tiros}</b> / ${municao}` : arma?.tipo ?? ''}</span>`;
    const atalho = (n: number, icone: string, ativo: boolean, tem: boolean, extra = '') =>
      `<div class="${ativo ? 'ativo' : ''} ${tem ? '' : 'falta'}"><kbd>${n}</kbd>${icone}<small>${extra}</small></div>`;
    el('atalhos').innerHTML = atalho(1, icone(j.equipado.corpo!), naMao === 'corpo', true)
      + atalho(2, ICONES.fogo, naMao === 'fogo', !!fogo)
      + atalho(3, ICONES.curativo, false, curativos > 0, `×${curativos}`);
    el('saude').innerHTML = `${ICONES.coracao}<div role="meter" aria-label="Saúde" aria-valuenow="${saude}"><i style="transform:scaleX(${saude / 100})"></i></div>`;
  }
}

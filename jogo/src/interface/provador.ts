import type { Garagem } from '../garagem';
import { kbd } from '../opcoes';
import { ROSTOS, ROUPAS, TODAS_AS_ROUPAS, type Rosto, type Roupa } from '../regras/roupas';

const cifrao = (v: number) => `$ ${v.toLocaleString('pt-BR')}`;
const PELE: Record<Rosto, [string, string]> = { 1: ['#d39a74', '#35201a'], 2: ['#84502f', '#17100d'], 3: ['#f0c6a2', '#b2481c'], 4: ['#b87a50', '#aaa498'] };
/** Cada rosto em miniatura, no mesmo traço dos itens. */
const cabelo: Record<Rosto, string> = {
  1: 'M12 26Q10 8 30 8Q52 6 50 26L45 20L39 23L31 18L23 23L17 20Z',
  2: 'M12 27Q6 20 12 14Q14 6 23 8Q30 2 38 7Q48 6 50 15Q55 21 50 27L46 20H16Z',
  3: 'M10 54Q7 8 31 7Q55 8 52 54L45 50L46 25Q36 24 31 17Q26 24 16 25L17 50Z',
  4: 'M13 28Q10 10 31 10Q52 10 49 28L45 18Q31 13 17 18Z',
};
const cara = (r: Rosto): string => {
  const [pele, fio] = PELE[r];
  const tras = r === 3 ? `<path d="M10 54Q7 8 31 7Q55 8 52 54Z" fill="${fio}"/>` : '';
  return `<svg viewBox="0 0 62 62" stroke="#000" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${tras}<path d="M15 24Q14 56 31 57Q48 56 47 24Q46 13 31 13Q16 13 15 24Z" fill="${pele}"/><path d="${cabelo[r]}" fill="${fio}"/><circle cx="24" cy="33" r="1.9"/><circle cx="38" cy="33" r="1.9"/><path d="M31 34L29 41H32" fill="none" stroke-width="1.8"/>${r === 4 ? `<path d="M19 47Q24 41 31 44Q38 41 43 47Q37 48 31 47Q25 48 19 47Z" fill="${fio}" stroke-width="2"/>` : '<path d="M26 48H36" stroke-width="2"/>'}${r === 2 ? `<path d="M26 51H36L34 58H28Z" fill="${fio}" stroke-width="1"/>` : ''}</svg>`;
};
const pano = (r: Roupa): string => { const [a, b] = ROUPAS[r].cores; return `<svg viewBox="0 0 48 44" stroke="#000" stroke-width="2.6" stroke-linejoin="round"><path d="M16 4Q24 10 32 4L43 10L47 27L39 29L37 23V41H11V23L9 29L1 27L5 10Z" fill="${a}"/><path d="M17 5L24 24L31 5" fill="${b}"/></svg>`; };

/** O espelho da garagem: o rosto, e as roupas para experimentar, vestir e comprar (D-158, D-211). */
export class Provador {
  private raiz = document.getElementById('provador')!;
  private atual = '';
  constructor(private garagem: () => Garagem | undefined) {
    this.raiz.addEventListener('mousedown', (e) => {
      const b = (e.target as HTMLElement).closest('button'), g = this.garagem();
      if (!b || e.button !== 0 || !g) return;
      if (b.dataset.rosto) g.trocarRosto(Number(b.dataset.rosto) as Rosto);
      if (b.dataset.roupa) g.experimentar(b.dataset.roupa as Roupa);
      if (b.dataset.compra) g.vestirRoupa(b.dataset.compra as Roupa);
      if (b.dataset.fechar) g.fechar();
    });
  }
  atualizar(): void {
    const g = this.garagem(), p = g?.provador;
    const chave = g && p ? [p, g.traje.rosto, g.traje.roupa, g.traje.tem.length, g.casa.dinheiro].join() : '';
    if (chave === this.atual) return;
    this.atual = chave;
    this.raiz.hidden = !p;
    if (!g || !p) return;
    const { traje, casa } = g, { nome, preco } = ROUPAS[p], falta = (preco ?? 0) - casa.dinheiro;
    this.raiz.innerHTML = `<section><h2>Espelho <strong>${cifrao(casa.dinheiro)}</strong></h2>
      <h3>Quem é você</h3><div class="rostos">${ROSTOS.map((r) => `<button data-rosto="${r.rosto}" title="${r.nome}" aria-label="${r.nome}" class="${traje.rosto === r.rosto ? 'atual' : ''}">${cara(r.rosto)}</button>`).join('')}</div>
      <h3>O que veste</h3><div class="roupas">${TODAS_AS_ROUPAS.map((r) => {
        const o = ROUPAS[r], tem = traje.tem.includes(r), secreta = !tem && o.preco === undefined;
        const nota = traje.roupa === r ? 'Vestindo' : tem ? 'Sua' : secreta ? 'Só se acha no hotel' : cifrao(o.preco!);
        return `<button data-roupa="${r}" class="${traje.roupa === r ? 'atual' : ''} ${p === r ? 'prova' : ''}"${secreta ? ' disabled' : ''}>${pano(r)}<b>${o.nome}</b><span>${nota}</span></button>`;
      }).join('')}</div>
      ${traje.tem.includes(p) ? '<p>Clique em uma roupa para experimentar</p>' : `<button class="compra" data-compra="${p}"${falta > 0 ? ' disabled' : ''}>${falta > 0 ? `Faltam ${cifrao(falta)}` : `Comprar: ${nome}, ${cifrao(preco!)}`}</button>`}
      <small>${kbd('esquerda')} ${kbd('direita')} Girar <button data-fechar="1">${kbd('mochila')} Fechar</button></small></section>`;
  }
}

/**
 * O traço dos desenhos dos itens (D-234): contorno preto, uma sombra em faixa do lado direito e de baixo, brilhos e estampas.
 * Cada espaço da mochila tem 64 × 64, e a luz vem de cima, à esquerda.
 */
let quantos = 0;
/** As cores vêm em `#rrggbb`. `q`: quanto da outra cor entra na mistura. */
export function mistura(a: string, b: string, q: number): string {
  const n = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(n(a, i) * (1 - q) + n(b, i) * q).toString(16).padStart(2, '0')).join('')}`;
}
export const escura = (c: string, q = 0.36): string => mistura(c, '#1a0a26', q);
export const clara = (c: string, q = 0.4): string => mistura(c, '#ffffff', q);

/** `s`: largura da sombra. `w`: do contorno. `d`: o que se desenha dentro da forma, sem passar da borda. */
interface Opcoes { s?: number; w?: number; d?: string }
/** Uma forma cheia, com sombra e contorno. */
export function p(forma: string, cor: string, { s = 4, w = 2.6, d = '' }: Opcoes = {}): string {
  const id = `r${quantos++}`;
  return `<clipPath id="${id}"><path d="${forma}"/></clipPath><g clip-path="url(#${id})" stroke="none"><path d="${forma}" fill="${s ? escura(cor) : cor}"/>${s ? `<path d="${forma}" fill="${cor}" transform="translate(${-s} ${-s * 0.6})"/>` : ''}</g>`
    + `<g clip-path="url(#${id})">${d}${d && s ? `<path d="M-9 -9H300V300H-9Z ${forma}" transform="translate(${-s} ${-s * 0.6})" fill="#1a0a26" opacity=".25" fill-rule="evenodd" stroke="none"/>` : ''}</g>${w ? `<path d="${forma}" fill="none" stroke-width="${w}"/>` : ''}`;
}
export const ret = (x: number, y: number, l: number, a: number, r = 0): string => (r ? `M${x + r} ${y}h${l - 2 * r}q${r} 0 ${r} ${r}v${a - 2 * r}q0 ${r} ${-r} ${r}h${-(l - 2 * r)}q${-r} 0 ${-r} ${-r}v${-(a - 2 * r)}q0 ${-r} ${r} ${-r}Z` : `M${x} ${y}h${l}v${a}h${-l}Z`);
export const oval = (x: number, y: number, rx: number, ry = rx): string => `M${x - rx} ${y}a${rx} ${ry} 0 1 1 ${2 * rx} 0a${rx} ${ry} 0 1 1 ${-2 * rx} 0Z`;
/** Uma linha. */
export const l = (d: string, w = 1.6, cor = '#120a08'): string => `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${w}"/>`;
/** Um tubo: linha colorida com contorno. */
export const tubo = (d: string, w: number, cor: string): string => l(d, w + 4.6, '#000') + l(d, w, cor) + l(d, w * 0.3, clara(cor));
/** Mancha sem contorno. Sem cor, não há mancha. */
export const m = (d: string, cor: string, o = 1): string => cor && `<path d="${d}" fill="${cor}" stroke="none"${o < 1 ? ` opacity="${o}"` : ''}/>`;
export const brilho = (d: string, o = 0.55): string => m(d, '#ffffff', o);
export const txt = (x: number, y: number, t: string, corpo: number, cor = '#1a0e08', fonte = 'Georgia,serif'): string => `<text x="${x}" y="${y}" font-family="${fonte}" font-weight="bold" font-size="${corpo}" fill="${cor}" stroke="none" text-anchor="middle">${t}</text>`;
export const gira = (graus: number, x: number, y: number, d: string): string => `<g transform="rotate(${graus} ${x} ${y})">${d}</g>`;
/** Muda de lugar e de tamanho. */
export const em = (x: number, y: number, s: number, d: string): string => `<g transform="translate(${x} ${y}) scale(${s})">${d}</g>`;
export const varios = (n: number, f: (i: number) => string): string => Array.from({ length: n }, (_, i) => f(i)).join('');
export const volta = (n: number, x: number, y: number, r: number, f: (x: number, y: number, a: number, i: number) => string, de = 0): string => varios(n, (i) => { const a = de + (i / n) * Math.PI * 2; return f(x + Math.sin(a) * r, y - Math.cos(a) * r, a, i); });

export const OURO = '#e8b23a', PRATA = '#cfd6dc', LATAO = '#c98f34', ACO = '#a3adb5', COURO = '#7a4a20', PAPEL = '#f4e8c8', MADEIRA = '#9a5f30', FERRO = '#4a4f57', OSSO = '#efe3c4';
export const estrela = (x: number, y: number, r: number, cor: string, w = 1.4): string => `<path d="M${varios(10, (i) => { const a = (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; return `${i ? 'L' : ''}${(x + Math.sin(a) * q).toFixed(1)} ${(y - Math.cos(a) * q).toFixed(1)}`; })}Z" fill="${cor}" stroke-width="${w}"/>`;
/** O brasão do hotel: um escudo com uma chave. */
export const brasao = (x: number, y: number, r: number, cor = OURO): string => em(x, y, r / 10, `<path d="M-9 -9H9V2Q9 9 0 12Q-9 9 -9 2Z" fill="${cor}" stroke-width="2.4"/><circle cx="0" cy="-3" r="3" fill="none" stroke-width="2"/><path d="M0 0V8M0 5H3" fill="none" stroke-width="2"/>`);
export const flor = (x: number, y: number, r: number, cor: string, meio = '#ffe066', w = 1.2): string => volta(5, x, y, r * 0.55, (a, b) => `<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="${r * 0.45}" fill="${cor}" stroke-width="${w}"/>`) + `<circle cx="${x}" cy="${y}" r="${r * 0.35}" fill="${meio}" stroke-width="${w}"/>`;
export const gema = (x: number, y: number, r: number, cor: string): string => `<path d="M${x - r} ${y - r * 0.3}L${x - r * 0.5} ${y - r * 0.9}H${x + r * 0.5}L${x + r} ${y - r * 0.3}L${x} ${y + r}Z" fill="${cor}" stroke-width="1.8"/>` + m(`M${x - r * 0.6} ${y - r * 0.3}L${x - r * 0.3} ${y - r * 0.75}H${x}L${x - r * 0.1} ${y - r * 0.3}Z`, '#ffffff', 0.75);
export const faisca = (x: number, y: number, r: number, cor = '#ffffff'): string => m(`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`, cor, 0.95);

/** Um desenho repetido dentro de uma área: tecidos, papéis e forros. */
export function estampa(nome: string, x: number, y: number, larg: number, alt: number, cor: string, passo = 14): string {
  const cols = Math.ceil(larg / passo) + 1, lins = Math.ceil(alt / passo) + 1;
  const grade = (f: (a: number, b: number, i: number, j: number) => string) => varios(cols * lins, (k) => { const i = k % cols, j = Math.floor(k / cols); return f(x + i * passo + (j % 2 ? passo / 2 : 0), y + j * passo, i, j); });
  switch (nome) {
    case 'listra': return varios(cols, (i) => m(ret(x + i * passo + passo * 0.25, y, passo * 0.42, alt), cor));
    case 'xadrez': return varios(cols, (i) => m(ret(x + i * passo, y, passo * 0.5, alt), cor, 0.55)) + varios(lins, (j) => m(ret(x, y + j * passo, larg, passo * 0.5), cor, 0.55));
    case 'flor': return grade((a, b) => flor(a, b, passo * 0.3, cor, '#ffe066', 0));
    case 'ponto': return grade((a, b) => m(oval(a, b, passo * 0.16), cor));
    case 'losango': return grade((a, b) => l(`M${a} ${b - passo / 2}L${a + passo / 2} ${b}L${a} ${b + passo / 2}L${a - passo / 2} ${b}Z`, 1.3, cor) + m(oval(a, b, 1.2), cor));
    case 'zigue': return varios(lins, (j) => l(`M${x} ${y + j * passo}${varios(cols * 2, () => `l${passo / 2} ${passo * 0.45}l${passo / 2} ${-passo * 0.45}`)}`, passo * 0.2, cor));
    default: return '';
  }
}
/** Cada tipo de item: a figura, e o que muda em cada um, pelo nome. `c` e `e` são cores, e `x` diz o que ele tem de especial. */
export interface Tipo { f: (c: string, e: string, x: string) => string; v: Record<string, readonly [c: string, e?: string, x?: string]> }

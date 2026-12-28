import { OURO, brasao, brilho, clara, em, escura, faisca, gira, l, m, oval, p, ret, tubo, txt, varios, type Tipo } from './tracos';

const picotado = (x: number, y: number, larg: number, alt: number): string => { const n = Math.round(larg / 5), k = Math.round(alt / 5); return `M${x} ${y}${varios(n, () => 'q2.5 3 5 0')}${varios(k, () => 'q-3 2.5 0 5')}${varios(n, () => 'q-2.5 -3 -5 0')}${varios(k, () => 'q3 -2.5 0 -5')}Z`; };
/** Os itens dos móveis de coleta (D-215). */
export const GENERICO: Record<string, Tipo> = {
  'Selo de carta': { f: (c, e) => gira(10, 32, 32, p(picotado(21, 6, 30, 40), '#e8dcc0', { s: 3, w: 2 })) + gira(-7, 32, 32, p(picotado(13, 14, 30, 40), '#fffaf0', { s: 3, w: 2.2 }) + p(ret(17.5, 18.5, 21, 31), c, { s: 0, w: 1.6, d: m('M14 42H42V52H14Z', e) }) + `<path d="M21 43V28H35V43Z" fill="#fff0d0" stroke-width="1.5"/><path d="M19 28L28 21L37 28Z" fill="${e}" stroke-width="1.5"/>` + varios(4, (i) => m(ret(23.4 + (i % 2) * 6, 31 + Math.floor(i / 2) * 6, 3.4, 3.6), '#5a3a2a')) + txt(28, 48.4, '2', 6.6, '#fff')),
    v: { 'Do hotel, sem carimbo': ['#c4463a', '#7a2430'] } },
  'Botão de uniforme': { f: (c) => ([[43, 20, 13], [21, 25, 14], [38, 43, 15]] as const).map(([x, y, r], i) => p(oval(x, y, r), i === 1 ? escura(c, 0.12) : c, { s: 3 }) + `<circle cx="${x}" cy="${y}" r="${r * 0.72}" fill="none" stroke-width="1.5"/>` + (i === 2 ? brasao(x, y - 0.6, 6, clara(c, 0.3)) : [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => m(oval(x + a! * r * 0.24, y + b! * r * 0.24, 1.7), '#2a1a08')).join('')) + brilho(`M${x - r * 0.8} ${y}A${r * 0.8} ${r * 0.8} 0 0 1 ${x - r * 0.1} ${y - r * 0.8}L${x - r * 0.1} ${y - r * 0.6}A${r * 0.6} ${r * 0.6} 0 0 0 ${x - r * 0.6} ${y}Z`, 0.7)).join(''),
    v: { 'De latão, com o brasão': ['#d8a030'] } },
  'Marcador de livro': { f: (c, e) => gira(-20, 32, 32, p('M34 10H48V48L41 42L34 48Z', e, { s: 3, w: 2.2 })) + gira(12, 32, 32, p('M20 6H36V46L28 40L20 46Z', c, { s: 3 }) + l('M23 9V39M33 9V39', 1.4, OURO) + brasao(28, 22, 5.6) + tubo('M28 6Q28 1 33 2', 1, OURO)) + em(27, 44, 1, tubo('M0 0Q3 4 0 7', 1, OURO) + p('M-4 7H4L5.5 18H-5.5Z', OURO, { s: 1.5, w: 1.8 }) + l('M-1.6 10V17M1.6 10V17', 1)),
    v: { 'De fita, com borla': ['#c4303c', '#2f5a9a'] } },
  'Pingente de cristal': { f: (c, e) => `<circle cx="32" cy="8" r="4" fill="none" stroke-width="5"/><circle cx="32" cy="8" r="4" fill="none" stroke="${OURO}" stroke-width="2"/>` + p('M32 12L48 34L32 59L16 34Z', c, { s: 5, d: m('M32 12L38 34L32 59L26 34Z', clara(c, 0.6), 0.8) }) + l('M16 34H48M32 12L26 34L32 59M32 12L38 34L32 59', 1.4, e) + brilho('M27 23L21 32H25L29 22Z', 0.95) + faisca(48, 18, 7) + faisca(15, 50, 5),
    v: { 'De um lustre que não está aqui': ['#8fd0f0', '#2f6a9a'] } },
};

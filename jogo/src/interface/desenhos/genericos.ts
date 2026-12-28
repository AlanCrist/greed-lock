import { casaco } from './hotel';
import { OURO, brasao, brilho, clara, em, escura, faisca, gira, l, m, oval, p, ret, tubo, txt, varios, type Tipo } from './tracos';

const picotado = (x: number, y: number, larg: number, alt: number): string => { const n = Math.round(larg / 5), k = Math.round(alt / 5); return `M${x} ${y}${varios(n, () => 'q2.5 3 5 0')}${varios(k, () => 'q-3 2.5 0 5')}${varios(n, () => 'q-2.5 -3 -5 0')}${varios(k, () => 'q3 -2.5 0 -5')}Z`; };
/** As roupas que só se acham no hotel (D-211). Vão para o armário da garagem. */
export const ROUPA: Record<string, Tipo> = {
  'Farda antiga do hotel': { f: (c, e) => casaco(c, m(ret(10, 64, 24, 5), e) + m(ret(94, 64, 24, 5), e)) + p('M46 12H82V26Q64 34 46 26Z', escura(c, 0.25), { s: 2, w: 2.2, d: m(ret(46, 12, 36, 4), e) }) + l('M64 32V116', 1.8) + varios(5, (i) => { const y = 42 + i * 15, k = 20 - i * 1.6; return tubo(`M${64 - k} ${y}Q64 ${y + 7} ${64 + k} ${y}`, 2, e) + p(oval(64 - k, y, 4), e, { s: 1, w: 1.8 }) + p(oval(64 + k, y, 4), e, { s: 1, w: 1.8 }); }) + [-1, 1].map((d) => p(oval(64 + d * 36, 27, 15, 6), e, { s: 2, w: 2.2 }) + l(varios(6, (i) => `M${64 + d * (25 + i * 4.4)} 32V41`), 2.6, e)).join('') + tubo('M88 34Q104 52 86 66Q76 60 80 44', 1.6, e),
    v: { 'Serve em você. O nome bordado foi arrancado': ['#2f6f50', '#d8a840'] } },
  'Roupão da suíte': { f: (c, e) => casaco(c, m('M42 14L60 66H68L86 14L96 20L76 74V120H52V74L32 20Z', e) + m('M52 14L62 60H66L76 14Z', '#efe4cc') + m(ret(8, 66, 28, 12), e) + m(ret(92, 66, 28, 12), e) + brilho('M26 38Q38 44 40 104Q32 72 24 62Z', 0.25)) + p(ret(32, 68, 64, 11), escura(e, 0.18), { s: 2 }) + p('M60 74L46 102L56 106L66 78ZM66 74L82 100L73 105L60 78Z', escura(e, 0.18), { s: 2, w: 2 }) + p(ret(78, 40, 17, 17, 2), escura(c, 0.2), { s: 1, w: 2 }) + txt(86.5, 53, 'H', 13, e),
    v: { 'Veludo, com um H dourado no bolso': ['#8a2440', '#d0a044'] } },
};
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

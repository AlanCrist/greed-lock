import * as T from 'three';

/** Desenhos repetidos das superfícies, em tinta de quadrinho. O claro deixa passar a cor da peça, e o traço a escurece. `medida`: metros que uma repetição cobre. */
const LADO = 1024;
type Pinta = (g: CanvasRenderingContext2D) => void;
interface Desenho { medida: [number, number]; pinta: Pinta }

const sorte = (semente: number) => { let s = semente; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const branco: Pinta = (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, LADO, LADO); };
/** Repete o traço nas bordas, para uma repetição emendar na outra. */
const emenda = (g: CanvasRenderingContext2D, desenha: () => void) => { for (const dx of [0, -LADO, LADO]) for (const dy of [0, -LADO, LADO]) { g.save(); g.translate(dx, dy); desenha(); g.restore(); } };
function veios(g: CanvasRenderingContext2D, x: number, y: number, l: number, a: number, n: number, r: () => number, forca = 1): void {
  g.save(); g.beginPath(); g.rect(x, y, l, a); g.clip();
  for (let i = 0; i < n; i++) {
    const cx = x + r() * l, w = 4 + r() * 12, fase = r() * 6;
    g.strokeStyle = `rgba(38,16,6,${(0.1 + r() * 0.28) * forca})`; g.lineWidth = 1 + r() * r() * 6;
    g.beginPath();
    for (let k = 0; k <= 32; k++) { const py = y + (k / 32) * a, px = cx + Math.sin((k / 32) * Math.PI * 2 + fase) * w; if (k) g.lineTo(px, py); else g.moveTo(px, py); }
    g.stroke();
  }
  g.restore();
}
function flor(g: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = 3; g.lineJoin = 'round';
  for (const d of [-1, 1]) {
    g.save(); g.scale(d, 1); g.fillStyle = '#ccdccd'; g.strokeStyle = '#7f988c';
    g.beginPath(); g.moveTo(0, 74); g.bezierCurveTo(34, 60, 66, 30, 40, 2); g.bezierCurveTo(60, 0, 62, -34, 28, -40); g.bezierCurveTo(34, -62, 10, -70, 0, -92); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(5, 50); g.bezierCurveTo(26, 34, 34, 18, 14, 2); g.moveTo(5, -8); g.bezierCurveTo(26, -14, 24, -30, 6, -40); g.stroke();
    // ramos que ligam uma flor à outra
    g.beginPath(); g.moveTo(2, 80); g.bezierCurveTo(30, 104, 74, 96, 84, 66); g.stroke();
    g.beginPath(); g.ellipse(80, 78, 9, 16, 0.5, 0, 7); g.fill(); g.stroke();
    g.restore();
  }
  g.beginPath(); g.arc(0, -10, 9, 0, 7); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#7f988c'; g.stroke();
  g.restore();
}
/** Um quadro em relevo: sombra em cima e à esquerda, luz embaixo e à direita. */
function almofada(g: CanvasRenderingContext2D, x: number, y: number, l: number, a: number, e: number): void {
  const quina = (cor: string, pts: [number, number][]) => { g.fillStyle = cor; g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath(); g.fill(); };
  quina('rgba(20,8,4,.42)', [[x, y], [x + l, y], [x + l - e, y + e], [x + e, y + e]]);
  quina('rgba(20,8,4,.3)', [[x, y], [x + e, y + e], [x + e, y + a - e], [x, y + a]]);
  quina('rgba(255,240,215,.34)', [[x, y + a], [x + e, y + a - e], [x + l - e, y + a - e], [x + l, y + a]]);
  quina('rgba(255,240,215,.16)', [[x + l, y], [x + l, y + a], [x + l - e, y + a - e], [x + l - e, y + e]]);
  g.strokeStyle = 'rgba(16,7,3,.9)'; g.lineWidth = 5; g.strokeRect(x, y, l, a);
  g.lineWidth = 3; g.strokeStyle = 'rgba(16,7,3,.6)'; g.strokeRect(x + e, y + e, l - 2 * e, a - 2 * e);
}
function losango(g: CanvasRenderingContext2D, x: number, y: number, r: number, fundo: string, ouro: string): void {
  g.lineJoin = 'miter'; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath();
  g.fillStyle = fundo; g.fill(); g.strokeStyle = ouro; g.lineWidth = 11; g.stroke(); g.strokeStyle = 'rgba(20,4,6,.75)'; g.lineWidth = 2.5; g.stroke();
  g.fillStyle = ouro; g.strokeStyle = 'rgba(20,4,6,.8)';
  for (let k = 0; k < 4; k++) { g.save(); g.translate(x, y); g.rotate((k * Math.PI) / 2); g.beginPath(); g.ellipse(0, -r * 0.34, r * 0.13, r * 0.3, 0, 0, 7); g.fill(); g.stroke(); g.restore(); }
}

const DESENHOS = {
  lisa: { medida: [1, 1], pinta: () => {} },
  madeira: { medida: [0.9, 0.9], pinta: (g) => { const r = sorte(7); veios(g, 0, 0, LADO, LADO, 80, r, 1.05); } },
  papel: { medida: [0.84, 0.84], pinta: (g) => { g.fillStyle = 'rgba(120,150,135,.10)'; for (let i = 0; i < LADO; i += 16) g.fillRect(i, 0, 6, LADO); emenda(g, () => { flor(g, 256, 256, 2.3); flor(g, 768, 768, 2.3); }); } },
  // a parte de baixo da parede: dois quadros por repetição, do piso à régua
  lambri: { medida: [1.24, 1], pinta: (g) => {
    const r = sorte(11); veios(g, 0, 0, LADO, LADO, 50, r, 0.8);
    for (const x of [0, 512]) { g.fillStyle = 'rgba(16,7,3,.55)'; g.fillRect(x - 2, 0, 4, LADO); almofada(g, x + 62, 96, 388, 742, 40); veios(g, x + 104, 138, 304, 658, 24, r, 0.7); }
  } },
  tabuas: { medida: [1.2, 2.4], pinta: (g) => {
    const r = sorte(23);
    for (let i = 0; i < 6; i++) { const x = (i * LADO) / 6, l = LADO / 6, corte = r() * LADO; g.fillStyle = `rgba(30,12,4,${r() * 0.2})`; g.fillRect(x, 0, l, LADO); veios(g, x, 0, l, LADO, 9, r, 0.9); g.fillStyle = 'rgba(14,6,3,.85)'; g.fillRect(x - 2.5, 0, 5, LADO); g.fillRect(x, corte, l, 3.5); g.beginPath(); for (const [dx, dy] of [[24, -14], [l - 24, -14], [24, 18], [l - 24, 18]] as const) { g.moveTo(x + dx + 4, corte + dy); g.arc(x + dx, corte + dy, 4, 0, 7); } g.fill(); }
  } },
  // as cores já vêm no desenho: a peça é branca
  tapete: { medida: [1.3, 1.3], pinta: (g) => { g.fillStyle = '#8c2f38'; g.fillRect(0, 0, LADO, LADO); emenda(g, () => { for (const [x, y] of [[256, 256], [768, 768]] as const) losango(g, x, y, 232, '#651f2a', '#c8994a'); for (const [x, y] of [[768, 256], [256, 768]] as const) { g.fillStyle = '#c8994a'; g.strokeStyle = 'rgba(20,4,6,.8)'; g.lineWidth = 2.5; g.beginPath(); for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, R = k % 2 ? 16 : 40; g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } g.closePath(); g.fill(); g.stroke(); } }); } },
  tapeteDoQuarto: { medida: [0.9, 0.9], pinta: (g) => { g.lineWidth = 5; emenda(g, () => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 256 + 128, y = j * 256 + 128; g.strokeStyle = 'rgba(20,8,14,.32)'; g.beginPath(); g.arc(x, y, 92, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, 40, 0, 7); g.stroke(); g.fillStyle = 'rgba(255,220,190,.3)'; g.beginPath(); g.arc(x + 128, y + 128, 15, 0, 7); g.fill(); } }); } },
  ladrilho: { medida: [1, 1], pinta: (g) => { const r = sorte(5); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = `rgba(20,24,20,${0.02 + r() * 0.09})`; g.fillRect(i * 512, j * 512, 512, 512); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(i * 512 + 12, j * 512 + 10, 488, 6); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(i * 512 + 12, j * 512 + 494, 488, 8); } g.fillStyle = 'rgba(16,18,16,.72)'; for (const x of [0, 512]) { g.fillRect(x - 5, 0, 10, LADO); g.fillRect(0, x - 5, LADO, 10); } g.fillRect(LADO - 5, 0, 5, LADO); g.fillRect(0, LADO - 5, LADO, 5); } },
  // azulejo de hospital, dos retangulares, com um ou outro trincado
  azulejo: { medida: [1.2, 1.2], pinta: (g) => {
    const r = sorte(41), a = LADO / 12, l = LADO / 6;
    for (let j = 0; j < 12; j++) for (let i = -1; i < 7; i++) { const x = i * l + (j % 2 ? l / 2 : 0), y = j * a; g.fillStyle = `rgba(30,44,40,${r() * 0.09})`; g.fillRect(x, y, l, a); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x + 9, y + 8, l * 0.5, 4); g.strokeStyle = 'rgba(28,44,42,.62)'; g.lineWidth = 5; g.strokeRect(x, y, l, a); }
    g.strokeStyle = 'rgba(28,44,42,.6)'; g.lineWidth = 3; for (const [x, y] of [[240, 300], [700, 640], [430, 900]] as const) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 34, y + 26); g.lineTo(x + 28, y + 52); g.lineTo(x + 70, y + 78); g.stroke(); }
  } },
  linoleo: { medida: [1.6, 1.6], pinta: (g) => { const r = sorte(61); for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? 'rgba(20,34,32,.16)' : 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(r() * LADO, r() * LADO, 2 + r() * 5, 2 + r() * 3, r() * 3, 0, 7); g.fill(); } g.fillStyle = 'rgba(16,24,22,.55)'; for (const x of [0, 512]) { g.fillRect(x - 2, 0, 4, LADO); g.fillRect(0, x - 2, LADO, 4); } g.strokeStyle = 'rgba(20,28,26,.24)'; g.lineWidth = 5; for (let i = 0; i < 7; i++) { const x = r() * 800 + 60, y = r() * 800 + 60; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 40, y + 12, x + 100 * r(), y + 40); g.stroke(); } } },
  tecido: { medida: [0.5, 0.5], pinta: (g) => { g.strokeStyle = 'rgba(20,14,20,.10)'; g.lineWidth = 3; for (let i = 0; i <= LADO; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, LADO); g.moveTo(0, i); g.lineTo(LADO, i); g.stroke(); } } },
  tijolo: { medida: [1, 1], pinta: (g) => { const r = sorte(17), a = LADO / 10, l = LADO / 4; for (let j = 0; j < 10; j++) for (let i = -1; i < 5; i++) { const x = i * l + (j % 2 ? l / 2 : 0), y = j * a; g.fillStyle = `rgba(30,10,4,${r() * 0.3})`; g.fillRect(x, y, l, a); g.strokeStyle = 'rgba(24,14,10,.75)'; g.lineWidth = 8; g.strokeRect(x, y, l, a); } } },
  concreto: { medida: [2, 2], pinta: (g) => { const r = sorte(3); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(20,18,16,${r() * 0.12})`; g.beginPath(); g.ellipse(r() * LADO, r() * LADO, 3 + r() * 26, 2 + r() * 14, r() * 3, 0, 7); g.fill(); } g.strokeStyle = 'rgba(16,14,12,.5)'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { let x = r() * 700 + 100, y = r() * 700 + 100; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += r() * 60 - 14; y += r() * 60 - 20; g.lineTo(x, y); } g.stroke(); } } },
  marmore: { medida: [1, 1], pinta: (g) => { const r = sorte(29); for (let i = 0; i < 16; i++) { let x = r() * LADO, y = r() * LADO; g.strokeStyle = `rgba(30,34,32,${0.1 + r() * 0.26})`; g.lineWidth = 1 + r() * 4; const pts = Array.from({ length: 9 }, () => [(x += r() * 70 - 14), (y += r() * 60 - 16)] as const); emenda(g, () => { g.beginPath(); pts.forEach(([a, b], k) => (k ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke(); }); } g.fillStyle = 'rgba(16,16,14,.7)'; g.fillRect(0, 0, LADO, 4); g.fillRect(0, 0, 4, LADO); g.fillRect(0, LADO - 4, LADO, 4); g.fillRect(LADO - 4, 0, 4, LADO); } },
} satisfies Record<string, Desenho>;

export type Estampa = keyof typeof DESENHOS;
const NOMES = Object.keys(DESENHOS) as Estampa[];
export const camadaDe = (e: Estampa): number => NOMES.indexOf(e);
export const medidaDe = (e: Estampa): readonly [number, number] => DESENHOS[e].medida as [number, number];

let pronta: T.DataArrayTexture | undefined;
/** Todas em uma só textura de camadas: uma malha pode ter várias estampas sem custar mais. */
export function estampas(): T.DataArrayTexture {
  if (pronta) return pronta;
  const dados = new Uint8Array(LADO * LADO * 4 * NOMES.length);
  const tela = document.createElement('canvas');
  tela.width = tela.height = LADO;
  const g = tela.getContext('2d', { willReadFrequently: true })!;
  NOMES.forEach((n, k) => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    branco(g);
    (DESENHOS[n].pinta as Pinta)(g);
    dados.set(g.getImageData(0, 0, LADO, LADO).data, k * LADO * LADO * 4);
  });
  const t = new T.DataArrayTexture(dados, LADO, LADO, NOMES.length);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return (pronta = t);
}

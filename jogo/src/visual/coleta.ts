import { BOTAO, MARCADOR, SELO, type TipoDeColeta } from '../regras/coleta';
import type { Item } from '../regras/itens';
import type { Construtor } from './quadrinho';

const C = { madeira: 0x74482b, escura: 0x50301e, fundo: 0x2a180f, ouro: 0xc0923f, creme: 0xe8e2d4 };
/** Onde a figura de cada item cabe, no móvel de frente para -z. */
type Vaga = [x: number, y: number, z: number];

/** Os móveis de coleta (D-216): sem porta nem gaveta, para se reconhecerem de longe. */
export function movelDeColeta(c: Construtor, tipo: TipoDeColeta, l: number, p: number, a: number): void {
  c.caixa(l, a, 0.04, tipo === 'cristaleira' ? 0x23383a : C.fundo, 0, a / 2, p / 2 - 0.02, { traco: 0 });
  for (const d of [-1, 1]) c.caixa(0.05, a, p, C.madeira, d * (l / 2 - 0.025), a / 2, 0);
  c.caixa(l + 0.08, 0.06, p + 0.06, C.escura, 0, a, 0).caixa(l, 0.12, p, C.escura, 0, 0.06, 0);
  const tabua = (y: number, cor = C.madeira) => c.caixa(l - 0.08, 0.03, p - 0.03, cor, 0, y, 0.01, { traco: 0.006 });
  switch (tipo) {
    case 'escaninho':
      // mesa embaixo, casinhas em cima
      c.caixa(l - 0.08, 0.5, p - 0.06, C.madeira, 0, 0.37, 0.02, { traco: 0 });
      for (const d of [-1, 1]) c.caixa(l / 2 - 0.14, 0.36, 0.02, C.escura, (d * l) / 4, 0.38, -p / 2 + 0.03, { traco: 0.006 });
      for (let j = 0; j < 4; j++) tabua(0.64 + j * 0.24);
      for (let i = 1; i < 5; i++) c.caixa(0.025, a - 0.66, p - 0.03, C.madeira, -l / 2 + (i * l) / 5, 0.64 + (a - 0.66) / 2, 0.01, { traco: 0.006 });
      break;
    case 'roupeiro':
      c.cilindro(0.018, 0.018, l - 0.1, 0x8b8f94, 0, a - 0.16, 0, { giro: [0, 0, Math.PI / 2] });
      tabua(0.5);
      // os uniformes ficam: só o que está na prateleira se leva
      [0x8a2630, 0x24303a, 0x8a2630, C.creme, 0x24303a].forEach((cor, i) => {
        const x = -l / 2 + 0.19 + i * ((l - 0.38) / 4);
        c.caixa(0.13, 0.78, p - 0.16, cor, x, a - 0.62, 0.02, { traco: 0.008 }).caixa(0.02, 0.09, 0.02, 0x8b8f94, x, a - 0.2, 0, { traco: 0 });
        for (const y of [0, 0.14, 0.28]) c.esfera(0.018, C.ouro, x, a - 0.4 - y, -p / 2 + 0.09, { traco: 0 });
      });
      for (const x of [-0.3, 0.05, 0.36]) c.caixa(0.22, 0.09, 0.26, 0x1c1411, x, 0.17, -0.02, { traco: 0.006 });
      break;
    case 'livreiro':
      for (let j = 0; j < 3; j++) {
        const y = 0.12 + j * 0.42;
        if (j) tabua(y);
        let x = -l / 2 + 0.08;
        for (let i = 0; x < l / 2 - 0.14; i++) {
          const s = Math.abs(Math.sin(i * 5.7 + j * 2.3)), w = 0.05 + s * 0.045, h = 0.26 + s * 0.07;
          if ((i * 3 + j * 5) % 9) c.caixa(w - 0.008, h, p * 0.62, [0x6a2328, 0x2f4a45, 0x4a3a5a, 0x8a7040, 0x27384a][(i + j * 2) % 5]!, x + w / 2, y + 0.015 + h / 2, 0.02, { traco: 0 });
          x += w;
        }
      }
      break;
    case 'cristaleira':
      for (const y of [0.5, 0.95, 1.4]) {
        tabua(y, 0x8fb0b0);
        // taças no fundo de cada prateleira
        for (let i = 0; i < 5; i++) c.cilindro(0.045, 0.02, 0.1, 0xa8c8d0, -l / 2 + 0.2 + i * ((l - 0.4) / 4), y + 0.17, 0.1, { traco: 0.005 }).cilindro(0.03, 0.03, 0.1, 0xa8c8d0, -l / 2 + 0.2 + i * ((l - 0.4) / 4), y + 0.07, 0.1, { traco: 0 });
      }
      c.caixa(l - 0.12, 0.36, p - 0.08, C.madeira, 0, 0.29, 0.02, { traco: 0 }).caixa(l - 0.2, 0.02, 0.04, 0xfff0d0, 0, a - 0.05, -0.05, { traco: 0, luminoso: true });
      for (const d of [-1, 1]) c.caixa(0.03, a - 0.2, 0.03, C.ouro, d * (l / 2 - 0.02), a / 2 + 0.08, -p / 2 + 0.01, { traco: 0 });
  }
}

function vagas(tipo: TipoDeColeta, l: number, p: number): Vaga[] {
  const f = -p / 2;
  const fila = (n: number, y: number, z: number, folga: number): Vaga[] => Array.from({ length: n }, (_, i) => [-l / 2 + folga + (i * (l - 2 * folga)) / (n - 1), y, z]);
  switch (tipo) {
    case 'escaninho': return [0, 1, 2].flatMap((j) => fila(5, 0.66 + j * 0.24, f + 0.09, l / 10)).filter((_, i) => i % 4 !== 3);
    case 'roupeiro': return fila(8, 0.52, f + 0.12, 0.16);
    case 'livreiro': return [0.14, 0.555, 0.975].flatMap((y) => fila(4, y, f + 0.05, 0.2));
    case 'cristaleira': return [0.52, 0.97, 1.42].flatMap((y) => fila(5, y, f + 0.09, 0.16));
  }
}
/** O que se vê e se leva. Some quando o móvel fica vazio. */
export function conteudoDaColeta(c: Construtor, tipo: TipoDeColeta, item: Item, l: number, p: number): void {
  vagas(tipo, l, p).forEach(([x, y, z], i) => {
    const torto = Math.sin(i * 4.1) * 0.25;
    if (item === SELO) c.caixa(0.15, 0.1, 0.012, 0xf6eed8, x, y + 0.055, z, { giro: [-0.12, torto, 0], traco: 0.006 }).caixa(0.045, 0.05, 0.014, i % 2 ? 0xc4363a : 0x2f6fb0, x + 0.04, y + 0.075, z - 0.006, { giro: [-0.12, torto, 0], traco: 0 });
    else if (item === BOTAO) for (let k = 0; k < 3; k++) c.cilindro(0.045, 0.045, 0.022, k % 2 ? 0xf0c050 : 0xd8a030, x + Math.sin(i + k * 2) * 0.018, y + 0.012 + k * 0.024, z, { traco: 0.005 });
    else if (item === MARCADOR) c.caixa(0.05, 0.24, 0.012, [0xd8343a, 0x3f7fc0, 0xe0a030][i % 3]!, x, y + 0.13, z, { giro: [0, 0, torto * 0.6], traco: 0.006 }).esfera(0.022, 0xf0c050, x, y + 0.02, z - 0.01, { traco: 0.004 });
    else c.cilindro(0.004, 0.036, 0.05, 0xc8f0ff, x, y + 0.115, z, { luminoso: true, traco: 0.005 }).cilindro(0.036, 0.004, 0.09, 0x9fdcff, x, y + 0.045, z, { luminoso: true, traco: 0.005 });
  });
}

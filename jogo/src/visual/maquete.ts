import type { Construtor } from './quadrinho';

/** O hotel em miniatura (D-81): uma janela acesa, e alguém na recepção. Ocupa cerca de 0,8 m, a partir de `y`. */
export function maquete(c: Construtor, x: number, y: number, z: number): void {
  const parede = 0x8f7a5a, telhado = 0x3a241a, escuro = 0x1a1412;
  const bloco = (l: number, a: number, p: number, dx: number, dz: number) => c.caixa(l, a, p, parede, x + dx, y + 0.06 + a / 2, z + dz, { traco: 0.008 }).caixa(l + 0.03, 0.035, p + 0.03, telhado, x + dx, y + 0.075 + a, z + dz, { traco: 0.006 });
  c.caixa(0.82, 0.06, 0.62, 0x5a3a2a, x, y + 0.03, z).caixa(0.7, 0.01, 0.5, 0x3f5a3a, x, y + 0.064, z, { traco: 0 });
  bloco(0.24, 0.62, 0.26, 0, 0); bloco(0.22, 0.42, 0.24, -0.22, 0); bloco(0.22, 0.42, 0.24, 0.22, 0);
  for (const f of [-1, 1]) for (let i = 0; i < 6; i++) for (let j = 0; j < (i === 2 || i === 3 ? 5 : 3); j++) {
    const acesa = f > 0 && i === 4 && j === 1, alto = y + 0.2 + j * 0.105;
    c.caixa(0.05, 0.06, 0.012, acesa ? 0xffe9a8 : escuro, x - 0.27 + i * 0.108, alto, z + f * (i === 2 || i === 3 ? 0.133 : 0.123), { traco: 0, luminoso: acesa });
  }
  // a porta, com a recepção iluminada e alguém de pé lá dentro
  c.caixa(0.12, 0.09, 0.012, 0xffd9a0, x, y + 0.11, z + 0.134, { traco: 0, luminoso: true }).caixa(0.02, 0.06, 0.012, escuro, x + 0.02, y + 0.095, z + 0.142, { traco: 0 }).esfera(0.012, escuro, x + 0.02, y + 0.135, z + 0.142, { traco: 0 });
  c.caixa(0.16, 0.015, 0.09, 0xa8843c, x, y + 0.17, z + 0.17, { traco: 0.004 }).cilindro(0.004, 0.004, 0.12, 0xa8843c, x, y + 0.76, z, { traco: 0 });
}

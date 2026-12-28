import type { Construtor } from './quadrinho';

/** O hotel em miniatura (D-81): uma janela acesa, e alguém na recepção. Ocupa cerca de 0,8 m, a partir de `y`. */
export function maquete(c: Construtor, x: number, y: number, z: number): void {
  const parede = 0x8f7a5a, telhado = 0x50301e, escuro = 0x1a1412;
  const bloco = (l: number, a: number, p: number, dx: number, dz: number) => c.caixa(l, a, p, parede, x + dx, y + 0.06 + a / 2, z + dz, { traco: 0.008 }).caixa(l + 0.03, 0.035, p + 0.03, telhado, x + dx, y + 0.075 + a, z + dz, { traco: 0.006 });
  c.caixa(0.82, 0.06, 0.62, 0x74482b, x, y + 0.03, z).caixa(0.7, 0.01, 0.5, 0x3f5a3a, x, y + 0.064, z, { traco: 0 });
  bloco(0.24, 0.62, 0.26, 0, 0); bloco(0.22, 0.42, 0.24, -0.22, 0); bloco(0.22, 0.42, 0.24, 0.22, 0);
  for (const f of [-1, 1]) for (let i = 0; i < 6; i++) for (let j = 0; j < (i === 2 || i === 3 ? 5 : 3); j++) {
    const acesa = f > 0 && i === 4 && j === 1, alto = y + 0.2 + j * 0.105;
    c.caixa(0.05, 0.06, 0.012, acesa ? 0xffe9a8 : escuro, x - 0.27 + i * 0.108, alto, z + f * (i === 2 || i === 3 ? 0.133 : 0.123), { traco: 0, luminoso: acesa });
  }
  // a porta, com a recepção iluminada e alguém de pé lá dentro
  c.caixa(0.12, 0.09, 0.012, 0xffd9a0, x, y + 0.11, z + 0.134, { traco: 0, luminoso: true }).caixa(0.02, 0.06, 0.012, escuro, x + 0.02, y + 0.095, z + 0.142, { traco: 0 }).esfera(0.012, escuro, x + 0.02, y + 0.135, z + 0.142, { traco: 0 });
  c.caixa(0.16, 0.015, 0.09, 0xa8843c, x, y + 0.17, z + 0.17, { traco: 0.004 }).cilindro(0.004, 0.004, 0.12, 0xa8843c, x, y + 0.76, z, { traco: 0 });
}

/** O prontuário do paciente 000 (D-227), de pé e com a frente para +z. A foto não tem rosto; o acompanhante, sim: um chapéu. */
export function prontuario(c: Construtor, x: number, y: number, z: number, s = 1): void {
  const papel = 0xf2ead6, tinta = 0x2a2420, em = (l: number, a: number, dx: number, dy: number, cor: number, dz = 0.012) => c.caixa(l * s, a * s, 0.006, cor, x + dx * s, y + dy * s, z + dz * s, { traco: 0 });
  c.caixa(0.3 * s, 0.4 * s, 0.018 * s, 0x8a5a34, x, y, z, { traco: 0.006 }).caixa(0.26 * s, 0.34 * s, 0.01, papel, x, y - 0.01 * s, z + 0.01 * s, { traco: 0.004 }).caixa(0.1 * s, 0.035 * s, 0.03 * s, 0x8b8f94, x, y + 0.18 * s, z + 0.01 * s, { traco: 0.005 });
  em(0.08, 0.1, -0.07, 0.08, 0xb8c4be, 0.018); em(0.035, 0.045, -0.07, 0.085, papel, 0.021); em(0.06, 0.03, -0.07, 0.045, papel, 0.021);
  for (let i = 0; i < 3; i++) em(0.11, 0.008, 0.05, 0.12 - i * 0.03, tinta, 0.018);
  for (let i = 0; i < 5; i++) em(i % 2 ? 0.2 : 0.16, 0.006, i % 2 ? 0 : -0.02, 0.005 - i * 0.026, tinta, 0.018);
  em(0.07, 0.008, 0.06, -0.145, tinta, 0.018); em(0.035, 0.03, 0.06, -0.128, tinta, 0.018);
}

import * as T from 'three';
import { alaFechada, type Alas } from '../regras/alas';
import { PAREDES_DO_HOSPITAL, PORTAS_DAS_ALAS, SAIDAS_DO_HOSPITAL } from '../regras/hospital';
import { ALTURA, ESCADAS, PORTA, andarEm, type Andar, type Area, type Movel, type TipoDeMovel } from '../regras/mapa';
import { escreverSenha, type Chamada } from '../regras/senha';
import { prontuario } from './maquete';
import { cadeira } from './pecas';
import { Construtor, letreiro, type Opcoes } from './quadrinho';
import { t } from '../idioma';
import { opcoes } from '../opcoes';

/** O hospital (D-223): esmalte, azulejo e aço embaixo; canos e concreto em cima. A frente dos móveis é -z. */
const H = { esmalte: 0xdfe4da, azul: 0x7fa8a4, verde: 0x86b09c, aco: 0xa4aeb0, chumbo: 0x55646a, lencol: 0xe6eae2, colcha: 0x86a8b0, preto: 0x24282a, vermelho: 0xc23a34, madeira: 0x8a5f3a, escura: 0x50301e, ouro: 0xc0923f, couro: 0x3f5a5e, papel: 0xf0ead8, papelao: 0xb98a55 };
const DE_FRENTE: [number, number, number] = [Math.PI / 2, 0, 0], DE_LADO: [number, number, number] = [0, 0, Math.PI / 2];
const FINO: Opcoes = { traco: 0.006 }, LISO: Opcoes = { traco: 0 };

export const PINTURA: Record<4 | 5 | 6, { parede: number; barra: number; teto: number; piso: number; friso: number }> = {
  4: { parede: 0xc9cfbe, barra: 0x9cc4b4, teto: 0xd2d6ca, piso: 0xc2cdbd, friso: 0x3f7f78 },
  5: { parede: 0xb4b99c, barra: 0x86aa98, teto: 0xb6bcae, piso: 0xaab5a0, friso: 0x4a6a5a },
  6: { parede: 0x8a857c, barra: 0x7d9288, teto: 0x67645e, piso: 0x8d8a80, friso: 0x4a3a36 },
};

const rodinhas = (c: Construtor, l: number, p: number): void => { for (const x of [-1, 1]) for (const z of [-1, 1]) c.cilindro(0.05, 0.05, 0.03, H.preto, x * (l / 2 - 0.06), 0.05, z * (p / 2 - 0.06), { giro: DE_LADO, traco: 0.006 }); };
const pes = (c: Construtor, l: number, p: number, a: number, cor = H.aco): void => { for (const x of [-1, 1]) for (const z of [-1, 1]) c.cilindro(0.018, 0.018, a, cor, x * (l / 2 - 0.05), a / 2, z * (p / 2 - 0.05), FINO); };
const frasco = (c: Construtor, x: number, y: number, z: number, cor: number, s = 1): void => { c.cilindro(0.032 * s, 0.032 * s, 0.09 * s, cor, x, y + 0.045 * s, z, FINO).cilindro(0.018 * s, 0.018 * s, 0.03 * s, H.esmalte, x, y + 0.105 * s, z, LISO); };
const CORES_DOS_FRASCOS = [0x8a5a2a, 0x3f7fa8, 0xd8dcd0, 0xb04a3a, 0x5f8a5a];

export function movelDoHospital(c: Construtor, m: Movel, l: number, p: number): void {
  const a = m.altura, f = -p / 2;
  switch (m.tipo) {
    case 'leito': case 'maca': {
      // ao longo de z no leito; ao longo de x na maca encostada, que vem com o comprimento em x
      const cama = m.tipo === 'leito', emX = l > p, comp = emX ? l : p, larg = emX ? p : l, y = a - 0.14;
      const b = (dx: number, h: number, dz: number, cor: number, x: number, alto: number, z: number, o: Opcoes = FINO) => c.caixa(emX ? dz : dx, h, emX ? dx : dz, cor, emX ? z : x, alto, emX ? x : z, o);
      b(larg - 0.06, 0.06, comp - 0.04, H.aco, 0, y - 0.08, 0, {});
      b(larg - 0.1, 0.14, comp - 0.1, H.lencol, 0, y + 0.02, 0, { macio: 0.05, estampa: 'tecido' });
      b(larg - 0.08, 0.05, comp * 0.55, cama ? H.colcha : 0xb8c4b0, 0, y + 0.1, -comp * 0.16, { macio: 0.02, estampa: 'tecido' });
      b(larg * 0.62, 0.12, 0.36, H.lencol, 0, y + 0.13, comp / 2 - 0.3, { macio: 0.055 });
      // as correias ficam abertas
      for (const z of [-0.35, 0.2]) b(larg + 0.01, 0.02, 0.07, H.couro, 0, y + 0.115, z * comp * 0.6, { traco: 0.004 });
      for (const e of [-1, 1]) {
        for (const k of [-1, 1]) { b(0.04, y - 0.08, 0.04, H.aco, e * (larg / 2 - 0.08), (y - 0.08) / 2 + 0.05, k * (comp / 2 - 0.12)); c.esfera(0.05, H.preto, emX ? k * (comp / 2 - 0.12) : e * (larg / 2 - 0.08), 0.05, emX ? e * (larg / 2 - 0.08) : k * (comp / 2 - 0.12), FINO); }
        // só uma grade erguida
        if (e > 0 || !cama) { b(0.025, 0.025, comp * 0.55, H.aco, e * (larg / 2 - 0.02), y + 0.3, 0.08); for (const z of [-0.45, -0.15, 0.15, 0.45]) b(0.02, 0.28, 0.02, H.aco, e * (larg / 2 - 0.02), y + 0.15, 0.08 + z * comp * 0.55, LISO); }
      }
      if (!cama) break;
      b(larg, 0.5, 0.05, H.esmalte, 0, y + 0.18, comp / 2 - 0.02, { macio: 0.02 }); b(larg, 0.32, 0.05, H.esmalte, 0, y + 0.06, -comp / 2 + 0.02, { macio: 0.02 });
      b(0.22, 0.28, 0.02, H.papel, 0.1, y + 0.05, -comp / 2 - 0.015); b(0.14, 0.012, 0.01, H.preto, 0.1, y + 0.1, -comp / 2 - 0.028, LISO); b(0.14, 0.012, 0.01, H.preto, 0.1, y + 0.05, -comp / 2 - 0.028, LISO);
      // soro
      c.cilindro(0.012, 0.012, 1.75, H.aco, -larg / 2 + 0.03, 0.92, comp / 2 - 0.08, FINO).caixa(0.24, 0.015, 0.015, H.aco, -larg / 2 + 0.03, 1.79, comp / 2 - 0.08, FINO).caixa(0.1, 0.18, 0.035, 0xbcd8d8, -larg / 2 + 0.13, 1.67, comp / 2 - 0.08, { macio: 0.015, traco: 0.006 })
        .tubo([[0, 0, 0], [0.02, -0.4, -0.05], [0.12, -0.75, -0.15], [0.22, -0.92, -0.3]], 0.006, 0xd8e4e0, -larg / 2 + 0.13, 1.58, comp / 2 - 0.08, LISO);
      break;
    }
    case 'mesinha':
      c.caixa(l, a - 0.12, p, H.esmalte, 0, (a - 0.12) / 2 + 0.08, 0).caixa(l + 0.03, 0.035, p + 0.03, H.azul, 0, a - 0.02, 0); rodinhas(c, l, p);
      c.cilindro(0.032, 0.026, 0.1, 0xb8d8dc, 0.12, a + 0.05, 0.05, FINO).caixa(0.16, 0.012, 0.11, H.papel, -0.08, a + 0.006, -0.03, { giro: [0, 0.3, 0], traco: 0.004 }); frasco(c, -0.13, a, 0.13, 0x8a5a2a, 0.8);
      break;
    case 'armarinho':
      c.caixa(l, a, 0.04, H.chumbo, 0, a / 2, p / 2 - 0.02).caixa(l, 0.05, p, H.esmalte, 0, a - 0.025, 0).caixa(l, 0.1, p, H.chumbo, 0, 0.05, 0).caixa(0.03, a - 0.1, p - 0.06, H.esmalte, 0, a / 2, 0, FINO);
      for (const d of [-1, 1]) c.caixa(0.04, a, p, H.esmalte, d * (l / 2 - 0.02), a / 2, 0);
      c.cilindro(0.012, 0.012, l - 0.1, H.aco, 0, a - 0.22, 0, { giro: DE_LADO, traco: 0 }).caixa(0.3, 0.8, 0.12, 0xa8bcb4, -0.28, a - 0.65, 0, { macio: 0.04, estampa: 'tecido' }).caixa(0.34, 0.12, 0.3, H.papelao, 0.28, 0.17, 0, FINO);
      break;
    case 'curativos':
      for (const y of [0.24, a - 0.03]) c.caixa(l, 0.03, p, H.aco, 0, y, 0);
      for (const x of [-1, 1]) for (const z of [-1, 1]) c.cilindro(0.014, 0.014, a - 0.05, H.aco, x * (l / 2 - 0.03), a / 2 + 0.02, z * (p / 2 - 0.03), FINO);
      rodinhas(c, l, p);
      c.caixa(l - 0.08, 0.2, 0.02, H.esmalte, 0, a - 0.17, p / 2 - 0.04, FINO).tubo([[-l / 2, a - 0.1, 0], [-l / 2 - 0.09, a, 0], [-l / 2 - 0.09, a + 0.02, 0.1], [-l / 2, a - 0.1, 0.14]], 0.011, H.aco, 0, 0, -0.07, FINO);
      c.caixa(0.22, 0.08, 0.16, H.esmalte, -0.18, a + 0.025, 0.05, FINO).caixa(0.1, 0.012, 0.03, H.vermelho, -0.18, a + 0.068, 0.05, LISO).caixa(0.03, 0.012, 0.1, H.vermelho, -0.18, a + 0.068, 0.05, LISO);
      for (let i = 0; i < 3; i++) frasco(c, 0.05 + i * 0.09, a - 0.015, 0.1, CORES_DOS_FRASCOS[i]!);
      for (let i = 0; i < 3; i++) c.cilindro(0.055, 0.055, 0.07, H.lencol, -0.2 + i * 0.16, 0.29, 0, FINO);
      break;
    case 'remedios':
      c.caixa(l, a, 0.03, H.chumbo, 0, a / 2, p / 2 - 0.02).caixa(l, 0.08, p, H.esmalte, 0, a - 0.04, 0).caixa(l, 0.62, p, H.esmalte, 0, 0.31, 0);
      for (const d of [-1, 1]) c.caixa(0.04, a, p, H.esmalte, d * (l / 2 - 0.02), a / 2, 0);
      for (const [k, y] of [0.64, 0.98, 1.32].entries()) { c.caixa(l - 0.08, 0.02, p - 0.05, 0xb8d0d0, 0, y, 0, LISO); for (let i = 0; i < 7; i++) if ((i * 3 + k * 5) % 6) frasco(c, -l / 2 + 0.17 + i * 0.143, y + 0.01, (i % 2) * 0.09 - 0.02, CORES_DOS_FRASCOS[(i + k) % 5]!, 1 + ((i + k) % 3) * 0.3); }
      for (const d of [-1, 1]) c.caixa(l / 2 - 0.08, 0.46, 0.02, 0xd0d8cc, (d * l) / 4, 0.32, f - 0.006, FINO).esfera(0.02, H.aco, d * 0.06, 0.36, f - 0.03, FINO);
      break;
    case 'prateleira':
      for (const x of [-1, 0, 1]) for (const z of [-1, 1]) c.caixa(0.04, a, 0.04, H.chumbo, x * (l / 2 - 0.03), a / 2, z * (p / 2 - 0.03), FINO);
      for (const [k, y] of [0.15, 0.62, 1.09, 1.56].entries()) {
        c.caixa(l, 0.03, p, H.aco, 0, y, 0, FINO);
        for (let i = 0; i < 9; i++) if ((i * 7 + k * 3) % 5) {
          const x = -l / 2 + 0.24 + i * ((l - 0.46) / 8), h = 0.16 + ((i + k) % 3) * 0.06;
          if ((i + k) % 4 === 1) for (const d of [-0.08, 0.08]) frasco(c, x + d, y + 0.015, 0, CORES_DOS_FRASCOS[(i + k) % 5]!, 1.9);
          else c.caixa(0.27, h, p * 0.72, [H.papelao, H.esmalte, H.verde][(i * 2 + k) % 3]!, x, y + 0.015 + h / 2, 0, FINO).caixa(0.12, 0.07, p * 0.72 + 0.01, H.papel, x, y + 0.02 + h / 2, 0, LISO);
        }
      }
      break;
    case 'arquivo': {
      const n = Math.max(1, Math.round(l / 0.6)), w = l / n;
      c.caixa(l, a, p, 0x7f8f86, 0, a / 2, 0);
      for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) {
        const x = -l / 2 + (i + 0.5) * w, y = 0.06 + (j + 0.5) * ((a - 0.1) / 3);
        if (i === 0 && j === 2) continue; // esta é a que se abre
        c.caixa(w - 0.05, (a - 0.1) / 3 - 0.03, 0.025, 0x91a298, x, y, f - 0.008, FINO).caixa(0.14, 0.02, 0.035, H.aco, x, y - 0.03, f - 0.035, FINO).caixa(0.13, 0.06, 0.01, H.papel, x, y + 0.07, f - 0.024, LISO);
      }
      c.caixa(0.3, 0.06, 0.24, H.papel, l / 2 - 0.3, a + 0.03, 0, { giro: [0, 0.2, 0], traco: 0.005 }).caixa(0.28, 0.05, 0.22, 0xc8a868, l / 2 - 0.32, a + 0.085, 0.01, { giro: [0, -0.15, 0], traco: 0.005 });
      break;
    }
    case 'instrumentos':
      pes(c, l, p, a - 0.04); c.caixa(l, 0.03, p, H.aco, 0, a - 0.04, 0).caixa(l, 0.03, p, H.aco, 0, 0.26, 0).caixa(l - 0.1, 0.012, p - 0.08, 0x5f9a94, 0, a - 0.02, 0, { traco: 0, estampa: 'tecido' });
      for (let i = 0; i < 7; i++) { const x = -l / 2 + 0.2 + i * 0.11, comp = 0.18 + (i % 3) * 0.04; c.caixa(0.014, 0.012, comp, 0xd8e0e0, x, a - 0.006, 0, { giro: [0, (i % 2) * 0.12, 0], traco: 0.004 }); if (i % 3 === 0) c.caixa(0.034, 0.01, 0.07, 0xeef4f2, x, a - 0.006, -comp / 2, { traco: 0.004 }); }
      c.cilindro(0.1, 0.07, 0.06, H.aco, l / 2 - 0.2, a + 0.015, 0, FINO).cilindro(0.09, 0.09, 0.006, 0x8a2a26, l / 2 - 0.2, a + 0.04, 0, LISO).cilindro(0.13, 0.1, 0.12, H.esmalte, -0.2, 0.34, 0, FINO);
      break;
    case 'gaveta': case 'gavetaFinal': {
      const final = m.tipo === 'gavetaFinal';
      c.caixa(l, a, p, final ? 0x6a5a56 : H.chumbo, 0, a / 2, 0.02);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) {
        const x = (i ? 1 : -1) * (l / 4), y = 0.1 + (j + 0.5) * ((a - 0.2) / 3), w = l / 2 - 0.08, h = (a - 0.2) / 3 - 0.06;
        if (final ? j === 1 : i === 0 && j === 1) continue;
        c.caixa(w, h, 0.05, H.aco, x, y, f + 0.01, { macio: 0.02 }).caixa(0.05, 0.22, 0.05, H.preto, x + w / 2 - 0.1, y, f - 0.03, FINO).caixa(0.2, 0.1, 0.012, H.papel, x - 0.12, y + 0.12, f - 0.02, { traco: 0.004 });
      }
      break;
    }
    case 'bandejas':
      c.caixa(l, 0.05, p, H.aco, 0, 0.14, 0).caixa(l, 0.05, p, H.aco, 0, a - 0.03, 0).caixa(l, a - 0.2, 0.03, H.esmalte, 0, a / 2 + 0.06, p / 2 - 0.02); rodinhas(c, l, p);
      for (const d of [-1, 1]) c.caixa(0.03, a - 0.16, p, H.esmalte, d * (l / 2 - 0.015), a / 2 + 0.05, 0);
      for (let j = 0; j < 5; j++) { const y = 0.32 + j * 0.21; c.caixa(l - 0.1, 0.025, p - 0.1, 0xb0a084, 0, y, -0.02, FINO); if (j % 2) c.cilindro(0.09, 0.06, 0.05, H.esmalte, -0.2, y + 0.035, -0.08, FINO).cilindro(0.03, 0.025, 0.08, 0xb8d8dc, 0.15, y + 0.05, -0.1, FINO); else c.cilindro(0.1, 0.1, 0.015, H.esmalte, 0.1, y + 0.02, -0.06, FINO).caixa(0.1, 0.05, 0.06, 0xc8a050, 0.1, y + 0.05, -0.06, FINO); }
      break;
    case 'maquina': {
      c.caixa(l, a, p, 0x8a3a36, 0, a / 2, 0, { macio: 0.03 }).caixa(l * 0.62, a * 0.56, 0.02, 0x14201f, -l * 0.12, a * 0.6, f - 0.004, LISO).caixa(l - 0.08, 0.17, 0.02, 0xffe8b0, 0, a - 0.13, f - 0.008, { luminoso: true, traco: 0 });
      for (let j = 0; j < 4; j++) { const y = a * 0.38 + j * 0.25; c.caixa(l * 0.6, 0.015, 0.03, H.aco, -l * 0.12, y, f - 0.012, LISO); for (let i = 0; i < 4; i++) if ((i * 5 + j * 3) % 7) c.caixa(0.08, 0.14, 0.02, [0xd8a83a, 0x4a8a9a, 0xb84a6a, 0x7aa84a][(i + j) % 4]!, -l * 0.12 - 0.19 + i * 0.128, y + 0.08, f - 0.018, { luminoso: true, traco: 0 }); }
      c.caixa(0.16, 0.3, 0.02, H.preto, l * 0.34, a * 0.6, f - 0.008, FINO).caixa(0.1, 0.05, 0.01, 0x8fe0a8, l * 0.34, a * 0.66, f - 0.022, { luminoso: true, traco: 0 }).caixa(l * 0.62, 0.2, 0.02, H.preto, -l * 0.12, 0.3, f - 0.004, LISO);
      break;
    }
    case 'altar':
      c.caixa(l, a - 0.08, p, H.madeira, 0, (a - 0.08) / 2, 0).caixa(l + 0.1, 0.08, p + 0.08, H.escura, 0, a - 0.04, 0).caixa(l * 0.5, 0.02, p + 0.12, H.lencol, 0, a + 0.01, 0, { traco: 0.004, estampa: 'tecido' }).caixa(l * 0.5, 0.45, 0.015, H.lencol, 0, a - 0.22, f - 0.055, { traco: 0.005, estampa: 'tecido' });
      for (const x of [-0.85, 0.85]) c.torno([[0, 0], [0.07, 0], [0.03, 0.04], [0.02, 0.16], [0.045, 0.22], [0, 0.22]], H.ouro, x, a, 0, FINO).cilindro(0.022, 0.022, 0.16, H.papel, x, a + 0.3, 0, FINO).esfera(0.022, 0xffc060, x, a + 0.41, 0, { luminoso: true, escala: [1, 1.7, 1], traco: 0 });
      c.caixa(0.42, 0.05, 0.3, 0x5a1f24, 0, a + 0.045, 0.02, { giro: [0.12, 0, 0], traco: 0.006 }).caixa(0.38, 0.02, 0.26, H.papel, 0, a + 0.08, 0.02, { giro: [0.12, 0, 0], traco: 0.004 });
      break;
    case 'fichas':
      c.caixa(l, a - 0.06, p, 0x8fa89a, 0, (a - 0.06) / 2, 0).caixa(l + 0.08, 0.06, p + 0.1, H.madeira, 0, a - 0.03, 0).caixa(l, 0.1, p + 0.03, H.chumbo, 0, 0.05, 0, FINO).caixa(l + 0.02, 0.05, p + 0.03, H.azul, 0, 0.72, 0, FINO);
      c.caixa(l - 0.3, 0.55, 0.02, 0xc4dcdc, 0, a + 0.29, f + 0.14, { traco: 0.006 }).caixa(l - 0.2, 0.03, 0.05, H.aco, 0, a + 0.57, f + 0.14, FINO);
      for (const x of [-1, 0, 1]) c.caixa(0.03, 0.56, 0.05, H.aco, x * (l / 2 - 0.13), a + 0.28, f + 0.14, FINO);
      c.caixa(0.4, 0.32, 0.3, 0xc9c2ae, -0.9, a + 0.17, 0.15, { macio: 0.04 }).caixa(0.26, 0.08, 0.2, H.preto, 0.7, a + 0.04, 0.12, { macio: 0.03 }).caixa(0.26, 0.05, 0.34, H.papel, 0.1, a + 0.025, 0.12, { giro: [0, 0.2, 0], traco: 0.005 });
      break;
    case 'jogos':
      c.caixa(l, 0.05, p, H.madeira, 0, a - 0.03, 0); pes(c, l, p, a - 0.05, H.escura); c.caixa(l - 0.12, 0.03, p - 0.1, H.madeira, 0, 0.3, 0, FINO);
      c.caixa(0.4, 0.02, 0.4, H.papel, -0.4, a + 0.005, 0, FINO);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) c.caixa(0.09, 0.006, 0.09, H.preto, -0.535 + i * 0.09, a + 0.018, -0.135 + j * 0.09, LISO);
      for (const [x, z, cor] of [[-0.49, -0.09, H.papel], [-0.31, 0.09, H.preto], [-0.4, 0, H.papel], [-0.22, -0.18, H.preto]] as const) c.torno([[0, 0], [0.024, 0], [0.012, 0.03], [0.018, 0.055], [0, 0.07]], cor, x, a + 0.02, z, { traco: 0.004 });
      c.caixa(0.3, 0.07, 0.22, 0xb04a3a, -0.3, 0.35, 0, FINO).caixa(0.3, 0.06, 0.22, 0x3f7fa8, -0.28, 0.415, 0.01, { giro: [0, 0.2, 0], traco: 0.006 }).caixa(0.24, 0.14, 0.24, 0xd8a83a, 0.35, 0.38, 0, FINO);
      break;
    case 'cabideiro':
      c.caixa(l, 0.05, 0.05, H.aco, 0, a - 0.03, p / 2 - 0.06).caixa(l, 0.05, p, H.madeira, 0, 0.42, 0);
      for (const x of [-1, 1]) c.caixa(0.05, a, 0.05, H.aco, x * (l / 2 - 0.03), a / 2, p / 2 - 0.06);
      for (let i = 0; i < 5; i++) { const x = -l / 2 + 0.22 + i * ((l - 0.44) / 4); c.caixa(0.03, 0.06, 0.12, H.aco, x, a - 0.08, p / 2 - 0.13, FINO); if (i !== 2) c.caixa(0.26, 0.85, 0.12, [0x5f9a94, H.lencol][i % 2]!, x, a - 0.55, p / 2 - 0.16, { macio: 0.045, estampa: 'tecido' }); }
      for (const x of [-0.45, 0.1, 0.5]) for (const d of [-0.05, 0.05]) c.caixa(0.08, 0.07, 0.24, H.lencol, x + d, 0.485, 0, { macio: 0.025, traco: 0.006 });
      break;
    case 'longarina': {
      const n = Math.round(l / 0.6);
      c.caixa(l, 0.05, 0.06, H.preto, 0, 0.38, 0.05, FINO);
      for (const x of [-1, 1]) c.caixa(0.05, 0.38, 0.05, H.aco, x * (l / 2 - 0.35), 0.19, 0.05, FINO).caixa(0.06, 0.04, p, H.aco, x * (l / 2 - 0.35), 0.02, 0, FINO);
      for (let i = 0; i < n; i++) { const x = -l / 2 + (i + 0.5) * (l / n), cor = i % 3 === 1 ? 0xb8783a : 0x3f8a86; c.caixa(l / n - 0.07, 0.05, 0.46, cor, x, 0.43, -0.04, { macio: 0.022 }).caixa(l / n - 0.07, 0.42, 0.05, cor, x, 0.68, 0.22, { macio: 0.022, giro: [0.16, 0, 0] }); }
      break;
    }
    case 'divisoria':
      for (const x of [-1, 1]) c.cilindro(0.02, 0.02, a, H.aco, x * (l / 2 - 0.02), a / 2, 0, FINO);
      c.cilindro(0.016, 0.016, l, H.aco, 0, a - 0.02, 0, { giro: DE_LADO, traco: 0.006 });
      for (let i = 0, n = Math.round(l / 0.13); i < n; i++) c.cilindro(0.05, 0.058, a - 0.3, i % 2 ? 0x9cc0b8 : 0xaccec4, -l / 2 + (i + 0.5) * (l / n), a / 2 + 0.1, i % 2 ? 0.02 : -0.02, { escala: [1.5, 1, 0.6], traco: 0.005 });
      break;
    case 'mesaCirurgica': {
      const emX = l > p, comp = emX ? l : p, larg = emX ? p : l;
      const b = (dx: number, h: number, dz: number, cor: number, y: number, z: number, o: Opcoes = {}) => c.caixa(emX ? dz : dx, h, emX ? dx : dz, cor, emX ? z : 0, y, emX ? 0 : z, o);
      b(larg * 0.6, 0.08, comp * 0.5, H.chumbo, 0.05, 0); c.cilindro(0.13, 0.18, a - 0.2, H.aco, 0, a / 2 - 0.06, 0).cilindro(0.2, 0.2, 0.05, H.aco, 0, a - 0.2, 0, FINO);
      b(larg - 0.1, 0.05, comp, H.aco, a - 0.14, 0); b(larg - 0.16, 0.08, comp - 0.62, 0x5f9a94, a - 0.07, -0.26, { macio: 0.035 }); b(larg - 0.2, 0.1, 0.42, 0x5f9a94, a - 0.05, comp / 2 - 0.26, { macio: 0.04 });
      for (const z of [-0.35, 0.05]) b(larg - 0.06, 0.02, 0.07, H.couro, a - 0.025, z * comp, { traco: 0.004 });
      break;
    }
    case 'raioX':
      c.caixa(l, 0.12, p * 0.7, H.esmalte, 0, a - 0.35, 0).caixa(l * 0.5, a - 0.4, p * 0.4, H.chumbo, 0, (a - 0.4) / 2, 0).caixa(l - 0.1, 0.03, p * 0.62, 0x9fc4c8, 0, a - 0.275, 0, FINO);
      c.caixa(0.14, 2.6, 0.14, H.aco, l / 2 - 0.25, 1.3, p / 2 - 0.12).caixa(0.1, 0.1, 0.75, H.aco, l / 2 - 0.25, 2, p / 2 - 0.45).caixa(0.75, 0.1, 0.1, H.aco, l / 2 - 0.6, 2, 0.02, FINO).cilindro(0.17, 0.2, 0.42, H.esmalte, 0.1, 1.86, 0.02).cilindro(0.2, 0.26, 0.16, H.chumbo, 0.1, 1.58, 0.02).cilindro(0.2, 0.2, 0.01, 0xffe8a0, 0.1, 1.495, 0.02, { luminoso: true, traco: 0 });
      break;
    case 'banco':
      c.caixa(l, 0.06, p * 0.75, H.madeira, 0, 0.45, -0.04).caixa(l, 0.42, 0.05, H.madeira, 0, 0.74, p / 2 - 0.06, { giro: [0.1, 0, 0] });
      for (const d of [-1, 1]) c.caixa(0.06, a, p, H.escura, d * (l / 2 - 0.03), a / 2, 0);
      break;
    case 'mesaDoRefeitorio':
      c.caixa(l, 0.05, 0.85, H.esmalte, 0, a - 0.025, 0, { macio: 0.02 }).caixa(l + 0.02, 0.025, 0.87, H.azul, 0, a - 0.03, 0, FINO);
      for (const d of [-1, 1]) { c.caixa(0.06, a - 0.05, 0.06, H.aco, d * (l / 2 - 0.35), (a - 0.05) / 2, 0).caixa(0.06, 0.05, 0.7, H.aco, d * (l / 2 - 0.35), 0.03, 0, FINO); }
      // as bandejas ainda estão postas
      for (const x of [-0.7, 0.05, 0.75]) for (const d of [-1, 1]) {
        cadeira(c, x, d * 0.62, d < 0 ? Math.PI : 0, 0x5f8a86);
        if ((x > 0.5) === d > 0) continue;
        c.caixa(0.36, 0.02, 0.26, 0xb0a084, x, a + 0.01, d * 0.24, FINO).cilindro(0.09, 0.07, 0.03, H.esmalte, x - 0.06, a + 0.035, d * 0.24, FINO).cilindro(0.03, 0.025, 0.08, 0xb8d8dc, x + 0.12, a + 0.06, d * 0.2, FINO).cilindro(0.06, 0.06, 0.006, 0xc89040, x - 0.06, a + 0.052, d * 0.24, LISO);
      }
      break;
    case 'posto':
      c.caixa(l, a - 0.06, p, 0x8fa89a, 0, (a - 0.06) / 2, 0).caixa(l + 0.1, 0.06, p + 0.1, H.madeira, 0, a - 0.03, 0).caixa(l + 0.03, 0.05, p + 0.03, H.azul, 0, 0.7, 0, FINO).caixa(l + 0.03, 0.1, p + 0.03, H.chumbo, 0, 0.05, 0, FINO);
      // o painel das alas: a planta, com uma lâmpada em cada porta
      for (const s of [-1, 1]) {
        const z = s * 0.42, g: [number, number, number] = [s * 0.5, 0, 0];
        c.caixa(1.1, 0.06, 0.5, H.chumbo, 0, a + 0.13, z, { giro: g }).caixa(1, 0.012, 0.42, 0x1c2a26, 0, a + 0.163, z + s * 0.018, { giro: g, traco: 0.004 });
      }
      c.caixa(0.22, 0.09, 0.2, H.preto, -1.15, a + 0.045, 0.2, { macio: 0.03 }).caixa(0.3, 0.05, 0.22, H.papel, 1.1, a + 0.025, -0.2, { giro: [0, 0.3, 0], traco: 0.005 }).cilindro(0.035, 0.03, 0.09, 0xb04a3a, 1.2, a + 0.045, 0.25, FINO);
      break;
    case 'dispensador':
      c.cilindro(0.17, 0.2, 0.05, H.chumbo, 0, 0.025, 0).cilindro(0.035, 0.035, a - 0.3, H.aco, 0, (a - 0.3) / 2, 0).caixa(0.3, 0.34, 0.22, H.vermelho, 0, a - 0.17, 0, { macio: 0.04 }).caixa(0.1, 0.02, 0.03, H.preto, 0, a - 0.26, f + 0.08, LISO)
        .caixa(0.07, 0.12, 0.006, H.papel, 0, a - 0.33, f + 0.075, { traco: 0.004 }).caixa(0.2, 0.09, 0.012, 0xffe8b0, 0, a - 0.1, f + 0.085, { luminoso: true, traco: 0 });
      break;
    case 'leitoril':
      c.caixa(l * 0.8, 0.08, p * 0.8, H.escura, 0, 0.04, 0).torno([[0, 0], [0.12, 0], [0.06, 0.08], [0.05, 0.4], [0.09, 0.62], [0.06, 0.8], [0.12, 0.86], [0, 0.86]], H.madeira, 0, 0.08, 0).caixa(l, 0.05, p, H.madeira, 0, a - 0.12, 0, { giro: [-0.45, 0, 0] }).caixa(l, 0.06, 0.04, H.ouro, 0, a - 0.24, f + 0.02, FINO);
      break;
    case 'cadeiraDeRodas':
      c.caixa(0.46, 0.05, 0.44, H.couro, 0, 0.5, 0, { macio: 0.02 }).caixa(0.46, 0.46, 0.05, H.couro, 0, 0.76, 0.22, { macio: 0.02, giro: [0.12, 0, 0] }).caixa(0.36, 0.03, 0.14, H.aco, 0, 0.12, -0.36, FINO);
      for (const d of [-1, 1]) { c.peca(new T.TorusGeometry(0.27, 0.02, 10, 28), H.preto, d * 0.29, 0.29, 0.1, { giro: [0, Math.PI / 2, 0], traco: 0.007 }).cilindro(0.03, 0.03, 0.05, H.aco, d * 0.29, 0.29, 0.1, { giro: DE_LADO, traco: 0.006 }); for (const g of [0, 1, 2]) c.caixa(0.008, 0.52, 0.008, H.aco, d * 0.29, 0.29, 0.1, { giro: [(g * Math.PI) / 3, 0, 0], traco: 0 }); c.cilindro(0.07, 0.07, 0.03, H.preto, d * 0.22, 0.07, -0.3, { giro: DE_LADO, traco: 0.006 }).caixa(0.04, 0.035, 0.36, H.preto, d * 0.26, 0.7, 0, FINO).caixa(0.03, 0.03, 0.16, H.aco, d * 0.23, 0.98, 0.32, FINO); }
      break;
    case 'televisao':
      c.caixa(l * 0.9, 0.5, p, H.madeira, 0, 0.25, 0).caixa(0.8, 0.6, 0.42, 0x3a2f28, 0, 0.82, 0, { macio: 0.05 }).caixa(0.54, 0.42, 0.02, 0xbfe0d8, -0.07, 0.84, -0.212, { luminoso: true, traco: 0.006 });
      for (const y of [0.95, 0.84]) c.cilindro(0.03, 0.03, 0.03, H.aco, 0.3, y, -0.22, { giro: DE_FRENTE, traco: 0.006 });
      for (const d of [-1, 1]) c.cilindro(0.006, 0.006, 0.42, H.aco, d * 0.12, 1.3, 0.05, { giro: [0, 0, -d * 0.55], traco: 0.004 });
      for (let i = 0; i < 6; i++) c.caixa(0.5, 0.012, 0.004, 0x7fa8a0, -0.07, 0.68 + i * 0.065, -0.225, { luminoso: true, traco: 0 });
      break;
  }
}

type Parte = (x: number, y: number, z: number, monta: (c: Construtor) => void) => T.Group;
/** O que se abre em cada recipiente do hospital, com a frente para -z. */
export function tampaDoHospital(tipo: TipoDeMovel, l: number, p: number, a: number, parte: Parte): ((t: number) => void) | undefined {
  const f = -p / 2, gaveta = (w: number, h: number, x: number, y: number, cor: number, sai: number) => {
    const g = parte(x, y, f, (c) => c.caixa(w, h, 0.03, cor, 0, 0, -0.005).caixa(w - 0.06, h * 0.7, p * 0.7, H.chumbo, 0, 0, p * 0.36, LISO).caixa(Math.min(0.14, w * 0.5), 0.02, 0.035, H.aco, 0, 0, -0.03, FINO));
    return (t: number) => { g.position.z = f - t * sai; };
  };
  const portas = (y: number, h: number, vidro: boolean) => {
    const w = l / 2 - 0.03, gs = [-1, 1].map((d) => parte(d * (l / 2 - 0.015), y, f - 0.015, (c) => {
      if (vidro) { for (const v of [-1, 1]) c.caixa(w, 0.05, 0.025, H.esmalte, (-d * w) / 2, v * (h / 2 - 0.025), 0, FINO); for (const x of [0.02, w - 0.02]) c.caixa(0.04, h, 0.025, H.esmalte, -d * x, 0, 0, FINO); }
      else { c.caixa(w, h, 0.03, H.esmalte, (-d * w) / 2, 0, 0); for (let i = 0; i < 4; i++) c.caixa(w * 0.55, 0.018, 0.01, H.chumbo, (-d * w) / 2, h / 2 - 0.16 - i * 0.05, -0.018, LISO); c.caixa(0.16, 0.08, 0.008, H.papel, (-d * w) / 2, h / 2 - 0.45, -0.018, LISO); }
      c.caixa(0.02, 0.12, 0.03, H.aco, -d * (w - 0.05), 0, -0.025, FINO);
    }));
    return (t: number) => gs.forEach((g, i) => (g.rotation.y = (i ? -1 : 1) * t * 1.9));
  };
  switch (tipo) {
    case 'mesinha': return gaveta(l - 0.08, 0.16, 0, a - 0.2, H.azul, 0.24);
    case 'armarinho': return portas(a / 2 + 0.03, a - 0.18, false);
    case 'curativos': return gaveta(l - 0.12, 0.13, 0, a - 0.14, H.esmalte, 0.24);
    case 'remedios': return portas(1.24, a - 0.72, true);
    case 'arquivo': { const w = l / Math.max(1, Math.round(l / 0.6)); return gaveta(w - 0.05, (a - 0.1) / 3 - 0.03, -l / 2 + w / 2, 0.06 + 2.5 * ((a - 0.1) / 3), 0x91a298, 0.34); }
    case 'gaveta': {
      const w = l / 2 - 0.08, h = (a - 0.2) / 3 - 0.06;
      const g = parte(-l / 4, a / 2, f, (c) => c.caixa(w, h, 0.05, H.aco, 0, 0, 0.01, { macio: 0.02 }).caixa(0.05, 0.22, 0.05, H.preto, w / 2 - 0.1, 0, -0.03, FINO).caixa(w - 0.08, 0.04, p * 0.8, H.esmalte, 0, -h / 2 + 0.08, p * 0.42, FINO).caixa(w - 0.16, 0.2, p * 0.7, H.lencol, 0, -h / 2 + 0.2, p * 0.42, { macio: 0.08, estampa: 'tecido' }));
      return (t) => { g.position.z = f - t * 0.5; };
    }
    case 'maquina': { const g = parte(-l * 0.12, 0.4, f - 0.012, (c) => c.caixa(l * 0.58, 0.18, 0.02, H.chumbo, 0, -0.1, 0, FINO)); return (t) => { g.rotation.x = -t * 1.1; }; }
    case 'fichas': return gaveta(0.5, 0.2, -l / 2 + 0.45, 0.9, 0xa8bcae, 0.3);
    case 'altar': return gaveta(0.44, 0.18, -l / 2 + 0.32, a - 0.24, H.madeira, 0.3);
    case 'jogos': { const g = parte(0.35, 0.45, 0.12, (c) => c.caixa(0.26, 0.03, 0.26, 0xb8862a, 0, 0.01, -0.12, FINO)); return (t) => { g.rotation.x = t * 1.5; }; }
    default: return undefined;
  }
}
/** A Gaveta 000, com o número e a trava. Devolve quanto ela anda. */
export function gavetaFinal(raiz: T.Group, l: number, p: number, a: number): (t: number) => void {
  const g = new T.Group(), w = l - 0.12, h = (a - 0.2) / 3 - 0.04, f = -p / 2;
  g.position.set(0, a / 2, f);
  new Construtor().caixa(w, h, 0.07, 0x7a2b2a, 0, 0, 0, { macio: 0.025 }).caixa(0.06, 0.3, 0.06, H.ouro, w / 2 - 0.14, 0, -0.05, FINO).esfera(0.03, 0xff7a5c, -w / 2 + 0.12, 0.16, -0.045, { luminoso: true }).caixa(w - 0.1, 0.05, p * 0.85, H.aco, 0, -h / 2 + 0.1, p * 0.44, FINO).caixa(w - 0.2, 0.06, p * 0.7, 0x5a1f24, 0, -h / 2 + 0.15, p * 0.42, { macio: 0.025, estampa: 'tecido' }).montar(g, false);
  const n = letreiro('000', 0.5, 0.24, '#efe4c6');
  n.position.set(-0.05, 0.03, -0.045);
  n.rotation.y = Math.PI;
  g.add(n);
  raiz.add(g);
  return (t) => { g.position.z = f - t * 0.55; };
}
export function sacola(c: Construtor, l: number, p: number): void {
  c.caixa(l * 0.62, 0.36, p * 0.8, 0xb8c8c4, -l * 0.15, 0.18, 0, { macio: 0.09 }).caixa(l * 0.44, 0.3, p * 0.7, 0x8fa8b0, l * 0.24, 0.15, 0.03, { macio: 0.08, giro: [0, 0.4, 0] }).caixa(0.14, 0.09, 0.012, H.papel, -l * 0.15, 0.2, -p * 0.41, { traco: 0.004 });
  for (const x of [-0.05, 0.05]) c.tubo([[x, 0.34, -0.03], [x, 0.46, 0], [x, 0.34, 0.03]], 0.008, H.chumbo, -l * 0.15, 0, 0, FINO);
}
/** A caixa que ia na maca do Maqueiro. */
export const carga = (c: Construtor): void => void c.caixa(0.52, 0.3, 0.38, H.esmalte, 0, 0.15, 0, { macio: 0.03, giro: [0, 0.4, 0] }).caixa(0.2, 0.006, 0.06, H.vermelho, 0, 0.303, 0, { giro: [0, 0.4, 0], traco: 0 }).caixa(0.06, 0.006, 0.2, H.vermelho, 0, 0.304, 0, { giro: [0, 0.4, 0], traco: 0 });

/** A folha de uma porta de quarto, no plano xy: lisa, com visor e chapa de empurrar. */
export function folhaDeQuarto(c: Construtor, l: number, fundo: boolean): void {
  c.caixa(l, 2.2, 0.06, fundo ? 0x7a7468 : 0x9ab8a8, 0, 1.11, 0);
  for (const s of [-1, 1]) {
    c.caixa(0.28, 0.5, 0.012, H.chumbo, -l / 2 + 0.3, 1.55, s * 0.032, FINO).caixa(0.22, 0.44, 0.014, 0x1c2c2e, -l / 2 + 0.3, 1.55, s * 0.034, LISO).caixa(l - 0.06, 0.28, 0.012, H.aco, 0, 0.18, s * 0.032, FINO);
    c.caixa(0.09, 0.26, 0.012, H.aco, -l / 2 + 0.1, 1.05, s * 0.032, FINO).tubo([[-l / 2 + 0.1, 0.96, 0], [-l / 2 + 0.1, 0.98, 0.06], [-l / 2 + 0.1, 1.12, 0.06], [-l / 2 + 0.1, 1.14, 0]].map(([x, y, z]) => [x!, y!, z! * s] as const), 0.013, H.aco, 0, 0, s * 0.036, FINO);
  }
}

/** O que a decoração usa do cenário. */
export interface Ajuda {
  aviso(texto: string, l: number, a: number, x: number, y: number, z: number, giro: number, fundo?: string): T.Mesh;
  escada(c: Construtor, x: number, z: number, giro: number, sobe: 1 | -1): void;
  elevador(c: Construtor, x: number, z: number, giro: number, destino: string): void;
  portaDeSaida(c: Construtor, x: number, z: number, giro: number, cor: number, vidro?: boolean): void;
  lampada(x: number, y: number, z: number, area: string, forca: number, fixa?: true): void;
  por(o: T.Object3D): void;
  de(p: { x: number; z: number }): Construtor;
}
const CLARO = '#dfe8dc', AZUL = '#bcd8d4', FERRO = '#b8b4a8';

export class DecoracaoDoHospital {
  private portas: { folhas: [T.Group, T.Group]; livre: T.Group; presa: T.Group }[] = [];
  private luzesDoPainel: [T.Group, T.Group][] = [];
  private tela = Object.assign(document.createElement('canvas'), { width: 512, height: 192 });
  private textura = new T.CanvasTexture(this.tela);
  private escrito = '';
  /** O prontuário no leitoril do Arquivo. */
  readonly unico = new T.Group();

  montar(andar: 4 | 5 | 6, areas: readonly Area[], moveis: readonly Movel[], h: Ajuda): void {
    this.textura.colorSpace = T.SRGBColorSpace;
    const P = PINTURA[andar];
    for (const a of areas) if (a.tipo !== 'quarto') this.tubosDeLuz(a, andar, h);
    for (const p of PAREDES_DO_HOSPITAL) for (const v of p.vaos) {
      const x = p.eixo === 'x' ? v.em : p.fixo, z = p.eixo === 'x' ? p.fixo : v.em;
      if (andarEm({ z }) !== andar || v.base !== undefined || v.largura === PORTA.largura || ESCADAS.some((e) => e.vao && Math.hypot((e.vao.x0 + e.vao.x1) / 2 - x, (e.vao.z0 + e.vao.z1) / 2 - z) < 0.3)) continue;
      h.de({ x, z }).em(x, z, p.eixo === 'x' ? 0 : Math.PI / 2, (d) => { for (const l of [-1, 1]) d.caixa(0.08, v.altura, 0.28, P.friso, l * (v.largura / 2 + 0.02), v.altura / 2, 0); d.caixa(v.largura + 0.12, 0.09, 0.28, P.friso, 0, v.altura + 0.03, 0); });
    }
    for (const s of SAIDAS_DO_HOSPITAL) {
      if (andarEm(s.ponto) !== andar) continue;
      const x = s.ponto.x - Math.sin(s.frente) * 0.7, z = s.ponto.z - Math.cos(s.frente) * 0.7, c = h.de(s.ponto);
      if (s.area === 'recepcao') c.em(x, z, 0, (d) => {
        // as portas automáticas, com a noite do outro lado
        d.caixa(3.5, 2.5, 0.06, H.chumbo, 0, 1.25, -0.11);
        for (const k of [-1.28, -0.43, 0.43, 1.28]) d.caixa(0.76, 2.2, 0.06, 0x1c3444, k, 1.14, -0.14, { luminoso: true, traco: 0.008 }).caixa(0.03, 0.5, 0.05, H.aco, k + Math.sign(k) * (Math.abs(k) < 1 ? -0.31 : 0.31), 1.1, -0.19, FINO);
      });
      h.portaDeSaida(s.area === 'recepcao' ? new Construtor() : c, x, z, s.frente + Math.PI, andar === 6 ? 0x6a5a56 : 0x5f8a80, s.area === 'refeitorio');
    }
    for (const m of moveis) if (m.tipo === 'posto') this.lampadasDoPainel(m, h);
    if (andar === 4) this.entrada(h); else if (andar === 5) this.alas(h); else this.topo(h, areas, moveis);
  }

  /** Tubos no teto, espalhados pela área. */
  private tubosDeLuz(a: Area, andar: Andar, h: Ajuda): void {
    const l = a.x1 - a.x0, p = a.z1 - a.z0, n = Math.max(1, Math.round(l / 4.8)), k = Math.max(1, Math.round(p / 4.8));
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) {
      const x = a.x0 + ((i + 0.5) * l) / n, z = a.z0 + ((j + 0.5) * p) / k, c = h.de({ x, z }), deitado = l > p, torto = andar === 6 && (i + j) % 2 ? 0.06 : 0;
      const em = (dl: number, da: number, dp: number, cor: number, y: number, o: Opcoes) => c.caixa(deitado ? dl : dp, da, deitado ? dp : dl, cor, x, y, z, { ...o, giro: deitado ? [0, 0, torto] : [torto, 0, 0] });
      em(1.35, 0.07, 0.26, andar === 6 ? 0x5a5650 : H.esmalte, ALTURA - 0.05 - torto, FINO);
      em(1.22, 0.035, 0.07, andar === 6 ? 0xffd8b8 : 0xf2fff6, ALTURA - 0.1 - torto, { luminoso: true, traco: 0 });
      h.lampada(x, 2.2, z, a.id, 6.5);
    }
  }
  /** O painel das senhas, com o último número chamado (D-61). */
  private painel(h: Ajuda, x: number, y: number, z: number, giro: number): void {
    const g = new T.Group();
    new Construtor().caixa(1.16, 0.5, 0.08, H.preto, 0, 0, -0.05).montar(g, false);
    const t = new T.Mesh(new T.PlaneGeometry(1.06, 0.4), new T.MeshBasicMaterial({ map: this.textura }));
    g.add(t);
    g.position.set(x, y, z);
    g.rotation.y = giro;
    h.por(g);
  }
  private lampadasDoPainel(m: Movel, h: Ajuda): void {
    const y = m.altura + 0.17;
    PORTAS_DAS_ALAS.forEach((_, i) => {
      const par = [0x7fffa0, 0xff5a48].map((cor) => {
        const c = new Construtor(), g = new T.Group();
        for (const s of [-1, 1]) c.esfera(0.035, cor, s * ([-0.33, 0.33, 0][i]!) + m.x, y + (i === 2 ? 0.05 : 0), m.z + s * (i === 2 ? 0.34 : 0.45), { luminoso: true, traco: 0.006 });
        c.montar(g, false);
        h.por(g);
        return g;
      });
      this.luzesDoPainel.push([par[0]!, par[1]!]);
    });
    const c = h.de(m);
    for (const s of [-1, 1]) c.caixa(0.6, 0.006, 0.02, 0x7fa89c, m.x, y - 0.004, m.z + s * 0.45, { luminoso: true, traco: 0, giro: [s * 0.5, 0, 0] });
  }

  private entrada(h: Ajuda): void {
    const c = h.de({ x: 0, z: -195 }), longe = h.de({ x: 0, z: -219 }), D = Math.PI / 2;
    h.escada(longe, 0, -219.1, 0, 1);
    h.elevador(longe, -15, -220, -D, 'REFEITÓRIO  ▲');
    h.aviso('ALAS 400  ▲', 1.7, 0.26, 0, 2.68, -218.86, 0, AZUL);
    h.aviso('RECEPÇÃO', 1.7, 0.28, -4.4, 2.72, -199.87, 0, AZUL);
    h.aviso('FIQUE PARADO QUANDO\nCHAMAREM UMA SENHA', 1.7, 0.5, -4.4, 2.16, -199.87, 0, CLARO);
    h.aviso('CORREDOR 300', 1.7, 0.24, 0, 2.8, -199.87, 0, AZUL);
    h.aviso('TRIAGEM', 1.2, 0.24, -6.87, 2.6, -194, D, AZUL); h.aviso('FARMÁCIA', 1.2, 0.24, 6.87, 2.6, -194, -D, AZUL);
    h.aviso('RECEPÇÃO', 1.2, 0.24, -7.13, 2.6, -194, -D, AZUL); h.aviso('RECEPÇÃO', 1.2, 0.24, 7.13, 2.6, -194, D, AZUL);
    h.aviso('QUARTOS 305 E 307', 1.5, 0.22, -8.5, 2.55, -199.87, 0, AZUL); h.aviso('QUARTOS 306 E 308', 1.5, 0.22, 8.5, 2.55, -199.87, 0, AZUL);
    h.aviso('RAIO-X', 1.1, 0.24, -9.5, 2.55, -214.27, 0, AZUL); h.aviso('CAPELA', 1.1, 0.24, 9.5, 2.55, -214.27, 0, AZUL); h.aviso('ESCADA  ▲', 1.3, 0.24, 0, 2.8, -214.27, 0, AZUL);
    h.aviso('SILÊNCIO', 1, 0.3, -1.87, 1.9, -204.2, D, CLARO); h.aviso('SILÊNCIO:\nHÁ QUEM DURMA DE PÉ', 1.5, 0.46, 12.6, 1.95, -214.27, 0, CLARO);
    this.painel(h, 2.6, 2.5, -199.82, 0); this.painel(h, 0, 2.45, -211.42, Math.PI); this.painel(h, -16.8, 2.35, -192, D);
    // cruz da emergência, relógio e janelas para a noite
    for (const [x, z, g] of [[5.2, -199.86, 0], [-12, -199.86, 0]] as const) c.em(x, z, g + Math.PI, (d) => d.caixa(0.62, 0.62, 0.04, H.esmalte, 0, 2.2, 0, FINO).caixa(0.42, 0.13, 0.03, H.vermelho, 0, 2.2, -0.03, FINO).caixa(0.13, 0.42, 0.03, H.vermelho, 0, 2.2, -0.032, FINO));
    for (const x of [3.6, 5.6, -7.9, -9.6, -14.8, 9, 12, 15]) c.em(x, -190.1, 0, (d) => {
      d.caixa(1.36, 1.36, 0.06, H.esmalte, 0, 1.85, 0).caixa(1.2, 1.2, 0.05, 0x14283a, 0, 1.85, -0.02, { luminoso: true, traco: 0 }).caixa(0.04, 1.2, 0.07, H.esmalte, 0, 1.85, -0.02, FINO).caixa(1.2, 0.04, 0.07, H.esmalte, 0, 1.95, -0.02, FINO).caixa(1.44, 0.05, 0.14, H.esmalte, 0, 1.16, -0.06, FINO);
    });
    // linhas no piso: azul leva à escada; amarela, à farmácia; vermelha, à triagem
    for (const [cor, pts] of [[0x3f7fa8, [[-0.3, -192], [-0.3, -218.4]]], [0xd8a83a, [[0, -192], [0, -194.2], [8.2, -194.2], [8.2, -212.8]]], [H.vermelho, [[0.3, -192], [0.3, -193.9], [-8.2, -193.9], [-8.2, -212.8]]]] as [number, [number, number][]][]) for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1]!, pts[i]!], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
      h.de({ x, z }).caixa(Math.abs(a[0] - b[0]) + 0.12, 0.008, Math.abs(a[1] - b[1]) + 0.12, cor, x, cor === 0xd8a83a ? 0.006 : 0.005, z, { traco: 0 });
    }
    // chapas no negatoscópio, e o vitral da Capela: alguém de chapéu, de costas
    longe.em(-9.4, -223.86, Math.PI, (d) => { d.caixa(2, 0.7, 0.06, H.chumbo, 0, 1.85, 0); for (const k of [-0.65, 0, 0.65]) { d.caixa(0.56, 0.6, 0.02, 0xc8f0f4, k, 1.85, -0.035, { luminoso: true, traco: 0 }).caixa(0.04, 0.42, 0.01, 0x3a5a68, k, 1.85, -0.05, { luminoso: true, traco: 0 }); for (let i = 0; i < 4; i++) d.caixa(0.34 - Math.abs(i - 1.5) * 0.05, 0.022, 0.01, 0x3a5a68, k, 1.99 - i * 0.09, -0.05, { luminoso: true, traco: 0 }); } });
    longe.em(9.5, -223.87, Math.PI, (d) => {
      d.caixa(1.9, 1.75, 0.05, H.escura, 0, 1.98, 0);
      const cores = [0x3f6f9a, 0x8a3a5a, 0xc8953a, 0x4a8a6a, 0x5a4a8a, 0x3f8f9a];
      for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) d.caixa(0.26, 0.28, 0.02, cores[(i * 2 + j * 3) % 6]!, -0.725 + i * 0.29, 1.34 + j * 0.32, -0.035, { luminoso: true, traco: 0.006 });
      d.cilindro(0.3, 0.42, 0.75, 0x141018, 0, 1.56, -0.06, { escala: [1, 1, 0.05], traco: 0 }).cilindro(0.13, 0.13, 0.26, 0x141018, 0, 2.04, -0.06, { escala: [1, 1, 0.05], traco: 0 }).caixa(0.5, 0.035, 0.015, 0x141018, 0, 2.17, -0.06, { traco: 0 }).caixa(0.27, 0.2, 0.015, 0x141018, 0, 2.28, -0.06, { traco: 0 });
    });
    longe.caixa(1.3, 0.012, 7.6, 0x6a2a30, 9.5, 0.006, -218.6, { traco: 0, estampa: 'tecido', mundo: true });
    h.lampada(9.5, 2.1, -222.4, 'capela', 5, true);
  }

  private alas(h: Ajuda): void {
    const c = h.de({ x: 0, z: -304 }), longe = h.de({ x: 0, z: -324 }), D = Math.PI / 2;
    h.escada(c, 0, -295.9, Math.PI, -1); h.escada(longe, 0, -325.9, 0, 1);
    h.elevador(longe, -18, -320, -D, 'RAIO-X  ▼'); h.elevador(longe, 18, -320, D, 'CORREDOR 500  ▲');
    h.aviso('CORREDOR 300  ▼', 1.8, 0.26, 0, 2.68, -296.14, Math.PI, AZUL); h.aviso('CORREDOR 500  ▲', 1.8, 0.26, 0, 2.68, -325.66, 0, AZUL);
    h.aviso('POSTO DE ENFERMAGEM', 2.1, 0.26, 0, 2.8, -299.87, 0, AZUL);
    h.aviso('REFEITÓRIO', 1.4, 0.24, -11.5, 2.55, -314.47, 0, AZUL); h.aviso('SALA DE RECREAÇÃO', 1.7, 0.24, 11.5, 2.55, -314.47, 0, AZUL);
    h.aviso('NÃO ACORDE\nOS INTERNOS', 1.3, 0.5, -3.1, 1.9, -308.87, 0, CLARO); h.aviso('NÃO ACORDE\nOS INTERNOS', 1.3, 0.5, 3.1, 1.9, -308.87, 0, CLARO);
    this.painel(h, 0, 2.6, -300.18, Math.PI); this.painel(h, -12.5, 2.35, -325.62, 0); this.painel(h, 16, 2.35, -314.78, Math.PI);
    PORTAS_DAS_ALAS.forEach((p, i) => {
      const g = new T.Group(), giro = [-D, D, Math.PI][i]!, w = p.largura / 2;
      g.position.set(p.x, 0, p.z);
      g.rotation.y = giro;
      // +z é o lado de dentro, com a barra de pânico
      const folhas = ([-1, 1] as const).map((d) => {
        const f = new T.Group();
        const k = new Construtor().caixa(w - 0.01, 2.32, 0.07, 0x6f8a80, (d * w) / 2, 1.16, 0).caixa(w - 0.16, 0.3, 0.085, H.aco, (d * w) / 2, 0.22, 0, FINO).caixa(0.34, 0.6, 0.085, H.chumbo, (d * w) / 2, 1.62, 0, FINO).caixa(0.27, 0.53, 0.09, 0x9fc0b8, (d * w) / 2, 1.62, 0, { luminoso: true, traco: 0 }).caixa(w - 0.2, 0.07, 0.05, H.vermelho, (d * w) / 2, 1.02, 0.08).caixa(0.05, 0.4, 0.05, H.aco, d * 0.1, 1.05, -0.06, FINO);
        for (let y = 0; y < 5; y++) k.caixa(0.27, 0.012, 0.095, H.chumbo, (d * w) / 2, 1.42 + y * 0.1, 0, LISO);
        k.montar(f, false);
        g.add(f);
        return f;
      }) as [T.Group, T.Group];
      for (const s of [-1, 1]) { const t = letreiro(p.nome.toUpperCase(), 1.1, 0.28, CLARO); t.position.set(0, 2.66, s * 0.13); t.rotation.y = s > 0 ? 0 : Math.PI; g.add(t); }
      const luz = (cor: number) => { const q = new T.Group(), k = new Construtor(); for (const s of [-1, 1]) k.caixa(0.2, 0.09, 0.05, cor, 0.72, 2.66, s * 0.13, { luminoso: true }); k.montar(q, false); g.add(q); return q; };
      this.portas.push({ folhas, livre: luz(0x7fffa0), presa: luz(0xff5a48) });
      h.por(g);
    });
    // janelas com grade no fim das alas, e desenhos dos pacientes na Sala de recreação
    for (const x of [-11.5]) c.em(x, -297.9, 0, (d) => { d.caixa(1.3, 1.1, 0.06, H.esmalte, 0, 1.9, 0).caixa(1.14, 0.94, 0.05, 0x14283a, 0, 1.9, -0.02, { luminoso: true, traco: 0 }); for (let i = 0; i < 7; i++) d.cilindro(0.014, 0.014, 1, H.chumbo, -0.51 + i * 0.17, 1.9, -0.07, FINO); });
    longe.em(9.4, -314.73, 0, (d) => { for (let i = 0; i < 5; i++) { const x = -1.3 + i * 0.56, y = 1.65 + (i % 2) * 0.24; d.caixa(0.4, 0.3, 0.01, H.papel, x, y, 0, { giro: [0, 0, (i % 3) * 0.08 - 0.08], traco: 0.005 }).caixa(0.06, 0.14, 0.006, H.preto, x, y - 0.03, -0.01, LISO).caixa(0.16, 0.012, 0.006, H.preto, x, y + 0.05, -0.01, LISO).caixa(0.08, 0.05, 0.006, H.preto, x, y + 0.08, -0.01, LISO); } });
  }

  private topo(h: Ajuda, areas: readonly Area[], moveis: readonly Movel[]): void {
    const c = h.de({ x: 0, z: -405 }), longe = h.de({ x: 0, z: -420 }), D = Math.PI / 2;
    h.escada(c, 0, -395.9, Math.PI, -1);
    h.elevador(c, -14, -400, 0, 'SALA DE RECREAÇÃO  ▼');
    h.aviso('ALA C  ▼', 1.3, 0.26, 0, 2.68, -396.14, Math.PI, FERRO); h.aviso('CORREDOR 500', 1.7, 0.24, 0, 2.8, -399.87, 0, FERRO);
    h.aviso('NECROTÉRIO', 1.5, 0.24, -11, 2.55, -414.27, 0, FERRO); h.aviso('CENTRO CIRÚRGICO', 1.8, 0.24, 0, 2.62, -414.27, 0, FERRO); h.aviso('ARQUIVO', 1.2, 0.24, 11, 2.55, -414.27, 0, FERRO); h.aviso('VESTIÁRIO', 1.2, 0.24, 11.5, 2.55, -411.33, Math.PI, FERRO);
    h.aviso('APAGUE A LUZ\nAO SAIR', 1.2, 0.46, -1.87, 1.9, -404.1, D, CLARO); h.aviso('PEGUE UMA SENHA', 1.4, 0.24, -8.6, 1.85, -414.55, Math.PI, CLARO);
    h.aviso('SÓ NA SUA VEZ', 1.3, 0.24, -11, 2.42, -424.87, 0, CLARO);
    this.painel(h, -14.2, 2.35, -414.62, Math.PI); this.painel(h, 4, 2.4, -414.27, 0); this.painel(h, -6.2, 2.35, -417.6, -D);
    // o porão está em cima: canos por toda parte
    const cano = (x: number, y: number, z: number, comp: number, emX: boolean, r: number, cor: number) => { const d = h.de({ x, z }); d.cilindro(r, r, comp, cor, x, y, z, { giro: emX ? DE_LADO : DE_FRENTE, traco: 0.008 }); for (let k = -comp / 2 + 0.6; k < comp / 2; k += 2.2) d.cilindro(r * 1.35, r * 1.35, 0.07, 0x3f3a36, x + (emX ? k : 0), y, z + (emX ? 0 : k), { giro: emX ? DE_LADO : DE_FRENTE, traco: 0.006 }); };
    cano(-1.6, 2.72, -405.6, 11, false, 0.1, 0x7a4a38); cano(-1.32, 2.82, -405.6, 11, false, 0.06, 0x6f7f78); cano(1.62, 2.78, -405.6, 11, false, 0.08, 0x5f6a6c);
    cano(0, 2.76, -411.55, 31.6, true, 0.1, 0x7a4a38); cano(0, 2.84, -411.85, 31.6, true, 0.05, 0x6f7f78); cano(-15.7, 2.74, -405.8, 10.6, false, 0.09, 0x5f6a6c);
    cano(-11, 2.72, -424.6, 9.6, true, 0.1, 0x6f7f78); cano(11, 2.72, -424.6, 9.6, true, 0.1, 0x7a4a38); cano(15.62, 2.74, -419.6, 10, false, 0.07, 0x5f6a6c);
    for (const [x, z] of [[1.72, -399.8], [-15.75, -411.5], [15.75, -411.5], [-15.7, -424.7], [15.7, -424.7]] as const) h.de({ x, z }).cilindro(0.09, 0.09, ALTURA, 0x7a4a38, x, ALTURA / 2, z, { traco: 0.008 }).cilindro(0.13, 0.13, 0.05, 0xb04a3a, x, 1.3, z, FINO);
    // manchas de umidade
    for (const [x, z, s] of [[0.6, -403.2, 0.8], [-6.8, -412.9, 1.1], [8, -412.4, 0.7], [-13.6, -407.4, 0.9], [3, -417.6, 0.8], [-9, -421.9, 1]] as const) h.de({ x, z }).cilindro(s, s, 0.006, 0x4f4d48, x, 0.004, z, { escala: [1, 1, 0.62], traco: 0 });
    // o foco cirúrgico
    longe.cilindro(0.05, 0.05, 0.6, H.aco, 0, 2.75, -419.8, FINO).torno([[0.02, 0.24], [0.2, 0.22], [0.52, 0.06], [0.55, 0]], H.esmalte, 0, 2.2, -419.8);
    for (let i = 0; i < 6; i++) { const g = (i * Math.PI) / 3; longe.cilindro(0.1, 0.1, 0.03, 0xfff4d8, Math.cos(g) * 0.32, 2.22, -419.8 + Math.sin(g) * 0.32, { luminoso: true, traco: 0 }); }
    h.lampada(0, 1.95, -419.8, 'cirurgia', 9, true);
    longe.em(9.8, -414.55, 0, (d) => { for (let i = 0; i < 3; i++) d.caixa(0.5, 0.36, 0.02, H.papel, -2.4 + i * 0.62, 1.7, 0, { traco: 0.005 }); });
    const m = moveis.find((o) => o.tipo === 'leitoril');
    if (m && areas.length) {
      const p = new Construtor();
      prontuario(p, 0, 0, 0, 1.25);
      const g = new T.Group();
      p.montar(g, false);
      // deitado no tampo inclinado, de frente para quem chega
      g.position.set(0, m.altura - 0.06, 0);
      g.rotation.set(-Math.PI / 2 + 0.45, 0, 0);
      this.unico.add(g);
      this.unico.position.set(m.x, 0, m.z);
      this.unico.rotation.y = m.frente! + Math.PI;
      h.por(this.unico);
      h.lampada(m.x, 2, m.z + 0.7, 'arquivo-morto', 6, true);
      longe.cilindro(0.02, 0.02, 0.5, 0x111111, m.x, 2.75, m.z + 0.3, FINO).cilindro(0.06, 0.2, 0.16, H.verde, m.x, 2.42, m.z + 0.3).cilindro(0.15, 0.15, 0.02, 0xffe8b0, m.x, 2.35, m.z + 0.3, { luminoso: true, traco: 0 });
    }
  }

  atualizar(a: Alas, c: Chamada, dt: number): void {
    this.portas.forEach(({ folhas, livre, presa }, i) => {
      const t = a.abertura[i]!, w = PORTAS_DAS_ALAS[i]!.largura / 2;
      folhas.forEach((f, k) => { f.position.x = (k ? 1 : -1) * t * (w - 0.08); });
      livre.visible = !alaFechada(a, i);
      presa.visible = !livre.visible;
    });
    this.luzesDoPainel.forEach(([livre, presa], i) => { const pisca = a.trocando?.para === i && (opcoes.menosLuzes || Math.floor(a.trocando.falta * 5) % 2 === 0); livre.visible = a.aberta === i || pisca; presa.visible = !livre.visible; });
    const chama = c.fase === 'parado' || c.fase === 'vez', aceso = !(c.fase === 'aviso' && !opcoes.menosLuzes && Math.floor(c.tempo * 4) % 2);
    const texto = `${aceso ? escreverSenha(c.numero) : ''}|${c.fase === 'vez' ? 'SUA VEZ' : chama ? 'PARADO' : 'SENHA'}`;
    if (texto === this.escrito || dt < 0) return;
    this.escrito = texto;
    const g = this.tela.getContext('2d')!, [n, em] = texto.split('|').map(t) as [string, string];
    g.fillStyle = '#180a08'; g.fillRect(0, 0, 512, 192);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = chama ? '#ff6a4a' : '#d8543a'; g.font = 'bold 134px monospace'; g.fillText(n, 256, 82);
    g.fillStyle = '#ffb09a'; g.font = 'bold 36px monospace'; g.fillText(em, 256, 164);
    this.textura.needsUpdate = true;
  }
}

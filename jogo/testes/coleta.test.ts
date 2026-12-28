import { describe, expect, it } from 'vitest';
import { caminho } from '../src/regras/caminho';
import { COLETA, GENERICOS, PINGENTE, SELO, coletar, novasColetas } from '../src/regras/coleta';
import { distanciaDaCaixa } from '../src/regras/geometria';
import { itemPorId } from '../src/regras/gravacao';
import { GRADE } from '../src/regras/itens';
import { ESCADAS, ESCONDERIJOS, FORA_DO_COMECO, INICIO, MOVEIS, SOLIDOS, andarEm } from '../src/regras/mapa';
import { novaMochila } from '../src/regras/mochila';
import { recipientePerto, sorteio } from '../src/regras/recipientes';
import { vendavel } from '../src/regras/venda';

const cs = novasColetas(sorteio(1));
const centro = ({ caixa: c }: (typeof cs)[number]) => ({ x: (c.x0 + c.x1) / 2, z: (c.z0 + c.z1) / 2 });

describe('móveis de coleta (D-216)', () => {
  it('são 8 na entrada e 8 no meio do hotel, e nenhum esconde ninguém', () => {
    expect([1, 2, 3].map((a) => cs.filter((c) => andarEm(centro(c)) === a).length)).toEqual([8, 8, 0]);
    expect(novasColetas(sorteio(1), 'hospital')).toHaveLength(0);
    for (const c of cs) expect(ESCONDERIJOS.some((e) => e.caixa.x0 === c.caixa.x0 && e.caixa.z0 === c.caixa.z0)).toBe(false);
  });
  it('dá para chegar à frente de cada um, e é ele que se alcança', () => {
    for (const c of cs) {
      const o = centro(c), m = MOVEIS.find((q) => q.tipo === c.tipo && Math.hypot(q.x - o.x, q.z - o.z) < 0.01)!;
      const f = m.frente!, sai = Math.min(m.largura, m.profundidade) / 2 + 0.5;
      const p = { x: o.x - Math.sin(f) * sai, z: o.z - Math.cos(f) * sai }, qual = `${c.tipo} em ${o.x}, ${o.z}`;
      expect(SOLIDOS[andarEm(p)].some((s) => s.y0 < 1.5 && distanciaDaCaixa(p, s) < 0.28), qual).toBe(false);
      const fim = caminho(andarEm(p) === 1 ? INICIO : ESCADAS.find((e) => andarEm(e.chega) === 2)!.chega, p).at(-1)!;
      expect(Math.hypot(fim.x - p.x, fim.z - p.z), qual).toBeLessThan(0.3);
      expect(recipientePerto(cs, p, f + Math.PI), qual).toBe(c);
    }
  });
  it('dão de 8 a 20 unidades, e em 1 de cada 4 vezes o outro item do andar', () => {
    const todas = Array.from({ length: 400 }, (_, s) => novasColetas(sorteio(s))).flat();
    expect(Math.min(...todas.map((c) => c.n))).toBe(COLETA.min);
    expect(Math.max(...todas.map((c) => c.n))).toBe(COLETA.max);
    const escaninhos = todas.filter((c) => c.tipo === 'escaninho');
    expect(escaninhos.filter((c) => c.item === SELO).length / escaninhos.length).toBeCloseTo(0.75, 1);
    // o que se esperava na entrevista 32: cerca de 340 na entrada e 780 no meio
    const media = (a: number) => todas.filter((c) => andarEm(centro(c)) === a).reduce((n, c) => n + c.n * c.item.valor, 0) / 400;
    expect(media(1)).toBeGreaterThan(300); expect(media(1)).toBeLessThan(380);
    expect(media(2)).toBeGreaterThan(720); expect(media(2)).toBeLessThan(840);
  });
  it('empilham até 99, e o que não couber fica no móvel', () => {
    const m = novaMochila([1, 1]), c = { ...cs[0]!, item: PINGENTE, n: 20 };
    m.pilhas.push({ item: PINGENTE, n: 90, x: 0, y: 0 });
    expect(coletar(c, m)).toBe(9);
    expect([m.pilhas[0]!.n, c.n]).toEqual([99, 11]);
    expect(coletar(c, m)).toBe(0);
    const vazia = novaMochila(GRADE.Kit);
    expect(coletar(c, vazia)).toBe(11);
    expect(c.n).toBe(0);
  });
  it('se vendem e se gravam como os outros itens', () => {
    for (const g of GENERICOS) { expect(vendavel(g)).toBe(true); expect(itemPorId(g.id)).toBe(g); expect(g.valor * 99).toBeLessThanOrEqual(792); }
  });
  it('na primeira expedição, há pelo menos três ao alcance', () => {
    expect(cs.filter((c) => andarEm(centro(c)) === 1 && !FORA_DO_COMECO.has(c.area) && centro(c).z > -12.4).length).toBeGreaterThanOrEqual(3);
  });
});

// @ts-expect-error: os tipos do Node não estão instalados
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { morrer, novaCasa, voltar } from '../src/regras/casa';
import { deTexto, paraTexto } from '../src/regras/gravacao';
import { atualizarInimigo, novaCamareira, type Mundo } from '../src/regras/inimigo';
import { MOVEIS, andarEm, areaEm } from '../src/regras/mapa';
import { guardar } from '../src/regras/mochila';
import { novosQuartos } from '../src/regras/quartos';
import { novosRecipientes, sorteio } from '../src/regras/recipientes';
import { CHANCE_DE_ROUPA, ITEM_ROUPA, ROSTOS, ROUPAS, TODAS_AS_ROUPAS, esconderRoupas, novoTraje, vestir } from '../src/regras/roupas';
import { cobrar, vendavel } from '../src/regras/venda';

describe('aparência do catador (D-211)', () => {
  it('são 4 rostos, 1 roupa inicial, 4 à venda e 2 que só se acham, e tudo foi esculpido', () => {
    expect(ROSTOS).toHaveLength(4);
    const precos = TODAS_AS_ROUPAS.map((r) => ROUPAS[r].preco);
    expect([precos.filter((p) => p === 0).length, precos.filter((p) => p).length, precos.filter((p) => p === undefined).length]).toEqual([1, 4, 2]);
    const b = readFileSync(new URL('../src/dados/figuras.bin', import.meta.url));
    const moldes = new Map((JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0)).toString()) as { nome: string; ossos: { nome: string }[] }[]).map((m) => [m.nome, m.ossos.map((o) => o.nome).join()]));
    const doCatador = [...ROSTOS.map((r) => `rosto${r.rosto}`), ...TODAS_AS_ROUPAS.map((r) => `roupa${r[0]!.toUpperCase()}${r.slice(1)}`), ...['Kit', 'C', 'B', 'A'].map((n) => `mochila${n}`)];
    for (const n of doCatador) expect(moldes.get(n), n).toBe(moldes.get('rosto1'));
    for (const n of [...ROSTOS.map((r) => `velho${r.rosto}`), 'sombra']) expect(moldes.get(n), n).toBe(moldes.get('casaco'));
  });
  it('compra uma vez só, veste o que tem, e não vende o que só se acha', () => {
    const c = novaCasa();
    c.dinheiro = 6000;
    expect(vestir(c, 'macacao')).toBe('comprada');
    expect(vestir(c, 'jaqueta')).toBe('vestida');
    expect(vestir(c, 'macacao')).toBe('vestida');
    expect([c.dinheiro, c.traje!.roupa]).toEqual([1000, 'macacao']);
    expect(vestir(c, 'sobretudo')).toBe('sem dinheiro');
    expect(vestir(c, 'farda')).toBe('só no hotel');
    expect([c.dinheiro, c.traje!.roupa, c.traje!.tem]).toEqual([1000, 'macacao', ['jaqueta', 'macacao']]);
  });
  it('a achada aparece na proporção certa, no móvel certo, abaixo da entrada, e só para quem não a tem', () => {
    const n = 1500, conta = { farda: 0, roupao: 0 };
    for (let s = 0; s < n; s++) {
      const rs = novosRecipientes('hotel');
      esconderRoupas(rs, sorteio(s), []);
      for (const r of rs) for (const p of r.grade.pilhas) {
        const qual = p.item === ITEM_ROUPA.farda ? 'farda' : 'roupao';
        conta[qual]++;
        expect(r.tipo).toBe(qual === 'farda' ? 'arara' : 'guardaRoupa');
        expect(andarEm({ z: r.caixa.z0 })).toBeGreaterThan(1);
      }
      const outros = novosRecipientes('hotel');
      esconderRoupas(outros, sorteio(s), ['farda', 'roupao']);
      expect(outros.every((r) => !r.grade.pilhas.length)).toBe(true);
    }
    for (const v of Object.values(conta)) expect(Math.abs(v / n - CHANCE_DE_ROUPA)).toBeLessThan(0.04);
  });
  it('quem sai com ela a guarda no armário; quem morre a perde, mas não perde as que já tinha', () => {
    const c = novaCasa();
    c.jogador.mochila.pilhas = [];
    guardar(c.jogador.mochila, { item: ITEM_ROUPA.farda, n: 1 });
    expect(vendavel(ITEM_ROUPA.farda)).toBe(false);
    expect(cobrar(c.jogador.mochila, sorteio(1))).toEqual([]);
    voltar(c, c.jogador);
    expect([c.traje!.tem, c.jogador.mochila.pilhas.length]).toEqual([['jaqueta', 'farda'], 0]);
    guardar(c.jogador.mochila, { item: ITEM_ROUPA.roupao, n: 1 });
    morrer(c);
    expect(c.traje!.tem).toEqual(['jaqueta', 'farda']);
  });
  it('a gravação guarda o traje e a roupa na mochila, e a antiga, sem traje, abre', () => {
    const c = novaCasa();
    c.traje = { ...novoTraje(), rosto: 3 };
    guardar(c.jogador.mochila, { item: ITEM_ROUPA.roupao, n: 1 });
    const g = deTexto(paraTexto({ versao: 1, casa: c }));
    expect(g.casa.traje).toEqual(c.traje);
    expect(g.casa.jogador.mochila.pilhas.some((p) => p.item === ITEM_ROUPA.roupao)).toBe(true);
    expect(deTexto(paraTexto({ versao: 1, casa: novaCasa() })).casa.traje).toBeUndefined();
  });
});

describe('a Camareira faz a cama (D-211)', () => {
  it('no quarto revirado, vira-se para a cama até arrumar; no arrumado, não', () => {
    for (const revirado of [true, false]) {
      const quartos = novosQuartos('hotel'), q = quartos.find((o) => andarEm(o.quarto.porta) === 2)!, cama = MOVEIS.find((m) => m.tipo === 'cama' && m.quarto === q.quarto.numero)!;
      const i = novaCamareira();
      Object.assign(i, { x: q.quarto.porta.x + q.quarto.lado * 2, z: q.quarto.porta.z, espera: 4, giro: 0 });
      expect(areaEm(i)?.id).toBe(q.quarto.id);
      q.revirado = revirado;
      const m: Mundo = { jogador: { x: 0, z: 0, agachado: false, vivo: true, escondido: false }, quartos, ruidos: [], nivel: 'calmo', sabe: false, sorte: sorteio(1), inteiro: true };
      for (let k = 0; k < 90; k++) atualizarInimigo(i, m, 1 / 30);
      expect(!!i.fazCama).toBe(revirado);
      if (!revirado) continue;
      const alvo = Math.atan2(-(cama.x - i.x), -(cama.z - i.z));
      expect(Math.cos(i.giro - alvo)).toBeGreaterThan(0.99);
      for (let k = 0; k < 45; k++) atualizarInimigo(i, m, 1 / 30);
      expect([!!q.revirado, !!i.fazCama]).toEqual([false, false]);
    }
  });
});

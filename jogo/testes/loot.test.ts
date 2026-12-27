import { describe, expect, it } from 'vitest';
import { CATALOGO, GRADE, NIVEIS, peca, type Item, type Nivel } from '../src/regras/itens';
import { cabe, colocar, equipar, guardar, moverPilha, novaMochila, novoJogador, trocarGrade, valorTotal } from '../src/regras/mochila';
import { CHANCES, TEMAS, devolver, espalharLoot, itensDoTema, largar, novosRecipientes, recipientePerto, retirar, sorteio, vasculhar, vistos } from '../src/regras/recipientes';
import { explorar } from '../src/regras/exploracao';
import { MOVEIS, QUARTOS } from '../src/regras/mapa';
import { distanciaDaCaixa } from '../src/regras/geometria';
// @ts-expect-error a ferramenta é JavaScript puro
import { lerCatalogo } from '../ferramentas/catalogo.mjs';

const item = (id: string): Item => CATALOGO.find((i) => i.id === id)!;
const lata = item('Refrigerante em lata/Cola Andorinha');
const colcha = item('Colcha/Xadrez');

describe('catálogo', () => {
  it('é igual ao documento, com 199 itens', () => {
    expect(CATALOGO).toHaveLength(199);
    expect(CATALOGO).toEqual(lerCatalogo());
    expect(new Set(CATALOGO.map((i) => i.id)).size).toBe(199);
  });
  it('todo tema de recipiente existe', () => {
    const nomes = new Set(CATALOGO.flatMap((i) => [i.tema, i.tipo]));
    for (const t of Object.values(TEMAS).flat()) expect(nomes, t).toContain(t);
  });
});

describe('mochila', () => {
  it('empilha até 3 e abre outro espaço no quarto', () => {
    const m = novaMochila([6, 5]);
    expect(guardar(m, { item: lata, n: 4 })).toBe(0);
    expect(m.pilhas.map((p) => p.n)).toEqual([3, 1]);
    expect(valorTotal(m)).toBe(40);
  });
  it('não deixa itens saírem da grade nem se sobreporem', () => {
    const m = novaMochila([6, 5]);
    expect(cabe(m, colcha, 4, 0)).toBe(false);
    expect(colocar(m, { item: colcha, n: 1 }, 1, 1)).toBe(0);
    expect(cabe(m, lata, 3, 2)).toBe(false);
    expect(cabe(m, lata, 4, 2)).toBe(true);
  });
  it('devolve o que não coube', () => {
    const m = novaMochila([3, 2]);
    expect(guardar(m, { item: colcha, n: 3 })).toBe(0);
    expect(guardar(m, { item: colcha, n: 1 })).toBe(1);
  });
  it('mudar de lugar respeita o espaço e junta iguais', () => {
    const m = novaMochila([6, 5]);
    colocar(m, { item: lata, n: 1 }, 0, 0);
    colocar(m, { item: lata, n: 2 }, 2, 0);
    colocar(m, { item: colcha, n: 1 }, 0, 2);
    moverPilha(m, m.pilhas[2]!, 1, 2);
    expect(m.pilhas[2]).toMatchObject({ x: 1, y: 2 });
    moverPilha(m, m.pilhas[0]!, 1, 2);
    expect(m.pilhas[0]).toMatchObject({ x: 0, y: 0 });
    moverPilha(m, m.pilhas[0]!, 2, 0);
    expect(m.pilhas.map((p) => p.n)).toEqual([3, 1]);
  });
});

describe('equipamento', () => {
  it('a peça antiga vai para a mochila', () => {
    const j = novoJogador();
    guardar(j.mochila, { item: peca('corpo', 'A'), n: 1 });
    expect(equipar(j, j.mochila.pilhas[0]!)).toEqual({ ok: true });
    expect(j.equipado.corpo!.nivel).toBe('A');
    expect(j.mochila.pilhas.map((p) => p.item.id)).toEqual(['peca/corpo/Kit']);
  });
  it('sem espaço, a antiga vai para o chão', () => {
    const j = novoJogador();
    colocar(j.mochila, { item: peca('fogo', 'C'), n: 1 }, 0, 0);
    j.equipado.fogo = peca('fogo', 'B');
    j.equipado.protecao = peca('protecao', 'C');
    colocar(j.mochila, { item: peca('protecao', 'B'), n: 1 }, 2, 0);
    while (guardar(j.mochila, { item: lata, n: 3 }) === 0);
    // libera 2×2 com a troca: a jaqueta cabe no lugar do colete
    expect(equipar(j, j.mochila.pilhas.find((p) => p.item.peca?.classe === 'protecao')!).noChao).toBeUndefined();
    // a ferramenta (1×2) não cabe onde não há espaço
    const k = novoJogador();
    k.mochila = novaMochila([2, 2]);
    colocar(k.mochila, { item: peca('mochila', 'C'), n: 1 }, 0, 0);
    expect(equipar(k, k.mochila.pilhas[0]!)).toEqual({ ok: true });
    expect([k.mochila.largura, k.mochila.altura]).toEqual(GRADE.C);
  });
  it('mochila menor só entra se os itens couberem', () => {
    const cheia = novaMochila(GRADE.A);
    while (guardar(cheia, { item: colcha, n: 3 }) === 0);
    expect(trocarGrade(cheia, GRADE.Kit)).toBeUndefined();
    const pouca = novaMochila(GRADE.A);
    colocar(pouca, { item: colcha, n: 1 }, 5, 4);
    expect(trocarGrade(pouca, GRADE.Kit)!.pilhas[0]).toMatchObject({ x: 0, y: 0 });
  });
});

describe('recipientes', () => {
  it('a mesma semente dá o mesmo loot, sempre do tema', () => {
    const faz = (s: number) => { const rs = novosRecipientes(); espalharLoot(rs, sorteio(s)); return rs; };
    expect(faz(5)).toEqual(faz(5));
    expect(faz(5)).not.toEqual(faz(6));
    for (let s = 0; s < 200; s++) for (const r of faz(s)) for (const { item: i } of r.itens)
      if (!i.peca) expect(itensDoTema(r.tipo as keyof typeof TEMAS)).toContain(i);
  });
  it('as chances por nível seguem a D-85, e as de equipamento, a D-173', () => {
    const conta: Record<string, number> = {};
    let itens = 0, pecas = 0;
    const r = sorteio(1);
    for (let k = 0; k < 4000; k++) {
      const rs = novosRecipientes();
      espalharLoot(rs, r);
      for (const { item: i } of rs.flatMap((x) => x.itens)) {
        if (i.peca) pecas++; else { itens++; conta[i.nivel] = (conta[i.nivel] ?? 0) + 1; }
      }
    }
    expect((itens + pecas) / 4000).toBeCloseTo(18, 1);
    expect(pecas / (itens + pecas)).toBeCloseTo(0.06, 2);
    for (const n of NIVEIS) expect(Math.abs((100 * conta[n]!) / itens - CHANCES[n as Nivel])).toBeLessThan(0.8);
  });
  it('vasculhar revela um item por vez, e um vazio também leva tempo', () => {
    const r = novosRecipientes()[0]!;
    r.itens = [{ item: lata, n: 1 }, { item: colcha, n: 1 }];
    expect(vasculhar(r, 0.5)).toBe(false);
    expect(vasculhar(r, 0.2)).toBe(true);
    expect(vistos(r)).toHaveLength(1);
    retirar(r, r.itens[0]!);
    expect(vistos(r)).toHaveLength(0);
    vasculhar(r, 1);
    expect(vistos(r)).toHaveLength(1);
    devolver(r, { item: lata, n: 1 });
    expect(vistos(r)).toHaveLength(2);
    const vazio = novosRecipientes()[0]!;
    vasculhar(vazio, 0.3);
    expect(vazio.visto).toBeLessThan(1);
  });
  it('todo recipiente é alcançável de frente, e nenhum através da parede', () => {
    const rs = novosRecipientes();
    expect(rs).toHaveLength(MOVEIS.filter((m) => m.tipo in TEMAS).length);
    const guardaRoupa = rs.find((r) => r.tipo === 'guardaRoupa' && r.quarto === 103)!;
    const cx = (guardaRoupa.caixa.x0 + guardaRoupa.caixa.x1) / 2;
    expect(recipientePerto(rs, { x: cx, z: guardaRoupa.caixa.z0 - 0.5 }, Math.PI)).toBe(guardaRoupa);
    expect(recipientePerto(rs, { x: cx, z: guardaRoupa.caixa.z0 - 0.5 }, 0)).toBeUndefined();
    const doOutroLado = { x: cx, z: guardaRoupa.caixa.z1 + 0.45 };
    expect(distanciaDaCaixa(doOutroLado, guardaRoupa.caixa)).toBeLessThan(1);
    expect(recipientePerto(rs, doOutroLado, 0)).not.toBe(guardaRoupa);
  });
  it('largar junta no mesmo monte', () => {
    const rs = novosRecipientes();
    const n = rs.length;
    largar(rs, { x: 0, z: 5 }, { item: lata, n: 1 });
    largar(rs, { x: 0.2, z: 5 }, { item: colcha, n: 1 });
    largar(rs, { x: 3, z: 3 }, { item: lata, n: 1 });
    expect(rs).toHaveLength(n + 2);
    expect(vistos(rs[n]!)).toHaveLength(2);
  });
});

describe('mapa', () => {
  it('mostra o quarto ao passar pela porta, sem denunciar os visitados', () => {
    const v = new Set<string>();
    explorar(v, { x: 0, z: 5 });
    expect([...v]).toEqual(['saguao']);
    explorar(v, { x: 0, z: QUARTOS[0]!.porta.z });
    expect(v).toContain('quarto-101');
    expect(v).toContain('quarto-102');
    expect(v).not.toContain('quarto-103');
  });
});

import { describe, expect, it } from 'vitest';
import { novaCasa, voltar } from '../src/regras/casa';
import type { EstadoDaExpedicao } from '../src/regras/expedicao';
import { deTexto, paraTexto } from '../src/regras/gravacao';
import { ITEM_CALMANTE } from '../src/regras/combate';
import { atualizarInimigo, novoMensageiro, novosInimigos, type Mundo } from '../src/regras/inimigo';
import { CATALOGO, type Item } from '../src/regras/itens';
import { ANDARES_DO, ESCONDERIJOS, SOLIDOS, andarEm, areaEm, type Andar } from '../src/regras/mapa';
import { encosta } from '../src/regras/geometria';
import { guardar, novaMochila, valorTotal } from '../src/regras/mochila';
import { atualizarQuartos, novosQuartos, usarPorta } from '../src/regras/quartos';
import { deixarCalmantes, espalharLoot, novosRecipientes, sorteio } from '../src/regras/recipientes';
import { TODAS_AS_CHAVES, chaveDo, NIVEIS_DAS_CHAVES, consegueAbrir, dentroDe, encherTrancados, esconderChaves, fechado, temLugarParaODinheiro, trancarQuartos, trocarPorDinheiro, type NivelDaChave } from '../src/regras/tesouros';
import { dinheiroEm, vendavel } from '../src/regras/venda';

const ANDARES = ANDARES_DO.hotel;

const item = (id: string): Item => CATALOGO.find((i) => i.id === id)!;
/** Como o jogo monta uma expedição. */
function expedicao(s: number, andares: readonly Andar[] = ANDARES) {
  const es = novosQuartos(), rs = novosRecipientes(), t = sorteio(s + 2), r = sorteio(s);
  trancarQuartos(es);
  const trancados = es.filter((e) => e.tranca).map((e) => e.quarto.numero);
  const livres = rs.filter((x) => !trancados.includes(x.quarto!));
  deixarCalmantes(livres, r);
  esconderChaves(livres, t, andares);
  espalharLoot(livres, r);
  espalharLoot(livres, r, 2);
  espalharLoot(livres, r, 3);
  encherTrancados(rs, es, t);
  return { es, rs, trancados, livres };
}
const chaves = (rs: ReturnType<typeof novosRecipientes>, n: NivelDaChave) => rs.flatMap((r) => r.grade.pilhas).filter((p) => p.item.uso === 'chave' && p.item.nivel === n).length;

describe('quartos trancados', () => {
  it('são sempre os mesmos, um só na primeira expedição, e ninguém mora neles (D-232)', () => {
    const numeros = (n: NivelDaChave) => expedicao(1).es.filter((e) => e.tranca === n).map((e) => e.quarto.numero);
    expect([numeros('A'), numeros('S'), numeros('S+')]).toEqual([[103, 107], [204, 209], [5]]);
    const comeco = novosQuartos();
    trancarQuartos(comeco, true);
    expect(comeco.filter((e) => e.tranca).map((e) => e.quarto.numero)).toEqual([103]);
    for (let s = 0; s < 60; s++) for (const i of novosInimigos(sorteio(s))) expect([103, 107, 204, 209, 5]).not.toContain(i.casa);
  });
  it('cada chave é de um quarto, não se repete, ocupa um espaço e fica para trás ao voltar', () => {
    expect(new Set(TODAS_AS_CHAVES.map((i) => i.id)).size).toBe(10);
    const saiu = new Set<string>();
    for (let s = 0; s < 400; s++) {
      const ids = expedicao(s).rs.flatMap((r) => r.grade.pilhas).flatMap((p) => (p.item.uso === 'chave' ? [p.item.id] : []));
      expect(new Set(ids).size).toBe(ids.length);
      ids.forEach((i) => saiu.add(i));
    }
    expect([...saiu].sort()).toEqual([5, 103, 107, 204, 209].map((n) => chaveDo(n).id).sort());
    const casa = novaCasa(), m = casa.jogador.mochila, antes = m.pilhas.length;
    guardar(m, { item: chaveDo(103), n: 1 }); guardar(m, { item: chaveDo(107), n: 1 });
    expect(m.pilhas).toHaveLength(antes + 2);
    voltar(casa, casa.jogador);
    expect(casa.jogador.mochila.pilhas).toHaveLength(antes);
  });
  it('uma gravação com as chaves antigas volta à garagem sem se perder', () => {
    const casa = novaCasa();
    const estado = { quartos: novosQuartos(), chaves: ['A'], recipientes: [] } as unknown as EstadoDaExpedicao;
    casa.dinheiro = 77;
    const texto = paraTexto({ versao: 1, casa, expedicao: { retomadas: 0, estado } }).replace('"recipientes":[]', '"recipientes":[{"$item":"uso/chave-A"}]');
    const g = deTexto(texto);
    expect([g.expedicao, g.casa.dinheiro]).toEqual([undefined, 77]);
  });
  it('a chave nunca está em um quarto trancado, e nunca há mais chaves que quartos', () => {
    let a = 0, s2 = 0, s3 = 0;
    const N = 400;
    for (let s = 0; s < N; s++) {
      const { rs, livres } = expedicao(s);
      for (const n of NIVEIS_DAS_CHAVES) {
        expect(chaves(rs, n)).toBe(chaves(livres, n));
        expect(chaves(rs, n)).toBeLessThanOrEqual(n === 'S+' ? 1 : 2);
      }
      a += chaves(rs, 'A') / N;
      s2 += chaves(rs, 'S') / N;
      s3 += chaves(rs, 'S+') / N;
    }
    expect(a).toBeGreaterThan(1.5); expect(a).toBeLessThan(1.85);
    expect(s2).toBeGreaterThan(0.9); expect(s2).toBeLessThan(1.9);
    // uma vez a cada 4 ou 5 expedições
    expect(s3).toBeGreaterThan(0.16); expect(s3).toBeLessThan(0.32);
  });
  it('com a escada interditada, só há chave do que se pode abrir', () => {
    for (let s = 0; s < 80; s++) expect(chaves(expedicao(s, [1]).rs, 'S')).toBe(0);
  });
  it('o quarto rende perto do previsto, e o cofre está fechado, no quarto e fora do caminho', () => {
    const soma = { A: 0, S: 0, 'S+': 0 }, vezes = { A: 0, S: 0, 'S+': 0 };
    for (let s = 0; s < 500; s++) {
      const { es, rs } = expedicao(s);
      for (const e of es) {
        if (!e.tranca) continue;
        const dele = rs.filter((r) => r.quarto === e.quarto.numero);
        const cofre = dele.find((r) => r.tipo === 'cofre')!;
        expect(cofre).toMatchObject({ lacrado: true, area: e.quarto.id });
        expect(cofre.grade.pilhas).toHaveLength(1);
        expect(dele.filter((r) => r.tipo === 'bagagem')).toHaveLength(2);
        expect(dele.some((r) => r.grade.pilhas.some((p) => p.item === ITEM_CALMANTE))).toBe(false);
        expect(ESCONDERIJOS.some((o) => encosta(o.ponto, 0.28, cofre.caixa))).toBe(false);
        const c = { x: (cofre.caixa.x0 + cofre.caixa.x1) / 2, z: (cofre.caixa.z0 + cofre.caixa.z1) / 2 + 0.75 };
        expect(areaEm(c)?.id).toBe(e.quarto.id);
        expect(SOLIDOS[andarEm(c)].some((o) => encosta(c, 0.28, o))).toBe(false);
        soma[e.tranca] += dele.reduce((v, r) => v + valorTotal(r.grade), 0);
        vezes[e.tranca]++;
      }
    }
    const media = { A: soma.A / vezes.A, S: soma.S / vezes.S, 'S+': soma['S+'] / vezes['S+'] };
    console.log('valor médio por quarto', media);
    expect(media.A).toBeGreaterThan(3500); expect(media.A).toBeLessThan(7500);
    expect(media.S).toBeGreaterThan(14000); expect(media.S).toBeLessThan(26000);
    expect(media['S+']).toBeGreaterThan(105000); expect(media['S+']).toBeLessThan(160000);
  });
  it('trancado, a porta não abre, e o Mensageiro confere e segue a volta', () => {
    const quartos = novosQuartos();
    quartos[0]!.tranca = 'A';
    expect(usarPorta(quartos[0]!, { x: -1, z: -4.2 })).toBeUndefined();
    const i = novoMensageiro();
    i.espera = 0;
    const m: Mundo = { jogador: { x: 0, z: -57, agachado: false, vivo: false, escondido: false }, quartos, ruidos: [], nivel: 'calmo', sabe: false, sorte: sorteio(3) };
    const areas = new Set<string>();
    for (let t = 0; t < 180; t += 1 / 30) { atualizarQuartos(quartos, m.jogador, 1 / 30); atualizarInimigo(i, m, 1 / 30); areas.add(areaEm(i)?.id ?? ''); }
    expect(areas.has('quarto-101')).toBe(false);
    for (const n of [102, 103, 104]) expect(areas.has(`quarto-${n}`), String(n)).toBe(true);
  });
});

describe('itens fechados', () => {
  it('a ferramenta abre os do seu nível ou menores, e o kit, só os C', () => {
    const abre = (f: 'Kit' | 'C' | 'B' | 'A') => ['C', 'B', 'A', 'S', 'S+'].filter((n) => consegueAbrir(f, CATALOGO.find((i) => fechado(i) && i.nivel === n)!));
    expect([abre('Kit'), abre('C'), abre('B'), abre('A')]).toEqual([['C'], ['C'], ['C', 'B'], ['C', 'B', 'A']]);
    expect(consegueAbrir('A', item('Roupão/Branco'))).toBe(false);
  });
  it('nunca rende menos que o valor fechado, e às vezes rende cinco vezes', () => {
    const mala = item('Mala/Rígida prateada'), r = sorteio(5), n = 4000;
    const v = Array.from({ length: n }, () => dentroDe(mala, r));
    expect(Math.min(...v.map((o) => o.valor))).toBeGreaterThanOrEqual(mala.valor);
    expect(v.filter((o) => o.sorte === 'rara').length / n).toBeCloseTo(0.1, 1);
    expect(v.reduce((s, o) => s + o.valor, 0) / n / mala.valor).toBeCloseTo(1.76, 1);
  });
  it('vira dinheiro na mochila, e nada muda se não couber', () => {
    const m = novaMochila([1, 1]);
    guardar(m, { item: item('Carta/Envelope azul'), n: 2 });
    expect(temLugarParaODinheiro(m, m.pilhas[0]!)).toBe(false);
    expect(trocarPorDinheiro(m, m.pilhas[0]!, 90)).toBe(false);
    expect(m.pilhas.map((p) => p.n)).toEqual([2]);
    m.pilhas[0]!.n = 1;
    expect(trocarPorDinheiro(m, m.pilhas[0]!, 90)).toBe(true);
    expect(dinheiroEm(m)).toBe(90);
  });
  it('chave e broca não se vendem', () => { expect(vendavel(chaveDo(103))).toBe(false); });
});

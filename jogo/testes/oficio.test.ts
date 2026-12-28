import { describe, expect, it } from 'vitest';
import { ESTILOS_DE_FOGO, ESTILOS_DE_PERTO } from '../src/regras/armas';
import { CAIXAS, TODAS_AS_CAIXAS, espacosDoDinheiro, venderCaixa } from '../src/regras/caixas';
import { DEPOSITO, OFERTAS, melhorarDeposito, novaCasa, voltar, type Casa } from '../src/regras/casa';
import { CATALOGO, CLASSES, DANO, DANO_DO_TIRO, GRADE, ORDEM_DAS_CLASSES, PROTECAO, TEMPO_DE_ABRIR, arma, melhorQue, peca, type Item, type Nivel } from '../src/regras/itens';
import { deTexto, itemPorId, paraTexto } from '../src/regras/gravacao';
import { distanciaDaCaixa } from '../src/regras/geometria';
import { FORCA_DO_FUNDO, TIPOS, novosInimigos } from '../src/regras/inimigo';
import { CAIXAS_DOS_MOVEIS, GUICHES, PAREDES, SOLIDOS, andarEm, areaEm } from '../src/regras/mapa';
import { equipar, guardar, novaMochila } from '../src/regras/mochila';
import { mover, novoCorpo } from '../src/regras/movimento';
import { ESTACOES, IDAS, MELHORIAS, RECEITA, TODAS_AS_ESTACOES, TODAS_AS_MELHORIAS, casaCompleta, comprarEstacao, comprarMelhoria, escolherCaixa, escolhidos, fazerPeca, fechados, liberada, montar, naVitrine, ordemDasCaixas, pegarCaixa, porNaMesa, recolher } from '../src/regras/oficio';
import { sorteio } from '../src/regras/recipientes';
import { BONUS, TELEFONE, TELEFONES, atender, atualizarTelefone, bonusDaMesa, novaEncomenda, novoTelefone, serve, telefonePerto } from '../src/regras/telefone';
import { consegueAbrir, fechado } from '../src/regras/tesouros';
import { ITEM_DINHEIRO, dinheiroEm, vender } from '../src/regras/venda';

const de = (n: Nivel): Item[] => CATALOGO.filter((i) => i.nivel === n && !fechado(i));
const por = (casa: Casa, ...itens: Item[]) => { for (const item of itens) expect(guardar(casa.deposito.grade, { item, n: 1 })).toBe(0); };
const rica = (): Casa => { const c = novaCasa(); c.dinheiro = 5e6; c.contas.voltas = 1; c.meio = true; return c; };

describe('equipamento S e S+ (D-43, D-105, D-130)', () => {
  it('é melhor que o A em tudo, e a loja não o vende', () => {
    for (const t of [DANO, DANO_DO_TIRO, PROTECAO]) expect(t.Kit < t.A && t.A < t.S && t.S < t['S+']).toBe(true);
    expect(TEMPO_DE_ABRIR['S+'] < TEMPO_DE_ABRIR.S && TEMPO_DE_ABRIR.S < TEMPO_DE_ABRIR.A).toBe(true);
    expect(GRADE.S).toEqual([9, 6]); expect(GRADE['S+']).toEqual([10, 7]);
    expect(OFERTAS.some((o) => o.item.nivel === 'S' || o.item.nivel === 'S+')).toBe(false);
    for (const c of ORDEM_DAS_CLASSES) expect(melhorQue(peca(c, 'S'), peca(c, 'A')) && melhorQue(peca(c, 'S+'), peca(c, 'S'))).toBe(true);
  });
  it('cada peça tem nome próprio e volta da gravação', () => {
    const todas = (['S', 'S+'] as const).flatMap((n) => [...[...ESTILOS_DE_PERTO, ...ESTILOS_DE_FOGO].map((e) => arma(e, n)), ...(['protecao', 'ferramenta', 'mochila'] as const).map((c) => peca(c, n))]);
    expect(new Set(todas.map((i) => i.tipo)).size).toBe(22);
    for (const i of todas) expect(itemPorId(i.id)).toEqual(i);
  });
  it('a ferramenta abre até o nível dela', () => {
    const mala = (n: Nivel) => CATALOGO.find((i) => fechado(i) && i.nivel === n)!;
    expect(consegueAbrir('A', mala('S'))).toBe(false); expect(consegueAbrir('S', mala('S'))).toBe(true);
    expect(consegueAbrir('S', mala('S+'))).toBe(false); expect(consegueAbrir('S+', mala('S+'))).toBe(true);
  });
  it('a mochila S+ recebe o que estava na anterior', () => {
    const c = novaCasa(), m = peca('mochila', 'S+');
    guardar(c.deposito.grade, { item: m, n: 1 });
    expect(equipar(c.jogador, c.deposito.grade, c.deposito.grade.pilhas[0]!).ok).toBe(true);
    expect([c.jogador.mochila.largura, c.jogador.mochila.altura]).toEqual([10, 7]);
  });
});

describe('bancada (D-113)', () => {
  it('gasta os itens mais baratos e a taxa, e guarda a peça no depósito', () => {
    const c = rica(), s = de('S').sort((a, b) => a.valor - b.valor), a = de('A').sort((x, y) => x.valor - y.valor);
    por(c, s[3]!, s[0]!, a[5]!, a[0]!, a[1]!);
    expect(fazerPeca(c, peca('protecao', 'S'), 'S')).toBe('feita');
    expect(c.dinheiro).toBe(5e6 - RECEITA.S.taxa);
    const ids = c.deposito.grade.pilhas.map((p) => p.item.id);
    expect(ids).toContain('peca/protecao/S'); expect(ids).toContain(s[3]!.id); expect(ids).toContain(a[5]!.id);
    expect(ids).toHaveLength(3);
  });
  it('dá para escolher outros itens', () => {
    const c = rica(), s = de('S').sort((a, b) => a.valor - b.valor);
    por(c, s[0]!, s[3]!);
    expect(escolhidos(c, 'S', 1)[0]).toBe(s[0]); expect(escolhidos(c, 'S', 1, 1)[0]).toBe(s[3]); expect(escolhidos(c, 'S', 1, 2)[0]).toBe(s[0]);
  });
  it('sem itens, sem dinheiro ou sem espaço, nada muda', () => {
    const c = rica(), texto = () => JSON.stringify([c.dinheiro, c.deposito.grade.pilhas]);
    por(c, de('S+')[0]!);
    let antes = texto();
    expect(fazerPeca(c, arma('longa', 'S+'), 'S+')).toBe('faltam itens'); expect(texto()).toBe(antes);
    por(c, de('S')[0]!);
    c.dinheiro = RECEITA['S+'].taxa - 1; antes = texto();
    expect(fazerPeca(c, arma('longa', 'S+'), 'S+')).toBe('sem dinheiro'); expect(texto()).toBe(antes);
  });
  it('não gasta equipamento', () => {
    const c = rica();
    por(c, peca('protecao', 'A'), peca('ferramenta', 'A'));
    expect(escolhidos(c, 'A', 2)).toHaveLength(0);
  });
});

describe('mesas e melhorias da casa', () => {
  it('cada mesa tem a sua hora (D-105, D-128)', () => {
    const c = novaCasa(); c.dinheiro = 1e5;
    expect(TODAS_AS_ESTACOES.filter((e) => liberada(c, e))).toEqual([]);
    expect(comprarEstacao(c, 'bancada')).toBe('fechada');
    c.contas.voltas = 1; expect(TODAS_AS_ESTACOES.filter((e) => liberada(c, e))).toEqual(['bancada', 'abertura']);
    // quem já chegou ao fundo em uma gravação antiga passou pelo meio
    c.fundo = true; expect(liberada(c, 'colecao')).toBe(true);
    for (const e of TODAS_AS_ESTACOES) expect(comprarEstacao(c, e)).toBe('comprada');
    expect(c.dinheiro).toBe(1e5 - 6000 - 15000 - 25000);
    expect(comprarEstacao(c, 'bancada')).toBe('fechada');
  });
  it('o depósito chega a 500 espaços (D-137, D-123)', () => {
    const c = rica();
    while (melhorarDeposito(c));
    expect(DEPOSITO.map((d) => d.grade[0] * d.grade[1])).toEqual([60, 120, 250, 500]);
    expect(c.dinheiro).toBe(5e6 - 1010000);
  });
  it('as visuais só depois da casa completa, e somam um milhão (D-116, D-212)', () => {
    const c = rica();
    expect(comprarMelhoria(c, 'neon')).toBe('fechada');
    while (melhorarDeposito(c));
    for (const e of TODAS_AS_ESTACOES) comprarEstacao(c, e);
    expect(casaCompleta(c)).toBe(true);
    const antes = c.dinheiro;
    for (const m of TODAS_AS_MELHORIAS) expect(comprarMelhoria(c, m)).toBe('comprada');
    expect(antes - c.dinheiro).toBe(1e6); expect(Object.keys(MELHORIAS)).toHaveLength(8);
    por(c, ...de('A').slice(0, 5), ...de('S').slice(0, 5));
    expect(naVitrine(c)).toHaveLength(6); expect(naVitrine(c).filter((i) => i.nivel === 'S')).toHaveLength(5);
  });
});

describe('mesa de abertura (D-127 a D-129)', () => {
  it('abre um por vez, nas idas que o nível pede, e nunca paga menos', () => {
    for (const nivel of ['C', 'B', 'A', 'S', 'S+'] as const) {
      const c = rica(), mala = CATALOGO.find((i) => fechado(i) && i.nivel === nivel)!;
      por(c, mala, CATALOGO.find((i) => fechado(i) && i !== mala)!);
      const p = fechados(c).find((o) => o.item === mala)!;
      expect(porNaMesa(c, p, sorteio(3))).toBe(true); expect(porNaMesa(c, fechados(c)[0]!, sorteio(3))).toBe(false);
      for (let i = 0; i < IDAS[nivel]; i++) { expect(recolher(c)).toBeUndefined(); voltar(c, c.jogador, { avancou: false }); voltar(c, c.jogador, { avancou: true }); }
      const antes = c.dinheiro, a = recolher(c)!;
      expect(a.valor).toBeGreaterThanOrEqual(mala.valor); expect(a.valor).toBeLessThanOrEqual(mala.valor * 5);
      expect(c.dinheiro - antes).toBe(a.valor); expect(c.abertura).toBeUndefined();
    }
  });
});

describe('mesa de coleção (D-38, D-123 a D-126)', () => {
  it('as dez caixas valem mais que os itens delas', () => {
    expect(TODAS_AS_CAIXAS).toHaveLength(10);
    expect(TODAS_AS_CAIXAS.reduce((s, c) => s + CAIXAS[c].valor, 0)).toBe(485000);
    for (const c of TODAS_AS_CAIXAS) { const { itens, valor } = CAIXAS[c]; expect(new Set(itens).size, c).toBe(itens.length); expect(valor, c).toBeGreaterThan(itens.reduce((s, i) => s + i.valor, 0) * 1.5); }
  });
  it('monta com um de cada, quantas vezes quiser, e as completas vêm primeiro', () => {
    const c = rica();
    por(c, ...CAIXAS.equipe.itens, ...CAIXAS.equipe.itens);
    expect(ordemDasCaixas(c)[0]).toBe('equipe'); expect(montar(c, 'sabores')).toBe(false);
    expect(montar(c, 'equipe') && montar(c, 'equipe')).toBe(true); expect(montar(c, 'equipe')).toBe(false);
    expect(c.caixas).toEqual(['equipe', 'equipe']); expect(c.montadas).toEqual(['equipe']); expect(c.deposito.grade.pilhas).toHaveLength(0);
  });
  it('vai uma por expedição, e só volta se vier nos braços', () => {
    const c = rica(); c.caixas = ['banho', 'baile'];
    escolherCaixa(c, 'sabores'); expect(c.levar).toBeUndefined();
    escolherCaixa(c, 'banho'); escolherCaixa(c, 'baile'); expect(c.levar).toBe('baile');
    expect(pegarCaixa(c)).toBe('baile'); expect(c.caixas).toEqual(['banho']); expect(pegarCaixa(c)).toBeUndefined();
    voltar(c, c.jogador, { caixa: 'baile' }); expect(c.caixas).toEqual(['banho', 'baile']);
  });
  it('a figura paga se o dinheiro couber', () => {
    const levada = { qual: 'baile' as const, x: 0, z: 0, nosBracos: true }, m = novaMochila([6, 5]);
    expect(venderCaixa(levada, m)).toBe(150000); expect(dinheiroEm(m)).toBe(150000); expect(espacosDoDinheiro(150000)).toBe(30);
    const cheia = novaMochila([6, 5]); guardar(cheia, { item: ITEM_DINHEIRO, n: 5000 });
    expect(venderCaixa(levada, cheia)).toBe(-1); expect(dinheiroEm(cheia)).toBe(5000);
  });
  it('com ela, anda-se mais devagar', () => {
    const anda = (ritmo: number) => { const c = novoCorpo({ x: 0, z: 0 }); for (let i = 0; i < 120; i++) mover(c, { frente: 1, lado: 0, correr: false, agachar: false }, 0, 1 / 60, [], ritmo); return -c.z; };
    expect(anda(0.78) / anda(1)).toBeCloseTo(0.78, 1);
  });
  it('uma gravação antiga que não serve mais devolve a caixa', () => {
    const c = rica(), estado = { quartos: [], caixa: { qual: 'jantar', x: 0, z: 0, nosBracos: false } };
    const g = deTexto(paraTexto({ versao: 1, casa: c, expedicao: { retomadas: 0, estado: estado as never } }));
    expect(g.expedicao).toBeUndefined(); expect(g.casa.caixas).toEqual(['jantar']);
  });
});

describe('telefone (D-79, D-90, D-98, D-132)', () => {
  it('há dois ou mais por andar, em áreas comuns, na parede e ao alcance', () => {
    for (const a of [1, 2, 3] as const) expect(TELEFONES.filter((t) => andarEm(t) === a).length).toBeGreaterThan(1);
    for (const t of TELEFONES) {
      const eu = { x: t.x + Math.sin(t.giro) * 0.6, z: t.z + Math.cos(t.giro) * 0.6 }, nome = `${t.x},${t.z}`;
      expect(areaEm(eu)?.tipo, nome).not.toBe('quarto');
      expect(telefonePerto({ fase: 'tocando', falta: 1, qual: TELEFONES.indexOf(t) }, eu, t.giro), nome).toBe(t);
      expect(SOLIDOS[andarEm(t)].every((s) => distanciaDaCaixa(eu, s) > 0.28), `${nome} tem lugar`).toBe(true);
      expect(CAIXAS_DOS_MOVEIS.every((m) => distanciaDaCaixa(t, m) > 0.2), `${nome} longe dos móveis`).toBe(true);
      expect(GUICHES.every((g) => Math.abs(Math.sin(g.giro - t.giro)) > 0.5 || Math.hypot(g.x - t.x, g.z - t.z) > 1.1), `${nome} longe dos guichês`).toBe(true);
      const eixo = Math.abs(Math.sin(t.giro)) > 0.5 ? 'z' : 'x', [fixo, em] = eixo === 'z' ? [t.x, t.z] : [t.z, t.x];
      const parede = PAREDES.find((p) => p.eixo === eixo && Math.abs(p.fixo - fixo) < 0.12 && em > p.de && em < p.ate);
      expect(parede, `${nome} na parede`).toBeDefined();
      expect(parede!.vaos.every((v) => Math.abs(v.em - em) > v.largura / 2 + 0.25), `${nome} fora das portas`).toBe(true);
    }
  });
  it('toca uma vez, segue o jogador de andar e, sem resposta, quebra a regra', () => {
    const r = sorteio(4), t = novoTelefone(r), eventos: string[] = [];
    const passa = (s: number, p: { x: number; z: number }) => { for (let i = 0; i < s * 10; i++) { const e = atualizarTelefone(t, p, r, 0.1); if (e) eventos.push(e); } };
    passa(TELEFONE.minimo + TELEFONE.varia, { x: 0, z: 5 });
    while (t.fase === 'espera') passa(1, { x: 0, z: 5 });
    expect(eventos[0]).toBe('toca');
    if (t.fase === 'tocando') { passa(1, { x: 0, z: -58 }); if (eventos.length < 3) expect(eventos.at(-1)).toBe('mudou'); }
    passa(300, { x: 0, z: -58 });
    expect(eventos.at(-1)).toBe('perdeu'); expect(eventos.filter((e) => e === 'toca')).toHaveLength(1);
  });
  it('pede um tipo que existe, com o bônus do nível', () => {
    const r = sorteio(9), conta: Record<string, number> = {};
    for (let i = 0; i < 3000; i++) { const e = novaEncomenda(r, []); conta[e.nivel] = (conta[e.nivel] ?? 0) + 1; expect(CATALOGO.some((o) => !o.lugar && serve(e, o))).toBe(true); expect(e.bonus).toBe(BONUS[e.nivel as 'C']); }
    expect(conta.C! / 3000).toBeCloseTo(0.4, 1); expect(conta.S! / 3000).toBeCloseTo(0.1, 1);
  });
  it('paga o bônus uma vez, por um item do tipo e do nível, ou melhor', () => {
    const r = sorteio(2), t = novoTelefone(r), taca = (nome: string) => CATALOGO.find((i) => i.tipo === 'Taça' && i.nome === nome)!;
    atender(t, r, []); Object.assign(t.encomenda!, { tipo: 'Taça', nivel: 'B', bonus: 10000 });
    const mesa = novaMochila([6, 6]), m = novaMochila([6, 5]);
    guardar(mesa, { item: taca('De vidro'), n: 1 }); expect(bonusDaMesa(t, mesa.pilhas)).toBe(0);
    guardar(mesa, { item: taca('Rubi do salão'), n: 2 }); expect(bonusDaMesa(t, mesa.pilhas)).toBe(10000);
    expect(vender(mesa, m, 10000)).toBe(28 + 860 + 10000); expect(dinheiroEm(m)).toBe(10888);
    t.encomenda!.entregue = true; expect(bonusDaMesa(t, [{ item: taca('Rubi do salão'), n: 1 }])).toBe(0);
  });
  it('depois do fundo, só o último andar do hotel fica mais forte (D-135)', () => {
    const antes = novosInimigos(sorteio(1)), depois = novosInimigos(sorteio(1), true, true);
    depois.forEach((i, k) => { const igual = andarEm(i) !== 3; expect(i.saude).toBe(igual ? antes[k]!.saude : TIPOS[i.tipo].saude * FORCA_DO_FUNDO.saude); });
    expect(depois.filter((i) => i.forte)).toHaveLength(3);
  });
});
it('os nomes e preços das mesas', () => { expect(Object.values(ESTACOES).map((e) => e.preco)).toEqual([6000, 15000, 25000]); expect(CLASSES.corpo.pecas.S).toBe('Machado do gerente'); });

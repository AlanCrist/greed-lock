import { describe, expect, it } from 'vitest';
import { novaAtencao } from '../src/regras/atencao';
import { DEPOSITO, OFERTAS, comprar, desequipar, limparKit, melhorarDeposito, morrer, novaCasa, voltar } from '../src/regras/casa';
import { ITEM_CURATIVO, novaLuta, quantos } from '../src/regras/combate';
import { encosta } from '../src/regras/geometria';
import { deTexto, itemPorId, paraTexto, type Gravacao } from '../src/regras/gravacao';
import { novosInimigos } from '../src/regras/inimigo';
import { CATALOGO, peca } from '../src/regras/itens';
import { ANDARES_DO, AREAS, GUICHES, andarEm, CAIXAS_DAS_PAREDES, CAIXAS_DOS_MOVEIS, areaEm } from '../src/regras/mapa';
import { equipar, guardar, novaMochila } from '../src/regras/mochila';
import { novoCorpo } from '../src/regras/movimento';
import { novosQuartos } from '../src/regras/quartos';
import { recipientePerto, deixarCalmantes, espalharLoot, novosRecipientes, sorteio } from '../src/regras/recipientes';
import { SAIDAS, TROCA, atualizarSaidas, funciona, novasSaidas, saidaPerto } from '../src/regras/saidas';
import { ITEM_DINHEIRO, cobrar, dinheiroEm, guicheDe, novoComprador, vender, vendavel } from '../src/regras/venda';

const ANDARES = ANDARES_DO.hotel;

const pequeno = (nivel: string) => CATALOGO.find((i) => i.nivel === nivel && i.largura * i.altura === 1)!;
const oferta = (id: string) => OFERTAS.find((o) => o.id === id)!;

describe('venda', () => {
  it('troca itens por dinheiro, 5.000 por espaço, e recusa o que não tem valor', () => {
    const mesa = novaMochila([6, 6]), m = novaMochila([6, 5]);
    const item = pequeno('S');
    guardar(mesa, { item, n: 3 });
    guardar(mesa, { item: ITEM_CURATIVO, n: 1 });
    const total = item.valor * 3;
    expect(vender(mesa, m)).toBe(total);
    expect(dinheiroEm(m)).toBe(total);
    expect(m.pilhas.length).toBe(Math.ceil(total / 5000));
    expect(mesa.pilhas.map((p) => p.item)).toEqual([ITEM_CURATIVO]);
    expect([vendavel(ITEM_DINHEIRO), vendavel(peca('corpo', 'Kit')), vendavel(peca('corpo', 'C'))]).toEqual([false, false, true]);
  });
  it('não vende se o dinheiro não couber, e nada se perde', () => {
    const mesa = novaMochila([6, 6]), m = novaMochila([1, 1]);
    guardar(m, { item: ITEM_CURATIVO, n: 1 });
    guardar(mesa, { item: pequeno('C'), n: 2 });
    expect(vender(mesa, m)).toBe(-1);
    expect([mesa.pilhas.length, m.pilhas.length]).toEqual([1, 1]);
  });
  it('o hotel cobra metade das pilhas de valor, e deixa o que se usa', () => {
    const m = novaMochila([6, 5]);
    for (const i of CATALOGO.filter((o) => o.largura * o.altura === 1).slice(0, 5)) guardar(m, { item: i, n: 1 });
    guardar(m, { item: ITEM_CURATIVO, n: 1 });
    expect(cobrar(m, sorteio(3)).length).toBe(3);
    expect(m.pilhas.length).toBe(3);
    expect(m.pilhas.some((p) => p.item === ITEM_CURATIVO)).toBe(true);
  });
});

describe('lugares', () => {
  it('as saídas e a figura ficam em áreas comuns, onde dá para chegar', () => {
    const livre = (p: { x: number; z: number }, r: number) => ![...CAIXAS_DAS_PAREDES, ...CAIXAS_DOS_MOVEIS].some((c) => encosta(p, r, c));
    for (const s of SAIDAS) { expect(areaEm(s.ponto)?.id).toBe(s.area); expect(livre(s.ponto, 0.28)).toBe(true); expect(saidaPerto(s.ponto, s.frente)).toBe(SAIDAS.indexOf(s)); }
    const vistos = new Set<number>();
    for (let s = 0; s < 240; s++) {
      const andar = [...ANDARES, ...ANDARES_DO.hospital][s % 6]!;
      const r = novoComprador(0, sorteio(s), andar);
      expect(andarEm(GUICHES[guicheDe(r)]!)).toBe(andar);
      const n = guicheDe(r), g = GUICHES[n]!;
      vistos.add(n);
      const frente = { x: g.x - Math.sin(g.giro) * 0.9, z: g.z - Math.cos(g.giro) * 0.9 };
      expect(AREAS.find((a) => a.id === r.area)!.tipo).not.toBe('quarto');
      expect(areaEm(frente)?.id).toBe(r.area);
      expect(livre(frente, 0.28) && !encosta(frente, 0.28, r.caixa)).toBe(true);
      expect(recipientePerto([r], frente, g.giro + Math.PI)).toBe(r);
      // ninguém passa pelo vão
      expect(livre(g, 0.28)).toBe(false);
    }
    expect(vistos.size).toBe(GUICHES.length);
  });
  it('em cada andar a saída muda com aviso para outra dali, e na primeira expedição a da entrada nunca', () => {
    for (const andar of ANDARES) for (let n = 0; n < 20; n++) {
      const r = sorteio(n), s = novasSaidas(false, r), antes = s[andar].ativa, depois = s[andar].proxima;
      const ev: [string, number][] = [];
      for (let t = 0; t < TROCA.minimo + TROCA.varia + 1 && ev.length < 2; t += 0.1) for (const e of atualizarSaidas(s, r, 0.1)) if (e.andar === andar) ev.push([e.evento, t]);
      expect(ev.map((e) => e[0])).toEqual(['avisa', 'troca']);
      expect(ev[1]![1] - ev[0]![1]).toBeCloseTo(TROCA.aviso, 0);
      expect(s[andar].ativa).toBe(depois);
      expect(depois).not.toBe(antes);
      expect(SAIDAS.filter((o, k) => andarEm(o.ponto) === andar && funciona(s, k))).toHaveLength(1);
    }
    const primeira = novasSaidas(true, sorteio(2));
    for (let t = 0; t < 3600; t++) expect(atualizarSaidas(primeira, sorteio(2), 1).filter((e) => e.andar === 1)).toEqual([]);
    expect(primeira[1].ativa).toBe(0);
  });
});

describe('garagem', () => {
  it('comprar põe em uso no lugar do kit; depois, vai para a mochila', () => {
    const c = novaCasa();
    expect(comprar(c, oferta('mochila-C'))).toBe('sem dinheiro');
    c.dinheiro = 15000;
    expect(comprar(c, oferta('mochila-C'))).toBe('em uso');
    expect([c.jogador.mochila.largura, c.jogador.mochila.altura, quantos(c.jogador, 'curativo')]).toEqual([7, 5, 1]);
    expect(comprar(c, oferta('corpo-B'))).toBe('em uso');
    expect(comprar(c, oferta('corpo-C'))).toBe('na mochila');
    expect(comprar(c, oferta('curativo'))).toBe('na mochila');
    expect(c.dinheiro).toBe(15000 - 1300 - 8000 - 1500 - 500);
  });
  it('dá para tirar a peça de uso e guardar, e o kit não ocupa lugar', () => {
    const c = novaCasa();
    c.dinheiro = 9000;
    comprar(c, oferta('corpo-B'));
    expect(desequipar(c, 'corpo')).toBe(true);
    expect(c.jogador.equipado.corpo!.nivel).toBe('Kit');
    expect(desequipar(c, 'corpo')).toBe(false);
    const p = c.deposito.grade.pilhas[0]!;
    expect(equipar(c.jogador, c.deposito.grade, p).ok).toBe(true);
    limparKit(c);
    expect(c.deposito.grade.pilhas.length).toBe(0);
    expect(c.jogador.equipado.corpo!.nivel).toBe('B');
  });
  it('o depósito cresce e mantém o que tinha', () => {
    const c = novaCasa();
    guardar(c.deposito.grade, { item: pequeno('C'), n: 2 });
    expect(melhorarDeposito(c)).toBe(false);
    c.dinheiro = 10000;
    expect(melhorarDeposito(c)).toBe(true);
    expect([c.deposito.grade.altura, c.deposito.grade.pilhas.length, c.dinheiro]).toEqual([DEPOSITO[1]!.grade[1], 1, 0]);
    expect(melhorarDeposito(c)).toBe(false);
  });
  it('voltar leva o dinheiro para a garagem; morrer perde tudo, menos o que ficou nela', () => {
    const c = novaCasa();
    guardar(c.jogador.mochila, { item: ITEM_DINHEIRO, n: 7000 });
    guardar(c.jogador.mochila, { item: pequeno('B'), n: 1 });
    expect(voltar(c, c.jogador)).toBe(7000);
    expect([c.dinheiro, dinheiroEm(c.jogador.mochila), c.jogador.mochila.pilhas.length]).toEqual([7000, 0, 2]);
    guardar(c.deposito.grade, { item: pequeno('A'), n: 1 });
    c.jogador.equipado.corpo = peca('corpo', 'A');
    morrer(c);
    expect([c.dinheiro, c.deposito.grade.pilhas.length, c.jogador.equipado.corpo!.nivel, c.jogador.mochila.pilhas.length]).toEqual([7000, 1, 'Kit', 1]);
  });
});

describe('gravação', () => {
  it('uma expedição pausada volta igual, com os itens ocultos ligados à grade', () => {
    const casa = novaCasa(), r = sorteio(5), recipientes = novosRecipientes(), quartos = novosQuartos();
    deixarCalmantes(recipientes, r);
    espalharLoot(recipientes, r);
    casa.jogador.equipado.fogo = peca('fogo', 'B');
    guardar(casa.jogador.mochila, { item: ITEM_DINHEIRO, n: 1234 });
    quartos[1]!.visitas = 1;
    const g: Gravacao = { versao: 1, casa, expedicao: { retomadas: 0, estado: { corpo: novoCorpo({ x: 1, z: 2 }), quartos, recipientes, vistas: ['saguao'], atencao: novaAtencao(), luta: novaLuta(), inimigos: novosInimigos(r), saidas: novasSaidas(false, r), giro: 1, tempo: 9 } } };
    const texto = paraTexto(g);
    const volta = deTexto(texto);
    expect(volta).toEqual(g);
    expect(paraTexto(volta)).toBe(texto);
    const cheio = volta.expedicao!.estado.recipientes.find((x) => x.ocultos.length)!;
    expect(cheio.grade.pilhas).toContain(cheio.ocultos[0]);
    expect(volta.casa.jogador.mochila.pilhas.at(-1)!.item).toBe(ITEM_DINHEIRO);
    expect(texto.length).toBeLessThan(140000);
  });
  it('uma expedição de antes de o hotel crescer acaba na garagem, sem perda', () => {
    const casa = novaCasa();
    guardar(casa.jogador.mochila, { item: ITEM_DINHEIRO, n: 900 });
    guardar(casa.jogador.mochila, { item: pequeno('B'), n: 1 });
    const texto = JSON.stringify({ ...JSON.parse(paraTexto({ versao: 1, casa })), expedicao: { retomadas: 0, estado: { inimigo: {} } } });
    const g = deTexto(texto);
    expect(g.expedicao).toBeUndefined();
    expect([g.casa.dinheiro, g.casa.jogador.mochila.pilhas.length]).toEqual([900, 2]);
  });
  it('recusa arquivo que não é do jogo', () => {
    for (const t of ['{}', '[]', 'oi', '{"versao":2}', 'null']) expect(() => deTexto(t)).toThrow();
    expect(() => itemPorId('nada/disso')).toThrow();
  });
});

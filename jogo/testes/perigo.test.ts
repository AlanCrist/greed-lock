import { describe, expect, it } from 'vitest';
import { CALMANTE, LIMITES, acalmar, atualizarAtencao, conferirRegras, estadoDoMapa, estrondo, nivelDaAtencao, novaAtencao, quebrarRegra } from '../src/regras/atencao';
import { caminho } from '../src/regras/caminho';
import { ESQUIVA, GOLPE, ITEM_MUNICAO, alcanca, atirar, atualizarLuta, curar, danoDoGolpe, darKit, esquivar, golpear, novaLuta, quantos, recarregar, reserva, sofrer, tomarCalmante, ITEM_CALMANTE } from '../src/regras/combate';
import { encosta } from '../src/regras/geometria';
import { MENSAGEIRO, atualizarInimigo, enxerga, ferir, novaVolta, novoMensageiro, type EventoDoInimigo, type Inimigo, type Mundo } from '../src/regras/inimigo';
import { CATALOGO, peca } from '../src/regras/itens';
import { CAIXAS_DAS_PAREDES, CAIXAS_DOS_MOVEIS, ESCONDERIJOS, areaEm } from '../src/regras/mapa';
import { guardar, novaMochila, novoJogador } from '../src/regras/mochila';
import { novoCorpo } from '../src/regras/movimento';
import { atualizarQuartos, novosQuartos, usarPorta } from '../src/regras/quartos';
import { CALMANTES, deixarCalmantes, deixarMalas, espalharLoot, novosRecipientes, sorteio } from '../src/regras/recipientes';

const DT = 1 / 60;
const mundo = (x: number, z: number, o: Partial<Mundo['jogador']> = {}): Mundo => ({
  jogador: { x, z, agachado: false, vivo: true, escondido: false, ...o }, quartos: novosQuartos(), ruidos: [], nivel: 'calmo', sabe: false, sorte: sorteio(4),
});
function roda(i: Inimigo, m: Mundo, segundos: number, cada?: (t: number) => void): EventoDoInimigo[] {
  const ev: EventoDoInimigo[] = [];
  for (let t = 0; t < segundos; t += DT) { cada?.(t); atualizarQuartos(m.quartos, m.jogador, DT); ev.push(...atualizarInimigo(i, m, DT)); }
  return ev;
}

describe('atenção do lugar', () => {
  it('cinco minutos tranquilos não tiram o hotel da calma, e loot raro acelera', () => {
    const passa = (m = novaMochila([8, 6])) => { const a = novaAtencao(); for (let t = 0; t < 300; t += DT) atualizarAtencao(a, m, 0.35, DT); return a; };
    const leve = passa();
    expect(nivelDaAtencao(leve)).toBe('calmo');
    const cheia = novaMochila([8, 6]);
    guardar(cheia, { item: CATALOGO.find((i) => i.nivel === 'S+' && i.largura === 1)!, n: 1 });
    expect(passa(cheia).base).toBeGreaterThan(leve.base * 2);
  });
  it('a primeira quebra já deixa o lugar atento, e ele não se acalma (D-189)', () => {
    for (const r of ['porta', 'repetir'] as const) {
      const a = novaAtencao();
      quebrarRegra(a, r);
      for (let t = 0; t < 60; t += DT) atualizarAtencao(a, novaMochila([6, 5]), 0, DT);
      expect(nivelDaAtencao(a)).toBe('atento');
      expect(estadoDoMapa(a.sanidade)).toBe('falha');
      quebrarRegra(a, 'porta');
      expect(estadoDoMapa(a.sanidade)).toBe('sumiu');
    }
  });
  it('o barulho é passageiro', () => {
    const a = novaAtencao();
    estrondo(a, 30);
    for (let t = 0; t < 15; t += DT) atualizarAtencao(a, novaMochila([6, 5]), 0, DT);
    expect(a.pico).toBe(0);
  });
  it('um erro avisa, mas não leva ao auge sozinho; três levam', () => {
    const a = novaAtencao();
    quebrarRegra(a, 'repetir');
    expect(a.aviso).toBe(1);
    expect(a.base).toBeLessThan(LIMITES.auge);
    quebrarRegra(a, 'repetir');
    quebrarRegra(a, 'repetir');
    expect(nivelDaAtencao(a)).toBe('auge');
    expect(a.sanidade).toBe(0);
  });
  it('porta esquecida conta uma vez, e não conta se for a do hotel ou se o jogador estiver perto', () => {
    const es = novosQuartos();
    const e = es[0]!;
    usarPorta(e, { x: 0, z: -4.2 });
    const conta = (x: number, z: number, s: number) => { let n = 0; for (let t = 0; t < s; t += DT) n += conferirRegras(es, [], { x, z }, DT).length; return n; };
    expect(conta(0, -4.2, 5)).toBe(0);
    expect(conta(-6.5, -6.5, 5)).toBe(0);
    expect(conta(0, 4, 1)).toBe(0);
    expect(conta(0, 4, 5)).toBe(1);
    expect(conta(0, 4, 5)).toBe(0);
    e.punida = false;
    e.dono = 'hotel';
    expect(conta(0, 4, 5)).toBe(0);
  });
});

describe('combate', () => {
  it('o golpe acerta uma vez, gasta fôlego e não acumula', () => {
    const l = novaLuta(), c = novoCorpo({ x: 0, z: 0 }), j = novoJogador();
    expect(golpear(l, c)).toBe(true);
    expect(golpear(l, c)).toBe(false);
    let impactos = 0;
    for (let t = 0; t < 1; t += DT) if (atualizarLuta(l, j, DT).impacto) impactos++;
    expect(impactos).toBe(1);
    expect(c.folego).toBeCloseTo(1 - GOLPE.folego);
  });
  it('a esquiva evita o golpe, e sem fôlego não sai', () => {
    const l = novaLuta(), c = novoCorpo({ x: 0, z: 0 }), j = novoJogador();
    expect(esquivar(l, c, 0, 1, 0)).toBe(true);
    expect([l.dx, l.dz].map((v) => Math.round(v * 100) / 100 + 0)).toEqual([1, 0]);
    expect(sofrer(j, l, 12)).toBe(0);
    for (let t = 0; t < ESQUIVA.duracao + ESQUIVA.descanso + 0.05; t += DT) atualizarLuta(l, j, DT);
    expect(sofrer(j, l, 12)).toBe(12);
    c.exausto = true;
    expect(esquivar(l, c, 0, 1, 0)).toBe(false);
  });
  it('a roupa reduz o dano', () => {
    const j = novoJogador();
    j.equipado.protecao = peca('protecao', 'A');
    expect(sofrer(j, novaLuta(), 12)).toBe(6);
  });
  it('o curativo leva tempo, cura 50 e se gasta', () => {
    const j = novoJogador(), l = novaLuta();
    darKit(j);
    expect(curar(l, j)).toBe(false);
    j.saude = 30;
    expect(curar(l, j)).toBe(true);
    for (let t = 0; t < 1.6; t += DT) atualizarLuta(l, j, DT);
    expect([j.saude, quantos(j, 'curativo')]).toEqual([80, 0]);
  });
  it('o calmante leva tempo, devolve sanidade e se gasta; o golpe interrompe (D-193)', () => {
    const j = novoJogador(), l = novaLuta(), a = novaAtencao();
    guardar(j.mochila, { item: ITEM_CALMANTE, n: 1 });
    expect(tomarCalmante(l, j, 100)).toBe(false);
    quebrarRegra(a, 'repetir');
    quebrarRegra(a, 'repetir');
    const antes = a.base;
    expect(tomarCalmante(l, j, a.sanidade)).toBe(true);
    sofrer(j, l, 1);
    expect([l.calmante, quantos(j, 'calmante')]).toEqual([0, 1]);
    tomarCalmante(l, j, a.sanidade);
    let vezes = 0;
    for (let t = 0; t < 2; t += DT) if (atualizarLuta(l, j, DT).acalmou) { acalmar(a); vezes++; }
    expect([vezes, a.sanidade, quantos(j, 'calmante'), a.base]).toEqual([1, 32 + CALMANTE, 0, antes]);
  });
  it('toda expedição tem calmantes em criados-mudos diferentes, o bastante para passar de 50 vindo do zero', () => {
    for (let s = 0; s < 200; s++) {
      const rs = novosRecipientes(), r = sorteio(s);
      deixarCalmantes(rs, r);
      espalharLoot(rs, r);
      const com = rs.filter((x) => x.grade.pilhas.some((p) => p.item.uso === 'calmante'));
      expect(com.map((x) => x.tipo)).toEqual(Array(CALMANTES).fill('criadoMudo'));
    }
    expect(CALMANTES * CALMANTE).toBeGreaterThan(50);
  });
  it('recarregar usa a caixa e guarda os tiros soltos', () => {
    const j = novoJogador(), l = novaLuta();
    j.equipado.fogo = peca('fogo', 'C');
    guardar(j.mochila, { item: ITEM_MUNICAO, n: 1 });
    expect([reserva(j), atirar(l, j), recarregar(l, j)]).toEqual([6, false, true]);
    for (let t = 0; t < 2.1; t += DT) atualizarLuta(l, j, DT);
    expect([j.tiros, reserva(j)]).toEqual([6, 0]);
    expect(atirar(l, j)).toBe(true);
    expect(j.tiros).toBe(5);
  });
  it('só alcança quem está na frente e perto', () => {
    expect(alcanca({ x: 0, z: 0 }, 0, { x: 0, z: -1.4 }, 1.55, 1)).toBe(true);
    expect(alcanca({ x: 0, z: 0 }, 0, { x: 0, z: 1.4 }, 1.55, 1)).toBe(false);
    expect(alcanca({ x: 0, z: 0 }, 0, { x: 0, z: -1.7 }, 1.55, 1)).toBe(false);
  });
});

describe('Mensageiro', () => {
  it('os caminhos ligam a ronda e os quartos sem atravessar nada', () => {
    const pontos = [...novaVolta(() => 0), ...novaVolta(() => 0.9), ...ESCONDERIJOS.map((e) => e.ponto)];
    for (const a of pontos) for (const b of pontos) {
      if (a === b || (a.x === b.x && a.z === b.z)) continue;
      const c = caminho(a, b);
      expect(c.length).toBeGreaterThan(0);
      expect(Math.hypot(c.at(-1)!.x - b.x, c.at(-1)!.z - b.z)).toBeLessThan(0.3);
      for (const p of c) expect([...CAIXAS_DAS_PAREDES, ...CAIXAS_DOS_MOVEIS].some((s) => encosta(p, 0.27, s))).toBe(false);
    }
  });
  it('a volta confere os quatro quartos, bate antes de entrar, passa pelo Saguão e deixa as portas fechadas', () => {
    for (let s = 0; s < 12; s++) {
      const i = novoMensageiro();
      const m = { ...mundo(-50, -50, { vivo: false }), sorte: sorteio(s) };
      const areas = new Set<string>();
      const ev = roda(i, m, 150, () => areas.add(areaEm(i)?.id ?? ''));
      expect([...areas].filter((a) => a.startsWith('quarto')).length).toBe(4);
      expect(areas.has('saguao')).toBe(true);
      expect(ev.indexOf('bateu na porta')).toBeLessThan(ev.indexOf('abriu a porta'));
      // uma batida por visita: ele já ficou preso abrindo e fechando a mesma porta
      expect(ev.filter((e) => e === 'bateu na porta').length).toBeLessThanOrEqual(8);
      expect(m.quartos.filter((q) => q.aberta).length).toBeLessThanOrEqual(1);
    }
  });
  it('de longe demora a perceber, e antes estranha (D-188)', () => {
    const quanto = (dist: number) => {
      const i = novoMensageiro();
      Object.assign(i, { x: 0, z: -13, giro: Math.PI, espera: 60 });
      let t = 0;
      const ev: EventoDoInimigo[] = [];
      while (!ev.includes('percebeu') && t < 20) { i.x = 0; i.z = -13; ev.push(...atualizarInimigo(i, mundo(0, -13 + dist), DT)); t += DT; }
      expect(ev[0]).toBe('estranhou');
      return t;
    };
    expect(quanto(8)).toBeGreaterThan(3);
    expect(quanto(2)).toBeLessThan(1);
  });
  it('escondido, o jogador escapa da ronda no quarto (D-188)', () => {
    for (let s = 0; s < 20; s++) {
      const e = ESCONDERIJOS.find((o) => o.area === 'quarto-101')!;
      const ev = roda(novoMensageiro(), { ...mundo(e.ponto.x, e.ponto.z, { escondido: true }), sorte: sorteio(s) }, 120);
      expect(ev).toContain('bateu na porta');
      expect(ev).not.toContain('percebeu');
      expect(ev).not.toContain('achou no armário');
    }
  });
  it('os armários de serviço têm lugar na frente, na mesma área', () => {
    expect(new Set(ESCONDERIJOS.map((e) => e.area)).size).toBe(6);
    for (const e of ESCONDERIJOS) {
      expect(areaEm(e.ponto)?.id).toBe(e.area);
      expect([...CAIXAS_DAS_PAREDES, ...CAIXAS_DOS_MOVEIS].some((s) => encosta(e.ponto, 0.28, s))).toBe(false);
    }
  });
  it('um golpe o empurra para trás', () => {
    const i = Object.assign(novoMensageiro(), { x: 0, z: -7, situacao: 'persegue' as const });
    ferir(i, 1, { x: 0, z: -6 });
    roda(i, mundo(0, -6, { vivo: false }), 0.3);
    expect(i.z).toBeLessThan(-7.1);
  });
  it('não vê através da parede, nem o agachado atrás do balcão', () => {
    expect(enxerga({ x: 0, z: -4.2 }, mundo(-5, -4.2))).toBe(false);
    expect(enxerga({ x: 0, z: 4 }, mundo(-5.3, 4))).toBe(true);
    expect(enxerga({ x: 0, z: 4 }, mundo(-5.3, 4, { agachado: true }))).toBe(false);
  });
  it('percebe, avisa antes de bater e acerta quem fica parado', () => {
    const i = novoMensageiro();
    const ev = roda(i, mundo(0, -8.5), 8);
    expect(ev.slice(0, 2)).toEqual(['estranhou', 'percebeu']);
    expect(ev.indexOf('prepara')).toBeLessThan(ev.indexOf('golpe'));
    expect(ev).toContain('acertou');
  });
  it('quem sai do caminho durante o aviso não leva o golpe', () => {
    const i = novoMensageiro();
    const m = mundo(0, -10.5);
    const ev = roda(i, m, 4, () => { if (i.situacao === 'prepara' && i.tempo < 0.35) m.jogador.z = Math.min(-7, m.jogador.z + 7 * DT); });
    expect(ev.slice(0, ev.indexOf('golpe') + 2)).not.toContain('acertou');
  });
  it('segue o jogador pela porta: bate e abre', () => {
    const i = novoMensageiro();
    const m = mundo(-1.2, -9.8);
    roda(i, m, 1.2);
    Object.assign(m.jogador, { x: -5, z: -9.8 });
    const ev = roda(i, m, 6);
    expect(ev).toContain('bateu na porta');
    expect(ev).toContain('abriu a porta');
    expect(m.quartos.find((q) => q.quarto.numero === 103)!.dono).toBe('hotel');
  });
  it('ouve a corrida e vai ver, e desiste se não achar ninguém', () => {
    const i = novoMensageiro();
    const m = mundo(-6, -2);
    m.ruidos = [{ x: 0, z: -7, raio: 8 }];
    atualizarInimigo(i, m, DT);
    expect(i.situacao).toBe('investiga');
    m.ruidos = [];
    roda(i, m, 15);
    expect(i.situacao).toBe('ronda');
  });
  it('o esconderijo às vezes falha (D-145)', () => {
    let achou = 0;
    for (let s = 0; s < 200; s++) {
      const i = novoMensageiro();
      Object.assign(i, { x: -4, z: -9.8, situacao: 'persegue', semVer: 2, destino: { x: -4.5, z: -9.8 }, espera: 0 });
      const m = { ...mundo(-4.6, -8.2, { escondido: true }), sorte: sorteio(s) };
      if (roda(i, m, 12).includes('achou no armário')) achou++;
    }
    expect(achou / 200).toBeGreaterThan(0.2);
    expect(achou / 200).toBeLessThan(0.5);
  });
  it('com o kit, morre em 4 golpes e deixa as malas', () => {
    const i = novoMensageiro();
    const golpe = () => ferir(i, danoDoGolpe(novoJogador()), { x: 0, z: 0 });
    expect([golpe(), golpe(), golpe(), golpe()]).toEqual([false, false, false, true]);
    expect(atualizarInimigo(i, mundo(0, -12), DT)).toEqual([]);
    const rs = novosRecipientes();
    deixarMalas(rs, i, sorteio(1));
    expect(rs.at(-1)!.tipo).toBe('malas');
    expect(rs.at(-1)!.grade.pilhas.length).toBeGreaterThan(0);
  });
  it('com a sanidade em zero, sabe onde o jogador está', () => {
    const i = novoMensageiro();
    const ev = roda(i, { ...mundo(4, 8), sabe: true }, 12);
    expect(ev).toContain('prepara');
    expect(MENSAGEIRO.persegue).toBeLessThan(4.3);
  });
});

import { describe, expect, it } from 'vitest';
import { nivelDaAtencao, novaAtencao } from '../src/regras/atencao';
import { caminho } from '../src/regras/caminho';
import { cobrar, vendavel } from '../src/regras/venda';
import { morrer, novaCasa, voltar } from '../src/regras/casa';
import { ITEM_MAQUETE, NO_COFRE_FINAL, bilhetePerto, encherGerencia, novoFinal } from '../src/regras/fundo';
import { encosta } from '../src/regras/geometria';
import { deTexto, paraTexto } from '../src/regras/gravacao';
import { atualizarInimigo, camareiraDoFundo, mensageiroDoFundo, novoHospede, type Inimigo, type Mundo } from '../src/regras/inimigo';
import { AREAS, BILHETES, ESCADAS, GERENCIA, MOVEIS, SOLIDOS, ZEROS, andarEm, areaEm, placaDe } from '../src/regras/mapa';
import { guardar, tirar } from '../src/regras/mochila';
import { atualizarQuartos, novosQuartos } from '../src/regras/quartos';
import { novosRecipientes, recipientePerto, sorteio } from '../src/regras/recipientes';
import { SAIDAS, funciona, novasSaidas } from '../src/regras/saidas';

const DT = 1 / 30;
const CHEGADA = ESCADAS.find((e) => andarEm(e.chega) === 3)!.chega;
const cheia = (s = 1, emCasa = false) => { const rs = novosRecipientes(); encherGerencia(rs, sorteio(s), emCasa); return rs; };

describe('cofre final', () => {
  it('o código tem quatro números, muda a cada expedição, e o bilhete muda de lugar', () => {
    const f = Array.from({ length: 200 }, (_, s) => novoFinal(sorteio(s)));
    for (const { codigo } of f) expect(codigo).toMatch(/^\d{4}$/);
    expect(new Set(f.map((o) => o.codigo)).size).toBeGreaterThan(190);
    expect(new Set(f.map((o) => o.bilhete)).size).toBe(BILHETES.length);
  });
  it('todo bilhete se alcança e se lê do corredor ou da Gerência, e não através da parede', () => {
    BILHETES.forEach((b, bilhete) => {
      const f = { codigo: '0000', bilhete, lido: false };
      // o lugar livre mais perto, do lado de quem lê
      const de = [0.5, 0.7, 0.9, 1.1, 1.3].map((d) => ({ x: b.x + Math.sin(b.giro) * d, z: b.z + Math.cos(b.giro) * d })).find((p) => !SOLIDOS[3].some((s) => encosta(p, 0.28, s)))!;
      expect(de, String(bilhete)).toBeDefined();
      expect(bilhetePerto(f, de, b.giro), String(bilhete)).toBe(b);
      expect(bilhetePerto(f, de, b.giro + Math.PI)).toBeUndefined();
      const c = caminho(CHEGADA, de);
      expect(Math.hypot(c.at(-1)!.x - de.x, c.at(-1)!.z - de.z)).toBeLessThan(0.3);
      expect(['gerencia', ...ZEROS.map((a) => a.id)]).toContain(areaEm(b)!.id);
      const atras = { x: b.x - Math.sin(b.giro) * 0.6, z: b.z - Math.cos(b.giro) * 0.6 };
      if (b.y > 1) expect(bilhetePerto(f, atras, b.giro + Math.PI)).toBeUndefined();
    });
  });
  it('tem um item, quase sempre S+, e começa lacrado', () => {
    const conta: Record<string, number> = {}, N = 3000;
    for (let s = 0; s < N; s++) {
      const c = cheia(s).find((r) => r.tipo === 'cofreFinal')!;
      expect(c.lacrado).toBe(true);
      expect(c.grade.pilhas).toHaveLength(1);
      const n = c.grade.pilhas[0]!.item.nivel;
      conta[n] = (conta[n] ?? 0) + 100 / N;
    }
    for (const [n, v] of Object.entries(NO_COFRE_FINAL)) expect(Math.abs((conta[n] ?? 0) - v), n).toBeLessThan(3);
  });
  it('o cofre, a maquete e a escrivaninha têm lugar na frente', () => {
    const rs = cheia();
    for (const tipo of ['cofreFinal', 'pedestal', 'escrivaninha'] as const) {
      const m = MOVEIS.find((o) => o.tipo === tipo)!, g = m.frente ?? Math.PI, d = 0.45 + Math.abs(Math.sin(g) > 0.5 ? m.largura : m.profundidade) / 2;
      const p = { x: m.x - Math.sin(g) * d, z: m.z - Math.cos(g) * d };
      expect(SOLIDOS[3].some((s) => encosta(p, 0.28, s)), tipo).toBe(false);
      expect(recipientePerto(rs, p, g + Math.PI)?.tipo).toBe(tipo);
    }
  });
});

describe('maquete', () => {
  const comMaquete = () => { const c = novaCasa(), rs = cheia(), p = rs.find((r) => r.tipo === 'pedestal')!; c.jogador.mochila.pilhas = []; expect(guardar(c.jogador.mochila, p.grade.pilhas[0]!)).toBe(0); tirar(p.grade, p.grade.pilhas[0]!); return c; };
  it('não se vende, o hotel não a cobra, e fica exposta ao voltar para casa', () => {
    const c = comMaquete();
    expect(vendavel(ITEM_MAQUETE)).toBe(false);
    expect(cobrar(c.jogador.mochila, sorteio(1))).toEqual([]);
    voltar(c, c.jogador);
    expect([c.maquete, c.jogador.mochila.pilhas.length]).toEqual([true, 0]);
    expect(cheia(1, true).some((r) => r.tipo === 'pedestal')).toBe(false);
  });
  it('quem morre com ela a encontra de novo no fundo', () => {
    const c = comMaquete();
    morrer(c);
    expect(c.maquete).toBeUndefined();
    expect(cheia(2, !!c.maquete).some((r) => r.tipo === 'pedestal' && r.grade.pilhas[0]!.item === ITEM_MAQUETE)).toBe(true);
  });
  it('a gravação guarda a maquete na mochila, o que já está em casa e quem chegou ao fundo', () => {
    const c = Object.assign(comMaquete(), { fundo: true });
    const g = deTexto(paraTexto({ versao: 1, casa: c }));
    expect(g.casa.jogador.mochila.pilhas[0]!.item).toBe(ITEM_MAQUETE);
    expect(g.casa.fundo).toBe(true);
  });
});

describe('o andar do fundo', () => {
  it('uma das duas saídas funciona', () => {
    for (let s = 0; s < 20; s++) { const e = novasSaidas(false, sorteio(s)); expect(SAIDAS.filter((o, i) => andarEm(o.ponto) === 3 && funciona(e, i))).toHaveLength(1); }
  });
  it('os números têm três algarismos, e a Gerência está sempre no auge', () => {
    expect([placaDe(4), placaDe(203)]).toEqual(['004', '203']);
    expect([nivelDaAtencao(novaAtencao()), nivelDaAtencao(novaAtencao(), GERENCIA.id)]).toEqual(['calmo', 'auge']);
  });
  const roda = (i: Inimigo, m: Mundo, segundos: number, cada?: () => void) => { for (let t = 0; t < segundos; t += DT) { atualizarQuartos(m.quartos, m.jogador, DT); atualizarInimigo(i, m, DT); cada?.(); } };
  const mundo = (s: number): Mundo => ({ jogador: { x: 0, z: -50, agachado: false, vivo: false, escondido: false }, quartos: novosQuartos(), ruidos: [], nivel: 'calmo', sabe: false, sorte: sorteio(s), inteiro: true });
  it('o Mensageiro e a Camareira percorrem o corredor inteiro e nunca ficam presos', () => {
    for (let s = 0; s < 3; s++) for (const novo of [mensageiroDoFundo, camareiraDoFundo]) {
      const i = novo(), areas = new Set<string>();
      let parado = 0, maior = 0, antes = { x: i.x, z: i.z };
      roda(i, mundo(s), 240, () => { areas.add(areaEm(i)?.id ?? 'fora'); parado = Math.hypot(i.x - antes.x, i.z - antes.z) < 0.001 ? parado + DT : 0; maior = Math.max(maior, parado); antes = { x: i.x, z: i.z }; });
      for (const a of ZEROS) expect(areas.has(a.id), `${i.tipo} em ${a.id}`).toBe(true);
      expect(areas.has('fora')).toBe(false);
      expect([...areas].some((a) => a.startsWith('quarto'))).toBe(i.tipo === 'mensageiro');
      expect(maior).toBeLessThan(12);
    }
  });
  it('todos ali são mais fortes, e o Hóspede ouve de qualquer quarto', () => {
    expect(mensageiroDoFundo().saude).toBeGreaterThan(3 * 0.99 * novoHospede(1).saude / novoHospede(201).saude);
    for (const q of AREAS.filter((a) => a.id.startsWith('quarto-00') || /^quarto-\d$/.test(a.id))) {
      const i = novoHospede(Number(q.id.slice(7))), m = mundo(1);
      expect(areaEm(i)?.id).toBe(q.id);
      const { porta, lado } = m.quartos.find((o) => o.quarto.id === q.id)!.quarto;
      m.ruidos = [{ x: porta.x - lado * 1.2, z: porta.z, raio: 8 }];
      atualizarInimigo(i, m, DT);
      m.ruidos = [];
      let saiu = false;
      roda(i, m, 30, () => { saiu ||= areaEm(i)?.tipo === 'corredor'; });
      expect([saiu, areaEm(i)?.id], q.id).toEqual([true, q.id]);
    }
  });
});

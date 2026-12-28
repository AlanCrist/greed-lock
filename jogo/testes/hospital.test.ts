import { describe, expect, it } from 'vitest';
import { ALA, alaPerto, alasFechadas, atualizarAlas, novasAlas, painelPerto, pedirAla, type Alas } from '../src/regras/alas';
import { LIMITES, QUEBRA, nivelDaAtencao, novaAtencao, quebrarRegra } from '../src/regras/atencao';
import { caminho } from '../src/regras/caminho';
import { TAXA_DO_LUGAR, escolherLugar, novaCasa, voltar } from '../src/regras/casa';
import { ITEM_PRONTUARIO, encherFundo } from '../src/regras/fundo';
import { encosta } from '../src/regras/geometria';
import { HORA, LEITOS, atualizarHora, leitoPerto, novaHora, presente } from '../src/regras/hora';
import { NECROTERIO, PORTAS_DAS_ALAS } from '../src/regras/hospital';
import { atualizarInimigo, ferir, novoInterno, novoPlantao, type Inimigo, type Mundo } from '../src/regras/inimigo';
import { ANDARES_DO, AREAS, ESCADAS, ESCONDERIJOS, GUICHES, MOVEIS, SOLIDOS, andarEm, areaEm, inicioDo, lugarEm, quartosDo } from '../src/regras/mapa';
import { guardar } from '../src/regras/mochila';
import { PLANTAO, SONO, TODOS_OS_POSTOS, sortearPostos, voltaDoPlantao } from '../src/regras/plantao';
import { LUZ_ACESA, atualizarLuzes, atualizarQuartos, novosQuartos } from '../src/regras/quartos';
import { TEMAS, deixarCalmantes, espalharLoot, novosRecipientes, recipientePerto, sorteio } from '../src/regras/recipientes';
import { SAIDAS, novasSaidas } from '../src/regras/saidas';
import { SENHA, atualizarChamada, novaChamada, pegarSenha, type EventoDaChamada } from '../src/regras/senha';
import { encherTrancados, esconderChaves, trancarQuartos } from '../src/regras/tesouros';

const DT = 1 / 60;
const chegaEm = (de: { x: number; z: number }, a: { x: number; z: number }) => { if (Math.hypot(de.x - a.x, de.z - a.z) < 0.1) return 0; const c = caminho(de, a).at(-1); return c ? Math.hypot(c.x - a.x, c.z - a.z) : 99; };
const comeco = (z: number) => { const a = andarEm({ z }); return a === 4 ? inicioDo('hospital') : ESCADAS.find((e) => andarEm(e.chega) === a)!.chega; };

describe('o mapa', () => {
  it('tem três andares, 26 quartos e áreas sem sobreposição', () => {
    expect(quartosDo('hospital').map((q) => q.numero).sort()).toEqual([...Array.from({ length: 8 }, (_, i) => 301 + i), ...Array.from({ length: 12 }, (_, i) => 401 + i), ...Array.from({ length: 6 }, (_, i) => 501 + i)]);
    const as = AREAS.filter((a) => lugarEm({ z: a.z0 }) === 'hospital');
    as.forEach((a, i) => as.slice(i + 1).forEach((b) => expect(a.x0 < b.x1 - 0.01 && b.x0 < a.x1 - 0.01 && a.z0 < b.z1 - 0.01 && b.z0 < a.z1 - 0.01, `${a.id} e ${b.id}`).toBe(false)));
  });
  it('tudo o que se usa se alcança a pé', () => {
    const doHospital = <P extends { z: number }>(ps: readonly P[]) => ps.filter((p) => lugarEm(p) === 'hospital');
    const pontos = [
      ...doHospital(SAIDAS.map((s) => s.ponto)), ...doHospital(ESCADAS.flatMap((e) => [e.ponto, e.chega])), ...doHospital(ESCONDERIJOS.map((e) => e.ponto)),
      ...doHospital(GUICHES).map((g) => ({ x: g.x - Math.sin(g.giro) * 0.9, z: g.z - Math.cos(g.giro) * 0.9 })), ...TODOS_OS_POSTOS, ...PLANTAO.map((p) => p.em),
    ];
    for (const p of pontos) {
      expect(chegaEm(comeco(p.z), p), JSON.stringify(p)).toBeLessThan(0.35);
      expect(SOLIDOS[andarEm(p)].some((s) => encosta(p, 0.27, s)), `livre em ${JSON.stringify(p)}`).toBe(false);
    }
  });
  it('de todo leito se sai para um lugar livre, ao lado do caminho', () => {
    // a grade do caminho tem 25 cm: entre duas macas, ela pode parar um passo antes
    for (const { sai: p } of LEITOS) { expect(chegaEm(comeco(p.z), p), JSON.stringify(p)).toBeLessThan(1); expect(SOLIDOS[andarEm(p)].some((s) => encosta(p, 0.28, s)), JSON.stringify(p)).toBe(false); }
  });
  it('todo recipiente tem de onde ser aberto', () => {
    const rs = novosRecipientes('hospital');
    expect(rs.length).toBe(MOVEIS.filter((m) => m.tipo in TEMAS && lugarEm(m) === 'hospital').length);
    for (const r of [...rs, ...(() => { const f: typeof rs = []; encherFundo(f, sorteio(1), false, 'hospital'); return f; })()]) {
      const { x0, x1, z0, z1 } = r.caixa, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const lados = [0.3, 0.45, 0.7].flatMap((d) => [[x0 - d, cz], [x1 + d, cz], [cx, z0 - d], [cx, z1 + d], [cx - 0.4, z0 - d], [cx + 0.4, z0 - d]]).map(([x, z]) => ({ x: x!, z: z! }));
      expect(lados.some((p) => areaEm(p)?.id === r.area && !SOLIDOS[andarEm(p)].some((s) => encosta(p, 0.28, s)) && recipientePerto([r], p, Math.atan2(p.x - cx, p.z - cz)) === r && chegaEm(comeco(p.z), p) < 0.5), `${r.tipo} em ${cx}, ${cz}`).toBe(true);
    }
  });
  it('a ronda de cada um passa só por onde se pode andar', () => {
    for (const { tipo, em } of PLANTAO) for (let s = 0; s < 6; s++) {
      let de = em;
      for (const p of voltaDoPlantao(tipo, andarEm(em), em, sorteio(s))) { expect(andarEm(p)).toBe(andarEm(em)); expect(chegaEm(de, p), `${tipo} até ${JSON.stringify(p)}`).toBeLessThan(0.35); de = p; }
    }
  });
  it('em cada andar há mais de uma saída, e nenhum lugar recebe as do outro', () => {
    for (let n = 0; n < 20; n++) {
      const s = novasSaidas(false, sorteio(n), 'hospital');
      expect(Object.keys(s).map(Number)).toEqual([4, 5, 6]);
      for (const a of ANDARES_DO.hospital) { expect(andarEm(SAIDAS[s[a].ativa]!.ponto)).toBe(a); expect(andarEm(SAIDAS[s[a].proxima]!.ponto)).toBe(a); }
    }
  });
  it('as chaves, o loot, os cofres e o fundo ficam no hospital', () => {
    let itens = 0;
    for (let n = 0; n < 30; n++) {
      const r = sorteio(n), es = novosQuartos('hospital'), rs = novosRecipientes('hospital');
      trancarQuartos(es, r, []);
      expect(es.filter((e) => e.tranca).map((e) => `${e.tranca} ${Math.floor(e.quarto.numero / 100)}`).sort()).toEqual(['A 3', 'A 3', 'S 4', 'S 4', 'S+ 5']);
      deixarCalmantes(rs, r, 'hospital');
      esconderChaves(rs, r, ANDARES_DO.hospital);
      for (const a of ANDARES_DO.hospital) espalharLoot(rs, r, a);
      encherTrancados(rs, es, r);
      encherFundo(rs, r, false, 'hospital');
      const tudo = rs.flatMap((x) => x.grade.pilhas.map((p) => p.item));
      itens += tudo.length;
      expect(tudo).toContain(ITEM_PRONTUARIO);
      for (const i of tudo) if (!i.peca && !i.uso && !i.id.startsWith('unico')) expect(i.lugar, i.id).toBe('hospital');
      expect(rs.find((x) => x.tipo === 'gavetaFinal')!.lacrado).toBe(true);
    }
    expect(itens / 30).toBeGreaterThan(120);
  });
});

describe('a primeira regra: a senha', () => {
  const ate = (c: ReturnType<typeof novaChamada>, quer: EventoDaChamada, mexe: (fase: string) => boolean = () => false, max = 200) => { const evs: EventoDaChamada[] = []; for (let t = 0; t < max; t += DT) { const e = atualizarChamada(c, mexe(c.fase), sorteio(3), DT); if (e) evs.push(e); if (e === quer) return evs; } return evs; };
  it('avisa antes, e quem fica parado não quebra nada', () => {
    const c = novaChamada(sorteio(1));
    expect(ate(c, 'acabou', (f) => f !== 'parado')).toEqual(['avisa', 'chama', 'acabou']);
  });
  it('mexer-se quebra a regra uma vez só por chamada, depois de uma folga', () => {
    const c = novaChamada(sorteio(1));
    ate(c, 'chama');
    expect(atualizarChamada(c, true, sorteio(1), SENHA.folga / 2)).toBeUndefined();
    expect(ate(c, 'acabou', () => true)).toEqual(['quebrou', 'acabou']);
  });
  it('com uma senha na mão, espera três chamadas, e na sua vez tem 15 segundos', () => {
    const c = novaChamada(sorteio(5)), minha = pegarSenha(c);
    const evs = ate(c, 'sua vez');
    expect(c.numero).toBe(minha);
    expect(evs.filter((e) => e === 'chama')).toHaveLength(SENHA.naFrente - 1);
    // mexer-se na própria vez é permitido
    expect(ate(c, 'perdeu a vez', () => true)).toEqual(['perdeu a vez']);
    expect(c.minha).toBeUndefined();
  });
  it('depois do 999 vem o 1', () => { const c = novaChamada(sorteio(1)); c.numero = 998; expect(pegarSenha(c)).toBe(2); ate(c, 'sua vez'); expect(c.numero).toBe(2); });
});

describe('as alas', () => {
  const abertaSo = (i: number): Alas => ({ aberta: i, abertura: [0, 1, 2].map((k) => (k === i ? 1 : 0)), passa: [0, 0, 0] });
  it('o painel abre uma e tranca as outras, e nenhuma se fecha em cima de alguém', () => {
    const a = abertaSo(0), noVao = [{ x: PORTAS_DAS_ALAS[0]!.x, z: PORTAS_DAS_ALAS[0]!.z }];
    expect(pedirAla(a, 0)).toBe(false);
    expect(pedirAla(a, 2)).toBe(true);
    for (let t = 0; t < ALA.troca + 1; t += DT) atualizarAlas(a, noVao, DT);
    expect(a.abertura[2]).toBe(1);
    expect(a.abertura[0]).toBe(1);
    for (let t = 0; t < 1; t += DT) atualizarAlas(a, [], DT);
    expect(alasFechadas(a)).toHaveLength(2);
  });
  it('de dentro, a barra abre por um instante', () => {
    const a = abertaSo(1), p = { x: -6.8, z: -304.5 };
    expect(alaPerto(a, p, -Math.PI / 2)).toEqual({ ala: 0, dentro: true });
    expect(alaPerto(a, { x: -5.2, z: -304.5 }, Math.PI / 2)).toEqual({ ala: 0, dentro: false });
    a.passa[0] = ALA.barra;
    for (let t = 0; t < 1; t += DT) atualizarAlas(a, [], DT);
    expect(alaPerto(a, p, -Math.PI / 2)).toBeUndefined();
    for (let t = 0; t < 5; t += DT) atualizarAlas(a, [], DT);
    expect(a.abertura[0]).toBe(0);
  });
  it('o painel se usa dos dois lados do balcão, e uma ala sempre está aberta', () => {
    expect(painelPerto({ x: 0, z: -303.2 }, 0)).toBe(true);
    expect(painelPerto({ x: 0, z: -305.8 }, Math.PI)).toBe(true);
    expect(painelPerto({ x: 0, z: -303.2 }, Math.PI)).toBe(false);
    for (let n = 0; n < 20; n++) { const a = novasAlas(sorteio(n)); expect(a.abertura[a.aberta]).toBe(1); expect(alasFechadas(a)).toHaveLength(2); }
  });
});

const mundo = (x: number, z: number, o: Partial<Mundo['jogador']> = {}, m: Partial<Mundo> = {}): Mundo => ({ jogador: { x, z, agachado: false, vivo: true, escondido: false, ...o }, quartos: novosQuartos('hospital'), ruidos: [], nivel: 'calmo', sabe: false, sorte: sorteio(2), ...m });
const roda = (i: Inimigo, m: Mundo, s: number, cada: (t: number) => void = () => {}) => { const evs: string[] = []; for (let t = 0; t < s; t += DT) { cada(t); evs.push(...atualizarInimigo(i, m, DT)); } return evs; };

describe('a segunda regra: os internos', () => {
  const posto = { x: 9.4, z: -221.7, giro: 0 };
  const passos = (raio: number, d: number, s: number) => { const i = novoInterno(posto), m = mundo(posto.x, posto.z + d); m.ruidos = [{ x: posto.x, z: posto.z + d, raio }]; return { i, evs: roda(i, m, s) }; };
  it('dormem de pé e não veem ninguém', () => {
    const i = novoInterno(posto);
    expect(roda(i, mundo(posto.x, posto.z - 1.2), 10)).toEqual([]);
    expect(i.dorme).toBe(true);
  });
  it('passos agachados não acordam; correr por perto murmura e acorda; de longe, não', () => {
    expect(passos(1.2, 1.6, 6).evs).toEqual([]);
    expect(passos(8, 2, 4).evs.slice(0, 2)).toEqual(['murmurou', 'acordou']);
    expect(passos(8, 11, 6).evs).toEqual([]);
  });
  it('dois estrondos por perto acordam, e no silêncio o sono volta a ser fundo', () => {
    const i = novoInterno(posto), m = mundo(posto.x, posto.z + 3);
    m.ruidos = [{ x: posto.x, z: posto.z + 3, raio: 14, susto: true }];
    atualizarInimigo(i, m, DT);
    expect(i.dorme).toBe(true);
    m.ruidos = [];
    roda(i, m, 1 / SONO.some);
    expect(i.sono).toBe(0);
    m.ruidos = [{ x: posto.x, z: posto.z + 3, raio: 14, susto: true }];
    atualizarInimigo(i, m, DT);
    expect(atualizarInimigo(i, m, DT)).toContain('acordou');
  });
  it('acordado, persegue; quando o perde de vista, volta ao lugar e dorme', () => {
    const i = novoInterno(posto);
    ferir(i, 5, { x: posto.x, z: posto.z + 1 });
    expect(i.dorme).toBe(false);
    const m = mundo(posto.x, posto.z + 4);
    roda(i, m, 1);
    expect(['persegue', 'prepara', 'recupera', 'percebeu', 'atordoado']).toContain(i.situacao);
    m.jogador = { ...m.jogador, x: 0, z: -192, escondido: true };
    expect(roda(i, m, 60)).toContain('dormiu');
    expect(Math.hypot(i.x - posto.x, i.z - posto.z)).toBeLessThan(0.5);
  });
  it('não abre as portas das alas', () => {
    const i = novoInterno({ x: -11.9, z: -304.4, giro: 0 }), alas: Alas = { aberta: 1, abertura: [0, 1, 0], passa: [0, 0, 0] };
    Object.assign(i, { dorme: false, situacao: 'persegue' });
    roda(i, mundo(0, -301.4, {}, { alas, sabe: true }), 12);
    expect(i.x).toBeLessThan(-6);
    expect(alas.passa).toEqual([0, 0, 0]);
  });
  it('a expedição sorteia lugares sem repetir', () => { for (let n = 0; n < 20; n++) { const ps = sortearPostos(sorteio(n)); expect(ps).toHaveLength(16); expect(new Set(ps).size).toBe(16); } });
  it('acordar um custa mais que se mexer na chamada', () => {
    const a = novaAtencao();
    quebrarRegra(a, 'acordar');
    expect(a.sanidade).toBe(100 - QUEBRA.acordar.sanidade);
    expect(a.base).toBeGreaterThanOrEqual(LIMITES.atento);
    expect(nivelDaAtencao(novaAtencao(), NECROTERIO)).toBe('auge');
  });
});

describe('o plantão', () => {
  it('são três Maqueiros e dois Cirurgiões, mais fortes a cada andar', () => {
    const is = novoPlantao(sorteio(1));
    expect(is[0]!.tipo).toBe('maqueiro');
    expect(andarEm(is[0]!)).toBe(4);
    expect(is.filter((i) => i.tipo === 'maqueiro')).toHaveLength(3);
    expect(is.filter((i) => i.tipo === 'cirurgiao').map((i) => andarEm(i))).toEqual([5, 6]);
    const m = is.filter((i) => i.tipo === 'maqueiro').map((i) => i.saude);
    expect(m[0]!).toBeLessThan(m[1]!);
    expect(m[1]!).toBeLessThan(m[2]!);
  });
  it('a equipe abre as alas trancadas e deixa a porta aberta por um instante', () => {
    const i = novoPlantao(sorteio(1)).find((o) => o.tipo === 'cirurgiao')!, alas: Alas = { aberta: 0, abertura: [1, 0, 0], passa: [0, 0, 0] };
    const evs = roda(i, mundo(0, -192, {}, { alas }), 60, () => atualizarAlas(alas, [i], DT));
    expect(evs).toContain('abriu a ala');
    expect(i.z).toBeGreaterThan(-326);
  });
  it('a luz de um quarto acende ao entrar e fica acesa por 40 segundos', () => {
    const es = novosQuartos('hospital'), e = es[0]!;
    e.dentro = true;
    atualizarLuzes(es, DT);
    expect(e.luz).toBe(LUZ_ACESA);
    e.dentro = false;
    for (let t = 0; t < LUZ_ACESA + 0.1; t += DT) atualizarLuzes(es, DT);
    expect([e.luz, e.acesa]).toEqual([0, 0]);
  });
  it('o Cirurgião vai ao quarto de luz acesa e a apaga', () => {
    const i = novoPlantao(sorteio(1)).find((o) => o.tipo === 'cirurgiao' && andarEm(o) === 6)!, m = mundo(0, -192), e = m.quartos.find((q) => q.quarto.numero === 501)!;
    e.luz = 200; e.acesa = 1;
    const evs = roda(i, m, 100, () => { atualizarQuartos(m.quartos, m.jogador, DT); atualizarLuzes(m.quartos, DT); });
    expect(evs).toContain('apagou a luz');
    expect(e.luz).toBe(0);
  });
});

describe('a terceira regra: a hora de dormir', () => {
  const toca = () => { const h = novaHora(sorteio(1)); while (atualizarHora(h, false, sorteio(1), DT) !== 'toca'); return h; };
  const segue = (h: ReturnType<typeof toca>, deitado: (t: number) => boolean) => { for (let t = 0; t < 60; t += DT) { const e = atualizarHora(h, deitado(t), sorteio(1), DT); if (e) return [e, t] as const; } return undefined; };
  it('quem se deita a tempo ganha um presente; quem não se deita quebra a regra', () => {
    expect(segue(toca(), (t) => t > 10)![0]).toBe('dormiu');
    expect(segue(toca(), () => false)![0]).toBe('quebrou');
    expect(segue(toca(), (t) => t > HORA.prazo - 1)![0]).toBe('dormiu');
    // levantar antes recomeça a conta
    expect(segue(toca(), (t) => (t > 2 && t < 4) || t > 8)![1]).toBeGreaterThan(8 + HORA.deitado - 0.1);
  });
  it('de quase todo lugar há um leito a menos de 24 segundos andando', () => {
    for (const a of AREAS.filter((o) => lugarEm({ z: o.z0 }) === 'hospital' && o.tipo !== 'quarto' && o.ala === undefined)) {
      const p = { x: (a.x0 + a.x1) / 2, z: a.z1 - 0.7 }, d = Math.min(...LEITOS.filter((l) => andarEm(l) === andarEm(p)).map((l) => { const c = [p, ...caminho(p, l.sai)]; return c.slice(1).reduce((s, q, i) => s + Math.hypot(q.x - c[i]!.x, q.z - c[i]!.z), 0); }));
      expect(d, a.id).toBeLessThan(30);
    }
  });
  it('deita-se de frente para o leito, e o presente é A ou S do hospital', () => {
    for (const l of LEITOS) expect(leitoPerto(l.sai, Math.atan2(l.sai.x - l.x, l.sai.z - l.z)), JSON.stringify(l)).toBeDefined();
    for (let n = 0; n < 40; n++) { const i = presente(sorteio(n)); expect(['A', 'S']).toContain(i.nivel); expect(i.lugar).toBe('hospital'); }
  });
});

describe('a mesa de mapas', () => {
  it('pede a maquete e a taxa uma vez só, e não gasta a maquete', () => {
    const casa = novaCasa();
    expect(escolherLugar(casa, 'hospital')).toBe('sem o item');
    casa.maquete = true;
    expect(escolherLugar(casa, 'hospital')).toBe('sem dinheiro');
    casa.dinheiro = TAXA_DO_LUGAR + 5;
    expect(escolherLugar(casa, 'hospital')).toBe('liberado');
    expect([casa.dinheiro, casa.maquete, casa.destino]).toEqual([5, true, 'hospital']);
    expect(escolherLugar(casa, 'hotel')).toBe('escolhido');
    expect(escolherLugar(casa, 'hospital')).toBe('escolhido');
    expect(casa.dinheiro).toBe(5);
  });
  it('o prontuário fica exposto na garagem', () => {
    const casa = novaCasa(), j = casa.jogador;
    guardar(j.mochila, { item: ITEM_PRONTUARIO, n: 1 });
    voltar(casa, j);
    expect(casa.prontuario).toBe(true);
    expect(j.mochila.pilhas.some((p) => p.item === ITEM_PRONTUARIO)).toBe(false);
  });
});

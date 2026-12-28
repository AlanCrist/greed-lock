import { describe, expect, it } from 'vitest';
import { caminho } from '../src/regras/caminho';
import { encosta } from '../src/regras/geometria';
import { atualizarInimigo, novaCamareira, novoDancarino, novoMensageiro, voltaInteira, PISTA, type EventoDoInimigo, type Inimigo, type Mundo } from '../src/regras/inimigo';
import { AREAS, CORDAS, ESCADAS, FORA_DO_COMECO, INICIO, MOVEIS, SOLIDOS, andarEm, areaEm, avista, doAndar, inicioDo } from '../src/regras/mapa';
import { valorTotal } from '../src/regras/mochila';
import { atualizarQuartos, novosQuartos } from '../src/regras/quartos';
import { NO_COMECO, deixarCalmantes, espalharLoot, novosRecipientes, sorteio } from '../src/regras/recipientes';
import { SAIDAS } from '../src/regras/saidas';
import { novoComprador } from '../src/regras/venda';

const DT = 1 / 30;
const mundo = (x: number, z: number, o: Partial<Mundo['jogador']> = {}, s = 4): Mundo => ({
  jogador: { x, z, agachado: false, vivo: true, escondido: false, ...o }, quartos: novosQuartos(), ruidos: [], nivel: 'calmo', sabe: false, sorte: sorteio(s), inteiro: true,
});
function roda(i: Inimigo, m: Mundo, segundos: number, cada?: () => void): EventoDoInimigo[] {
  const ev: EventoDoInimigo[] = [];
  for (let t = 0; t < segundos; t += DT) { cada?.(); atualizarQuartos(m.quartos, m.jogador, DT); ev.push(...atualizarInimigo(i, m, DT)); }
  return ev;
}

describe('o hotel da etapa 5C', () => {
  it('na primeira expedição as cordas fecham tudo o que é novo, e só isso', () => {
    const L = 0.2, solidos = [...SOLIDOS[1], ...CORDAS], vistos = new Set<string>(), areas = new Set<string>(), fila = [[INICIO.x / L, INICIO.z / L]];
    while (fila.length) {
      const [i, j] = fila.pop()!.map(Math.round) as [number, number], p = { x: i * L, z: j * L }, k = `${i},${j}`;
      if (vistos.has(k) || solidos.some((c) => encosta(p, 0.28, c))) continue;
      vistos.add(k); areas.add(areaEm(p)?.id ?? 'fora');
      fila.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
    }
    expect([...areas].sort()).toEqual(doAndar(AREAS, 1).map((a) => a.id).filter((id) => !FORA_DO_COMECO.has(id)).sort());
    for (let s = 0; s < 40; s++) expect(FORA_DO_COMECO.has(novoComprador(0, sorteio(s), 1, true).area)).toBe(false);
  });
  it('as escadas e o elevador ligam os andares aos pares, e as saídas e escadas se alcançam a pé', () => {
    expect(ESCADAS.slice(0, 8).map((e) => [andarEm(e.ponto), andarEm(e.chega), areaEm(e.ponto)!.id, areaEm(e.chega)!.id])).toEqual([
      [1, 2, 'saguao', 'patamar-200'], [2, 1, 'patamar-200', 'saguao'], [1, 2, 'cozinha', 'lavanderia'], [2, 1, 'lavanderia', 'cozinha'],
      [2, 3, 'salao', 'patamar-000'], [3, 2, 'patamar-000', 'salao'], [2, 3, 'lavanderia', 'corredor-000-b'], [3, 2, 'corredor-000-b', 'lavanderia']]);
    for (const p of [...SAIDAS, ...ESCADAS].map((o) => o.ponto)) {
      const c = caminho(andarEm(p) === 1 ? INICIO : andarEm(p) === 4 ? inicioDo('hospital') : ESCADAS.find((e) => andarEm(e.chega) === andarEm(p))!.chega, p);
      expect(Math.hypot(c.at(-1)!.x - p.x, c.at(-1)!.z - p.z), JSON.stringify(p)).toBeLessThan(0.3);
    }
  });
  it('nenhum móvel entra em outro nem em uma parede', () => {
    const cs = MOVEIS.filter((m) => m.tipo !== 'corda' && m.tipo !== 'portaGiratoria').map((m) => ({ m, x0: m.x - m.largura / 2 + 0.02, x1: m.x + m.largura / 2 - 0.02, z0: m.z - m.profundidade / 2 + 0.02, z1: m.z + m.profundidade / 2 - 0.02 }));
    for (const a of cs) for (const b of SOLIDOS[andarEm(a.m)]) {
      const eu = Math.abs((b.x0 + b.x1) / 2 - a.m.x) < 1e-6 && Math.abs((b.z0 + b.z1) / 2 - a.m.z) < 1e-6;
      expect(!eu && b.y0 < a.m.altura && b.x0 < a.x1 && b.x1 > a.x0 && b.z0 < a.z1 && b.z1 > a.z0, `${a.m.tipo} em ${a.m.x}, ${a.m.z}`).toBe(false);
    }
  });
  it('o que se avista é recíproco e do mesmo andar', () => {
    for (const a of AREAS.filter((o) => o.tipo !== 'quarto')) for (const id of avista(a)) {
      const b = AREAS.find((o) => o.id === id)!;
      expect(avista(b), `${a.id} e ${id}`).toContain(a.id);
      expect(andarEm({ z: a.z0 })).toBe(andarEm({ z: b.z0 }));
    }
  });
});

describe('quem anda por lá', () => {
  it('o Mensageiro confere seis quartos, passa por todas as áreas da entrada e pula o do Hóspede', () => {
    expect(voltaInteira(sorteio(1))).toHaveLength(15);
    for (let s = 0; s < 4; s++) {
      const i = novoMensageiro(true), m = { ...mundo(-50, -50, { vivo: false }, s), ocupados: [105] };
      const areas = new Set<string>();
      let t = 0;
      roda(i, m, 260, () => { t += DT; areas.add(areaEm(i)?.id ?? ''); });
      for (const a of ['saguao', 'corredor-100', 'restaurante', 'cozinha', 'passagem-oeste', 'passagem']) expect(areas.has(a), a).toBe(true);
      expect(areas.has('quarto-105')).toBe(false);
      expect([...areas].filter((a) => a.startsWith('quarto')).length).toBeGreaterThanOrEqual(5);
      expect(m.quartos.filter((q) => q.aberta).length).toBeLessThanOrEqual(1);
    }
  });
  it('a Camareira às vezes vai até a Lavanderia e volta ao corredor', () => {
    const i = novaCamareira(), m = mundo(0, -57, { vivo: false }), areas: string[] = [];
    roda(i, m, 420, () => { const a = areaEm(i)?.id ?? ''; if (areas.at(-1) !== a) areas.push(a); });
    const la = areas.indexOf('lavanderia');
    expect(la).toBeGreaterThan(0);
    expect(areas.slice(la)).toContain('corredor-200-norte');
  });
  it('quem espera o Hóspede do Salão virar passa por trás dele, e quem fica na frente é visto', () => {
    const fica = (quando: (i: Inimigo) => boolean) => {
      const i = novoDancarino(), m = mundo(PISTA.x + 3.4, PISTA.z);
      let visto = false;
      for (let t = 0; t < 12; t += DT) {
        // só aparece quando o corpo está virado para o jogador: a cabeça olha para o outro lado
        m.jogador.vivo = quando(i);
        visto ||= atualizarInimigo(i, m, DT).includes('estranhou');
      }
      return visto;
    };
    expect(fica(() => true)).toBe(true);
    expect(fica((i) => Math.cos(i.giro + Math.PI / 2) > 0.3)).toBe(false);
  });
  it('ouve barulho, vai ver e volta a dançar no mesmo lugar', () => {
    const i = novoDancarino(), m = mundo(0, -57, { vivo: false });
    m.ruidos = [{ x: 0.5, z: -78.5, raio: 9 }];
    atualizarInimigo(i, m, DT);
    expect(i.situacao).toBe('investiga');
    m.ruidos = [];
    roda(i, m, 30);
    expect([i.situacao, Math.hypot(i.x - PISTA.x, i.z - PISTA.z) < 0.4]).toEqual(['ronda', true]);
  });
});

it('loot por lugar: valores para conferir o equilíbrio', () => {
  const N = 300, porArea = new Map<string, number>(), vazios = { 1: 0, 2: 0, 3: 0 };
  const soma = { comeco: 0, 1: 0, 2: 0, 3: 0 };
  for (let s = 0; s < N; s++) {
    const r = sorteio(s), rs = novosRecipientes();
    deixarCalmantes(rs, r); espalharLoot(rs, r); espalharLoot(rs, r, 2); espalharLoot(rs, r, 3);
    for (const x of rs) {
      const v = valorTotal(x.grade) / N, a = andarEm({ z: x.caixa.z0 }) as 1 | 2 | 3, k = x.area.replace(/-\d+$/, ['', ' da entrada', ' do meio', ' do fundo'][a]!);
      soma[a] += v; porArea.set(k, (porArea.get(k) ?? 0) + v);
      if (!x.grade.pilhas.length) vazios[a] += 1 / N;
    }
    const c = novosRecipientes().filter((x) => !FORA_DO_COMECO.has(x.area));
    espalharLoot(c, sorteio(s), 1, NO_COMECO.itens, NO_COMECO.comuns);
    soma.comeco += c.reduce((v, x) => v + valorTotal(x.grade), 0) / N;
  }
  console.log('loot médio', soma, 'vazios', vazios, Object.fromEntries([...porArea].map(([k, v]) => [k, Math.round(v)])));
  expect(soma[1]).toBeGreaterThan(soma.comeco);
  expect(soma[2]).toBeGreaterThan(soma[1] * 1.5);
  expect(soma[3]).toBeGreaterThan(soma[2]);
});

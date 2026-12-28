import { describe, expect, it } from 'vitest';
import { caixa, distanciaLivre, encosta } from '../src/regras/geometria';
import { ANDARES_DO, AREAS, CAIXAS_DAS_PAREDES, CAIXAS_DOS_MOVEIS, ESCADAS, INICIO, PORTA, QUARTOS, SOLIDOS, andarEm, areaEm, doAndar, type Andar, inicioDo, lugarEm, quartosDo } from '../src/regras/mapa';
import { FOLEGO, VELOCIDADE, barulho, mover, novoCorpo, rapidez, type Comando } from '../src/regras/movimento';
import { comLuz, atualizarQuartos, novosQuartos, portaPerto, portasFechadas, usarPorta } from '../src/regras/quartos';

const ANDARES = ANDARES_DO.hotel;

const parado: Comando = { frente: 0, lado: 0, correr: false, agachar: false };
const frente: Comando = { ...parado, frente: 1 };
const correr: Comando = { ...frente, correr: true };
const DT = 1 / 60;
const fixos = [...CAIXAS_DAS_PAREDES, ...CAIXAS_DOS_MOVEIS];

describe('movimento', () => {
  it('chega à velocidade de cada modo', () => {
    for (const [cmd, v] of [[frente, VELOCIDADE.andando], [correr, VELOCIDADE.correndo], [{ ...correr, agachar: true }, VELOCIDADE.agachado]] as const) {
      const c = novoCorpo({ x: 0, z: 0 });
      for (let i = 0; i < 60; i++) mover(c, cmd, 0, DT, []);
      expect(rapidez(c)).toBeCloseTo(v, 1);
    }
  });
  it('na diagonal não é mais rápido', () => {
    const c = novoCorpo({ x: 0, z: 0 });
    for (let i = 0; i < 60; i++) mover(c, { ...frente, lado: 1 }, 0, DT, []);
    expect(rapidez(c)).toBeCloseTo(VELOCIDADE.andando, 1);
  });
  it('não atravessa parede, nem correndo com o jogo travando', () => {
    for (const dt of [DT, 0.05, 0.25]) {
      const c = novoCorpo({ x: 0, z: 0 });
      for (let t = 0; t < 4; t += dt) mover(c, correr, 0, dt, [caixa(0, -3, 10, 0.2)]);
      expect(c.z).toBeGreaterThan(-2.9);
    }
  });
  it('desliza ao longo da parede', () => {
    const c = novoCorpo({ x: 0, z: 0 });
    for (let i = 0; i < 120; i++) mover(c, { ...frente, lado: 1 }, 0, DT, [caixa(0, -1, 40, 0.2)]);
    expect(c.x).toBeGreaterThan(2);
  });
  it('esgota o fôlego, para de correr e só volta depois de recuperar', () => {
    const c = novoCorpo({ x: 0, z: 0 });
    for (let t = 0; t < 1 / FOLEGO.gastoCorrendo + 0.1; t += DT) mover(c, correr, 0, DT, []);
    expect(c.exausto).toBe(true);
    expect(c.correndo).toBe(false);
    for (let t = 0; t < 3; t += DT) mover(c, correr, 0, DT, []);
    expect(c.exausto || c.folego < 1).toBe(true);
  });
  it('agachado faz menos barulho que andando, e correndo faz mais', () => {
    const b = (cmd: Comando) => { const c = novoCorpo({ x: 0, z: 0 }); for (let i = 0; i < 30; i++) mover(c, cmd, 0, DT, []); return barulho(c); };
    expect(b(parado)).toBe(0);
    expect(b({ ...frente, agachar: true })).toBeLessThan(b(frente));
    expect(b(frente)).toBeLessThan(b(correr));
  });
});

describe('mapa', () => {
  it('tem 8 quartos na entrada, 10 no Corredor 200 e 6 no fundo, numerados, e as áreas comuns do mapa', () => {
    expect(quartosDo('hotel').map((q) => q.numero).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, ...Array.from({ length: 8 }, (_, i) => 101 + i), ...Array.from({ length: 10 }, (_, i) => 201 + i)]);
    expect(AREAS.filter((a) => lugarEm({ z: a.z0 }) === 'hotel')).toHaveLength(6 + 5 + 2 + 5 + 24);
    expect(areaEm(INICIO)?.id).toBe('saguao');
  });
  it('dá para chegar a todos os quartos com as portas abertas, e a nenhum com elas fechadas', () => {
    const alcanca = (andar: Andar, portas: typeof fixos) => {
      const solidos = [...SOLIDOS[andar], ...portas];
      const INICIO = andar === 1 ? { x: 0, z: 6 } : andar === 4 ? inicioDo('hospital') : ESCADAS.find((e) => andarEm(e.chega) === andar)!.chega;
      const L = 0.2, vistos = new Set<string>(), areas = new Set<string>();
      const fila = [[Math.round(INICIO.x / L), Math.round(INICIO.z / L)]];
      while (fila.length) {
        const [i, j] = fila.pop()! as [number, number];
        const k = `${i},${j}`;
        const p = { x: i * L, z: j * L };
        if (vistos.has(k) || Math.abs(p.x) > 25 || p.z > 18 || p.z < -430) continue;
        if (solidos.some((s) => s.y0 < 1.8 && p.x > s.x0 - 0.28 && p.x < s.x1 + 0.28 && p.z > s.z0 - 0.28 && p.z < s.z1 + 0.28)) continue;
        vistos.add(k);
        areas.add(areaEm(p)?.id ?? 'fora');
        fila.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
      }
      return areas;
    };
    for (const andar of [...ANDARES, ...ANDARES_DO.hospital]) {
      const daqui = doAndar(AREAS, andar);
      expect([...alcanca(andar, [])].sort()).toEqual(daqui.map((a) => a.id).sort());
      expect([...alcanca(andar, portasFechadas([...novosQuartos(), ...novosQuartos('hospital')]))].sort()).toEqual(daqui.filter((a) => a.tipo !== 'quarto').map((a) => a.id).sort());
    }
  });
});

describe('quartos', () => {
  const abrir = () => {
    const es = novosQuartos();
    const e = es[0]!;
    usarPorta(e, { x: 0, z: e.quarto.porta.z });
    for (let i = 0; i < 40; i++) atualizarQuartos(es, { x: 0, z: 0 }, DT);
    return { es, e, z: e.quarto.porta.z };
  };
  it('acha a porta mais próxima e só ao alcance', () => {
    const es = novosQuartos();
    expect(portaPerto(es, { x: -1.2, z: -4.2 })?.quarto.numero).toBe(101);
    expect(portaPerto(es, { x: 1.2, z: -4.2 })?.quarto.numero).toBe(102);
    expect(portaPerto(es, { x: 0, z: 5 })).toBeUndefined();
  });
  it('a porta aberta deixa de bloquear', () => {
    const { es } = abrir();
    expect(portasFechadas(es)).toHaveLength(es.length - 1);
  });
  it('não fecha em cima do personagem', () => {
    const { e, z } = abrir();
    expect(usarPorta(e, { x: -2, z })).toBeUndefined();
    expect(e.aberta).toBe(true);
  });
  it('parar no batente não conta como visita; entrar conta uma vez; voltar é repetição', () => {
    const { es, e, z } = abrir();
    expect(atualizarQuartos(es, { x: -2.2, z }, DT)).toEqual([]);
    expect(atualizarQuartos(es, { x: -3, z }, DT)).toEqual([{ tipo: 'entrou', quarto: 101, repetida: false }]);
    expect(atualizarQuartos(es, { x: -4, z }, DT)).toEqual([]);
    expect(atualizarQuartos(es, { x: -1, z }, DT)).toEqual([{ tipo: 'saiu', quarto: 101, portaAberta: true }]);
    expect(atualizarQuartos(es, { x: -3, z }, DT)).toEqual([{ tipo: 'entrou', quarto: 101, repetida: true }]);
    expect(e.visitas).toBe(2);
  });
  it('a luz só acende no quarto visitado, vazio e fechado', () => {
    const { es, e, z } = abrir();
    atualizarQuartos(es, { x: -3, z }, DT);
    expect(comLuz(e)).toBe(false);
    atualizarQuartos(es, { x: 0, z }, DT);
    expect(comLuz(e)).toBe(false);
    usarPorta(e, { x: 0, z });
    for (let i = 0; i < 40; i++) atualizarQuartos(es, { x: 0, z }, DT);
    expect(comLuz(e)).toBe(true);
    expect(comLuz(es[1]!)).toBe(false);
  });
});

describe('câmera', () => {
  it('para antes da parede e ignora o que está fora do caminho', () => {
    const o = { x: 0, y: 1.5, z: 0 };
    const d = { x: 0, y: 0, z: 1 };
    expect(distanciaLivre(o, d, 5, [caixa(0, 2, 4, 0.2)])).toBeCloseTo(1.9);
    expect(distanciaLivre(o, d, 5, [caixa(0, 2, 4, 0.2)], 0.2)).toBeCloseTo(1.7);
    expect(distanciaLivre(o, d, 5, [caixa(9, 2, 4, 0.2), caixa(0, -2, 4, 0.2)])).toBe(5);
    expect(distanciaLivre(o, d, 5, [caixa(0, 2, 4, 0.2, 1)])).toBe(5);
  });
});

describe('câmera', () => {
  it('começa com espaço livre atrás do personagem', () => {
    const cabeca = { x: INICIO.x + 0.58, y: 1.74, z: INICIO.z };
    expect(distanciaLivre(cabeca, { x: 0, y: 0, z: 1 }, 2.15, fixos, 0.16)).toBeCloseTo(2.15);
  });
  it('a porta aberta cabe na parede do quarto, sem móvel no caminho', () => {
    for (const q of QUARTOS) {
      const canto = { x: q.porta.x + q.lado * 0.2, z: q.porta.z - PORTA.largura };
      expect(CAIXAS_DOS_MOVEIS.some((m) => encosta(canto, 0.1, m))).toBe(false);
    }
  });
});

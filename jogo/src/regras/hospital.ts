import type { Ponto } from './geometria';
import { ESCADA, LESTE, NORTE, OESTE, SUL, encostado, guiche, porta, quarto, vaoDaEscada, type Area, type Escada, type Movel, type Parede, type Quarto, type TipoDeMovel, type Vao } from './planta';

/**
 * O hospital sobe (D-223), mas quanto mais alto, mais parece um porão. Andar 4, a entrada: Recepção, Triagem, Farmácia, Corredor 300, Raio-X
 * e Capela. Andar 5, o meio: o Posto e três alas trancadas, com o Refeitório e a Sala de recreação. Andar 6, o fundo: Corredor 500,
 * Centro cirúrgico, Necrotério e Arquivo. Cada andar é escrito a partir da sua própria origem.
 */
const TERREO = -200, ALAS = -300, TOPO = -400;

type Trecho = [id: string, nome: string, tipo: Area['tipo'], x0: number, x1: number, z0: number, z1: number, ala?: number];
const areas = (base: number, ts: Trecho[]): Area[] => ts.map(([id, nome, tipo, x0, x1, z0, z1, ala]) => ({ id, nome, tipo, x0, x1, z0: base + z0, z1: base + z1, ...(ala !== undefined && { ala }) }));
const quartos = (base: number, qs: [numero: number, x: number, z: number, lado: -1 | 1, ala?: number][]): Quarto[] => qs.map(([n, x, z, lado, ala]) => ({ ...quarto(n, x, base + z, lado), ...(ala !== undefined && { ala }) }));
/** Paredes ao longo de x, na altura `z`; e ao longo de z, em `x`, cujos vãos também se deslocam. */
const deitada = (base: number, z: number, de: number, ate: number, ...vaos: Vao[]): Parede => ({ eixo: 'x', fixo: base + z, de, ate, vaos });
const emPe = (base: number, x: number, de: number, ate: number, ...vaos: Vao[]): Parede => ({ eixo: 'z', fixo: x, de: base + de, ate: base + ate, vaos: vaos.map((v) => ({ ...v, em: base + v.em })) });
const vao = (em: number, largura: number, altura = 2.35): Vao => ({ em, largura, altura });
const escada = (em: number): Vao => ({ em, ...ESCADA });
const ESPELHO = [-1, 1] as const;

export const RECEPCAO = 'recepcao', NECROTERIO = 'necroterio', CIRURGIA = 'cirurgia', ARQUIVO = 'arquivo-morto', POSTO = 'posto';
export const AREAS_DO_HOSPITAL: Area[] = [
  ...areas(TERREO, [
    [RECEPCAO, 'Recepção', 'comum', -7, 7, 0, 10], ['triagem', 'Triagem', 'comum', -17, -7, 0, 10], ['farmacia', 'Farmácia', 'comum', 7, 17, 0, 10],
    ['corredor-300', 'Corredor 300', 'corredor', -2, 2, -11.2, 0], ['corredor-300-oeste', 'Corredor 300', 'corredor', -10, -7, -11.2, 0], ['corredor-300-leste', 'Corredor 300', 'corredor', 7, 10, -11.2, 0],
    ['corredor-300-norte', 'Corredor 300', 'corredor', -15, 15, -14.4, -11.2], ['elevadores', 'Escada', 'comum', -4, 4, -19, -14.4],
    ['raio-x', 'Raio-X', 'comum', -15, -4, -24, -14.4], ['capela', 'Capela', 'comum', 4, 15, -24, -14.4],
  ]),
  ...areas(ALAS, [
    ['patamar-400', 'Patamar', 'comum', -2.5, 2.5, 0, 4], [POSTO, 'Posto de enfermagem', 'comum', -6, 6, -9, 0],
    ['ala-a-porta', 'Ala A', 'corredor', -10, -6, -6, -3, 0], ['ala-a', 'Ala A', 'corredor', -13, -10, -14.6, 2.2, 0], ['refeitorio', 'Refeitório', 'comum', -18, -7, -25.8, -14.6, 0],
    ['ala-b-porta', 'Ala B', 'corredor', 6, 10, -6, -3, 1], ['ala-b', 'Ala B', 'corredor', 10, 13, -14.6, 2.2, 1], ['recreacao', 'Sala de recreação', 'comum', 7, 18, -25.8, -14.6, 1],
    ['ala-c', 'Ala C', 'corredor', -2, 2, -25.8, -9, 2],
  ]),
  ...areas(TOPO, [
    ['patamar-500', 'Patamar', 'comum', -2.5, 2.5, 0, 4], ['corredor-500-a', 'Corredor 500', 'corredor', -2, 2, -11.2, 0], ['corredor-500-b', 'Corredor 500', 'corredor', -16, 16, -14.4, -11.2],
    ['corredor-500-c', 'Corredor 500', 'corredor', -16, -12, -11.2, 0], ['vestiario', 'Vestiário', 'comum', 7, 16, -11.2, 0],
    [CIRURGIA, 'Centro cirúrgico', 'comum', -6, 6, -25, -14.4], [NECROTERIO, 'Necrotério', 'comum', -16, -6, -25, -14.4], [ARQUIVO, 'Arquivo', 'comum', 6, 16, -25, -14.4],
  ]),
];
export const QUARTOS_DO_HOSPITAL: Quarto[] = [
  ...quartos(TERREO, [[301, -2, -2.8, -1], [302, 2, -2.8, 1], [303, -2, -8.4, -1], [304, 2, -8.4, 1], [305, -10, -2.8, -1], [306, 10, -2.8, 1], [307, -10, -8.4, -1], [308, 10, -8.4, 1]]),
  ...quartos(ALAS, [[401, -13, -0.6, -1, 0], [402, -13, -6.2, -1, 0], [403, -13, -11.8, -1, 0], [404, -10, -11.8, 1, 0], [405, 13, -0.6, 1, 1], [406, 13, -6.2, 1, 1], [407, 13, -11.8, 1, 1], [408, 10, -11.8, -1, 1],
    [409, -2, -17.4, -1, 2], [410, 2, -17.4, 1, 2], [411, -2, -23, -1, 2], [412, 2, -23, 1, 2]]),
  // no último andar, a numeração perde a ordem
  ...quartos(TOPO, [[505, -2, -2.8, -1], [502, 2, -2.8, 1], [501, -2, -8.4, -1], [506, 2, -8.4, 1], [503, -12, -2.8, 1], [504, -12, -8.4, 1]]),
];

/** As portas das alas (D-54). `giro` 0: atravessa-se ao longo de z. */
export interface PortaDaAla extends Ponto { nome: string; giro: number; largura: number }
export const PORTAS_DAS_ALAS: readonly PortaDaAla[] = [
  { nome: 'Ala A', x: -6, z: ALAS - 4.5, giro: Math.PI / 2, largura: 2 }, { nome: 'Ala B', x: 6, z: ALAS - 4.5, giro: Math.PI / 2, largura: 2 }, { nome: 'Ala C', x: 0, z: ALAS - 9, giro: 0, largura: 2.4 },
];
/** O painel do Posto: abre uma ala e tranca as outras. */
export const PAINEL: Ponto = { x: 0, z: ALAS - 4.5 };

const PORTAS_DO_TERREO = [porta(-2.8), porta(-8.4)];
export const PAREDES_DO_HOSPITAL: Parede[] = [
  // Térreo
  deitada(TERREO, 10, -17, 17, guiche(-4.6), guiche(-12)), deitada(TERREO, 0, -17, 17, vao(-8.5, 1.6), vao(0, 2.8, 2.6), vao(8.5, 1.6)),
  deitada(TERREO, -11.2, -15, 15, vao(-8.5, 2), vao(0, 2.8, 2.6), vao(8.5, 2)), deitada(TERREO, -14.4, -15, 15, vao(-9.5, 1.8), vao(0, 2.8, 2.6), vao(9.5, 1.8)),
  deitada(TERREO, -19, -4, 4, escada(0)),
  ...ESPELHO.flatMap((d): Parede[] => {
    const de = (a: number, b: number): [number, number] => (d < 0 ? [-b, -a] : [a, b]);
    return [
      deitada(TERREO, -5.6, ...de(2, 7)), deitada(TERREO, -5.6, ...de(10, 15)), deitada(TERREO, -24, ...de(4, 15)),
      emPe(TERREO, d * 17, 0, 10, ...(d > 0 ? [guiche(4)] : [])), emPe(TERREO, d * 7, 0, 10, vao(6, 1.8, 2.4)),
      emPe(TERREO, d * 2, -11.2, 0, ...PORTAS_DO_TERREO), emPe(TERREO, d * 7, -11.2, 0), emPe(TERREO, d * 10, -11.2, 0, ...PORTAS_DO_TERREO),
      emPe(TERREO, d * 15, -24, 0, ...(d > 0 ? [guiche(-12.8)] : [])), emPe(TERREO, d * 4, -24, -14.4, ...(d < 0 ? [vao(-17, 1.6)] : [])),
    ];
  }),
  // Alas
  deitada(ALAS, 4, -2.5, 2.5, escada(0)), emPe(ALAS, -2.5, 0, 4), emPe(ALAS, 2.5, 0, 4, guiche(2)),
  deitada(ALAS, 0, -6, 6, vao(0, 2.8, 2.6)), deitada(ALAS, -9, -10, 10, vao(0, 2.4, 2.35)), deitada(ALAS, -25.8, -18, 18, escada(0), guiche(-15.5), guiche(9)),
  ...ESPELHO.flatMap((d): Parede[] => {
    const de = (a: number, b: number): [number, number] => (d < 0 ? [-b, -a] : [a, b]);
    return [
      emPe(ALAS, d * 6, -9, 0, vao(-4.5, 2, 2.35)), deitada(ALAS, -3, ...de(6, 10)), deitada(ALAS, -6, ...de(6, 10)),
      emPe(ALAS, d * 10, -14.6, 2.2, vao(-4.5, 2.6), porta(-11.8)), emPe(ALAS, d * 13, -14.6, 2.2, porta(-0.6), porta(-6.2), porta(-11.8)),
      emPe(ALAS, d * 18, -25.8, 2.2), deitada(ALAS, 2.2, ...de(10, 18)), deitada(ALAS, -3.4, ...de(13, 18)), deitada(ALAS, -9, ...de(13, 18)),
      emPe(ALAS, d * 5, -14.6, -9), deitada(ALAS, -14.6, ...(d < 0 ? [-18, -2] : [2, 18]) as [number, number], vao(d * 11.5, 1.8)),
      emPe(ALAS, d * 7, -25.8, -14.6), emPe(ALAS, d * 2, -25.8, -9, porta(-17.4), porta(-23)), deitada(ALAS, -20.2, ...de(2, 7)),
    ];
  }),
  // Topo
  deitada(TOPO, 4, -2.5, 2.5, escada(0)), emPe(TOPO, -2.5, 0, 4, guiche(2)), emPe(TOPO, 2.5, 0, 4),
  deitada(TOPO, 0, -16, 16, vao(0, 2.8, 2.6)), deitada(TOPO, -11.2, -16, 16, vao(-14, 2.4), vao(0, 2.8, 2.6), vao(11.5, 1.8)),
  deitada(TOPO, -14.4, -16, 16, vao(-11, 1.8), vao(0, 2.4, 2.4), vao(11, 1.8)), deitada(TOPO, -25, -16, 16),
  deitada(TOPO, -5.6, -12, -2), deitada(TOPO, -5.6, 2, 7),
  emPe(TOPO, -16, -25, 0, guiche(-12.8)), emPe(TOPO, 16, -25, 0, guiche(-17)), emPe(TOPO, -12, -11.2, 0, ...PORTAS_DO_TERREO), emPe(TOPO, -7, -11.2, 0), emPe(TOPO, 7, -11.2, 0),
  ...ESPELHO.flatMap((d): Parede[] => [emPe(TOPO, d * 2, -11.2, 0, ...PORTAS_DO_TERREO), emPe(TOPO, d * 6, -25, -14.4, vao(-20, 1.6))]),
];

export const GUICHES_DO_HOSPITAL: (Ponto & { giro: number })[] = [
  { x: -4.6, z: TERREO + 10, giro: 0 }, { x: -12, z: TERREO + 10, giro: 0 }, { x: 17, z: TERREO + 4, giro: Math.PI / 2 }, { x: 15, z: TERREO - 12.8, giro: Math.PI / 2 },
  { x: 2.5, z: ALAS + 2, giro: Math.PI / 2 }, { x: -15.5, z: ALAS - 25.8, giro: Math.PI }, { x: 9, z: ALAS - 25.8, giro: Math.PI },
  { x: -2.5, z: TOPO + 2, giro: -Math.PI / 2 }, { x: -16, z: TOPO - 12.8, giro: -Math.PI / 2 }, { x: 16, z: TOPO - 17, giro: Math.PI / 2 },
];
export const ESCADAS_DO_HOSPITAL: Escada[] = [
  { nome: 'Subir às alas', ponto: { x: 0, z: TERREO - 18.3 }, frente: 0, vao: vaoDaEscada(0, TERREO - 19), chega: { x: 0, z: ALAS + 2.4, giro: 0 } },
  { nome: 'Descer ao Corredor 300', ponto: { x: 0, z: ALAS + 3.3 }, frente: Math.PI, vao: vaoDaEscada(0, ALAS + 4), chega: { x: 0, z: TERREO - 17.4, giro: Math.PI } },
  { nome: 'Subir ao Refeitório pelo elevador de macas', ponto: { x: -14.3, z: TERREO - 20 }, frente: Math.PI / 2, chega: { x: -16.4, z: ALAS - 20, giro: -Math.PI / 2 } },
  { nome: 'Descer ao Raio-X pelo elevador de macas', ponto: { x: -17.3, z: ALAS - 20 }, frente: Math.PI / 2, chega: { x: -13.4, z: TERREO - 20, giro: -Math.PI / 2 } },
  { nome: 'Subir ao Corredor 500', ponto: { x: 0, z: ALAS - 25.1 }, frente: 0, vao: vaoDaEscada(0, ALAS - 25.8), chega: { x: 0, z: TOPO + 2.4, giro: 0 } },
  { nome: 'Descer à Ala C', ponto: { x: 0, z: TOPO + 3.3 }, frente: Math.PI, vao: vaoDaEscada(0, TOPO + 4), chega: { x: 0, z: ALAS - 24.2, giro: Math.PI } },
  { nome: 'Subir ao Corredor 500 pelo monta-carga', ponto: { x: 17.3, z: ALAS - 20 }, frente: -Math.PI / 2, chega: { x: -14, z: TOPO - 1.6, giro: 0 } },
  { nome: 'Descer à Sala de recreação pelo monta-carga', ponto: { x: -14, z: TOPO - 0.7 }, frente: Math.PI, chega: { x: 16.4, z: ALAS - 20, giro: Math.PI / 2 } },
];
/** O que se pode ver de cada área comum, além dela. Pela porta trancada de uma ala, nada. */
export const VISTA_DO_HOSPITAL: Record<string, string[]> = {
  [RECEPCAO]: ['triagem', 'farmacia', 'corredor-300', 'corredor-300-norte', 'elevadores'], triagem: [RECEPCAO, 'corredor-300-oeste'], farmacia: [RECEPCAO, 'corredor-300-leste'],
  'corredor-300': [RECEPCAO, 'corredor-300-norte', 'elevadores'], 'corredor-300-oeste': ['triagem', 'corredor-300-norte', 'raio-x'], 'corredor-300-leste': ['farmacia', 'corredor-300-norte', 'capela'],
  'corredor-300-norte': ['corredor-300', 'corredor-300-oeste', 'corredor-300-leste', 'elevadores', 'raio-x', 'capela', RECEPCAO], elevadores: ['corredor-300', 'corredor-300-norte', 'raio-x', RECEPCAO],
  'raio-x': ['elevadores', 'corredor-300-norte', 'corredor-300-oeste'], capela: ['corredor-300-norte', 'corredor-300-leste'],
  'patamar-400': [POSTO, 'ala-c'], [POSTO]: ['patamar-400', 'ala-a-porta', 'ala-a', 'ala-b-porta', 'ala-b', 'ala-c'],
  'ala-a-porta': [POSTO, 'ala-a', 'ala-b-porta'], 'ala-a': ['ala-a-porta', 'refeitorio', POSTO], refeitorio: ['ala-a'],
  'ala-b-porta': [POSTO, 'ala-b', 'ala-a-porta'], 'ala-b': ['ala-b-porta', 'recreacao', POSTO], recreacao: ['ala-b'], 'ala-c': [POSTO, 'patamar-400'],
  'patamar-500': ['corredor-500-a', 'corredor-500-b', CIRURGIA], 'corredor-500-a': ['patamar-500', 'corredor-500-b', CIRURGIA], 'corredor-500-b': ['corredor-500-a', 'corredor-500-c', 'vestiario', CIRURGIA, NECROTERIO, ARQUIVO, 'patamar-500'],
  'corredor-500-c': ['corredor-500-b', NECROTERIO], vestiario: ['corredor-500-b', ARQUIVO], [CIRURGIA]: ['patamar-500', 'corredor-500-b', 'corredor-500-a', NECROTERIO, ARQUIVO], [NECROTERIO]: ['corredor-500-b', CIRURGIA, 'corredor-500-c', ARQUIVO], [ARQUIVO]: ['corredor-500-b', CIRURGIA, NECROTERIO, 'vestiario'],
};
/** Uma sai de cena em cada andar: as `saidas.ts` as juntam às do hotel. */
export const SAIDAS_DO_HOSPITAL: { nome: string; onde: string; ponto: Ponto; area: string; frente: number }[] = [
  { nome: 'porta automática', onde: 'na entrada da Recepção', ponto: { x: 0, z: TERREO + 9.3 }, area: RECEPCAO, frente: Math.PI },
  { nome: 'doca das ambulâncias', onde: 'no fundo da Triagem', ponto: { x: -16.3, z: TERREO + 5 }, area: 'triagem', frente: Math.PI / 2 },
  { nome: 'porta da capela', onde: 'na Capela, ao lado do altar', ponto: { x: 14.3, z: TERREO - 21.8 }, area: 'capela', frente: -Math.PI / 2 },
  { nome: 'passarela do refeitório', onde: 'no Refeitório, depois da Ala A', ponto: { x: -12, z: ALAS - 25.1 }, area: 'refeitorio', frente: 0 },
  { nome: 'escada externa', onde: 'no fim da Ala B', ponto: { x: 11.5, z: ALAS + 1.5 }, area: 'ala-b', frente: Math.PI },
  { nome: 'saída dos funcionários', onde: 'no começo da Ala C', ponto: { x: -1.3, z: ALAS - 11.8 }, area: 'ala-c', frente: Math.PI / 2 },
  { nome: 'elevador dos médicos', onde: 'no lado leste do Corredor 500', ponto: { x: 15.3, z: TOPO - 12.8 }, area: 'corredor-500-b', frente: -Math.PI / 2 },
  { nome: 'garagem do rabecão', onde: 'no Necrotério', ponto: { x: -15.3, z: TOPO - 20 }, area: NECROTERIO, frente: Math.PI / 2 },
];
export const INICIO_NO_HOSPITAL: Ponto & { giro: number } = { x: 0, z: TERREO + 7.8, giro: 0 };

/** Dois leitos, a mesinha entre eles, o armário dos pacientes e o carrinho de curativos. */
const doQuarto = (q: Quarto): Movel[] => {
  const { lado, numero, porta: { x, z } } = q, em = (tipo: TipoDeMovel, dx: number, dz: number, largura: number, profundidade: number, altura: number, frente?: number): Movel => ({ tipo, x: x + lado * dx, z: z + dz, largura, profundidade, altura, lado, quarto: numero, ...(frente !== undefined && { frente }) });
  const dentro = (lado * Math.PI) / 2;
  return [em('leito', 3.8, -1.65, 2.1, 1, 0.65), em('leito', 3.8, 0.78, 2.1, 1, 0.65), em('mesinha', 4.65, -0.42, 0.5, 0.5, 0.75, dentro), em('armarinho', 2.6, 2.42, 1.2, 0.56, 1.95, SUL), em('curativos', 4.5, 2.42, 0.7, 0.5, 0.95, SUL)];
};
/** `solto`: longe da parede, com as medidas já no lugar. */
const no = (base: number, ms: [tipo: TipoDeMovel, x: number, z: number, frente: number, comprimento: number, fundo: number, altura: number][]): Movel[] => ms.map(([t, x, z, ...resto]) => encostado(t, x, base + z, ...resto));
const DO_TERREO = no(TERREO, [
  // Recepção
  ['fichas', -4.4, 2, NORTE, 3.6, 0.8, 1.1], ['longarina', 3.6, 3.4, SUL, 3, 0.65, 0.85], ['longarina', 3.6, 5, SUL, 3, 0.65, 0.85], ['longarina', 3.6, 6.6, SUL, 3, 0.65, 0.85], ['longarina', -3.7, 5.2, SUL, 3, 0.65, 0.85], ['longarina', -3.7, 6.8, SUL, 3, 0.65, 0.85],
  ['maquina', 3.2, 0.48, NORTE, 0.9, 0.75, 1.9], ['armario', 5.9, 0.42, NORTE, 1.1, 0.6, 2.1], ['cadeiraDeRodas', 5.9, 9.2, SUL, 0.7, 0.9, 0.95], ['vaso', -6.5, 9.4, SUL, 0.45, 0.45, 1.1],
  // Triagem: três boxes, com cortinas
  ['maca', -15.7, 1.15, NORTE, 0.8, 2, 0.95], ['maca', -13.2, 1.15, NORTE, 0.8, 2, 0.95], ['maca', -10.7, 1.15, NORTE, 0.8, 2, 0.95], ['divisoria', -14.45, 1.2, OESTE, 2.2, 0.1, 2], ['divisoria', -11.95, 1.2, OESTE, 2.2, 0.1, 2],
  ['curativos', -16.62, 3, LESTE, 0.7, 0.5, 0.95], ['curativos', -7.38, 3, OESTE, 0.7, 0.5, 0.95], ['remedios', -15, 9.66, SUL, 1.2, 0.45, 1.9], ['remedios', -9, 9.66, SUL, 1.2, 0.45, 1.9], ['arquivo', -16.6, 8, LESTE, 1, 0.55, 1.35],
  ['armario', -7.42, 8.6, OESTE, 0.9, 0.6, 2.1], ['longarina', -11.6, 5.6, SUL, 3, 0.65, 0.85],
  // Farmácia
  ['prateleira', 10.4, 5.4, LESTE, 3.4, 0.6, 1.9], ['prateleira', 12.6, 5.4, LESTE, 3.4, 0.6, 1.9], ['prateleira', 14.8, 5.4, LESTE, 3.4, 0.6, 1.9],
  ['remedios', 11.6, 0.34, NORTE, 1.2, 0.45, 1.9], ['remedios', 14.4, 0.34, NORTE, 1.2, 0.45, 1.9], ['instrumentos', 9.6, 9.6, SUL, 1.4, 0.5, 0.9], ['armario', 16.55, 8.6, OESTE, 0.9, 0.6, 2.1],
  // corredores
  ['maca', 1.45, -5.6, OESTE, 2, 0.8, 0.95], ['armario', -1.6, -5.6, LESTE, 0.9, 0.6, 2.1], ['curativos', -7.38, -5.6, OESTE, 0.7, 0.5, 0.95], ['curativos', 7.38, -5.6, LESTE, 0.7, 0.5, 0.95],
  ['arquivo', -14.6, -12.8, LESTE, 1.2, 0.55, 1.35], ['longarina', 4.8, -14, NORTE, 2.4, 0.55, 0.85], ['longarina', -4.8, -14, NORTE, 2.4, 0.55, 0.85], ['maquina', 12.4, -13.95, NORTE, 0.9, 0.7, 1.9], ['armario', -12.6, -14, NORTE, 1.1, 0.6, 2.1], ['maca', 4.8, -11.7, SUL, 2, 0.8, 0.95],
  ['armario', 3.58, -16.4, OESTE, 0.9, 0.6, 2.1], ['vaso', -3.5, -18.5, SUL, 0.45, 0.45, 1.1],
  // Raio-X
  ['raioX', -10.6, -20.6, SUL, 2.4, 1.1, 1], ['divisoria', -7, -19.4, OESTE, 2.4, 0.12, 2], ['arquivo', -5.6, -23.62, NORTE, 1.2, 0.55, 1.35], ['arquivo', -7.4, -23.62, NORTE, 1.2, 0.55, 1.35], ['remedios', -13.4, -14.74, SUL, 1.2, 0.45, 1.9], ['instrumentos', -12.4, -23.62, NORTE, 1.4, 0.5, 0.9], ['armario', -4.42, -21, OESTE, 0.9, 0.6, 2.1],
  // Capela
  ...[-16.8, -18.4, -20].flatMap((z) => [7.2, 11.8].map((x): [TipoDeMovel, number, number, number, number, number, number] => ['banco', x, z, SUL, 2.8, 0.6, 0.95])),
  ['altar', 9.5, -23.1, NORTE, 2.2, 0.7, 1], ['armario', 4.45, -22, LESTE, 1.1, 0.65, 2.2],
]);
const DAS_ALAS = no(ALAS, [
  ['armario', -2.08, 2, LESTE, 0.9, 0.6, 2.1],
  // Posto
  ['posto', 0, -4.5, NORTE, 3.2, 1.6, 1.05], ['remedios', -4.2, -0.34, SUL, 1.2, 0.45, 1.9], ['remedios', 4.2, -0.34, SUL, 1.2, 0.45, 1.9], ['arquivo', -4.2, -8.62, NORTE, 1.2, 0.55, 1.35], ['arquivo', 4.2, -8.62, NORTE, 1.2, 0.55, 1.35], ['armario', 5.58, -1.5, OESTE, 0.9, 0.6, 2.1], ['armario', -5.58, -7.5, LESTE, 0.9, 0.6, 2.1],
  // Alas A e B, uma o espelho da outra
  ...ESPELHO.flatMap((d): [TipoDeMovel, number, number, number, number, number, number][] => { const dentro = d < 0 ? OESTE : LESTE, fora = d < 0 ? LESTE : OESTE; return [['maca', d * 10.5, 0.2, dentro, 2, 0.8, 0.95], ['curativos', d * 10.36, -8.2, dentro, 0.7, 0.5, 0.95], ['armario', d * 12.6, -3.4, fora, 0.9, 0.6, 2.1], ['cadeiraDeRodas', d * 12.4, -9, fora, 0.7, 0.9, 0.95]]; }),
  // Refeitório
  ...[-14.8, -9.4].flatMap((x) => [-17.8, -21.6].map((z): [TipoDeMovel, number, number, number, number, number, number] => ['mesaDoRefeitorio', x, z, SUL, 2.4, 1.6, 0.8])),
  ['bandejas', -7.42, -23.6, OESTE, 1, 0.6, 1.4], ['bandejas', -17.56, -23.4, LESTE, 1, 0.6, 1.4], ['maquina', -8.4, -15.05, SUL, 0.9, 0.7, 1.9], ['maquina', -16.6, -15.05, SUL, 0.9, 0.7, 1.9], ['armario', -7.42, -19.6, OESTE, 0.9, 0.6, 2.1],
  // Sala de recreação
  ['mesaDoRefeitorio', 14.4, -18, SUL, 2.4, 1.6, 0.8], ['jogos', 7.42, -18, LESTE, 1.4, 0.55, 0.8], ['jogos', 17.58, -23.6, OESTE, 1.4, 0.55, 0.8], ['televisao', 12.4, -25.42, NORTE, 1.2, 0.5, 1.5], ['longarina', 12.4, -22.4, SUL, 3, 0.65, 0.85], ['arquivo', 15.8, -25.42, NORTE, 1.2, 0.55, 1.35], ['armario', 7.42, -21.6, LESTE, 0.9, 0.6, 2.1], ['maquina', 16.6, -15.05, SUL, 0.9, 0.7, 1.9],
  // Ala C
  ['maca', 1.45, -12, OESTE, 2, 0.8, 0.95], ['curativos', -1.62, -20.2, LESTE, 0.7, 0.5, 0.95], ['armario', 1.6, -20.2, OESTE, 0.9, 0.6, 2.1],
]);
const DO_TOPO = no(TOPO, [
  ['armario', 2.08, 2, OESTE, 0.9, 0.6, 2.1], ['maca', 1.45, -5.6, OESTE, 2, 0.8, 0.95], ['armario', -1.6, -5.6, LESTE, 0.9, 0.6, 2.1], ['curativos', 5, -14.02, NORTE, 0.7, 0.5, 0.95], ['armario', -4.4, -14, NORTE, 1.1, 0.6, 2.1], ['maca', -6, -11.7, SUL, 2, 0.8, 0.95],
  ['armario', -15.56, -5.6, LESTE, 0.9, 0.6, 2.1], ['curativos', -15.62, -8.6, LESTE, 0.7, 0.5, 0.95],
  // Vestiário
  ...[8.3, 9.9, 11.5, 13.1].map((x): [TipoDeMovel, number, number, number, number, number, number] => ['armarinho', x, -0.4, SUL, 1.2, 0.56, 1.95]), ['banco', 11, -5.4, SUL, 2.8, 0.6, 0.95], ['cabideiro', 15.62, -4, OESTE, 1.6, 0.5, 1.8], ['cabideiro', 7.38, -7, LESTE, 1.6, 0.5, 1.8],
  // Centro cirúrgico
  ['mesaCirurgica', 0, -19.8, OESTE, 2.1, 0.9, 0.95], ['instrumentos', 2, -19.8, OESTE, 1.4, 0.5, 0.9], ['instrumentos', -3.4, -24.62, NORTE, 1.4, 0.5, 0.9], ['instrumentos', 3.4, -24.62, NORTE, 1.4, 0.5, 0.9], ['remedios', 5.66, -16.4, OESTE, 1.2, 0.45, 1.9], ['armario', -5.56, -16.4, LESTE, 0.9, 0.6, 2.1],
  // Necrotério
  ...[-14.7, -12.85, -9.15, -7.3].map((x): [TipoDeMovel, number, number, number, number, number, number] => ['gaveta', x, -24.5, NORTE, 1.7, 0.8, 2.2]), ['gavetaFinal', -11, -24.5, NORTE, 1.7, 0.8, 2.2], ['mesaCirurgica', -11, -19.6, OESTE, 2.1, 0.9, 0.95], ['dispensador', -8.6, -14.74, SUL, 0.5, 0.4, 1.35], ['armario', -15.56, -16.6, LESTE, 0.9, 0.6, 2.1],
  // Arquivo
  ['arquivo', 8.4, -20, OESTE, 3, 0.55, 1.35], ['arquivo', 13.6, -20, LESTE, 3, 0.55, 1.35], ['arquivo', 8.2, -24.6, NORTE, 1.8, 0.55, 1.35], ['arquivo', 13.8, -24.6, NORTE, 1.8, 0.55, 1.35], ['leitoril', 11, -23.4, NORTE, 0.8, 0.6, 1.15], ['armario', 6.44, -16.4, LESTE, 0.9, 0.6, 2.1],
]);
const DO_ANDAR = [0, 8, 20, 26];
export const MOVEIS_DO_HOSPITAL: Movel[] = [DO_TERREO, DAS_ALAS, DO_TOPO].flatMap((ms, i) => [...ms, ...QUARTOS_DO_HOSPITAL.slice(DO_ANDAR[i], DO_ANDAR[i + 1]).flatMap(doQuarto)]);

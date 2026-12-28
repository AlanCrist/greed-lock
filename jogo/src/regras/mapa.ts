import { caixa, type Caixa, type Ponto } from './geometria';

/**
 * O hotel desce (D-117). Andar 1, a entrada: Saguão, Restaurante, Cozinha e Corredor 100. Andar 2, o meio: Corredor 200,
 * Salão de baile e Lavanderia. Os dois ficam no mesmo plano, longe um do outro, ligados por duas escadas. Medidas em metros.
 */
export type Andar = 1 | 2;
export const andarEm = (p: { z: number }): Andar => (p.z < -40 ? 2 : 1);
export const ALTURA = 3;
export const ESPESSURA = 0.2;
export const PORTA = { largura: 1.1, altura: 2.25 };

/** `altura` é o topo do vão; `base`, onde ele começa, quando não é no piso. */
export interface Vao { em: number; largura: number; altura: number; base?: number }
/** Parede reta, paralela a um dos eixos. `em` dos vãos é a coordenada no eixo da parede. */
export interface Parede { eixo: 'x' | 'z'; fixo: number; de: number; ate: number; vaos: Vao[] }
export interface Area { id: string; nome: string; tipo: 'comum' | 'corredor' | 'quarto'; x0: number; x1: number; z0: number; z1: number }
export interface Quarto extends Area { numero: number; lado: -1 | 1; porta: Ponto }
export interface Movel { tipo: TipoDeMovel; x: number; z: number; largura: number; profundidade: number; altura: number; lado: -1 | 1; quarto?: number;
  /** Para onde a frente do móvel olha, como o giro do personagem: 0 é o fundo do corredor. */
  frente?: number }
export type TipoDeMovel = 'balcao' | 'cama' | 'guardaRoupa' | 'criadoMudo' | 'frigobar' | 'sofa' | 'mesa' | 'corda' | 'coluna' | 'portaGiratoria' | 'carrinho' | 'vaso' | 'armario'
  | 'aparador' | 'adega' | 'geladeira' | 'vitrine' | 'cesto' | 'arara' | 'mesaPosta' | 'bancada' | 'fogao' | 'lavadora' | 'piano';

export const SAGUAO: Area = { id: 'saguao', nome: 'Saguão', tipo: 'comum', x0: -6, x1: 6, z0: 0, z1: 10 };
export const CORREDOR: Area = { id: 'corredor-100', nome: 'Corredor 100', tipo: 'corredor', x0: -2, x1: 2, z0: -27.2, z1: 0 };
export const RESTAURANTE: Area = { id: 'restaurante', nome: 'Restaurante', tipo: 'comum', x0: -18, x1: -6, z0: 0, z1: 10 };
export const COZINHA: Area = { id: 'cozinha', nome: 'Cozinha', tipo: 'comum', x0: -14, x1: -7, z0: -9, z1: 0 };
/** Liga a Cozinha ao Corredor 100, por trás dos quartos. */
const PASSAGENS: Area[] = [
  { id: 'passagem-oeste', nome: 'Passagem de serviço', tipo: 'comum', x0: -9.4, x1: -7, z0: -14.6, z1: -9 },
  { id: 'passagem', nome: 'Passagem de serviço', tipo: 'comum', x0: -7, x1: -2, z0: -14.6, z1: -12.6 },
];
export const SALAO: Area = { id: 'salao', nome: 'Salão de baile', tipo: 'comum', x0: -10, x1: 3, z0: -90, z1: -76.8 };
export const LAVANDERIA: Area = { id: 'lavanderia', nome: 'Lavanderia', tipo: 'comum', x0: -21, x1: -10, z0: -88, z1: -76.8 };

/** O Corredor 200 dá a volta em si mesmo: quatro trechos em torno de um miolo de quartos. */
const DOIS = 'Corredor 200';
export const PATAMAR: Area = { id: 'patamar-200', nome: 'Patamar', tipo: 'comum', x0: -2.5, x1: 2.5, z0: -60, z1: -56 };
export const ANEL: Area[] = [
  { id: 'corredor-200-sul', nome: DOIS, tipo: 'corredor', x0: -5, x1: 5, z0: -62.8, z1: -60 },
  { id: 'corredor-200-oeste', nome: DOIS, tipo: 'corredor', x0: -8, x1: -5, z0: -76.8, z1: -60 },
  { id: 'corredor-200-norte', nome: DOIS, tipo: 'corredor', x0: -5, x1: 5, z0: -76.8, z1: -74 },
  { id: 'corredor-200-leste', nome: DOIS, tipo: 'corredor', x0: 5, x1: 8, z0: -76.8, z1: -60 },
];

const LINHAS = [-4.2, -9.8, -17.4, -23];
/** Todo quarto tem 5 × 5,6 metros. `lado`: para que lado do corredor ele fica. */
const quarto = (numero: number, x: number, z: number, lado: -1 | 1): Quarto => ({
  id: `quarto-${numero}`, nome: `Quarto ${numero}`, tipo: 'quarto', numero, lado, porta: { x, z },
  x0: lado < 0 ? x - 5 : x, x1: lado < 0 ? x : x + 5, z0: z - 2.8, z1: z + 2.8,
});
const DE_FORA = [-62.8, -68.4, -74], DO_MIOLO = [-65.6, -71.2];
export const QUARTOS: Quarto[] = [
  ...LINHAS.flatMap((z, i) => ([-1, 1] as const).map((lado, j) => quarto(101 + i * 2 + j, lado * 2, z, lado))),
  // a numeração segue a volta do corredor
  ...DE_FORA.map((z, i) => quarto(201 + i * 2, -8, z, -1)), ...DO_MIOLO.map((z, i) => quarto(202 + i * 2, -5, z, 1)),
  ...DE_FORA.map((z, i) => quarto(210 - i * 2, 8, z, 1)), ...DO_MIOLO.map((z, i) => quarto(209 - i * 2, 5, z, -1)),
];

export const AREAS: Area[] = [SAGUAO, CORREDOR, RESTAURANTE, COZINHA, ...PASSAGENS, PATAMAR, ...ANEL, SALAO, LAVANDERIA, ...QUARTOS];
/** A primeira expedição usa só o Saguão e 4 quartos (D-121): o resto da entrada fica atrás de cordas. */
export const FORA_DO_COMECO: ReadonlySet<string> = new Set([RESTAURANTE, COZINHA, ...PASSAGENS, ...QUARTOS.filter((q) => q.numero > 104 && q.numero < 200)].map((a) => a.id));
const DO_ANEL = [PATAMAR.id, ...ANEL.map((a) => a.id)];
/** O que se pode ver de cada área comum, além dela. */
const VISTA: Record<string, string[]> = {
  saguao: ['corredor-100', 'restaurante'], 'corredor-100': ['saguao', 'passagem'], restaurante: ['saguao', 'cozinha'], cozinha: ['restaurante', 'passagem-oeste'],
  'passagem-oeste': ['cozinha', 'passagem'], passagem: ['passagem-oeste', 'corredor-100'],
  ...Object.fromEntries(DO_ANEL.map((id) => [id, [...DO_ANEL, ...(id === 'corredor-200-norte' ? ['salao'] : [])]])),
  salao: ['corredor-200-norte', 'lavanderia'], lavanderia: ['salao'],
};
export const avista = (a: Area): string[] => [a.id, ...(VISTA[a.id] ?? [])];

const porta = (em: number): Vao => ({ em, largura: PORTA.largura, altura: PORTA.altura });
const portas = LINHAS.map(porta);
/** Guichês de venda, embutidos nas paredes das áreas comuns (D-203). `giro`: para onde o guichê olha. */
export const GUICHE = { largura: 1.1, base: 1, topo: 2.15, fundo: 1.1, balcao: 0.25 };
export const GUICHES: (Ponto & { giro: number })[] = [{ x: 4.4, z: 0, giro: Math.PI }, { x: -3, z: 10, giro: 0 }, { x: -2, z: -0.75, giro: -Math.PI / 2 }, { x: -18, z: 5.3, giro: -Math.PI / 2 },
  { x: 2.5, z: -58, giro: Math.PI / 2 }, { x: 3, z: -81.75, giro: Math.PI / 2 }, { x: -13, z: -88, giro: Math.PI }];
/** Vão da escada: só se atravessa pela ação de descer ou subir. */
const ESCADA = { largura: 2.4, altura: 2.4 };
/** `ponto`: de onde se usa. `chega`: onde se aparece no outro andar. */
export interface Escada { nome: string; ponto: Ponto; frente: number; vao: Caixa; chega: Ponto & { giro: number } }
export const ESCADAS: Escada[] = [
  { nome: 'Descer ao Corredor 200', ponto: { x: 5.3, z: 2.4 }, frente: -Math.PI / 2, vao: caixa(6, 2.4, ESPESSURA, ESCADA.largura, ESCADA.altura), chega: { x: 0, z: -57.6, giro: 0 } },
  { nome: 'Subir ao Saguão', ponto: { x: 0, z: -56.7 }, frente: Math.PI, vao: caixa(0, -56, ESCADA.largura, ESPESSURA, ESCADA.altura), chega: { x: 4.4, z: 2.4, giro: Math.PI / 2 } },
  { nome: 'Descer à Lavanderia', ponto: { x: -13.3, z: -6 }, frente: Math.PI / 2, vao: caixa(-14, -6, ESPESSURA, ESCADA.largura, ESCADA.altura), chega: { x: -17, z: -78.2, giro: 0 } },
  { nome: 'Subir à Cozinha', ponto: { x: -17, z: -77.5 }, frente: Math.PI, vao: caixa(-17, -76.8, ESCADA.largura, ESPESSURA, ESCADA.altura), chega: { x: -12.5, z: -6, giro: -Math.PI / 2 } },
];
const SERVICO: Vao = { em: -13.6, largura: 1.6, altura: 2.25 };
const guiche = (em: number): Vao => ({ em, largura: GUICHE.largura, altura: GUICHE.topo, base: GUICHE.base });

export const PAREDES: Parede[] = [
  { eixo: 'x', fixo: 10, de: -18, ate: 6, vaos: [guiche(-3)] },
  { eixo: 'z', fixo: -6, de: 0, ate: 10, vaos: [{ em: 7.1, largura: 1.8, altura: 2.4 }] },
  { eixo: 'z', fixo: 6, de: 0, ate: 10, vaos: [{ em: 2.4, ...ESCADA }] },
  { eixo: 'x', fixo: 0, de: -18, ate: 7, vaos: [{ em: 0, largura: 2.8, altura: 2.6 }, guiche(4.4), { em: -11, largura: 1.4, altura: 2.25 }] },
  { eixo: 'z', fixo: -2, de: -27.2, ate: 0, vaos: [...portas, guiche(-0.75), SERVICO] },
  { eixo: 'z', fixo: 2, de: -27.2, ate: 0, vaos: portas },
  { eixo: 'x', fixo: -27.2, de: -2, ate: 2, vaos: [] },
  // Restaurante, Cozinha e passagem de serviço
  { eixo: 'z', fixo: -18, de: 0, ate: 10, vaos: [guiche(5.3)] },
  { eixo: 'z', fixo: -14, de: -9, ate: 0, vaos: [{ em: -6, ...ESCADA }] },
  { eixo: 'x', fixo: -9, de: -14, ate: -7, vaos: [{ em: -8.2, largura: 1.6, altura: 2.25 }] },
  { eixo: 'z', fixo: -9.4, de: -14.6, ate: -9, vaos: [] },
  { eixo: 'x', fixo: -14.6, de: -9.4, ate: -2, vaos: [] },
  { eixo: 'x', fixo: -14.6, de: 2, ate: 7, vaos: [] },
  { eixo: 'z', fixo: -7, de: -1.4, ate: 0, vaos: [] },
  // Salão de baile e Lavanderia
  { eixo: 'x', fixo: -90, de: -10, ate: 3, vaos: [] },
  { eixo: 'z', fixo: 3, de: -90, ate: -76.8, vaos: [guiche(-81.75)] },
  { eixo: 'z', fixo: -10, de: -90, ate: -76.8, vaos: [{ em: -82, largura: 1.6, altura: 2.25 }] },
  { eixo: 'x', fixo: -88, de: -21, ate: -10, vaos: [guiche(-13)] },
  { eixo: 'z', fixo: -21, de: -88, ate: -76.8, vaos: [] },
  // Corredor 200
  { eixo: 'x', fixo: -56, de: -2.5, ate: 2.5, vaos: [{ em: 0, ...ESCADA }] },
  { eixo: 'z', fixo: -2.5, de: -60, ate: -56, vaos: [] },
  { eixo: 'z', fixo: 2.5, de: -60, ate: -56, vaos: [guiche(-58)] },
  { eixo: 'x', fixo: -60, de: -13, ate: 13, vaos: [{ em: 0, largura: 2.8, altura: 2.6 }] },
  { eixo: 'x', fixo: -76.8, de: -21, ate: 13, vaos: [{ em: 0, largura: 2.4, altura: 2.6 }, { em: -17, ...ESCADA }] },
  { eixo: 'z', fixo: 0, de: -74, ate: -62.8, vaos: [] },
  ...[-62.8, -68.4, -74].map((fixo): Parede => ({ eixo: 'x', fixo, de: -5, ate: 5, vaos: [] })),
  ...([-1, 1] as const).flatMap((lado): Parede[] => [
    { eixo: 'z', fixo: lado * 13, de: -76.8, ate: -60, vaos: [] },
    { eixo: 'z', fixo: lado * 8, de: -76.8, ate: -60, vaos: DE_FORA.map(porta) },
    { eixo: 'z', fixo: lado * 5, de: -74, ate: -62.8, vaos: DO_MIOLO.map(porta) },
    ...[-65.6, -71.2].map((fixo): Parede => ({ eixo: 'x', fixo, de: lado < 0 ? -13 : 8, ate: lado < 0 ? -8 : 13, vaos: [] })),
  ]),
  ...([-1, 1] as const).flatMap((lado): Parede[] => {
    const de = lado < 0 ? -7 : 2;
    return [
      ...[[-12.6, -1.4], [-25.8, -14.6]].map(([a, b]): Parede => ({ eixo: 'z', fixo: lado * 7, de: a!, ate: b!, vaos: [] })),
      ...[-1.4, -7, -12.6, -20.2, -25.8].map((fixo): Parede => ({ eixo: 'x', fixo, de, ate: de + 5, vaos: [] })),
    ];
  }),
];

const doQuarto = (q: Quarto): Movel[] => {
  const { lado, numero: quarto } = q;
  const { x, z } = q.porta;
  return [
    { tipo: 'cama', x: x + lado * 3.85, z: z - 1.45, largura: 2, profundidade: 1.6, altura: 0.6, lado, quarto },
    { tipo: 'criadoMudo', x: x + lado * 4.6, z: z - 0.3, largura: 0.5, profundidade: 0.5, altura: 0.6, lado, quarto },
    { tipo: 'guardaRoupa', x: x + lado * 2.6, z: z + 2.4, largura: 1.4, profundidade: 0.6, altura: 2.1, lado, quarto },
    { tipo: 'frigobar', x: x + lado * 4.55, z: z + 2.35, largura: 0.6, profundidade: 0.6, altura: 0.9, lado, quarto },
  ];
};

const NORTE = Math.PI, SUL = 0, LESTE = -Math.PI / 2, OESTE = Math.PI / 2;
/** Encostado na parede e virado para `frente`. `comprimento` vai ao longo da parede. */
const encostado = (tipo: TipoDeMovel, x: number, z: number, frente: number, comprimento: number, fundo: number, altura: number): Movel => {
  const deLado = Math.abs(Math.sin(frente)) > 0.5;
  return { tipo, x, z, largura: deLado ? fundo : comprimento, profundidade: deLado ? comprimento : fundo, altura, lado: 1, frente };
};
const mesaPosta = (x: number, z: number): Movel => ({ tipo: 'mesaPosta', x, z, largura: 1.1, profundidade: 2, altura: 0.8, lado: 1 });
const doServico: Movel[] = [
  // Restaurante
  ...[-9, -12.2, -15.4].flatMap((x) => [mesaPosta(x, 3), mesaPosta(x, 7.6)]),
  encostado('aparador', -7.6, 0.36, NORTE, 1.6, 0.5, 0.95), encostado('aparador', -15.6, 0.36, NORTE, 1.6, 0.5, 0.95),
  encostado('aparador', -10.6, 9.64, SUL, 1.6, 0.5, 0.95), encostado('aparador', -13.8, 9.64, SUL, 1.6, 0.5, 0.95),
  encostado('adega', -17.64, 8.7, LESTE, 1.4, 0.5, 2), encostado('armario', -13.3, 0.42, NORTE, 1.1, 0.6, 2.1),
  // Cozinha
  { tipo: 'bancada', x: -10.2, z: -4.4, largura: 1, profundidade: 2.8, altura: 0.95, lado: 1 },
  encostado('fogao', -7.45, -2, OESTE, 1.8, 0.7, 0.95), encostado('geladeira', -7.45, -4.6, OESTE, 0.9, 0.7, 1.9),
  encostado('adega', -12.9, -8.64, NORTE, 1.4, 0.5, 2), encostado('aparador', -10.7, -8.64, NORTE, 1.6, 0.5, 0.95),
  encostado('armario', -9, -11.6, LESTE, 0.9, 0.6, 2.1),
];
const doBaile: Movel[] = [
  // Salão de baile
  ...[-79.5, -84, -87.5].map((z) => encostado('vitrine', 2.64, z, OESTE, 1.2, 0.5, 1.5)), ...[-79, -85.3].map((z) => encostado('vitrine', -9.64, z, LESTE, 1.2, 0.5, 1.5)),
  ...[-7.5, 0.5].flatMap((x) => [-80, -86.6].map((z): Movel => ({ tipo: 'coluna', x, z, largura: 0.5, profundidade: 0.5, altura: 3, lado: 1 }))),
  { tipo: 'piano', x: -8.6, z: -88.7, largura: 1.7, profundidade: 1.6, altura: 1.05, lado: 1 },
  mesaPosta(-5.8, -88.4), mesaPosta(-1.2, -88.4),
  encostado('armario', 1.95, -77.22, SUL, 1.1, 0.6, 2.1), encostado('armario', -6.2, -77.22, SUL, 1.1, 0.6, 2.1),
  // Lavanderia
  ...[-19.8, -18.9, -18, -17.1, -16.2].map((x) => encostado('lavadora', x, -87.5, NORTE, 0.86, 0.8, 1.05)),
  { tipo: 'bancada', x: -16.5, z: -82.5, largura: 3.2, profundidade: 1, altura: 0.95, lado: 1 },
  ...[[-20.45, -77.4], [-10.6, -79.4], [-11, -87.4], [-14.9, -87.4]].map(([x, z]): Movel => ({ tipo: 'cesto', x: x!, z: z!, largura: 0.8, profundidade: 0.8, altura: 0.85, lado: 1, frente: 0 })),
  encostado('arara', -20.6, -81.5, LESTE, 1.6, 0.5, 1.7), encostado('arara', -13.2, -77.2, SUL, 1.6, 0.5, 1.7),
  encostado('armario', -10.42, -85.5, OESTE, 0.9, 0.6, 2.1),
];

export const MOVEIS: Movel[] = [
  { tipo: 'portaGiratoria', x: 0, z: 9.3, largura: 2.5, profundidade: 1.4, altura: 2.6, lado: 1 },
  { tipo: 'balcao', x: -4.4, z: 4, largura: 0.8, profundidade: 4, altura: 1.1, lado: 1 },
  { tipo: 'carrinho', x: -4.9, z: 9.2, largura: 0.7, profundidade: 1.1, altura: 1, lado: -1 },
  { tipo: 'carrinho', x: 5.35, z: 5.1, largura: 0.7, profundidade: 1.1, altura: 1, lado: 1 },
  { tipo: 'sofa', x: 4.9, z: 7.9, largura: 0.9, profundidade: 2.2, altura: 0.8, lado: 1 },
  { tipo: 'mesa', x: 3.6, z: 7.9, largura: 0.8, profundidade: 1.2, altura: 0.45, lado: 1 },
  { tipo: 'corda', x: 5.05, z: 2.4, largura: 0.12, profundidade: 2.8, altura: 1, lado: 1 },
  { tipo: 'corda', x: 0, z: -12.45, largura: 3.8, profundidade: 0.12, altura: 1, lado: 1 },
  { tipo: 'corda', x: -5.75, z: 7.1, largura: 0.12, profundidade: 1.8, altura: 1, lado: 1 },
  { tipo: 'coluna', x: -2.2, z: 5, largura: 0.5, profundidade: 0.5, altura: 3, lado: 1 },
  { tipo: 'coluna', x: 2.2, z: 5, largura: 0.5, profundidade: 0.5, altura: 3, lado: 1 },
  { tipo: 'vaso', x: -1.65, z: -26.8, largura: 0.45, profundidade: 0.45, altura: 1.1, lado: -1 },
  { tipo: 'vaso', x: 5.5, z: 9.5, largura: 0.5, profundidade: 0.5, altura: 1.1, lado: 1 },
  // armários de serviço: só servem para se esconder
  { tipo: 'armario', x: -3.3, z: 0.42, largura: 1.1, profundidade: 0.6, altura: 2.1, lado: -1, frente: Math.PI },
  { tipo: 'armario', x: 1.6, z: -7, largura: 0.6, profundidade: 0.9, altura: 2.1, lado: 1, frente: Math.PI / 2 },
  { tipo: 'armario', x: 1.6, z: -13.6, largura: 0.6, profundidade: 0.9, altura: 2.1, lado: 1, frente: Math.PI / 2 },
  { tipo: 'armario', x: 0.9, z: -26.8, largura: 1.1, profundidade: 0.6, altura: 2.1, lado: 1, frente: Math.PI },
  ...doServico,
  ...QUARTOS.slice(0, 8).flatMap(doQuarto),
  { tipo: 'carrinho', x: 7.45, z: -60.9, largura: 0.7, profundidade: 1.1, altura: 1, lado: 1 },
  { tipo: 'carrinho', x: -7.45, z: -76, largura: 0.7, profundidade: 1.1, altura: 1, lado: -1 },
  { tipo: 'vaso', x: -4.5, z: -60.45, largura: 0.45, profundidade: 0.45, altura: 1.1, lado: 1 },
  { tipo: 'vaso', x: -4.5, z: -76.35, largura: 0.45, profundidade: 0.45, altura: 1.1, lado: 1 },
  { tipo: 'armario', x: -2.1, z: -57.3, largura: 0.6, profundidade: 0.9, altura: 2.1, lado: -1, frente: -Math.PI / 2 },
  { tipo: 'armario', x: -7.58, z: -65.6, largura: 0.6, profundidade: 0.9, altura: 2.1, lado: -1, frente: -Math.PI / 2 },
  { tipo: 'armario', x: 7.58, z: -71.2, largura: 0.6, profundidade: 0.9, altura: 2.1, lado: 1, frente: Math.PI / 2 },
  ...QUARTOS.slice(8).flatMap(doQuarto),
  ...doBaile,
];

export const INICIO: Ponto & { giro: number } = { x: 0, z: 6, giro: 0 };

function caixasDaParede(p: Parede): Caixa[] {
  const pedaco = (a: number, b: number, altura = ALTURA, base = 0) => {
    const meio = (a + b) / 2;
    const comprimento = b - a;
    return p.eixo === 'x'
      ? caixa(meio, p.fixo, comprimento, ESPESSURA, altura, base)
      : caixa(p.fixo, meio, ESPESSURA, comprimento, altura, base);
  };
  const saida: Caixa[] = [];
  let cursor = p.de;
  for (const v of [...p.vaos].sort((a, b) => a.em - b.em)) {
    const a = v.em - v.largura / 2;
    const b = v.em + v.largura / 2;
    saida.push(pedaco(cursor, a), pedaco(a, b, ALTURA - v.altura, v.altura));
    if (v.base) saida.push(pedaco(a, b, v.base));
    cursor = b;
  }
  saida.push(pedaco(cursor, p.ate));
  return saida;
}

export const CAIXAS_DAS_PAREDES: Caixa[] = PAREDES.flatMap(caixasDaParede);
const doMovel = (m: Movel): Caixa => caixa(m.x, m.z, m.largura, m.profundidade, m.altura);
export const CAIXAS_DOS_MOVEIS: Caixa[] = MOVEIS.filter((m) => m.tipo !== 'corda').map(doMovel);
/** O balcão que avança do guichê para o lado de quem vende. */
export function balcaoDoGuiche(g: Ponto & { giro: number }): Caixa {
  const dx = -Math.round(Math.sin(g.giro)), dz = -Math.round(Math.cos(g.giro));
  const sai = ESPESSURA / 2 + GUICHE.balcao / 2;
  return caixa(g.x + dx * sai, g.z + dz * sai, dx ? GUICHE.balcao : GUICHE.largura, dz ? GUICHE.balcao : GUICHE.largura, GUICHE.base);
}
/** Os vãos dos guichês, por onde a câmera não passa. */
export const VAOS_DOS_GUICHES: Caixa[] = GUICHES.map((g) => {
  const deLado = Math.abs(Math.sin(g.giro)) > 0.5;
  return caixa(g.x, g.z, deLado ? ESPESSURA : GUICHE.largura, deLado ? GUICHE.largura : ESPESSURA, GUICHE.topo - GUICHE.base, GUICHE.base);
});
/** Piso e teto só interessam à câmera. */
export const PISO_E_TETO: Caixa[] = [-8, -73].flatMap((z) => [caixa(-4, z, 40, 40, 1, -1), caixa(-4, z, 40, 40, 1, ALTURA)]);
/** O que bloqueia a passagem em cada andar, sem as portas. */
const TUDO = [...CAIXAS_DAS_PAREDES, ...CAIXAS_DOS_MOVEIS, ...ESCADAS.map((e) => e.vao)];
export const doAndar = <C extends { z0: number }>(cs: readonly C[], a: Andar): C[] => cs.filter((c) => andarEm({ z: c.z0 }) === a);
export const SOLIDOS: Record<Andar, Caixa[]> = { 1: doAndar(TUDO, 1), 2: doAndar(TUDO, 2) };
/** As cordas que interditam a escada e o resto da entrada na primeira expedição (D-121). Só bloqueiam o jogador. */
export const CORDAS: Caixa[] = MOVEIS.filter((m) => m.tipo === 'corda').map(doMovel);
export function escadaPerto(p: Ponto, giro: number): Escada | undefined {
  return ESCADAS.find((e) => Math.hypot(p.x - e.ponto.x, p.z - e.ponto.z) < 1.4 && Math.cos(giro - e.frente) > 0.4);
}

export const areaEm = (p: Ponto): Area | undefined =>
  AREAS.find((a) => p.x >= a.x0 && p.x <= a.x1 && p.z >= a.z0 && p.z <= a.z1);

/** Onde o jogador cabe (D-145): os guarda-roupas e os armários de serviço. `ponto` é o lugar logo à frente. */
export interface Esconderijo { caixa: Caixa; tipo: 'guardaRoupa' | 'armario'; area: string; frente: number; ponto: Ponto }
export const ESCONDERIJOS: Esconderijo[] = MOVEIS.flatMap((m) => {
  if (m.tipo !== 'guardaRoupa' && m.tipo !== 'armario') return [];
  const frente = m.frente ?? 0;
  const dx = -Math.sin(frente), dz = -Math.cos(frente);
  const sai = (Math.abs(dx) > 0.5 ? m.largura : m.profundidade) / 2 + 0.4;
  return [{ caixa: caixa(m.x, m.z, m.largura, m.profundidade, m.altura), tipo: m.tipo, area: areaEm(m)!.id, frente, ponto: { x: m.x + dx * sai, z: m.z + dz * sai } }];
});

import { caixa, type Caixa, type Ponto } from './geometria';

/**
 * O hotel desce (D-117). Andar 1, a entrada: o Saguão e 4 quartos do Corredor 100. Andar 2, o meio: o Corredor 200.
 * Os dois ficam no mesmo plano, longe um do outro, e a escada leva de um ao outro. Medidas em metros.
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
export type TipoDeMovel = 'balcao' | 'cama' | 'guardaRoupa' | 'criadoMudo' | 'frigobar' | 'sofa' | 'mesa' | 'corda' | 'coluna' | 'portaGiratoria' | 'carrinho' | 'vaso' | 'armario';

export const SAGUAO: Area = { id: 'saguao', nome: 'Saguão', tipo: 'comum', x0: -6, x1: 6, z0: 0, z1: 10 };
export const CORREDOR: Area = { id: 'corredor-100', nome: 'Corredor 100', tipo: 'corredor', x0: -2, x1: 2, z0: -14, z1: 0 };

/** O Corredor 200 dá a volta em si mesmo: quatro trechos em torno de um miolo de quartos. */
const DOIS = 'Corredor 200';
export const PATAMAR: Area = { id: 'patamar-200', nome: 'Patamar', tipo: 'comum', x0: -2.5, x1: 2.5, z0: -60, z1: -56 };
export const ANEL: Area[] = [
  { id: 'corredor-200-sul', nome: DOIS, tipo: 'corredor', x0: -5, x1: 5, z0: -62.8, z1: -60 },
  { id: 'corredor-200-oeste', nome: DOIS, tipo: 'corredor', x0: -8, x1: -5, z0: -76.8, z1: -60 },
  { id: 'corredor-200-norte', nome: DOIS, tipo: 'corredor', x0: -5, x1: 5, z0: -76.8, z1: -74 },
  { id: 'corredor-200-leste', nome: DOIS, tipo: 'corredor', x0: 5, x1: 8, z0: -76.8, z1: -60 },
];

const LINHAS = [-4.2, -9.8];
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

export const AREAS: Area[] = [SAGUAO, CORREDOR, PATAMAR, ...ANEL, ...QUARTOS];

const porta = (em: number): Vao => ({ em, largura: PORTA.largura, altura: PORTA.altura });
const portas = LINHAS.map(porta);
/** Guichês de venda, embutidos nas paredes das áreas comuns (D-203). `giro`: para onde o guichê olha. */
export const GUICHE = { largura: 1.1, base: 1, topo: 2.15, fundo: 1.1, balcao: 0.25 };
export const GUICHES: (Ponto & { giro: number })[] = [{ x: 4.4, z: 0, giro: Math.PI }, { x: -3, z: 10, giro: 0 }, { x: -2, z: -0.75, giro: -Math.PI / 2 },
  { x: -3, z: -76.8, giro: Math.PI }, { x: 2.5, z: -58, giro: Math.PI / 2 }];
/** Vão da escada: só se atravessa pela ação de descer ou subir. */
const ESCADA = { largura: 2.4, altura: 2.4 };
/** `ponto`: de onde se usa. `chega`: onde se aparece no outro andar. */
export interface Escada { nome: string; ponto: Ponto; frente: number; vao: Caixa; chega: Ponto & { giro: number } }
export const ESCADAS: Escada[] = [
  { nome: 'Descer ao Corredor 200', ponto: { x: 5.3, z: 2.4 }, frente: -Math.PI / 2, vao: caixa(6, 2.4, ESPESSURA, ESCADA.largura, ESCADA.altura), chega: { x: 0, z: -57.6, giro: 0 } },
  { nome: 'Subir ao Saguão', ponto: { x: 0, z: -56.7 }, frente: Math.PI, vao: caixa(0, -56, ESCADA.largura, ESPESSURA, ESCADA.altura), chega: { x: 4.4, z: 2.4, giro: Math.PI / 2 } },
];
const guiche = (em: number): Vao => ({ em, largura: GUICHE.largura, altura: GUICHE.topo, base: GUICHE.base });

export const PAREDES: Parede[] = [
  { eixo: 'x', fixo: 10, de: -6, ate: 6, vaos: [guiche(-3)] },
  { eixo: 'z', fixo: -6, de: 0, ate: 10, vaos: [] },
  { eixo: 'z', fixo: 6, de: 0, ate: 10, vaos: [{ em: 2.4, ...ESCADA }] },
  { eixo: 'x', fixo: 0, de: -7, ate: 7, vaos: [{ em: 0, largura: 2.8, altura: 2.6 }, guiche(4.4)] },
  { eixo: 'z', fixo: -2, de: -14, ate: 0, vaos: [...portas, guiche(-0.75)] },
  { eixo: 'z', fixo: 2, de: -14, ate: 0, vaos: portas },
  { eixo: 'x', fixo: -14, de: -2, ate: 2, vaos: [] },
  // Corredor 200
  { eixo: 'x', fixo: -56, de: -2.5, ate: 2.5, vaos: [{ em: 0, ...ESCADA }] },
  { eixo: 'z', fixo: -2.5, de: -60, ate: -56, vaos: [] },
  { eixo: 'z', fixo: 2.5, de: -60, ate: -56, vaos: [guiche(-58)] },
  { eixo: 'x', fixo: -60, de: -13, ate: 13, vaos: [{ em: 0, largura: 2.8, altura: 2.6 }] },
  { eixo: 'x', fixo: -76.8, de: -13, ate: 13, vaos: [guiche(-3)] },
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
      { eixo: 'z', fixo: lado * 7, de: -12.6, ate: -1.4, vaos: [] },
      ...[-1.4, -7, -12.6].map((fixo): Parede => ({ eixo: 'x', fixo, de, ate: de + 5, vaos: [] })),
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

export const MOVEIS: Movel[] = [
  { tipo: 'portaGiratoria', x: 0, z: 9.3, largura: 2.5, profundidade: 1.4, altura: 2.6, lado: 1 },
  { tipo: 'balcao', x: -4.4, z: 4, largura: 0.8, profundidade: 4, altura: 1.1, lado: 1 },
  { tipo: 'carrinho', x: -4.9, z: 8.2, largura: 0.7, profundidade: 1.1, altura: 1, lado: -1 },
  { tipo: 'carrinho', x: 5.35, z: 5.1, largura: 0.7, profundidade: 1.1, altura: 1, lado: 1 },
  { tipo: 'sofa', x: 4.9, z: 7.9, largura: 0.9, profundidade: 2.2, altura: 0.8, lado: 1 },
  { tipo: 'mesa', x: 3.6, z: 7.9, largura: 0.8, profundidade: 1.2, altura: 0.45, lado: 1 },
  { tipo: 'corda', x: 5.05, z: 2.4, largura: 0.12, profundidade: 2.8, altura: 1, lado: 1 },
  { tipo: 'coluna', x: -2.6, z: 7, largura: 0.5, profundidade: 0.5, altura: 3, lado: 1 },
  { tipo: 'coluna', x: 2.2, z: 5, largura: 0.5, profundidade: 0.5, altura: 3, lado: 1 },
  { tipo: 'vaso', x: -1.65, z: -13.6, largura: 0.45, profundidade: 0.45, altura: 1.1, lado: -1 },
  { tipo: 'vaso', x: 5.5, z: 9.5, largura: 0.5, profundidade: 0.5, altura: 1.1, lado: 1 },
  // armários de serviço: só servem para se esconder
  { tipo: 'armario', x: -3.3, z: 0.42, largura: 1.1, profundidade: 0.6, altura: 2.1, lado: -1, frente: Math.PI },
  { tipo: 'armario', x: 1.6, z: -7, largura: 0.6, profundidade: 0.9, altura: 2.1, lado: 1, frente: Math.PI / 2 },
  { tipo: 'armario', x: 0.9, z: -13.6, largura: 1.1, profundidade: 0.6, altura: 2.1, lado: 1, frente: Math.PI },
  ...QUARTOS.slice(0, 4).flatMap(doQuarto),
  { tipo: 'carrinho', x: 7.45, z: -60.9, largura: 0.7, profundidade: 1.1, altura: 1, lado: 1 },
  { tipo: 'carrinho', x: -7.45, z: -76, largura: 0.7, profundidade: 1.1, altura: 1, lado: -1 },
  { tipo: 'vaso', x: -4.5, z: -60.45, largura: 0.45, profundidade: 0.45, altura: 1.1, lado: 1 },
  { tipo: 'vaso', x: 4.5, z: -76.35, largura: 0.45, profundidade: 0.45, altura: 1.1, lado: 1 },
  { tipo: 'armario', x: -2.1, z: -57.3, largura: 0.6, profundidade: 0.9, altura: 2.1, lado: -1, frente: -Math.PI / 2 },
  { tipo: 'armario', x: -7.58, z: -65.6, largura: 0.6, profundidade: 0.9, altura: 2.1, lado: -1, frente: -Math.PI / 2 },
  { tipo: 'armario', x: 7.58, z: -71.2, largura: 0.6, profundidade: 0.9, altura: 2.1, lado: 1, frente: Math.PI / 2 },
  ...QUARTOS.slice(4).flatMap(doQuarto),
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
export const CAIXAS_DOS_MOVEIS: Caixa[] = MOVEIS.map((m) => caixa(m.x, m.z, m.largura, m.profundidade, m.altura));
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
export const PISO_E_TETO: Caixa[] = [-2, -66].flatMap((z) => [caixa(0, z, 40, 40, 1, -1), caixa(0, z, 40, 40, 1, ALTURA)]);
/** O que bloqueia a passagem em cada andar, sem as portas. */
const TUDO = [...CAIXAS_DAS_PAREDES, ...CAIXAS_DOS_MOVEIS, ...ESCADAS.map((e) => e.vao)];
export const doAndar = <C extends { z0: number }>(cs: readonly C[], a: Andar): C[] => cs.filter((c) => andarEm({ z: c.z0 }) === a);
export const SOLIDOS: Record<Andar, Caixa[]> = { 1: doAndar(TUDO, 1), 2: doAndar(TUDO, 2) };
/** A corda que interdita a escada na primeira expedição (D-121). */
export const CORDA: Caixa = CAIXAS_DOS_MOVEIS[MOVEIS.findIndex((m) => m.tipo === 'corda')]!;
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

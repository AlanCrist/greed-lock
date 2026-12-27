import { caixa, type Caixa, type Ponto } from './geometria';

/** Primeira expedição (D-121): o Saguão e os 4 primeiros quartos do Corredor 100. Medidas em metros. */
export const ALTURA = 3;
export const ESPESSURA = 0.2;
export const PORTA = { largura: 1.1, altura: 2.25 };

/** `altura` é o topo do vão; `base`, onde ele começa, quando não é no piso. */
export interface Vao { em: number; largura: number; altura: number; base?: number }
/** Parede reta, paralela a um dos eixos. `em` dos vãos é a coordenada no eixo da parede. */
export interface Parede { eixo: 'x' | 'z'; fixo: number; de: number; ate: number; vaos: Vao[] }
export interface Area { id: string; nome: string; x0: number; x1: number; z0: number; z1: number }
export interface Quarto extends Area { numero: number; lado: -1 | 1; porta: Ponto }
export interface Movel { tipo: TipoDeMovel; x: number; z: number; largura: number; profundidade: number; altura: number; lado: -1 | 1; quarto?: number;
  /** Para onde a frente do móvel olha, como o giro do personagem: 0 é o fundo do corredor. */
  frente?: number }
export type TipoDeMovel = 'balcao' | 'cama' | 'guardaRoupa' | 'criadoMudo' | 'frigobar' | 'sofa' | 'mesa' | 'corda' | 'coluna' | 'portaGiratoria' | 'carrinho' | 'vaso' | 'armario';

export const SAGUAO: Area = { id: 'saguao', nome: 'Saguão', x0: -6, x1: 6, z0: 0, z1: 10 };
export const CORREDOR: Area = { id: 'corredor-100', nome: 'Corredor 100', x0: -2, x1: 2, z0: -14, z1: 0 };

const LINHAS = [-4.2, -9.8];
export const QUARTOS: Quarto[] = LINHAS.flatMap((z, i) =>
  ([-1, 1] as const).map((lado, j): Quarto => {
    const numero = 101 + i * 2 + j;
    return {
      id: `quarto-${numero}`, nome: `Quarto ${numero}`, numero, lado, porta: { x: lado * 2, z },
      x0: lado < 0 ? -7 : 2, x1: lado < 0 ? -2 : 7, z0: z - 2.8, z1: z + 2.8,
    };
  }));

export const AREAS: Area[] = [SAGUAO, CORREDOR, ...QUARTOS];

const portas = LINHAS.map((em): Vao => ({ em, largura: PORTA.largura, altura: PORTA.altura }));
/** Guichês de venda, embutidos nas paredes das áreas comuns (D-203). `giro`: para onde o guichê olha. */
export const GUICHE = { largura: 1.1, base: 1, topo: 2.15, fundo: 1.1, balcao: 0.25 };
export const GUICHES: (Ponto & { giro: number })[] = [{ x: 4.4, z: 0, giro: Math.PI }, { x: -3, z: 10, giro: 0 }, { x: -2, z: -0.75, giro: -Math.PI / 2 }];
const guiche = (em: number): Vao => ({ em, largura: GUICHE.largura, altura: GUICHE.topo, base: GUICHE.base });

export const PAREDES: Parede[] = [
  { eixo: 'x', fixo: 10, de: -6, ate: 6, vaos: [guiche(-3)] },
  { eixo: 'z', fixo: -6, de: 0, ate: 10, vaos: [] },
  { eixo: 'z', fixo: 6, de: 0, ate: 10, vaos: [] },
  { eixo: 'x', fixo: 0, de: -7, ate: 7, vaos: [{ em: 0, largura: 2.8, altura: 2.6 }, guiche(4.4)] },
  { eixo: 'z', fixo: -2, de: -14, ate: 0, vaos: [...portas, guiche(-0.75)] },
  { eixo: 'z', fixo: 2, de: -14, ate: 0, vaos: portas },
  { eixo: 'x', fixo: -14, de: -2, ate: 2, vaos: [] },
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
  const z = q.porta.z;
  return [
    { tipo: 'cama', x: lado * 5.85, z: z - 1.45, largura: 2, profundidade: 1.6, altura: 0.6, lado, quarto },
    { tipo: 'criadoMudo', x: lado * 6.6, z: z - 0.3, largura: 0.5, profundidade: 0.5, altura: 0.6, lado, quarto },
    { tipo: 'guardaRoupa', x: lado * 4.6, z: z + 2.4, largura: 1.4, profundidade: 0.6, altura: 2.1, lado, quarto },
    { tipo: 'frigobar', x: lado * 6.55, z: z + 2.35, largura: 0.6, profundidade: 0.6, altura: 0.9, lado, quarto },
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
  ...QUARTOS.flatMap(doQuarto),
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
export const PISO_E_TETO: Caixa[] = [caixa(0, -2, 40, 40, 1, -1), caixa(0, -2, 40, 40, 1, ALTURA)];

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

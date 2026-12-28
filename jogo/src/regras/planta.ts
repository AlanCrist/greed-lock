import { caixa, type Caixa, type Ponto } from './geometria';

/** As peças de que todo lugar é feito. Medidas em metros. */
export type Lugar = 'hotel' | 'hospital';
/** O hotel desce do 1 ao 3; o hospital sobe do 4 ao 6. Ficam no mesmo plano, longe um do outro. */
export type Andar = 1 | 2 | 3 | 4 | 5 | 6;
export const LUGARES = ['hotel', 'hospital'] as const satisfies readonly Lugar[];
export const ANDARES_DO: Record<Lugar, readonly [Andar, Andar, Andar]> = { hotel: [1, 2, 3], hospital: [4, 5, 6] };
const TODOS = [1, 2, 3, 4, 5, 6] as const satisfies readonly Andar[];
export const porAndar = <T>(f: (a: Andar) => T): Record<Andar, T> => Object.fromEntries(TODOS.map((a) => [a, f(a)])) as Record<Andar, T>;
export const andarEm = (p: { z: number }): Andar => (p.z < -380 ? 6 : p.z < -280 ? 5 : p.z < -180 ? 4 : p.z < -100 ? 3 : p.z < -40 ? 2 : 1);
export const lugarDoAndar = (a: Andar): Lugar => (a > 3 ? 'hospital' : 'hotel');
export const lugarEm = (p: { z: number }): Lugar => lugarDoAndar(andarEm(p));
/** 1 é a entrada; 3, o fundo. */
export const profundidadeDo = (a: Andar): 1 | 2 | 3 => (((a - 1) % 3) + 1) as 1 | 2 | 3;
export const ehFundo = (a: Andar): boolean => profundidadeDo(a) === 3;

export const ALTURA = 3;
export const ESPESSURA = 0.2;
export const PORTA = { largura: 1.1, altura: 2.25 };

/** `altura` é o topo do vão; `base`, onde ele começa, quando não é no piso. */
export interface Vao { em: number; largura: number; altura: number; base?: number }
/** Parede reta, paralela a um dos eixos. `em` dos vãos é a coordenada no eixo da parede. */
export interface Parede { eixo: 'x' | 'z'; fixo: number; de: number; ate: number; vaos: Vao[] }
/** `ala`: no hospital, a que só se abre pelo painel. */
export interface Area { id: string; nome: string; tipo: 'comum' | 'corredor' | 'quarto'; x0: number; x1: number; z0: number; z1: number; ala?: number }
export interface Quarto extends Area { numero: number; lado: -1 | 1; porta: Ponto }
export interface Movel { tipo: TipoDeMovel; x: number; z: number; largura: number; profundidade: number; altura: number; lado: -1 | 1; quarto?: number;
  /** Para onde a frente do móvel olha, como o giro do personagem: 0 é o fundo do corredor. */
  frente?: number }
type DoHotel = 'balcao' | 'cama' | 'guardaRoupa' | 'criadoMudo' | 'frigobar' | 'sofa' | 'mesa' | 'corda' | 'coluna' | 'portaGiratoria' | 'carrinho' | 'vaso' | 'armario'
  | 'aparador' | 'adega' | 'geladeira' | 'vitrine' | 'cesto' | 'arara' | 'mesaPosta' | 'bancada' | 'fogao' | 'lavadora' | 'piano'
  | 'escaninho' | 'roupeiro' | 'livreiro' | 'cristaleira'
  | 'escrivaninha' | 'estante' | 'pedestal' | 'cofreFinal' | 'passagem';
export type MovelDoHospital = 'leito' | 'mesinha' | 'armarinho' | 'curativos' | 'remedios' | 'prateleira' | 'arquivo' | 'instrumentos' | 'gaveta' | 'bandejas' | 'maquina' | 'altar' | 'fichas' | 'jogos' | 'cabideiro'
  | 'longarina' | 'divisoria' | 'maca' | 'mesaCirurgica' | 'raioX' | 'banco' | 'mesaDoRefeitorio' | 'posto' | 'dispensador' | 'gavetaFinal' | 'leitoril' | 'cadeiraDeRodas' | 'televisao';
export type TipoDeMovel = DoHotel | MovelDoHospital;

/** O número como está na porta: os do fundo do hotel têm zeros na frente. */
export const placaDe = (numero: number): string => String(numero).padStart(3, '0');
/** Todo quarto tem 5 × 5,6 metros. `lado`: para que lado do corredor ele fica. */
export const quarto = (numero: number, x: number, z: number, lado: -1 | 1): Quarto => ({
  id: `quarto-${numero}`, nome: `Quarto ${placaDe(numero)}`, tipo: 'quarto', numero, lado, porta: { x, z },
  x0: lado < 0 ? x - 5 : x, x1: lado < 0 ? x : x + 5, z0: z - 2.8, z1: z + 2.8,
});
export const porta = (em: number): Vao => ({ em, largura: PORTA.largura, altura: PORTA.altura });
/** Guichês de venda, embutidos nas paredes das áreas comuns (D-203). `giro`: para onde o guichê olha. */
export const GUICHE = { largura: 1.1, base: 1, topo: 2.15, fundo: 1.1, balcao: 0.25 };
export const guiche = (em: number): Vao => ({ em, largura: GUICHE.largura, altura: GUICHE.topo, base: GUICHE.base });
/** Vão da escada: só se atravessa pela ação de descer ou subir. */
export const ESCADA = { largura: 2.4, altura: 2.4 };
/** `ponto`: de onde se usa. `chega`: onde se aparece no outro andar. O elevador de carga não tem vão: a porta dele é fechada. */
export interface Escada { nome: string; ponto: Ponto; frente: number; vao?: Caixa; chega: Ponto & { giro: number } }
/** Encostado nesta parede, e de frente para o lado oposto. */
export const NORTE = Math.PI, SUL = 0, LESTE = -Math.PI / 2, OESTE = Math.PI / 2;
/** Encostado na parede e virado para `frente`. `comprimento` vai ao longo da parede. */
export const encostado = (tipo: TipoDeMovel, x: number, z: number, frente: number, comprimento: number, fundo: number, altura: number): Movel => {
  const deLado = Math.abs(Math.sin(frente)) > 0.5;
  return { tipo, x, z, largura: deLado ? fundo : comprimento, profundidade: deLado ? comprimento : fundo, altura, lado: 1, frente };
};
export const vaoDaEscada = (x: number, z: number, deLado = false): Caixa => caixa(x, z, deLado ? ESPESSURA : ESCADA.largura, deLado ? ESCADA.largura : ESPESSURA, ESCADA.altura);

/** Os tipos de arma (D-208). O nível dá a força; o tipo, o jeito de lutar. Imagens: docs/imagens/armas-tipos-*.jpg. */
export type EstiloDePerto = 'equilibrada' | 'rapida' | 'pesada' | 'longa';
export type EstiloDeFogo = 'revolver' | 'espingarda' | 'pregos' | 'besta';
export type Estilo = EstiloDePerto | EstiloDeFogo;
type Nivel = 'C' | 'B' | 'A' | 'S' | 'S+';
type NivelDaArma = 'Kit' | Nivel;

interface DePerto {
  nomes: Record<Nivel, string>; tamanho: [number, number]; resumo: string;
  dano: number; duracao: number; impacto: number; alcance: number; arco: number; folego: number; empurrao: number;
  /** Até onde se ouve a pancada, e quanto a atenção do lugar sobe. */
  ruido: number; estrondo: number;
  /** Segundos em que o inimigo fica no chão. */
  derruba?: number;
  /** Bate na parede se houver uma mais perto que isto. */
  precisaDe?: number;
}
export const DE_PERTO: Record<EstiloDePerto, DePerto> = {
  equilibrada: { nomes: { C: 'Taco', B: 'Pé de cabra', A: 'Machado', S: 'Machado do gerente', 'S+': 'Machado do primeiro porteiro' }, tamanho: [1, 3], resumo: 'equilibrada', dano: 1, duracao: 0.55, impacto: 0.2, alcance: 1.55, arco: 1.05, folego: 0.14, empurrao: 2.5, ruido: 5, estrondo: 2 },
  rapida: { nomes: { C: 'Tesoura', B: 'Navalha', A: 'Faca de chef', S: 'Navalha de prata', 'S+': 'Abridor de cartas do proprietário' }, tamanho: [1, 2], resumo: 'rápida e silenciosa', dano: 0.55, duracao: 0.28, impacto: 0.1, alcance: 1.25, arco: 0.9, folego: 0.06, empurrao: 0.8, ruido: 1.5, estrondo: 0.4 },
  pesada: { nomes: { C: 'Extintor', B: 'Marreta', A: 'Castiçal de bronze', S: 'Marreta de ferro preto', 'S+': 'Badalo do sino do hotel' }, tamanho: [2, 3], resumo: 'lenta, derruba o inimigo', dano: 2.2, duracao: 1.1, impacto: 0.55, alcance: 1.6, arco: 1.15, folego: 0.3, empurrao: 6, ruido: 9, estrondo: 5, derruba: 1 },
  longa: { nomes: { C: 'Taco de golfe', B: 'Varão de cortina', A: 'Lança do salão', S: 'Estoque do porteiro', 'S+': 'Cetro do baile' }, tamanho: [1, 4], resumo: 'alcança longe, só à frente', dano: 0.95, duracao: 0.7, impacto: 0.28, alcance: 2.45, arco: 0.38, folego: 0.16, empurrao: 3.5, ruido: 4, estrondo: 1.6, precisaDe: 0.9 },
};
/** Depois de derrubado, o inimigo não cai de novo por este tempo: senão, ninguém o deixaria levantar. */
export const FIRME = 4;

interface DeFogo {
  nomes: Record<Nivel, string>; tamanho: [number, number]; resumo: string;
  dano: Record<NivelDaArma, number>; carregador: number; intervalo: number; recarga: number;
  /** Até `perto` o dano é inteiro; em `longe`, só resta `sobra` dele. */
  perto: number; longe: number; sobra: number;
  empurrao: number; ruido: number; estrondo: [number, number]; tranco: number;
  /** Tiros por unidade de munição, e o que ela custa. */
  municao: { nome: string; tiros: number; preco: number; pilha?: number; achada: number };
  /** Segurar o botão continua atirando. */
  repete?: boolean;
  /** A flecha fica no chão, e a corda se arma sozinha enquanto houver outra. */
  recolhe?: boolean;
}
/** O nível C não derruba o Mensageiro com um tiro só, em nenhum tipo (D-202). */
export const DE_FOGO: Record<EstiloDeFogo, DeFogo> = {
  revolver: { nomes: { C: 'Garrucha', B: 'Revólver', A: 'Pistola', S: 'Revólver de madrepérola', 'S+': 'Pistola do hóspede 000' }, tamanho: [2, 1], resumo: '6 tiros', dano: { Kit: 0, C: 1, B: 1, A: 1, S: 1, 'S+': 1 }, carregador: 6, intervalo: 0.45, recarga: 2, perto: 40, longe: 41, sobra: 1, empurrao: 7, ruido: 22, estrondo: [22, 6], tranco: 0.35, municao: { nome: 'Munição', tiros: 6, preco: 1500, achada: 1 } },
  espingarda: { nomes: { C: 'Espingarda velha', B: 'Espingarda de dois canos', A: 'Espingarda de caça', S: 'Espingarda gravada', 'S+': 'Espingarda do fundador' }, tamanho: [3, 1], resumo: '2 tiros, forte de perto', dano: { Kit: 0, C: 1.3, B: 1.9, A: 2.1, S: 2.1, 'S+': 2.1 }, carregador: 2, intervalo: 0.5, recarga: 2.4, perto: 3, longe: 9, sobra: 0.15, empurrao: 13, ruido: 30, estrondo: [30, 8], tranco: 0.8, municao: { nome: 'Cartuchos', tiros: 4, preco: 1500, achada: 1 } },
  pregos: { nomes: { C: 'Pistola de pregos', B: 'Pregadora de obra', A: 'Pregadora a gás', S: 'Pregadora de latão', 'S+': 'Pregadora que nunca falha' }, tamanho: [2, 1], resumo: '14 tiros fracos, pouco barulho', dano: { Kit: 0, C: 0.32, B: 0.32, A: 0.32, S: 0.32, 'S+': 0.32 }, carregador: 14, intervalo: 0.16, recarga: 2.2, perto: 7, longe: 14, sobra: 0.3, empurrao: 1.2, ruido: 5, estrondo: [2.5, 0.4], tranco: 0.08, municao: { nome: 'Pregos', tiros: 28, preco: 900, achada: 1 }, repete: true },
  besta: { nomes: { C: 'Besta de madeira', B: 'Besta de caça', A: 'Besta de aço', S: 'Besta de ébano', 'S+': 'Besta do salão de caça' }, tamanho: [2, 2], resumo: '1 flecha por vez, silenciosa', dano: { Kit: 0, C: 1.3, B: 1.7, A: 1.8, S: 1.8, 'S+': 1.8 }, carregador: 1, intervalo: 0.3, recarga: 2.4, perto: 40, longe: 41, sobra: 1, empurrao: 5, ruido: 2.5, estrondo: [1, 0], tranco: 0.15, municao: { nome: 'Flecha', tiros: 1, preco: 400, pilha: 5, achada: 4 }, recolhe: true },
};
export const ESTILOS_DE_PERTO = Object.keys(DE_PERTO) as EstiloDePerto[];
export const ESTILOS_DE_FOGO = Object.keys(DE_FOGO) as EstiloDeFogo[];

/** Quanto do dano resta a esta distância. */
export function restaDoDano({ perto, longe, sobra }: DeFogo, d: number): number {
  return 1 - (1 - sobra) * Math.max(0, Math.min(1, (d - perto) / (longe - perto)));
}

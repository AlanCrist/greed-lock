import { caixa, distanciaDaCaixa, type Caixa, type Ponto } from './geometria';
import { CATALOGO, NIVEIS, ORDEM_DAS_CLASSES, arma, estiloDeFogo, peca, type Item, type Nivel } from './itens';
import { DE_FOGO, ESTILOS_DE_FOGO, ESTILOS_DE_PERTO } from './armas';
import { ITEM_CALMANTE, MUNICAO } from './combate';
import { ANDARES_DO, MOVEIS, andarEm, areaEm, lugarEm, type Andar, type Lugar, type Movel } from './mapa';
import { guardar, novaMochila, organizar, type Mochila, type Pilha, type PilhaNaGrade } from './mochila';

export type TipoDeRecipiente = 'frigobar' | 'guardaRoupa' | 'criadoMudo' | 'balcao' | 'carrinho' | 'malas' | 'chao' | 'comprador' | 'deposito' | 'cofre' | 'bagagem'
  | 'aparador' | 'adega' | 'geladeira' | 'vitrine' | 'cesto' | 'arara' | 'escrivaninha' | 'cofreFinal' | 'pedestal'
  | 'mesinha' | 'armarinho' | 'curativos' | 'remedios' | 'prateleira' | 'arquivo' | 'instrumentos' | 'gaveta' | 'bandejas' | 'maquina' | 'altar' | 'fichas' | 'jogos' | 'cabideiro' | 'carga' | 'sacola' | 'gavetaFinal' | 'leitoril';
export const NOMES: Record<TipoDeRecipiente, string> = {
  frigobar: 'Frigobar', guardaRoupa: 'Guarda-roupa', criadoMudo: 'Criado-mudo', balcao: 'Balcão', carrinho: 'Carrinho de malas', malas: 'Mala do Mensageiro', chao: 'No chão', comprador: 'A figura', deposito: 'Depósito', cofre: 'Cofre', bagagem: 'Bagagem',
  aparador: 'Aparador', adega: 'Adega', geladeira: 'Geladeira', vitrine: 'Vitrine', cesto: 'Cesto de roupa', arara: 'Arara', escrivaninha: 'Escrivaninha', cofreFinal: 'Cofre da Gerência', pedestal: 'Pedestal',
  mesinha: 'Mesinha', armarinho: 'Armário do paciente', curativos: 'Carrinho de curativos', remedios: 'Armário de remédios', prateleira: 'Prateleira', arquivo: 'Arquivo', instrumentos: 'Mesa de instrumentos', gaveta: 'Gavetas', bandejas: 'Carrinho de bandejas', maquina: 'Máquina de lanches', altar: 'Altar',
  fichas: 'Balcão de fichas', jogos: 'Baú de jogos', cabideiro: 'Cabideiro', carga: 'Carga da maca', sacola: 'Pertences guardados', gavetaFinal: 'Gaveta 000', leitoril: 'Leitoril',
};
/** Cada recipiente dá itens do seu tema (D-115). Vale o tema inteiro do catálogo ou um tipo. */
export const TEMAS: Record<Exclude<TipoDeRecipiente, 'chao' | 'comprador' | 'deposito' | 'cofre' | 'cofreFinal' | 'pedestal' | 'gavetaFinal' | 'leitoril'>, string[]> = {
  frigobar: ['Frigobar'],
  guardaRoupa: ['Cama e banho', 'Chinelos', 'Bolsa', 'Frasqueira'],
  criadoMudo: ['Higiene e uso pessoal', 'Rádio', 'Despertador', 'Telefone', 'Abajur', 'Cinzeiro', 'Carta'],
  balcao: ['Recepção e equipe', 'Placa de porta', 'Carta', 'Estatueta', 'Relógio de parede'],
  malas: ['Mala', 'Frasqueira', 'Bolsa', 'Embrulho de presente', 'Recepção e equipe', 'Joia esquecida', 'Relógio de bolso'],
  bagagem: ['Mala', 'Frasqueira', 'Bolsa', 'Embrulho de presente', 'Baú de viagem', 'Joia esquecida', 'Relógio de bolso', 'Perfume', 'Quadro'],
  aparador: ['Restaurante'],
  adega: ['Garrafa de vinho', 'Taça'],
  geladeira: ['Frigobar'],
  vitrine: ['Estatueta', 'Joia esquecida', 'Relógio de bolso', 'Relógio de parede', 'Tapeçaria', 'Castiçal', 'Taça', 'Lustre'],
  cesto: ['Lençol', 'Toalha', 'Fronha', 'Travesseiro', 'Colcha'],
  arara: ['Uniforme', 'Quepe', 'Roupão', 'Chinelos'],
  escrivaninha: ['Recepção e equipe', 'Carta', 'Telefone', 'Relógio de bolso', 'Estatueta', 'Cinzeiro', 'Joia esquecida'],
  carrinho: ['Mala', 'Frasqueira', 'Bolsa', 'Embrulho de presente', 'Baú de viagem', 'Quadro'],
  // hospital
  mesinha: ['Pertences', 'Baralho', 'Terço', 'Sineta de cabeceira'],
  armarinho: ['Uniformes', 'Pijama', 'Muletas', 'Boneca', 'Maleta de médico'],
  curativos: ['Enfermagem', 'Bisturi', 'Pinça', 'Luvas cirúrgicas'],
  remedios: ['Frasco de comprimidos', 'Xarope', 'Ampola', 'Pomada', 'Vidro de botica', 'Caixa de medicamentos'],
  prateleira: ['Farmácia', 'Caixa de medicamentos'],
  arquivo: ['Papéis', 'Crachá'],
  instrumentos: ['Cirurgia', 'Estetoscópio', 'Medidor de pressão'],
  gaveta: ['Pertences', 'Sapato branco', 'Ficha de paciente'],
  bandejas: ['Cantina'],
  maquina: ['Gelatina', 'Sopa em lata', 'Suco de caixinha', 'Bolacha'],
  altar: ['Vela', 'Terço', 'Santinho', 'Imagem de santo'],
  fichas: ['Ficha de paciente', 'Receita', 'Crachá', 'Sineta de cabeceira', 'Óculos', 'Relógio de pulso'],
  jogos: ['Baralho', 'Jogo de xadrez', 'Disco', 'Boneca'],
  cabideiro: ['Uniformes'],
  carga: ['Caixa de medicamentos', 'Maleta de médico', 'Pertences', 'Estetoscópio', 'Lanterna clínica'],
  sacola: ['Pertences', 'Maleta de médico', 'Caixa de medicamentos', 'Disco'],
};
/** Chances por item em cada andar: S e S+ só saem do meio em diante (D-85, D-200). E de equipamento (D-173). */
export const CHANCES: Record<Andar, Record<Nivel, number>> = { 1: { C: 65, B: 30, A: 5, S: 0, 'S+': 0 }, 2: { C: 40, B: 30, A: 18, S: 9, 'S+': 3 }, 3: { C: 20, B: 27, A: 25, S: 18, 'S+': 10 },
  4: { C: 52, B: 35, A: 13, S: 0, 'S+': 0 }, 5: { C: 33, B: 31, A: 21, S: 11, 'S+': 4 }, 6: { C: 15, B: 25, A: 27, S: 21, 'S+': 12 } };
/** O fundo do hotel, para quem já esteve lá: inimigos mais fortes, loot melhor (D-72, D-135). */
export const CHANCES_DO_FUNDO: Record<Nivel, number> = { C: 10, B: 20, A: 29, S: 26, 'S+': 15 };
export const CHANCE_DE_PECA = 0.06;
const NIVEL_DA_PECA: Record<Andar, { C: number; B: number; A: number }> = { 1: { C: 75, B: 22, A: 3 }, 2: { C: 45, B: 45, A: 10 }, 3: { C: 15, B: 50, A: 35 }, 4: { C: 55, B: 38, A: 7 }, 5: { C: 30, B: 52, A: 18 }, 6: { C: 5, B: 50, A: 45 } };
/** Sorteios por andar, com o hotel aberto. */
export const ITENS: Record<Andar, number> = { 1: 28, 2: 26, 3: 12, 4: 30, 5: 32, 6: 16 };
/** Itens C a mais, para empilhar e encher a mochila sem mexer nas chances dos raros (D-182). */
export const COMUNS_A_MAIS: Record<Andar, number> = { 1: 48, 2: 26, 3: 10, 4: 40, 5: 28, 6: 12 };
/** Na primeira expedição, só com o Saguão e 4 quartos (D-121). */
export const NO_COMECO = { itens: 18, comuns: 24 };
const LUGARES = 6;
/** Onde não se acha equipamento. */
const DE_COMER = new Set<TipoDeRecipiente>(['frigobar', 'geladeira', 'maquina', 'bandejas']);
/** Itens comuns vêm em mais de uma unidade, para empilhar (D-182). Chance de 1, 2 ou 3. */
export const QUANTIDADE = { C: { '1': 25, '2': 35, '3': 40 }, B: { '1': 75, '2': 20, '3': 5 } };
/** Chance de repetir um item C ou B que já saiu nesta expedição (D-182). */
export const CHANCE_DE_REPETIR = 0.6;
/** Quando repete, a chance de sair junto do igual, e não em outro lugar. */
const CHANCE_DE_VIR_JUNTO = 0.6;
/** Tamanho fixo da grade de cada lugar (D-180). A do chão cresce se precisar. */
export const GRADES: Record<TipoDeRecipiente, [number, number]> = {
  frigobar: [4, 3], guardaRoupa: [6, 4], criadoMudo: [4, 3], balcao: [5, 4], carrinho: [6, 5], malas: [5, 5], chao: [6, 4], comprador: [6, 6], deposito: [10, 6], cofre: [3, 3], bagagem: [5, 5],
  aparador: [5, 4], adega: [5, 4], geladeira: [4, 4], vitrine: [5, 4], cesto: [5, 4], arara: [6, 4], escrivaninha: [5, 4], cofreFinal: [3, 3], pedestal: [3, 3],
  mesinha: [4, 3], armarinho: [6, 4], curativos: [4, 4], remedios: [5, 4], prateleira: [6, 4], arquivo: [5, 4], instrumentos: [5, 4], gaveta: [5, 4], bandejas: [5, 4], maquina: [4, 4], altar: [5, 4], fichas: [5, 4], jogos: [5, 4], cabideiro: [6, 4], carga: [5, 5], sacola: [5, 5], gavetaFinal: [3, 3], leitoril: [3, 3],
};

export const ALCANCE_DO_RECIPIENTE = 1;
/** Segundos para reconhecer cada item: vasculhar custa tempo, e o tempo corre (D-47). */
export const TEMPO_POR_ITEM = 0.6;

export interface Recipiente {
  id: number; tipo: TipoDeRecipiente; caixa: Caixa; area: string; quarto?: number;
  grade: Mochila;
  /** Itens ainda não reconhecidos, na ordem em que vão aparecer. */
  ocultos: PilhaNaGrade[];
  /** Fração já vasculhada do próximo item. */
  progresso: number;
  /** Um lugar vazio também leva o tempo de um item até o jogador ter certeza. */
  conferido: boolean; aberto: boolean;
  /** Cofre ainda por furar. */
  lacrado?: boolean;
}

export type Sorteio = () => number;
/** Sorteio com semente: a mesma expedição pode ser repetida nos testes. */
export function sorteio(semente: number): Sorteio {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const um = <T>(r: Sorteio, lista: readonly T[]): T => lista[Math.floor(r() * lista.length)]!;
export function porPeso<K extends string>(r: Sorteio, pesos: Record<K, number>): K {
  const chaves = Object.keys(pesos) as K[];
  let v = r() * chaves.reduce((s, k) => s + pesos[k], 0);
  for (const k of chaves) if ((v -= pesos[k]) < 0) return k;
  return chaves[chaves.length - 1]!;
}

const guarda = (m: Movel): m is Movel & { tipo: keyof typeof TEMAS } => m.tipo in TEMAS;
export const novosRecipientes = (lugar: Lugar = 'hotel'): Recipiente[] => MOVEIS.filter((m) => lugarEm(m) === lugar).filter(guarda).map((m, id) => ({
  id, tipo: m.tipo, caixa: caixa(m.x, m.z, m.largura, m.profundidade, m.altura), area: areaEm(m)!.id,
  ...(m.quarto === undefined ? {} : { quarto: m.quarto }), grade: novaMochila(GRADES[m.tipo]), ocultos: [], progresso: 0, conferido: false, aberto: false,
}));

export const itensDoTema = (tipo: keyof typeof TEMAS): Item[] =>
  CATALOGO.filter((i) => TEMAS[tipo].includes(i.tema) || TEMAS[tipo].includes(i.tipo));
const POR_TEMA = Object.fromEntries((Object.keys(TEMAS) as (keyof typeof TEMAS)[]).map((t) =>
  [t, Object.fromEntries(NIVEIS.map((n) => [n, itensDoTema(t).filter((i) => i.nivel === n)]))])) as Record<keyof typeof TEMAS, Record<Nivel, Item[]>>;

/** Guarda ainda oculto, com os iguais juntos e a grade arrumada (D-183). Falso se não couber. */
export function esconder(r: Recipiente, p: Pilha): boolean {
  const nova = organizar([...r.grade.pilhas, p], GRADES[r.tipo]);
  if (!nova) return false;
  r.grade = nova;
  r.ocultos = [...nova.pilhas].sort((a, b) => a.y - b.y || a.x - b.x);
  return true;
}

/** Calmantes por expedição, em criados-mudos ou mesinhas diferentes (D-193). Vêm antes do resto do loot, para sempre caberem. */
export const CALMANTES: Record<Andar, number> = { 1: 2, 2: 1, 3: 1, 4: 2, 5: 2, 6: 1 };
export function deixarCalmantes(rs: readonly Recipiente[], r: Sorteio, lugar: Lugar = 'hotel'): void {
  for (const andar of ANDARES_DO[lugar]) {
    const livres = rs.filter((x) => (x.tipo === 'criadoMudo' || x.tipo === 'mesinha') && andarEm({ z: x.caixa.z0 }) === andar);
    for (let i = 0; i < CALMANTES[andar] && livres.length; i++) esconder(livres.splice(Math.floor(r() * livres.length), 1)[0]!, { item: ITEM_CALMANTE, n: 1 });
  }
}

/** O nível sai primeiro, e só depois o recipiente que pode ter aquele nível: assim as chances da D-85 valem no total. */
export function espalharLoot(rs: readonly Recipiente[], r: Sorteio, andar: Andar = 1, total = ITENS[andar], aMais = COMUNS_A_MAIS[andar], chances = CHANCES[andar]): void {
  const vagas = rs.filter((x) => x.tipo in TEMAS && andarEm({ z: x.caixa.z0 }) === andar);
  const jaSairam: Item[] = [];
  for (let i = 0; i < total + aMais; i++) {
    const extra = i >= total;
    const livres = vagas.filter((x) => x.grade.pilhas.length < LUGARES);
    if (!extra && r() < CHANCE_DE_PECA) {
      const classe = um(r, ORDEM_DAS_CLASSES);
      const nivel = porPeso(r, NIVEL_DA_PECA[andar]);
      const item = classe === 'corpo' ? arma(um(r, ESTILOS_DE_PERTO), nivel) : classe === 'fogo' ? arma(um(r, ESTILOS_DE_FOGO), nivel) : peca(classe, nivel);
      const onde = livres.filter((x) => !DE_COMER.has(x.tipo));
      while (onde.length) {
        const lugar = onde.splice(Math.floor(r() * onde.length), 1)[0]!;
        if (!esconder(lugar, { item, n: 1 })) continue;
        // a arma à distância achada vem com munição (S-103)
        if (item.peca!.classe === 'fogo') esconder(lugar, { item: MUNICAO[estiloDeFogo(item)], n: DE_FOGO[estiloDeFogo(item)].municao.achada });
        break;
      }
      continue;
    }
    const nivel = extra ? 'C' : porPeso(r, chances);
    const comum = nivel === 'C' || nivel === 'B';
    const repetidos = comum ? jaSairam.filter((x) => x.nivel === nivel) : [];
    const repetido = repetidos.length && r() < CHANCE_DE_REPETIR ? um(r, repetidos) : undefined;
    // se o repetido não tiver onde cair, sai outro item do mesmo nível
    for (const so of repetido ? [repetido, undefined] : [undefined]) {
      const item = colocarSorteado(livres, nivel, so, r);
      if (item) { jaSairam.push(item); break; }
    }
  }
}

/** Itens com chances próprias, sem equipamento nem repetidos: os quartos trancados. */
export function espalharNiveis(rs: readonly Recipiente[], r: Sorteio, total: number, chances: Record<Nivel, number>): void {
  for (let i = 0; i < total; i++) colocarSorteado(rs.filter((x) => x.grade.pilhas.length < LUGARES), porPeso(r, chances), undefined, r);
}

function colocarSorteado(livres: readonly Recipiente[], nivel: Nivel, so: Item | undefined, r: Sorteio): Item | undefined {
  const opcoes = (x: Recipiente) => POR_TEMA[x.tipo as keyof typeof TEMAS][nivel].filter((o) => !so || o === so);
  const onde = livres.filter((x) => opcoes(x).length > 0);
  while (onde.length) {
    const comIgual = so && r() < CHANCE_DE_VIR_JUNTO ? onde.findIndex((x) => x.grade.pilhas.some((p) => p.item === so)) : -1;
    const lugar = onde.splice(comIgual >= 0 ? comIgual : Math.floor(r() * onde.length), 1)[0]!;
    const item = um(r, opcoes(lugar));
    const n = (nivel === 'C' || nivel === 'B') && item.tema !== 'Itens fechados' ? Number(porPeso(r, QUANTIDADE[nivel])) : 1;
    if (esconder(lugar, { item, n })) return item;
  }
  return undefined;
}

/** O recipiente ao alcance para onde o personagem olha, na mesma área: não se vasculha através da parede. */
export function recipientePerto<R extends { caixa: Caixa; area: string }>(rs: readonly R[], p: Ponto, giro: number): R | undefined {
  const area = areaEm(p)?.id;
  let melhor: R | undefined;
  let menor = Infinity;
  for (const r of rs) {
    const d = distanciaDaCaixa(p, r.caixa);
    if (r.area !== area || d > ALCANCE_DO_RECIPIENTE) continue;
    const px = Math.max(r.caixa.x0, Math.min(p.x, r.caixa.x1)) - p.x;
    const pz = Math.max(r.caixa.z0, Math.min(p.z, r.caixa.z1)) - p.z;
    const frente = d < 0.01 ? 1 : (-Math.sin(giro) * px - Math.cos(giro) * pz) / d;
    if (frente < 0.2) continue;
    const nota = d + (1 - frente);
    if (nota < menor) { menor = nota; melhor = r; }
  }
  return melhor;
}

/** Anda com a busca. Devolve a pilha que acabou de aparecer. */
export function vasculhar(r: Recipiente, dt: number): PilhaNaGrade | undefined {
  if (!r.ocultos.length && r.conferido) return undefined;
  r.progresso += dt / TEMPO_POR_ITEM;
  if (r.progresso < 1) return undefined;
  r.progresso = 0;
  const p = r.ocultos.shift();
  r.conferido = r.ocultos.length === 0;
  return p;
}
export const visivel = (r: Recipiente, p: PilhaNaGrade): boolean => r.grade.pilhas.includes(p) && !r.ocultos.includes(p);

/** Põe no primeiro espaço livre. Devolve quantos sobraram. */
export function devolver(r: Recipiente, p: Pilha): number {
  let sobrou = guardar(r.grade, p, r.ocultos);
  while (sobrou && r.tipo === 'chao') {
    r.grade.altura++;
    sobrou = guardar(r.grade, { item: p.item, n: sobrou }, r.ocultos);
  }
  return sobrou;
}

/** O que o Mensageiro ou o Maqueiro carregava fica onde ele caiu (D-91). */
export function deixarMalas(rs: Recipiente[], p: Ponto, r: Sorteio, itens = 4): void {
  const malas: Recipiente = {
    id: Math.max(-1, ...rs.map((o) => o.id)) + 1, tipo: lugarEm(p) === 'hotel' ? 'malas' : 'carga', caixa: caixa(p.x, p.z, 0.6, 0.6, 0.5), area: areaEm(p)?.id ?? '',
    grade: novaMochila(GRADES.malas), ocultos: [], progresso: 0, conferido: false, aberto: false,
  };
  espalharLoot([malas], r, andarEm(p), itens, 0);
  rs.push(malas);
}

/** Larga no chão. Junta com o que já estiver ali. */
export function largar(rs: Recipiente[], p: Ponto, pilha: Pilha): void {
  const area = areaEm(p)?.id ?? '';
  let monte = rs.find((r) => r.tipo === 'chao' && r.area === area && distanciaDaCaixa(p, r.caixa) < 0.5);
  if (!monte) {
    monte = {
      id: Math.max(-1, ...rs.map((r) => r.id)) + 1, tipo: 'chao', caixa: caixa(p.x, p.z, 0.4, 0.4, 0.35), area,
      grade: novaMochila(GRADES.chao), ocultos: [], progresso: 0, conferido: true, aberto: true,
    };
    rs.push(monte);
  }
  devolver(monte, pilha);
}

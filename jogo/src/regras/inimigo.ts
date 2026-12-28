import type { NivelDaAtencao } from './atencao';
import { caminho, portaNoTrecho } from './caminho';
import { FIRME } from './armas';
import { alcanca } from './combate';
import { distanciaLivre, type Caixa, type Ponto } from './geometria';
import { ALA, alaNoTrecho, alasFechadas, type Alas } from './alas';
import { PORTAS_DAS_ALAS } from './hospital';
import { PLANTAO, SONO, luzQueChama, rondaDoPlantao, sortearPostos, voltaDoPlantao } from './plantao';
import { ESCONDERIJOS, MOVEIS, QUARTOS, SOLIDOS, andarEm, areaEm, type Andar } from './mapa';
import { deslocar } from './movimento';
import { TRANCADO, arrumar, portasFechadas, type EstadoDoQuarto } from './quartos';
import type { Sorteio } from './recipientes';

/** Os três do hotel, com os números da entrada: docs/avaliacoes/combate-e-encomendas.md (D-91, D-130). */
export const MENSAGEIRO = {
  saude: 40, dano: 12,
  ronda: 1.1, investiga: 1.7, persegue: 3.1,
  prepara: 0.65, recupera: 0.85, distancia: 1.5, alcance: 1.95, arco: 0.85,
  visao: 9, cone: 0.95,
  achaNoArmario: 0.35,
  /** Segundos entre bater e abrir: na ronda ele espera resposta, na perseguição mal bate. */
  bateNaRonda: 2.6, bateCorrendo: 1.2,
  /** Quanto ouve melhor que os outros. */
  ouvido: 1,
};
type Dados = typeof MENSAGEIRO;
/** Forte e lenta: dá para fugir andando, mas não para encarar. Entra em todo quarto de porta aberta. */
export const CAMAREIRA: Dados = {
  ...MENSAGEIRO, saude: 300, dano: 50, ronda: 0.95, investiga: 1.35, persegue: 2.1,
  prepara: 0.9, recupera: 1.4, distancia: 1.7, alcance: 2.2, arco: 0.8, visao: 8, cone: 0.9, bateCorrendo: 0.5,
};
/** Fica no quarto até ouvir barulho. Tem a cabeça virada para trás: calmo, só vê o que deixou às costas. */
export const HOSPEDE: Dados = {
  ...MENSAGEIRO, saude: 70, dano: 20, ronda: 1.3, investiga: 2, persegue: 3.3,
  prepara: 0.6, recupera: 0.8, distancia: 1.4, alcance: 1.85, visao: 8, bateNaRonda: 0, bateCorrendo: 0.4, ouvido: 1.3,
};
/** No hospital (D-217). Fraco e com loot: empurra a maca, e é com ela que bate, de mais longe. */
export const MAQUEIRO: Dados = { ...MENSAGEIRO, saude: 45, dano: 14, ronda: 1, persegue: 2.9, prepara: 0.75, recupera: 1, distancia: 1.9, alcance: 2.35, arco: 0.6 };
/** Forte e lento, como a Camareira. Vai atrás da luz acesa. */
export const CIRURGIAO: Dados = { ...CAMAREIRA, saude: 340, dano: 55, ronda: 0.9, persegue: 2.05, prepara: 0.85, recupera: 1.25, visao: 9 };
/** Dorme até um barulho o acordar. Acordado, corre atrás de quem o acordou e bate com a cabeça. */
export const INTERNO: Dados = { ...MENSAGEIRO, saude: 60, dano: 16, investiga: 2.2, persegue: 3.5, prepara: 0.55, recupera: 1.1, distancia: 1.35, alcance: 1.75, visao: 8, bateCorrendo: 0.4, ouvido: 1.2 };
export type TipoDeInimigo = 'mensageiro' | 'camareira' | 'hospede' | 'maqueiro' | 'cirurgiao' | 'interno';
export const TIPOS: Record<TipoDeInimigo, Dados> = { mensageiro: MENSAGEIRO, camareira: CAMAREIRA, hospede: HOSPEDE, maqueiro: MAQUEIRO, cirurgiao: CIRURGIAO, interno: INTERNO };
/** Mais fundo, mais fortes (D-130). */
export const FORCA: Record<Andar, { saude: number; dano: number }> = { 1: { saude: 1, dano: 1 }, 2: { saude: 2, dano: 1.6 }, 3: { saude: 3.5, dano: 2.4 },
  4: { saude: 2, dano: 1.6 }, 5: { saude: 3, dano: 2.1 }, 6: { saude: 4.5, dano: 2.7 } };
/** O fundo do hotel, para quem já esteve lá (D-72, D-135). */
export const FORCA_DO_FUNDO = { saude: 7, dano: 3.8 };
export type Situacao = 'ronda' | 'investiga' | 'percebeu' | 'persegue' | 'prepara' | 'recupera' | 'atordoado' | 'procura' | 'morto';
/** `susto`: um barulho só, como um tiro ou um golpe, e não os passos, que se repetem a cada instante. */
export interface Ruido extends Ponto { raio: number; susto?: boolean }

export interface Inimigo extends Ponto {
  tipo: TipoDeInimigo;
  /** Por golpe, já com a força do andar. */
  dano: number;
  /** Do fundo do hotel com a terceira regra. Quem chega no lugar dele também é. */
  forte?: boolean;
  /** O quarto do Hóspede. */
  casa?: number;
  /** O Hóspede do Salão não tem quarto: dança sozinho no meio da pista. O interno dorme de pé no lugar dele. */
  posto?: Ponto & { giro?: number };
  giro: number; saude: number; rapidez: number;
  situacao: Situacao;
  /** Tempo que falta na situação atual, quando ela tem duração. */
  tempo: number;
  /** De 0 a 1: em 1, ele percebe o jogador. */
  suspeita: number;
  destino: Ponto; semVer: number;
  rota: Ponto[]; refazer: number;
  /** O que falta da volta. Acabou, ele monta outra. */
  volta: Ponto[]; espera: number;
  /** De 1 a 0 depois de levar um golpe, e o empurrão que ainda resta. */
  ferido: number; ex: number; ez: number;
  buscas: { ponto: Ponto; armario: boolean }[];
  batendo: number; palpite: number;
  /** A Camareira está fazendo a cama do quarto em que entrou (D-211). */
  fazCama?: boolean;
  /** Quem vem no lugar de um morto não traz mala (D-207). */
  semMala?: boolean;
  /** Segundos em que ele não cai de novo. */
  firme?: number;
  /** Interno adormecido. `sono` vai de 0, profundo, a 1, quando ele acorda. */
  dorme?: boolean; sono?: number;
}

/** O fundo do corredor: antes da corda na primeira expedição, e o de verdade depois. */
const FUNDO: Ponto = { x: 0, z: -11.8 };
const FUNDO_INTEIRO: Ponto = { x: 0, z: -25.4 };
const NO_SERVICO: Ponto[] = [{ x: -10.6, z: 5.3 }, { x: -16.6, z: 5.3 }, { x: -12, z: -2.6 }, { x: -8.2, z: -7.6 }];
const NO_SAGUAO: Ponto[] = [{ x: 0, z: 1.5 }, { x: -2.8, z: 7 }, { x: 2.8, z: 7 }, { x: 0, z: 1.5 }];
const noQuarto = (k: number): Ponto => ({ x: QUARTOS[k]!.porta.x + QUARTOS[k]!.lado * 1.9, z: QUARTOS[k]!.porta.z });
/** Uma volta: confere dois quartos na ida, o Saguão, e os outros dois na volta ao fundo (D-188). A ordem muda a cada vez. */
export function novaVolta(r: Sorteio): Ponto[] {
  const a = r() < 0.5 ? 0 : 1;
  const b = r() < 0.5 ? 2 : 3;
  return [noQuarto(b), noQuarto(a), ...NO_SAGUAO, noQuarto(1 - a), noQuarto(5 - b), FUNDO];
}

/** Com a entrada toda aberta: um quarto de cada linha na ida, o Saguão, o Restaurante e a Cozinha, e dois na volta ao fundo. */
export function voltaInteira(r: Sorteio): Ponto[] {
  const [a, b, c, d] = [r() < 0.5 ? 0 : 1, r() < 0.5 ? 2 : 3, r() < 0.5 ? 4 : 5, r() < 0.5 ? 6 : 7] as const;
  return [noQuarto(d), noQuarto(c), noQuarto(b), noQuarto(a), ...NO_SAGUAO, ...NO_SERVICO, noQuarto(9 - c), noQuarto(13 - d), FUNDO_INTEIRO];
}

const novo = (tipo: TipoDeInimigo, onde: Ponto, giro: number, casa?: number, forte = false): Inimigo => {
  const forca = forte ? FORCA_DO_FUNDO : FORCA[andarEm(onde)];
  return {
    tipo, x: onde.x, z: onde.z, giro, dano: TIPOS[tipo].dano * forca.dano, saude: TIPOS[tipo].saude * forca.saude, ...(casa !== undefined && { casa }), ...(forte && { forte }),
    rapidez: 0, situacao: 'ronda', tempo: 0, suspeita: 0, destino: { ...onde }, semVer: 0, rota: [], refazer: 0, volta: [], espera: 0, ferido: 0, ex: 0, ez: 0, buscas: [], batendo: 0, palpite: 12,
  };
};
export const novoMensageiro = (inteiro = false): Inimigo => ({ ...novo('mensageiro', inteiro ? FUNDO_INTEIRO : FUNDO, Math.PI), espera: 10 });
/** Os cantos do Corredor 200. */
const CANTOS: Ponto[] = [{ x: -6.5, z: -61.4 }, { x: -6.5, z: -75.4 }, { x: 6.5, z: -75.4 }, { x: 6.5, z: -61.4 }];
/** Às vezes, depois da volta, ela leva a roupa para a Lavanderia. */
const NA_LAVANDERIA: Ponto[] = [{ x: -5, z: -82 }, { x: -13, z: -83.5 }];
const CHANCE_DA_LAVANDERIA = 0.5;
/** O Corredor 000, de ponta a ponta. Ninguém faz ronda na Gerência: só se chega lá atrás do jogador. */
const NO_ZERO: Ponto[] = [{ x: 0, z: -114.5 }, { x: 0, z: -128.8 }, { x: -5.4, z: -128.8 }, { x: 11, z: -128.8 }, { x: 11, z: -140.2 }];
/** O Mensageiro do fundo confere três quartos por volta. */
function voltaDoFundo(r: Sorteio): Ponto[] {
  const [a, b, c] = [r() < 0.5 ? 18 : 19, r() < 0.5 ? 20 : 21, r() < 0.5 ? 22 : 23] as const;
  return [noQuarto(a), noQuarto(b), NO_ZERO[2]!, noQuarto(c), NO_ZERO[4]!, NO_ZERO[1]!, NO_ZERO[0]!];
}
export const mensageiroDoFundo = (): Inimigo => novo('mensageiro', { x: 0, z: -122 }, 0);
export const camareiraDoFundo = (): Inimigo => novo('camareira', { x: 11, z: -140 }, Math.PI);
export const novaCamareira = (): Inimigo => novo('camareira', { x: 0, z: -75.2 }, Math.PI / 2);
const doQuarto = (numero: number): Ponto => noQuarto(QUARTOS.findIndex((q) => q.numero === numero));
/** De pé no quarto, com o corpo para a porta. A cabeça olha para o outro lado. */
export const novoHospede = (casa: number): Inimigo => novo('hospede', doQuarto(casa), (QUARTOS.find((q) => q.numero === casa)!.lado * Math.PI) / 2, casa);
export const HOSPEDES = 2;
export const PISTA: Ponto = { x: -3.5, z: -83.3 };
export const novoDancarino = (): Inimigo => ({ ...novo('hospede', PISTA, 0), posto: { ...PISTA } });
/** Ninguém mora em um quarto trancado. */
const soltos = (a: Andar): number[] => QUARTOS.filter((q) => andarEm(q.porta) === a && !TRANCADO[q.numero]).map((q) => q.numero);
/** O Mensageiro na entrada; no meio, a Camareira, dois Hóspedes em quartos sorteados e um no Salão; no fundo, um de cada. Fora da primeira expedição, há outro Hóspede no fim do Corredor 100. */
export function novosInimigos(r: Sorteio, inteiro = true, forte = false): Inimigo[] {
  const livres = soltos(2);
  const casas = Array.from({ length: HOSPEDES }, () => livres.splice(Math.floor(r() * livres.length), 1)[0]!);
  const um = (l: number[]) => l[Math.floor(r() * l.length)]!;
  if (inteiro) casas.push(um(soltos(1).filter((n) => n > 104)));
  // o fundo vem por último, para o sorteio dos outros não mudar
  const doFundo = [mensageiroDoFundo(), camareiraDoFundo(), novoHospede(um(soltos(3)))];
  if (forte) for (const i of doFundo) Object.assign(i, { forte, saude: TIPOS[i.tipo].saude * FORCA_DO_FUNDO.saude, dano: TIPOS[i.tipo].dano * FORCA_DO_FUNDO.dano });
  return [novoMensageiro(inteiro), novaCamareira(), ...casas.map(novoHospede), novoDancarino(), ...doFundo];
}
export const novoInterno = (p: Ponto & { giro: number }): Inimigo => ({ ...novo('interno', p, p.giro), posto: { ...p }, dorme: true, sono: 0 });
/** O plantão: na entrada, um Maqueiro; no meio e no fundo, também um Cirurgião. E os internos, em lugares sorteados. */
export const novoPlantao = (r: Sorteio): Inimigo[] => [...PLANTAO.map((p) => novo(p.tipo, p.em, 0)), ...sortearPostos(r).map(novoInterno)];
/** Os dois grandes e lentos: quase não recuam. */
export const pesado = (i: Inimigo): boolean => i.tipo === 'camareira' || i.tipo === 'cirurgiao';
/** A Camareira dá a volta no corredor, sempre no mesmo sentido até completá-la. */
function novaRonda(i: Inimigo, r: Sorteio): Ponto[] {
  if (andarEm(i) === 3) return longe(i, NO_ZERO[0]!) < longe(i, NO_ZERO[4]!) ? NO_ZERO : [...NO_ZERO].reverse();
  const n = CANTOS.reduce((m, c, k) => (longe(i, c) < longe(i, CANTOS[m]!) ? k : m), 0);
  const sentido = r() < 0.5 ? 1 : 3;
  const volta = [0, 1, 2, 3].map((k) => CANTOS[(n + k * sentido) % 4]!);
  return r() < CHANCE_DA_LAVANDERIA ? [...volta, ...NA_LAVANDERIA] : volta;
}
const calma = (s: Situacao): boolean => s === 'ronda' || s === 'investiga' || s === 'procura';
/** Para onde o corpo aponta. O do Hóspede fica de costas para quem ele persegue: é a cabeça que encara. */
export const giroDoCorpo = (i: Inimigo): number => (i.tipo === 'hospede' && !calma(i.situacao) ? i.giro + Math.PI : i.giro);
/** Para onde ele olha. */
const olhar = (i: Inimigo): number => (i.tipo === 'hospede' && calma(i.situacao) ? i.giro + Math.PI : i.giro);

export interface Mundo {
  jogador: Ponto & { agachado: boolean; vivo: boolean; escondido: boolean };
  quartos: EstadoDoQuarto[];
  ruidos: readonly Ruido[];
  nivel: NivelDaAtencao;
  /** Sanidade em zero: o lugar sabe onde o jogador está (D-93). */
  sabe: boolean;
  /** Quartos com um Hóspede vivo: a Camareira não o incomoda. */
  ocupados?: readonly number[];
  /** Falso na primeira expedição: a ronda para na corda (D-121). */
  inteiro?: boolean;
  sorte: Sorteio;
  /** As portas das alas, no hospital. */
  alas?: Alas;
}
export type EventoDoInimigo = 'murmurou' | 'acordou' | 'dormiu' | 'abriu a ala' | 'apagou a luz' | 'estranhou' | 'percebeu' | 'prepara' | 'golpe' | 'acertou' | 'bateu na porta' | 'abriu a porta' | 'fechou a porta' | 'perdeu' | 'achou no armário' | 'arrumou';

/** Paredes, móveis e portas fechadas do andar em que ele está. */
const obstaculos = (i: Ponto, m: Mundo): Caixa[] => [...SOLIDOS[andarEm(i)], ...portasFechadas(m.quartos.filter((q) => andarEm(q.quarto.porta) === andarEm(i))), ...(m.alas && andarEm(i) === 5 ? alasFechadas(m.alas) : [])];
const rumo = (de: Ponto, ate: Ponto) => Math.atan2(-(ate.x - de.x), -(ate.z - de.z));
const desvio = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const longe = (a: Ponto, b: Ponto) => Math.hypot(a.x - b.x, a.z - b.z);

/** Linha de visão até a cabeça. Agachado, o jogador some atrás de móveis baixos. */
export function enxerga(i: Ponto, m: Mundo): boolean {
  const o = { x: i.x, y: 1.7, z: i.z };
  const v = { x: m.jogador.x - i.x, y: (m.jogador.agachado ? 0.95 : 1.55) - 1.7, z: m.jogador.z - i.z };
  const d = Math.hypot(v.x, v.y, v.z);
  if (d < 0.1) return true;
  return distanciaLivre(o, { x: v.x / d, y: v.y / d, z: v.z / d }, d, obstaculos(i, m)) >= d - 0.02;
}

export function atualizarInimigo(i: Inimigo, m: Mundo, dt: number): EventoDoInimigo[] {
  const ev: EventoDoInimigo[] = [];
  const P = TIPOS[i.tipo];
  i.rapidez = 0;
  i.ferido = Math.max(0, i.ferido - dt * 4);
  if (i.firme) i.firme = Math.max(0, i.firme - dt);
  if (i.ex || i.ez) {
    deslocar(i, i.ex * dt, i.ez * dt, obstaculos(i, m));
    const resta = Math.exp(-14 * dt);
    i.ex = Math.abs(i.ex) < 0.05 ? 0 : i.ex * resta;
    i.ez = Math.abs(i.ez) < 0.05 ? 0 : i.ez * resta;
  }
  if (i.situacao === 'morto') return ev;
  if (i.dorme) { dormir(i, m, dt, ev); return ev; }
  const { jogador: j } = m;
  const d = longe(i, j);
  const agudo = m.nivel === 'auge' ? 1.4 : m.nivel === 'atento' ? 1.2 : 1;
  const angulo = Math.abs(desvio(olhar(i), rumo(i, j)));
  const ve = j.vivo && !j.escondido && d < P.visao * agudo && (angulo < P.cone || d < 1.1) && enxerga(i, m);
  const tranquilo = calma(i.situacao);

  if (tranquilo) {
    // de perto percebe quase na hora; de longe, ou com o jogador agachado, demora
    if (ve) {
      i.suspeita += (dt * agudo * (j.agachado ? 0.5 : 1)) / (0.4 + d * d * 0.05);
      if (i.suspeita > 0.4) {
        if (i.situacao === 'ronda') ev.push('estranhou');
        investigar(i, j);
      }
    } else i.suspeita = Math.max(0, i.suspeita - dt * 0.2);
    for (const r of m.ruidos) {
      const abafado = enxerga(i, { ...m, jogador: { ...j, ...r, agachado: false } }) ? 1 : 0.6;
      if (longe(i, r) < r.raio * agudo * abafado * P.ouvido) { investigar(i, r); i.suspeita = Math.max(i.suspeita, 0.25); }
    }
    if (m.nivel === 'auge' && j.vivo && !j.escondido && (i.palpite -= dt) <= 0) {
      i.palpite = 12;
      investigar(i, { x: j.x + (m.sorte() - 0.5) * 3, z: j.z + (m.sorte() - 0.5) * 3 });
    }
    if (i.suspeita >= 1 || (m.sabe && j.vivo && !j.escondido)) {
      muda(i, 'percebeu', 0.45);
      i.suspeita = 1;
      i.semVer = 0;
      ev.push('percebeu');
    }
  }

  switch (i.situacao) {
    case 'ronda': {
      if (i.casa !== undefined) { emCasa(i, i.casa, m, dt, ev); break; }
      if (i.posto) { if (i.tipo === 'interno') voltarADormir(i, i.posto, m, dt, ev); else dancar(i, i.posto, m, dt, ev); break; }
      fecharPortas(i, m, ev);
      if (i.tipo === 'camareira') escolherQuarto(i, m); else if (i.tipo === 'cirurgiao') irParaALuz(i, m);
      if (i.espera > 0) {
        i.espera -= dt;
        if (i.tipo === 'camareira') fazerACama(i, m, dt);
        if (i.espera <= 0 && i.tipo === 'camareira') deixarArrumado(i, m, ev);
        if (i.espera <= 0 && i.tipo === 'cirurgiao') apagarALuz(i, m, ev);
        break;
      }
      if (!i.volta.length) i.volta = andarEm(i) > 3 ? voltaDoPlantao(i.tipo, andarEm(i), i, m.sorte) : i.tipo === 'camareira' ? [...novaRonda(i, m.sorte)] : m.inteiro || andarEm(i) === 3 ? (andarEm(i) === 3 ? voltaDoFundo : voltaInteira)(m.sorte).filter((p) => !m.ocupados?.some((n) => areaEm(p)?.id === `quarto-${n}`)) : novaVolta(m.sorte);
      if (!andar(i, i.volta[0]!, P.ronda, m, dt, ev)) break;
      i.volta.shift();
      // dentro de um quarto ele se demora: é a hora de passar pelo corredor
      i.espera = areaEm(i)?.id.startsWith('quarto') ? 4 + m.sorte() * 3 : 1 + m.sorte() * 2;
      break;
    }
    case 'investiga':
      if (andar(i, i.destino, P.investiga, m, dt, ev)) procurar(i, m, m.nivel === 'auge');
      break;
    case 'percebeu':
      vira(i, rumo(i, j), dt, 8);
      if ((i.tempo -= dt) <= 0) muda(i, 'persegue');
      break;
    case 'persegue': {
      // por um instante ele ainda sabe para onde o jogador foi, mesmo sem ver
      i.semVer = ve || m.sabe ? 0 : i.semVer + dt;
      if (i.semVer < 1.2) i.destino = { x: j.x, z: j.z };
      if (!j.vivo) { muda(i, 'ronda'); break; }
      if (j.escondido && i.semVer < 1.2 + dt && longe(i, i.destino) < 1.3) { achou(i, ev); break; }
      if (ve && d < P.distancia) { muda(i, 'prepara', P.prepara); ev.push('prepara'); break; }
      const chegou = andar(i, i.destino, P.persegue * (m.nivel === 'auge' ? 1.12 : 1), m, dt, ev);
      if (i.semVer > 1.2 && (chegou || i.semVer > 9)) { procurar(i, m, true); ev.push('perdeu'); }
      break;
    }
    case 'prepara':
      // vira devagar: a esquiva para o lado funciona
      vira(i, rumo(i, j), dt, 1.6);
      if ((i.tempo -= dt) > 0) break;
      ev.push('golpe');
      if (!j.escondido && j.vivo && alcanca(i, i.giro, j, P.alcance, P.arco) && enxerga(i, m)) ev.push('acertou');
      muda(i, 'recupera', P.recupera);
      break;
    case 'recupera':
    case 'atordoado':
      if ((i.tempo -= dt) <= 0) { muda(i, 'persegue'); i.semVer = 0; }
      break;
    case 'procura': {
      const b = i.buscas[0];
      if (!b) { muda(i, 'ronda'); i.suspeita = 0; i.espera = 0.5; break; }
      if (i.espera > 0) {
        i.espera -= dt;
        i.giro += Math.sin(i.espera * 3) * dt * 1.5;
        if (i.espera <= 0) i.buscas.shift();
        break;
      }
      if (!andar(i, b.ponto, P.investiga, m, dt, ev)) break;
      if (b.armario && j.escondido && longe(b.ponto, j) < 0.8 && m.sorte() < P.achaNoArmario * agudo) { achou(i, ev); break; }
      i.espera = 1.1;
      break;
    }
  }
  return ev;
}

/** Devolve verdadeiro se morreu. Preparando um golpe, ele recua mas não para: é preciso esquivar. */
export function ferir(i: Inimigo, dano: number, de: Ponto, forca = 2.5, derruba = 0): boolean {
  if (i.situacao === 'morto') return false;
  i.dorme = false;
  const d = longe(de, i) || 1;
  i.ferido = 1;
  i.ex = ((i.x - de.x) / d) * forca;
  i.ez = ((i.z - de.z) / d) * forca;
  i.saude = Math.max(0, i.saude - dano);
  if (i.saude === 0) { muda(i, 'morto'); return true; }
  i.suspeita = 1;
  i.semVer = 0;
  i.destino = { x: de.x, z: de.z };
  if (derruba && !i.firme) { muda(i, 'atordoado', derruba); i.firme = FIRME; } else if (i.situacao !== 'prepara' && !(i.situacao === 'atordoado' && i.tempo > 0.3)) muda(i, 'atordoado', 0.3);
  return false;
}

function achou(i: Inimigo, ev: EventoDoInimigo[]): void {
  ev.push('achou no armário', 'acertou');
  muda(i, 'recupera', TIPOS[i.tipo].recupera);
}
/** O jogador foi para outro andar: quem o perseguia desiste. */
export function perderDeVista(i: Inimigo): void {
  if (i.situacao === 'morto' || i.dorme) return;
  if (i.situacao !== 'ronda') muda(i, 'ronda');
  Object.assign(i, { suspeita: 0, espera: 1, buscas: [], rota: [], volta: [], ex: 0, ez: 0 });
}
/** O Hóspede volta para o quarto, fecha a porta e fica de pé, de costas para o que vigia. */
function emCasa(i: Inimigo, casa: number, m: Mundo, dt: number, ev: EventoDoInimigo[]): void {
  if (i.espera > 0) { i.espera -= dt; return; }
  const q = m.quartos.find((o) => o.quarto.numero === casa)!;
  if (longe(i, doQuarto(casa)) > 0.35 && !andar(i, doQuarto(casa), TIPOS[i.tipo].ronda, m, dt, ev)) return;
  vira(i, (q.quarto.lado * Math.PI) / 2, dt, 2);
  if (!q.aberta || q.dono !== 'hotel' || longe(m.jogador, q.quarto.porta) < 0.75) return;
  q.aberta = false;
  ev.push('fechou a porta');
}
/** De pé, com a cabeça caída. O sono fica leve com o barulho; no silêncio, volta a ser fundo. */
function dormir(i: Inimigo, m: Mundo, dt: number, ev: EventoDoInimigo[]): void {
  const antes = i.sono ?? 0;
  let sono = Math.max(0, antes - SONO.some * dt);
  for (const r of m.ruidos) {
    const parede = enxerga(i, { ...m, jogador: { ...m.jogador, ...r, agachado: false } }) ? 1 : 0.5, alcance = r.raio * TIPOS[i.tipo].ouvido * parede, d = longe(i, r);
    if (d < alcance) sono += (r.susto ? SONO.susto : SONO.passo * dt) * (1.15 - d / alcance);
  }
  // esbarrar nele também acorda
  if (m.jogador.vivo && !m.jogador.escondido && longe(i, m.jogador) < 0.62) sono += dt * 0.9;
  i.sono = sono;
  if (antes < SONO.murmura && sono >= SONO.murmura) ev.push('murmurou');
  if (sono < 1) return;
  acordar(i, m.jogador);
  ev.push('acordou');
}
export function acordar(i: Inimigo, j: Ponto): void {
  Object.assign(i, { dorme: false, sono: 0, suspeita: 1, semVer: 0, destino: { x: j.x, z: j.z } });
  muda(i, 'percebeu', 0.7);
}
function voltarADormir(i: Inimigo, posto: Ponto & { giro?: number }, m: Mundo, dt: number, ev: EventoDoInimigo[]): void {
  if (i.espera > 0) { i.espera -= dt; return; }
  if (longe(i, posto) > 0.35 && !andar(i, posto, TIPOS[i.tipo].ronda, m, dt, ev)) return;
  // se uma ala fechada o separa do lugar dele, dorme onde está
  vira(i, posto.giro ?? 0, dt, 2);
  if (Math.abs(desvio(i.giro, posto.giro ?? 0)) > 0.1) return;
  Object.assign(i, { dorme: true, sono: SONO.voltaCom, suspeita: 0 });
  ev.push('dormiu');
}
/** O Cirurgião vai ao quarto de luz acesa mais próximo (D-217), e a apaga. */
function irParaALuz(i: Inimigo, m: Mundo): void {
  if (areaEm(i)?.tipo === 'quarto' || (i.volta[0] && areaEm(i.volta[0])?.tipo === 'quarto')) return;
  const q = m.quartos.filter((o) => (o.luz ?? 0) > 0 && (o.acesa ?? 0) > 7 && andarEm(o.quarto.porta) === andarEm(i) && longe(i, o.quarto.porta) < luzQueChama(andarEm(i))).sort((a, b) => longe(i, a.quarto.porta) - longe(i, b.quarto.porta))[0];
  if (!q) return;
  i.volta.unshift({ x: q.quarto.porta.x + q.quarto.lado * 1.4, z: q.quarto.porta.z });
  i.espera = 0;
  i.refazer = 0;
}
function apagarALuz(i: Inimigo, m: Mundo, ev: EventoDoInimigo[]): void {
  const q = m.quartos.find((o) => o.quarto.id === areaEm(i)?.id);
  if (!q?.luz || q.dentro) return;
  q.luz = q.acesa = 0;
  ev.push('apagou a luz');
}
/** Gira devagar no meio da pista. Quem espera ele virar passa por trás. */
const GIRO_DA_DANCA = 0.6;
function dancar(i: Inimigo, posto: Ponto, m: Mundo, dt: number, ev: EventoDoInimigo[]): void {
  if (i.espera > 0) { i.espera -= dt; return; }
  if (longe(i, posto) > 0.35 && !andar(i, posto, TIPOS[i.tipo].ronda, m, dt, ev)) return;
  i.giro += GIRO_DA_DANCA * dt;
}
/** A Camareira entra onde o jogador deixou a porta aberta (D-91) e, ao passar em frente, onde ele já esteve (D-205). */
function escolherQuarto(i: Inimigo, m: Mundo): void {
  // um quarto de cada vez
  if (areaEm(i)?.tipo === 'quarto' || (i.volta[0] && areaEm(i.volta[0])?.tipo === 'quarto')) return;
  const q = m.quartos.find((o) => {
    if (andarEm(o.quarto.porta) !== andarEm(i)) return false;
    const d = longe(i, o.quarto.porta);
    return (o.aberta && o.dono === 'jogador' && d < 7) || (!!o.revirado && !o.dentro && d < 3 && !m.ocupados?.includes(o.quarto.numero));
  });
  if (!q) return;
  q.dono = 'hotel';
  // com um Hóspede dentro, ela só fecha a porta
  i.volta.unshift(m.ocupados?.includes(q.quarto.numero) ? { x: q.quarto.porta.x - q.quarto.lado, z: q.quarto.porta.z } : doQuarto(q.quarto.numero));
  i.espera = 0;
  i.refazer = 0;
}
/** Enquanto espera em um quarto revirado, ela se vira para a cama e a arruma. */
function fazerACama(i: Inimigo, m: Mundo, dt: number): void {
  const q = m.quartos.find((o) => o.quarto.id === areaEm(i)?.id), cama = q?.revirado && !q.dentro ? MOVEIS.find((o) => o.tipo === 'cama' && o.quarto === q.quarto.numero) : undefined;
  i.fazCama = !!cama && i.espera > 0;
  if (cama) vira(i, rumo(i, cama), dt, 3);
}
function deixarArrumado(i: Inimigo, m: Mundo, ev: EventoDoInimigo[]): void {
  const q = m.quartos.find((o) => o.quarto.id === areaEm(i)?.id);
  if (!q?.revirado || q.dentro) return;
  arrumar(q);
  ev.push('arrumou');
}
/** Segundos até outro chegar no lugar de quem morreu (D-207, D-230). */
export const OUTRO_EM = 120;
/** Por onde chega quem substitui o morto, do mesmo tipo e no mesmo andar. O Hóspede e o interno voltam ao lugar deles. */
function chegadas(i: Inimigo, inteiro = false): Ponto[] {
  if (i.casa !== undefined) return [doQuarto(i.casa)];
  if (i.posto) return [i.posto];
  const andar = andarEm(i);
  if (andar === 4) return [{ x: 0, z: -216.4 }, { x: -13.4, z: -219.4 }, { x: 13.4, z: -212.8 }, { x: -15.4, z: -196.1 }];
  if (andar > 4) return rondaDoPlantao(i.tipo, andar);
  if (andar === 3) return NO_ZERO;
  if (andar === 2) return [...CANTOS, NA_LAVANDERIA[1]!];
  return [...(inteiro ? [FUNDO_INTEIRO] : []), FUNDO, NO_SAGUAO[1]!, NO_SAGUAO[2]!];
}
/** O corpo some e outro chega, mas nunca à vista do jogador. Devolve verdadeiro quando chega. */
export function trocarMorto(i: Inimigo, m: Mundo, dt: number): boolean {
  if (i.situacao !== 'morto' || (i.tempo += dt) < OUTRO_EM) return false;
  const escondido = (p: Ponto) => andarEm(m.jogador) !== andarEm(p) || (longe(m.jogador, p) > 6 && !enxerga(p, m));
  const onde = escondido(i) && chegadas(i, m.inteiro).find(escondido);
  if (!onde) return false;
  const giro = i.posto?.giro ?? (i.casa === undefined ? 0 : (QUARTOS.find((q) => q.numero === i.casa)!.lado * Math.PI) / 2);
  Object.assign(i, novo(i.tipo, onde, giro, undefined, i.forte), { espera: 3, firme: 0, semMala: true }, i.tipo === 'interno' && { dorme: true, sono: 0 });
  return true;
}
function muda(i: Inimigo, s: Situacao, tempo = 0): void {
  // ao se voltar para o jogador, o Hóspede não vira o corpo: a cabeça já estava lá
  if (i.tipo === 'hospede' && calma(i.situacao) !== calma(s)) i.giro += Math.PI;
  i.situacao = s; i.tempo = tempo;
  i.refazer = 0;
  i.batendo = 0;
}
function investigar(i: Inimigo, p: Ponto): void {
  if (i.situacao !== 'investiga') muda(i, 'investiga');
  if (longe(i.destino, p) > 0.8) i.refazer = 0;
  i.destino = { x: p.x, z: p.z };
}
/** Olha o lugar em volta. Só abre o esconderijo mais próximo se `desconfia`: depois de perseguir alguém, ou no auge. */
function procurar(i: Inimigo, m: Mundo, desconfia: boolean): void {
  muda(i, 'procura');
  i.espera = 0.8;
  i.buscas = [{ ponto: { x: i.x, z: i.z }, armario: false }];
  const area = areaEm(i)?.id;
  const perto = ESCONDERIJOS.filter((e) => e.area === area && longe(i, e.ponto) < 5.5).sort((a, b) => longe(i, a.ponto) - longe(i, b.ponto))[0];
  if (perto && desconfia) i.buscas.push({ ponto: perto.ponto, armario: true });
  const q = QUARTOS.find((o) => o.id === area);
  if (!q) return;
  if (m.sorte() < 0.5) i.buscas.push({ ponto: { x: (q.x0 + q.x1) / 2, z: q.porta.z }, armario: false });
}
function vira(i: Inimigo, alvo: number, dt: number, velocidade: number): void {
  const falta = desvio(i.giro, alvo);
  i.giro += Math.max(-velocidade * dt, Math.min(velocidade * dt, falta));
}
/** O hotel é arrumado: ele fecha as portas que abriu. */
function fecharPortas(i: Inimigo, m: Mundo, ev: EventoDoInimigo[]): void {
  for (const e of m.quartos) {
    if (!e.aberta || e.dono !== 'hotel' || areaEm(i)?.id === e.quarto.id) continue;
    // a que ele acabou de abrir para entrar fica aberta
    if (i.volta[0] && areaEm(i.volta[0])?.id === e.quarto.id) continue;
    const { porta } = e.quarto;
    if (i.tipo !== 'mensageiro' && longe(i, porta) > 3.5) continue;
    if (longe(i, porta) < 0.75 || longe(m.jogador, porta) < 0.75) continue;
    e.aberta = false;
    ev.push('fechou a porta');
  }
}

/** Anda até o destino, abrindo as portas fechadas do caminho. Devolve verdadeiro ao chegar. */
function andar(i: Inimigo, ate: Ponto, velocidade: number, m: Mundo, dt: number, ev: EventoDoInimigo[]): boolean {
  if ((i.refazer -= dt) <= 0) { i.rota = caminho(i, ate); i.refazer = 0.4; }
  while (i.rota.length && longe(i, i.rota[0]!) < 0.18) i.rota.shift();
  const p = i.rota[0];
  if (!p) { i.refazer = 0; return true; }
  const numero = portaNoTrecho(i, p);
  const porta = m.quartos.find((e) => e.quarto.numero === numero);
  // trancado: ele confere a maçaneta e segue
  if (porta?.tranca && longe(i, porta.quarto.porta) < 0.85) { i.rota = []; i.refazer = 0; return true; }
  if (porta && porta.abertura < 0.5 && longe(i, porta.quarto.porta) < 0.85) {
    vira(i, rumo(i, porta.quarto.porta), dt, 6);
    if (porta.aberta) return false;
    if (i.batendo === 0) ev.push('bateu na porta');
    i.batendo += dt;
    if (i.batendo < (i.situacao === 'ronda' ? TIPOS[i.tipo].bateNaRonda : TIPOS[i.tipo].bateCorrendo)) return false;
    porta.aberta = true;
    porta.dono = 'hotel';
    i.batendo = 0;
    ev.push('abriu a porta');
    return false;
  }
  const ala = m.alas && andarEm(i) === 5 ? alaNoTrecho(m.alas, i, p) : undefined;
  if (m.alas && ala !== undefined && longe(i, PORTAS_DAS_ALAS[ala]!) < 1.25) {
    // a equipe tem crachá; o interno, não
    if (i.tipo === 'interno') { i.rota = []; i.refazer = 0; return true; }
    vira(i, rumo(i, PORTAS_DAS_ALAS[ala]!), dt, 6);
    if (m.alas.passa[ala]! > 0) return false;
    if ((i.batendo += dt) < 0.7) return false;
    m.alas.passa[ala] = ALA.equipe;
    i.batendo = 0;
    ev.push('abriu a ala');
    return false;
  }
  i.batendo = 0;
  vira(i, rumo(i, p), dt, 7);
  const alinhado = Math.max(0, Math.cos(desvio(i.giro, rumo(i, p))));
  const passo = Math.min(velocidade * alinhado * dt, longe(i, p));
  const dx = p.x - i.x, dz = p.z - i.z, t = Math.hypot(dx, dz) || 1;
  const antes = { x: i.x, z: i.z };
  deslocar(i, (dx / t) * passo, (dz / t) * passo, obstaculos(i, m));
  i.rapidez = longe(antes, i) / dt;
  return false;
}

import { caixa, encosta, type Caixa, type Ponto } from './geometria';
import { ESPESSURA, PORTA, quartosDo, type Lugar, type Quarto } from './mapa';
import { RAIO } from './movimento';

/** Os quartos sempre trancados, cada um com a própria chave, e o nível de cada um (D-232). */
export const TRANCADO: Partial<Record<number, 'A' | 'S' | 'S+'>> = { 103: 'A', 107: 'A', 204: 'S', 209: 'S', 5: 'S+', 304: 'A', 307: 'A', 404: 'S', 410: 'S', 504: 'S+' };
export const ALCANCE = 1.45;
const TEMPO_DA_PORTA = 0.35;
/** Folga para dentro da porta: parar no batente não conta como entrar. */
const SOLEIRA = 0.45;

export interface EstadoDoQuarto {
  quarto: Quarto;
  aberta: boolean;
  /** 0 fechada, 1 aberta. */
  abertura: number;
  dentro: boolean;
  /** Nível do quarto trancado. Destrancado, some. */
  tranca?: 'A' | 'S' | 'S+';
  visitas: number;
  /** O jogador esteve nele desde a última arrumação. */
  revirado?: boolean;
  /** No hospital, a luz acende com o movimento: quantos segundos ainda fica acesa, e há quantos está. */
  luz?: number; acesa?: number;
  /** A cama já foi feita. */
  cama?: boolean;
  /** Quem abriu a porta por último: só a do jogador conta na regra. */
  dono: 'jogador' | 'hotel';
  /** Há quanto tempo o jogador está longe da porta aberta, em segundos. */
  esquecida: number;
  punida: boolean;
}
export type Evento =
  | { tipo: 'porta'; quarto: number; aberta: boolean }
  | { tipo: 'entrou'; quarto: number; repetida: boolean }
  | { tipo: 'saiu'; quarto: number; portaAberta: boolean };

export const novosQuartos = (lugar: Lugar = 'hotel'): EstadoDoQuarto[] =>
  quartosDo(lugar).map((quarto) => ({ quarto, aberta: false, abertura: 0, dentro: false, visitas: 0, dono: 'jogador', esquecida: 0, punida: false }));

export const caixaDaPorta = (q: Quarto): Caixa => caixa(q.porta.x, q.porta.z, ESPESSURA, PORTA.largura, PORTA.altura);

/** Só a porta quase fechada bloqueia. */
export const portasFechadas = (es: readonly EstadoDoQuarto[]): Caixa[] =>
  es.filter((e) => e.abertura < 0.5).map((e) => caixaDaPorta(e.quarto));

export function portaPerto(es: readonly EstadoDoQuarto[], p: Ponto): EstadoDoQuarto | undefined {
  let melhor: EstadoDoQuarto | undefined;
  let menor = ALCANCE;
  for (const e of es) {
    const d = Math.hypot(p.x - e.quarto.porta.x, p.z - e.quarto.porta.z);
    if (d < menor) { menor = d; melhor = e; }
  }
  return melhor;
}

/** Abre ou fecha. Não fecha em cima do personagem. */
export function usarPorta(e: EstadoDoQuarto, p: Ponto): Evento | undefined {
  if (e.tranca || (e.aberta && encosta(p, RAIO, caixaDaPorta(e.quarto)))) return undefined;
  e.aberta = !e.aberta;
  e.dono = 'jogador';
  e.esquecida = 0;
  e.punida = false;
  return { tipo: 'porta', quarto: e.quarto.numero, aberta: e.aberta };
}

/** Anda com as portas e conta as visitas (D-60). O quarto já visitado, vazio e fechado mostra a luz (D-120). */
export function atualizarQuartos(es: readonly EstadoDoQuarto[], p: Ponto, dt: number): Evento[] {
  const eventos: Evento[] = [];
  for (const e of es) {
    const alvo = e.aberta ? 1 : 0;
    const passo = dt / TEMPO_DA_PORTA;
    e.abertura += Math.max(-passo, Math.min(passo, alvo - e.abertura));

    const q = e.quarto;
    const fundo = (p.x - q.porta.x) * q.lado;
    const naFaixa = p.z > q.z0 && p.z < q.z1 && fundo < q.x1 - q.x0;
    const dentro = naFaixa && (e.dentro ? fundo > 0 : fundo > SOLEIRA);
    if (dentro && !e.dentro) {
      e.visitas++;
      eventos.push({ tipo: 'entrou', quarto: q.numero, repetida: e.visitas > 1 });
    } else if (!dentro && e.dentro) {
      eventos.push({ tipo: 'saiu', quarto: q.numero, portaAberta: e.aberta });
    }
    e.dentro = dentro;
    if (dentro) e.revirado = true;
  }
  return eventos;
}

/** Segundos em que a luz de um quarto do hospital continua acesa depois de o jogador sair (D-225). */
export const LUZ_ACESA = 40;
export function atualizarLuzes(es: readonly EstadoDoQuarto[], dt: number): void {
  for (const e of es) {
    e.luz = e.dentro ? LUZ_ACESA : Math.max(0, (e.luz ?? 0) - dt);
    e.acesa = e.luz > 0 ? (e.acesa ?? 0) + dt : 0;
  }
}

/** A luz por baixo da porta: já visitado, vazio e fechado (D-120). */
export const comLuz = (e: EstadoDoQuarto): boolean => e.visitas > 0 && !e.dentro && !e.aberta && e.abertura === 0;
/** Faz a cama. Quem chama fecha os móveis. */
export function arrumar(e: EstadoDoQuarto): void { e.revirado = false; e.cama = true; }

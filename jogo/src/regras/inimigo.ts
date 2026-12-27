import type { NivelDaAtencao } from './atencao';
import { caminho, portaNoTrecho } from './caminho';
import { alcanca } from './combate';
import { distanciaLivre, type Caixa, type Ponto } from './geometria';
import { CAIXAS_DAS_PAREDES, CAIXAS_DOS_MOVEIS, ESCONDERIJOS, QUARTOS, areaEm } from './mapa';
import { deslocar } from './movimento';
import { portasFechadas, type EstadoDoQuarto } from './quartos';
import type { Sorteio } from './recipientes';

/** Mensageiro na entrada: docs/avaliacoes/combate-e-encomendas.md (D-130). */
export const MENSAGEIRO = {
  saude: 40, dano: 12,
  ronda: 1.1, investiga: 1.7, persegue: 3.1,
  prepara: 0.65, recupera: 0.85, distancia: 1.5, alcance: 1.95, arco: 0.85,
  visao: 9, cone: 0.95,
  achaNoArmario: 0.35,
  /** Segundos entre bater e abrir: na ronda ele espera resposta, na perseguição mal bate. */
  bateNaRonda: 2.6, bateCorrendo: 1.2,
};
export type Situacao = 'ronda' | 'investiga' | 'percebeu' | 'persegue' | 'prepara' | 'recupera' | 'atordoado' | 'procura' | 'morto';
export interface Ruido extends Ponto { raio: number }

export interface Inimigo extends Ponto {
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
}

const FUNDO: Ponto = { x: 0, z: -12.4 };
const NO_SAGUAO: Ponto[] = [{ x: 0, z: 1.5 }, { x: -2.6, z: 5.4 }, { x: 2.8, z: 7 }, { x: 0, z: 1.5 }];
const noQuarto = (k: number): Ponto => ({ x: QUARTOS[k]!.porta.x + QUARTOS[k]!.lado * 1.9, z: QUARTOS[k]!.porta.z });
/** Uma volta: confere dois quartos na ida, o Saguão, e os outros dois na volta ao fundo (D-188). A ordem muda a cada vez. */
export function novaVolta(r: Sorteio): Ponto[] {
  const a = r() < 0.5 ? 0 : 1;
  const b = r() < 0.5 ? 2 : 3;
  return [noQuarto(b), noQuarto(a), ...NO_SAGUAO, noQuarto(1 - a), noQuarto(5 - b), FUNDO];
}

export const novoMensageiro = (): Inimigo => ({
  ...FUNDO, giro: Math.PI, saude: MENSAGEIRO.saude, rapidez: 0, situacao: 'ronda', tempo: 0, suspeita: 0,
  destino: FUNDO, semVer: 0, rota: [], refazer: 0, volta: [], espera: 10, ferido: 0, ex: 0, ez: 0, buscas: [], batendo: 0, palpite: 12,
});

export interface Mundo {
  jogador: Ponto & { agachado: boolean; vivo: boolean; escondido: boolean };
  quartos: EstadoDoQuarto[];
  ruidos: readonly Ruido[];
  nivel: NivelDaAtencao;
  /** Sanidade em zero: o lugar sabe onde o jogador está (D-93). */
  sabe: boolean;
  sorte: Sorteio;
}
export type EventoDoInimigo = 'estranhou' | 'percebeu' | 'prepara' | 'golpe' | 'acertou' | 'bateu na porta' | 'abriu a porta' | 'fechou a porta' | 'perdeu' | 'achou no armário';

const FIXOS: Caixa[] = [...CAIXAS_DAS_PAREDES, ...CAIXAS_DOS_MOVEIS];
const rumo = (de: Ponto, ate: Ponto) => Math.atan2(-(ate.x - de.x), -(ate.z - de.z));
const desvio = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const longe = (a: Ponto, b: Ponto) => Math.hypot(a.x - b.x, a.z - b.z);

/** Linha de visão até a cabeça. Agachado, o jogador some atrás de móveis baixos. */
export function enxerga(i: Ponto, m: Mundo): boolean {
  const o = { x: i.x, y: 1.7, z: i.z };
  const v = { x: m.jogador.x - i.x, y: (m.jogador.agachado ? 0.95 : 1.55) - 1.7, z: m.jogador.z - i.z };
  const d = Math.hypot(v.x, v.y, v.z);
  if (d < 0.1) return true;
  return distanciaLivre(o, { x: v.x / d, y: v.y / d, z: v.z / d }, d, [...FIXOS, ...portasFechadas(m.quartos)]) >= d - 0.02;
}

export function atualizarInimigo(i: Inimigo, m: Mundo, dt: number): EventoDoInimigo[] {
  const ev: EventoDoInimigo[] = [];
  i.rapidez = 0;
  i.ferido = Math.max(0, i.ferido - dt * 4);
  if (i.ex || i.ez) {
    deslocar(i, i.ex * dt, i.ez * dt, [...FIXOS, ...portasFechadas(m.quartos)]);
    const resta = Math.exp(-14 * dt);
    i.ex = Math.abs(i.ex) < 0.05 ? 0 : i.ex * resta;
    i.ez = Math.abs(i.ez) < 0.05 ? 0 : i.ez * resta;
  }
  if (i.situacao === 'morto') return ev;
  const { jogador: j } = m;
  const d = longe(i, j);
  const agudo = m.nivel === 'auge' ? 1.4 : m.nivel === 'atento' ? 1.2 : 1;
  const angulo = Math.abs(desvio(i.giro, rumo(i, j)));
  const ve = j.vivo && !j.escondido && d < MENSAGEIRO.visao * agudo && (angulo < MENSAGEIRO.cone || d < 1.1) && enxerga(i, m);
  const tranquilo = i.situacao === 'ronda' || i.situacao === 'investiga' || i.situacao === 'procura';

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
      if (longe(i, r) < r.raio * agudo * abafado) { investigar(i, r); i.suspeita = Math.max(i.suspeita, 0.25); }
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
      fecharPortas(i, m, ev);
      if (i.espera > 0) { i.espera -= dt; break; }
      if (!i.volta.length) i.volta = novaVolta(m.sorte);
      if (!andar(i, i.volta[0]!, MENSAGEIRO.ronda, m, dt, ev)) break;
      i.volta.shift();
      // dentro de um quarto ele se demora: é a hora de passar pelo corredor
      i.espera = areaEm(i)?.id.startsWith('quarto') ? 4 + m.sorte() * 3 : 1 + m.sorte() * 2;
      break;
    }
    case 'investiga':
      if (andar(i, i.destino, MENSAGEIRO.investiga, m, dt, ev)) procurar(i, m, m.nivel === 'auge');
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
      if (ve && d < MENSAGEIRO.distancia) { muda(i, 'prepara', MENSAGEIRO.prepara); ev.push('prepara'); break; }
      const chegou = andar(i, i.destino, MENSAGEIRO.persegue * (m.nivel === 'auge' ? 1.12 : 1), m, dt, ev);
      if (i.semVer > 1.2 && (chegou || i.semVer > 9)) { procurar(i, m, true); ev.push('perdeu'); }
      break;
    }
    case 'prepara':
      // vira devagar: a esquiva para o lado funciona
      vira(i, rumo(i, j), dt, 1.6);
      if ((i.tempo -= dt) > 0) break;
      ev.push('golpe');
      if (!j.escondido && j.vivo && alcanca(i, i.giro, j, MENSAGEIRO.alcance, MENSAGEIRO.arco) && enxerga(i, m)) ev.push('acertou');
      muda(i, 'recupera', MENSAGEIRO.recupera);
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
      if (!andar(i, b.ponto, MENSAGEIRO.investiga, m, dt, ev)) break;
      if (b.armario && j.escondido && longe(b.ponto, j) < 0.8 && m.sorte() < MENSAGEIRO.achaNoArmario * agudo) { achou(i, ev); break; }
      i.espera = 1.1;
      break;
    }
  }
  return ev;
}

/** Devolve verdadeiro se morreu. Preparando um golpe, ele recua mas não para: é preciso esquivar. */
export function ferir(i: Inimigo, dano: number, de: Ponto, forca = 2.5): boolean {
  if (i.situacao === 'morto') return false;
  const d = longe(de, i) || 1;
  i.ferido = 1;
  i.ex = ((i.x - de.x) / d) * forca;
  i.ez = ((i.z - de.z) / d) * forca;
  i.saude = Math.max(0, i.saude - dano);
  if (i.saude === 0) { i.situacao = 'morto'; return true; }
  i.suspeita = 1;
  i.semVer = 0;
  i.destino = { x: de.x, z: de.z };
  if (i.situacao !== 'prepara') muda(i, 'atordoado', 0.3);
  return false;
}

function achou(i: Inimigo, ev: EventoDoInimigo[]): void {
  ev.push('achou no armário', 'acertou');
  muda(i, 'recupera', MENSAGEIRO.recupera);
}
function muda(i: Inimigo, s: Situacao, tempo = 0): void { i.situacao = s; i.tempo = tempo; i.refazer = 0; i.batendo = 0; }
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
  if (porta && porta.abertura < 0.5 && longe(i, porta.quarto.porta) < 0.85) {
    vira(i, rumo(i, porta.quarto.porta), dt, 6);
    if (porta.aberta) return false;
    if (i.batendo === 0) ev.push('bateu na porta');
    i.batendo += dt;
    if (i.batendo < (i.situacao === 'ronda' ? MENSAGEIRO.bateNaRonda : MENSAGEIRO.bateCorrendo)) return false;
    porta.aberta = true;
    porta.dono = 'hotel';
    i.batendo = 0;
    ev.push('abriu a porta');
    return false;
  }
  i.batendo = 0;
  vira(i, rumo(i, p), dt, 7);
  const alinhado = Math.max(0, Math.cos(desvio(i.giro, rumo(i, p))));
  const passo = Math.min(velocidade * alinhado * dt, longe(i, p));
  const dx = p.x - i.x, dz = p.z - i.z, t = Math.hypot(dx, dz) || 1;
  const antes = { x: i.x, z: i.z };
  deslocar(i, (dx / t) * passo, (dz / t) * passo, [...FIXOS, ...portasFechadas(m.quartos)]);
  i.rapidez = longe(antes, i) / dt;
  return false;
}

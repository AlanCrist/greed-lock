import { CALMANTE } from './atencao';
import type { Ponto } from './geometria';
import { DE_FOGO, DE_PERTO, type EstiloDeFogo, type EstiloDePerto } from './armas';
import { PROTECAO, danoDaArma, estiloDeFogo, type Item } from './itens';
import { guardar, tirar, type Jogador } from './mochila';
import { gastarFolego, type Corpo } from './movimento';

/** O golpe da arma equilibrada, que serve de referência. */
export const GOLPE = DE_PERTO.equilibrada;
export const ESQUIVA = { duracao: 0.3, velocidade: 7.5, protege: 0.28, folego: 0.22, descanso: 0.25 };
export const CURATIVO = { duracao: 1.5, saude: 50 };

/** O que o personagem está fazendo. Os tempos são o quanto falta para acabar. */
export interface Luta {
  golpe: number; bateu: boolean;
  /** Com que tipo de arma foi o golpe em andamento: trocar no meio não o muda. */
  estilo?: EstiloDePerto;
  esquiva: number; descanso: number; dx: number; dz: number;
  tiro: number; recarga: number; curativo: number; calmante: number;
  /** De 1 a 0 depois de levar um golpe, para a tela e a animação. */
  ferido: number;
}
export const novaLuta = (): Luta => ({ golpe: 0, bateu: true, esquiva: 0, descanso: 0, dx: 0, dz: 0, tiro: 0, recarga: 0, curativo: 0, calmante: 0, ferido: 0 });

const ocupado = (l: Luta) => l.golpe > 0 || l.esquiva > 0 || l.recarga > 0 || l.curativo > 0 || l.calmante > 0;

/** Os números do golpe em andamento, ou do último. */
export const golpeDe = (l: Luta) => DE_PERTO[l.estilo ?? 'equilibrada'];
export function golpear(l: Luta, c: Corpo, estilo: EstiloDePerto = 'equilibrada'): boolean {
  if (ocupado(l) || !gastarFolego(c, DE_PERTO[estilo].folego)) return false;
  l.estilo = estilo;
  l.golpe = DE_PERTO[estilo].duracao;
  l.bateu = false;
  return true;
}

/** Um passo rápido para onde o personagem anda; parado, para trás (D-147). Interrompe a cura e a recarga. */
export function esquivar(l: Luta, c: Corpo, frente: number, lado: number, giro: number): boolean {
  if (l.esquiva > 0 || l.descanso > 0 || l.golpe > golpeDe(l).duracao - golpeDe(l).impacto || !gastarFolego(c, ESQUIVA.folego)) return false;
  if (!frente && !lado) frente = -1;
  const t = Math.hypot(frente, lado);
  l.dx = (lado * Math.cos(giro) - frente * Math.sin(giro)) / t;
  l.dz = (-lado * Math.sin(giro) - frente * Math.cos(giro)) / t;
  l.esquiva = ESQUIVA.duracao;
  l.golpe = l.recarga = l.curativo = l.calmante = 0;
  return true;
}
export const intocavel = (l: Luta): boolean => l.esquiva > ESQUIVA.duracao - ESQUIVA.protege;

/** Avança os tempos. Diz o que terminou neste passo. */
export function atualizarLuta(l: Luta, j: Jogador, dt: number): { impacto: boolean; curou: boolean; acalmou: boolean; recarregou: boolean } {
  const r = { impacto: false, curou: false, acalmou: false, recarregou: false };
  const desce = (v: number) => Math.max(0, v - dt);
  l.golpe = desce(l.golpe);
  if (!l.bateu && l.golpe <= golpeDe(l).duracao - golpeDe(l).impacto) { l.bateu = true; r.impacto = true; }
  if (l.esquiva > 0) { l.esquiva = desce(l.esquiva); if (l.esquiva === 0) l.descanso = ESQUIVA.descanso; } else l.descanso = desce(l.descanso);
  l.tiro = desce(l.tiro);
  l.ferido = Math.max(0, l.ferido - dt * 1.3);
  if (l.curativo > 0) {
    l.curativo = desce(l.curativo);
    if (l.curativo === 0 && gastarItem(j, 'curativo')) { j.saude = Math.min(100, j.saude + CURATIVO.saude); r.curou = true; }
  }
  if (l.calmante > 0) {
    l.calmante = desce(l.calmante);
    if (l.calmante === 0) r.acalmou = gastarItem(j, 'calmante');
  }
  if (l.recarga > 0) {
    l.recarga = desce(l.recarga);
    if (l.recarga === 0) { carregar(j); r.recarregou = true; }
  }
  return r;
}

const EFEITO: Record<NonNullable<Item['uso']>, string> = { curativo: `Recupera ${CURATIVO.saude} de saúde`, municao: `Caixa com ${DE_FOGO.revolver.municao.tiros} tiros, para garrucha, revólver e pistola`, dinheiro: '', calmante: `Recupera ${CALMANTE} de sanidade`, chave: 'Só vale nesta expedição', broca: 'Abre um cofre e quebra' };
export const usavel = (uso: NonNullable<Item['uso']>, nome: string): Item =>
  ({ id: `uso/${uso}`, tema: 'Uso', tipo: nome, curto: nome, nome: EFEITO[uso], largura: 1, altura: 1, nivel: 'Kit', valor: 0, uso });
/** Ocupam 1 espaço cada (D-131, D-155). */
export const ITEM_CURATIVO = usavel('curativo', 'Curativo');
const ITEM_MUNICAO = usavel('municao', 'Munição');
/** Cada tipo de arma tem a sua munição. */
const USADA_POR: Record<EstiloDeFogo, string> = { revolver: '', espingarda: 'para espingardas', pregos: 'para pistolas de pregos', besta: 'para bestas' };
const municaoDe = (e: EstiloDeFogo): Item => {
  const { nome, tiros, pilha } = DE_FOGO[e].municao;
  return { ...usavel('municao', nome), id: `uso/municao-${e}`, nome: tiros > 1 ? `Caixa com ${tiros}, ${USADA_POR[e]}` : `Uma, ${USADA_POR[e]}`, municao: e, ...(pilha && { pilha }) };
};
export const MUNICAO: Record<EstiloDeFogo, Item> = { revolver: { ...ITEM_MUNICAO, municao: 'revolver' }, espingarda: municaoDe('espingarda'), pregos: municaoDe('pregos'), besta: municaoDe('besta') };
export const ITEM_CALMANTE = usavel('calmante', 'Calmante');

export const quantos = (j: Jogador, uso: NonNullable<Item['uso']>): number =>
  j.mochila.pilhas.reduce((s, p) => s + (p.item.uso === uso ? p.n : 0), 0);
export function gastarItem(j: Jogador, uso: NonNullable<Item['uso']>, serve: (i: Item) => boolean = () => true): boolean {
  const p = j.mochila.pilhas.find((o) => o.item.uso === uso && serve(o.item));
  if (!p) return false;
  if (--p.n === 0) tirar(j.mochila, p);
  return true;
}
/** Tiros fora do carregador: os soltos e os das caixas. */
export function reserva(j: Jogador): number {
  const e = estiloDeFogo(j.equipado.fogo);
  return j.municao + j.mochila.pilhas.reduce((s, p) => s + (p.item.municao === e ? p.n : 0), 0) * DE_FOGO[e].municao.tiros;
}
function carregar(j: Jogador): void {
  const e = estiloDeFogo(j.equipado.fogo);
  const falta = DE_FOGO[e].carregador - j.tiros;
  while (j.municao < falta && gastarItem(j, 'municao', (i) => i.municao === e)) j.municao += DE_FOGO[e].municao.tiros;
  const vai = Math.min(falta, j.municao);
  j.municao -= vai;
  j.tiros += vai;
}
export function recarregar(l: Luta, j: Jogador): boolean {
  const { carregador, recarga } = DE_FOGO[estiloDeFogo(j.equipado.fogo)];
  if (ocupado(l) || l.tiro > 0 || !j.equipado.fogo || j.tiros >= carregador || reserva(j) === 0) return false;
  l.recarga = recarga;
  return true;
}
export function curar(l: Luta, j: Jogador): boolean {
  if (ocupado(l) || j.saude >= 100 || quantos(j, 'curativo') === 0) return false;
  l.curativo = CURATIVO.duracao;
  return true;
}
export function tomarCalmante(l: Luta, j: Jogador, sanidade: number): boolean {
  if (ocupado(l) || sanidade >= 100 || quantos(j, 'calmante') === 0) return false;
  l.calmante = CURATIVO.duracao;
  return true;
}
export function atirar(l: Luta, j: Jogador): boolean {
  if (ocupado(l) || l.tiro > 0 || !j.equipado.fogo || j.tiros === 0) return false;
  j.tiros--;
  l.tiro = DE_FOGO[estiloDeFogo(j.equipado.fogo)].intervalo;
  return true;
}

export const danoDoGolpe = (j: Jogador): number => danoDaArma(j.equipado.corpo!.peca!);
export const danoDoTiro = (j: Jogador): number => (j.equipado.fogo ? danoDaArma(j.equipado.fogo.peca!) : 0);

/** O golpe do inimigo. Devolve o dano sofrido, já sem o que a roupa evita (D-130). */
export function sofrer(j: Jogador, l: Luta, dano: number): number {
  if (intocavel(l) || j.saude <= 0) return 0;
  const sofrido = dano * (1 - PROTECAO[j.equipado.protecao?.peca?.nivel ?? 'Kit'] / 100);
  j.saude = Math.max(0, j.saude - sofrido);
  l.ferido = 1;
  l.curativo = l.recarga = l.calmante = 0;
  return sofrido;
}

/** O alvo está ao alcance e na frente? `arco` é o desvio máximo, em radianos. */
export function alcanca(de: Ponto, giro: number, alvo: Ponto, alcance: number, arco: number): boolean {
  const dx = alvo.x - de.x;
  const dz = alvo.z - de.z;
  const d = Math.hypot(dx, dz);
  if (d > alcance) return false;
  return d < 0.35 || (-Math.sin(giro) * dx - Math.cos(giro) * dz) / d >= Math.cos(arco);
}

export const darKit = (j: Jogador): void => { guardar(j.mochila, { item: ITEM_CURATIVO, n: 1 }); };

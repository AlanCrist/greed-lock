import { voltar, type Casa } from './casa';
import { GENERICOS } from './coleta';
import { ITEM_CALMANTE, ITEM_CURATIVO, MUNICAO } from './combate';
import type { Estilo } from './armas';
import { ITEM_MAQUETE, ITEM_PRONTUARIO } from './fundo';
import { CATALOGO, arma, peca, type Classe, type Item, type Nivel, type NivelDaPeca } from './itens';
import { QUARTOS, quartosDo } from './mapa';
import type { Mochila, PilhaNaGrade } from './mochila';
import type { EstadoDaExpedicao } from './expedicao';
import { ITEM_ROUPA } from './roupas';
import { ITEM_BROCA, TODAS_AS_CHAVES } from './tesouros';
import { ITEM_DINHEIRO } from './venda';

/** O que fica gravado no navegador (D-143). A versão sobe quando o formato mudar. */
export interface Gravacao { versao: 1; casa: Casa; expedicao?: { retomadas: number; estado: EstadoDaExpedicao } }

const DE_USO = [ITEM_CURATIVO, ...Object.values(MUNICAO), ITEM_CALMANTE, ITEM_DINHEIRO, ITEM_BROCA, ITEM_MAQUETE, ITEM_PRONTUARIO, ...GENERICOS, ...Object.values(ITEM_ROUPA), ...TODAS_AS_CHAVES];
const POR_ID = new Map([...CATALOGO, ...DE_USO].map((i) => [i.id, i]));
// as chaves de antes da D-232 serviam em qualquer quarto do nível. A expedição delas é encerrada em `deTexto`
for (const i of TODAS_AS_CHAVES) if (!POR_ID.has(`uso/chave-${i.nivel}`)) POR_ID.set(`uso/chave-${i.nivel}`, i);
export function itemPorId(id: string): Item {
  const achado = POR_ID.get(id);
  if (achado) return achado;
  const [grupo, classe, nivel, estilo] = id.split('/');
  if (grupo !== 'peca') throw new Error(`item desconhecido: ${id}`);
  const p = estilo ? arma(estilo as Estilo, nivel as Nivel) : peca(classe as Classe, nivel as NivelDaPeca);
  POR_ID.set(id, p);
  return p;
}

const objeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
/** Itens e quartos viram referências; as pilhas ainda ocultas, a posição delas na grade. */
export const paraTexto = (g: Gravacao): string => JSON.stringify(g, function (this: unknown, chave, v: unknown) {
  if (objeto(v) && 'tema' in v && 'id' in v) return { $item: v.id };
  if (objeto(v) && 'numero' in v && 'porta' in v) return { $quarto: v.numero };
  if (chave === 'ocultos' && Array.isArray(v)) return v.map((p) => (this as { grade: Mochila }).grade.pilhas.indexOf(p as PilhaNaGrade));
  return v;
});

export function deTexto(texto: string): Gravacao {
  const g = JSON.parse(texto, (_, v: unknown) => {
    if (!objeto(v)) return v;
    if (typeof v.$item === 'string') return itemPorId(v.$item);
    if (typeof v.$quarto === 'number') return QUARTOS.find((q) => q.numero === v.$quarto);
    const { grade, ocultos } = v as { grade?: Mochila; ocultos?: unknown[] };
    if (grade && ocultos) v.ocultos = ocultos.map((i) => grade.pilhas[i as number]);
    return v;
  }) as Gravacao;
  // o lugar cresceu, ou as chaves mudaram (D-232), desde esta gravação: o jogador volta à garagem com o que levava
  if (g?.expedicao && ('chaves' in g.expedicao.estado || g.expedicao.estado.quartos?.length !== quartosDo(g.expedicao.estado.lugar ?? 'hotel').length)) { const { caixa } = g.expedicao.estado; delete g.expedicao; voltar(g.casa, g.casa.jogador, { ...(caixa && { caixa: caixa.qual }) }); }
  if (g?.versao !== 1 || !g.casa?.jogador?.mochila || !g.casa.deposito?.grade || typeof g.casa.dinheiro !== 'number') throw new Error('não é uma gravação do Greedlock');
  return g;
}

import { caixa, type Ponto } from './geometria';
import { catalogoDo, type Item, type Nivel } from './itens';
import { BILHETES, MOVEIS, areaEm, type Lugar, type LugarDoBilhete } from './mapa';
import { novaMochila } from './mochila';
import { GRADES, esconder, porPeso, type Recipiente, type Sorteio } from './recipientes';

/** O item único do fundo (D-81). Não se vende, e volta ao pedestal até o jogador levá-lo para casa (D-104). */
export const ITEM_MAQUETE: Item = { id: 'unico/maquete', tema: 'Único', tipo: 'Maquete do hotel', curto: 'Maquete', nome: 'Uma janela acesa, e alguém na recepção', largura: 3, altura: 3, nivel: 'S+', valor: 0, pilha: 1 };

/** O item único do hospital (D-227): também não se vende, e volta ao leitoril até ir para casa. */
export const ITEM_PRONTUARIO: Item = { id: 'unico/prontuario', tema: 'Único', tipo: 'Prontuário do paciente 000', curto: 'Prontuário', nome: 'Alta: não consta. Acompanhante: um homem de chapéu', largura: 2, altura: 3, nivel: 'S+', valor: 0, pilha: 1 };
export type Unico = 'maquete' | 'prontuario';
export const UNICOS: Record<Unico, Item> = { maquete: ITEM_MAQUETE, prontuario: ITEM_PRONTUARIO };

/** O cofre final (D-77): o código muda a cada expedição, e o bilhete, de lugar (D-87). */
export interface Final { codigo: string; bilhete: number; lido: boolean }
export const novoFinal = (r: Sorteio): Final => ({ codigo: Array.from({ length: 4 }, () => Math.floor(r() * 10)).join(''), bilhete: Math.floor(r() * BILHETES.length), lido: false });
/** O que sai do cofre final (D-85). */
export const NO_COFRE_FINAL: Record<Nivel, number> = { C: 0, B: 0, A: 5, S: 25, 'S+': 70 };
/** Errar o código faz barulho e chama a atenção do lugar. */
export const ERRO = { ruido: 9, estrondo: [8, 3] as const };

/** O que só há no fundo: o cofre final e a maquete, no hotel; a Gaveta 000 e o prontuário, no hospital. */
export function encherFundo(rs: Recipiente[], r: Sorteio, unicoEmCasa: boolean, lugar: Lugar = 'hotel'): void {
  const hotel = lugar === 'hotel';
  const novo = (tipo: 'cofreFinal' | 'pedestal' | 'gavetaFinal' | 'leitoril'): Recipiente => {
    const m = MOVEIS.find((o) => o.tipo === tipo)!;
    const n: Recipiente = { id: Math.max(-1, ...rs.map((o) => o.id)) + 1, tipo, caixa: caixa(m.x, m.z, m.largura, m.profundidade, m.altura), area: areaEm(m)!.id, grade: novaMochila(GRADES[tipo]), ocultos: [], progresso: 0, conferido: false, aberto: false };
    rs.push(n);
    return n;
  };
  const c = novo(hotel ? 'cofreFinal' : 'gavetaFinal');
  c.lacrado = true;
  const nivel = porPeso(r, NO_COFRE_FINAL);
  const cabem = catalogoDo(lugar).filter((i) => i.nivel === nivel && i.tema !== 'Itens fechados' && i.largura <= 3 && i.altura <= 3);
  esconder(c, { item: cabem[Math.floor(r() * cabem.length)]!, n: 1 });
  if (!unicoEmCasa) { const p = novo(hotel ? 'pedestal' : 'leitoril'); esconder(p, { item: hotel ? ITEM_MAQUETE : ITEM_PRONTUARIO, n: 1 }); p.ocultos = []; p.conferido = true; }
}

/** O bilhete, se estiver ao alcance e à frente do jogador. */
export function bilhetePerto(f: Final, p: Ponto, giro: number): LugarDoBilhete | undefined {
  const b = BILHETES[f.bilhete]!;
  const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz) || 1;
  return d < 1.5 && areaEm(p) === areaEm(b) && (-Math.sin(giro) * dx - Math.cos(giro) * dz) / d > 0.5 ? b : undefined;
}

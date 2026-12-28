import { caixa, type Ponto } from './geometria';
import { CATALOGO, type Item, type Nivel } from './itens';
import { BILHETES, MOVEIS, areaEm, type LugarDoBilhete } from './mapa';
import { novaMochila } from './mochila';
import { GRADES, esconder, porPeso, type Recipiente, type Sorteio } from './recipientes';

/** O item único do fundo (D-81). Não se vende, e volta ao pedestal até o jogador levá-lo para casa (D-104). */
export const ITEM_MAQUETE: Item = { id: 'unico/maquete', tema: 'Único', tipo: 'Maquete do hotel', curto: 'Maquete', nome: 'Uma janela acesa, e alguém na recepção', largura: 3, altura: 3, nivel: 'S+', valor: 0, pilha: 1 };

/** O cofre final (D-77): o código muda a cada expedição, e o bilhete, de lugar (D-87). */
export interface Final { codigo: string; bilhete: number; lido: boolean }
export const novoFinal = (r: Sorteio): Final => ({ codigo: Array.from({ length: 4 }, () => Math.floor(r() * 10)).join(''), bilhete: Math.floor(r() * BILHETES.length), lido: false });
/** O que sai do cofre final (D-85). */
export const NO_COFRE_FINAL: Record<Nivel, number> = { C: 0, B: 0, A: 5, S: 25, 'S+': 70 };
/** Errar o código faz barulho e chama a atenção do lugar. */
export const ERRO = { ruido: 9, estrondo: [8, 3] as const };

/** O cofre final e, se ainda não estiver em casa, a maquete. */
export function encherGerencia(rs: Recipiente[], r: Sorteio, maqueteEmCasa: boolean): void {
  const novo = (tipo: 'cofreFinal' | 'pedestal'): Recipiente => {
    const m = MOVEIS.find((o) => o.tipo === tipo)!;
    const n: Recipiente = { id: Math.max(-1, ...rs.map((o) => o.id)) + 1, tipo, caixa: caixa(m.x, m.z, m.largura, m.profundidade, m.altura), area: areaEm(m)!.id, grade: novaMochila(GRADES[tipo]), ocultos: [], progresso: 0, conferido: false, aberto: false };
    rs.push(n);
    return n;
  };
  const c = novo('cofreFinal');
  c.lacrado = true;
  const nivel = porPeso(r, NO_COFRE_FINAL);
  const cabem = CATALOGO.filter((i) => i.nivel === nivel && i.tema !== 'Itens fechados' && i.largura <= 3 && i.altura <= 3);
  esconder(c, { item: cabem[Math.floor(r() * cabem.length)]!, n: 1 });
  if (!maqueteEmCasa) { const p = novo('pedestal'); esconder(p, { item: ITEM_MAQUETE, n: 1 }); p.ocultos = []; p.conferido = true; }
}

/** O bilhete, se estiver ao alcance e à frente do jogador. */
export function bilhetePerto(f: Final, p: Ponto, giro: number): LugarDoBilhete | undefined {
  const b = BILHETES[f.bilhete]!;
  const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz) || 1;
  return d < 1.5 && areaEm(p) === areaEm(b) && (-Math.sin(giro) * dx - Math.cos(giro) * dz) / d > 0.5 ? b : undefined;
}

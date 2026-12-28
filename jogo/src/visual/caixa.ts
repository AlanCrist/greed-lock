import * as T from 'three';
import { CAIXAS, type NomeDaCaixa } from '../regras/caixas';
import { Construtor } from './quadrinho';

/** A caixa da coleção: papelão reforçado, com a fita da cor dela e o laço. Centro na origem. */
export function caixaDaColecao(qual: NomeDaCaixa): T.Group {
  const { cor } = CAIXAS[qual], PAPEL = 0xc09258, ESCURO = 0x8a6234, g = new T.Group();
  const c = new Construtor().caixa(0.56, 0.36, 0.4, PAPEL, 0, 0, 0).caixa(0.6, 0.09, 0.44, PAPEL, 0, 0.17, 0);
  c.caixa(0.09, 0.372, 0.412, cor, 0, 0, 0, { traco: 0.005 }).caixa(0.092, 0.1, 0.452, cor, 0, 0.17, 0, { traco: 0.005 }).caixa(0.612, 0.1, 0.09, cor, 0, 0.171, 0, { traco: 0.005 }).caixa(0.572, 0.37, 0.088, cor, 0, 0, 0, { traco: 0.005 });
  for (const d of [-1, 1]) {
    c.esfera(0.075, cor, d * 0.085, 0.26, 0, { escala: [1.15, 0.6, 0.55], giro: [0, 0, d * 0.45] });
    // as alças, de cada lado
    c.caixa(0.012, 0.05, 0.14, ESCURO, d * 0.281, 0.07, 0, { traco: 0.004 });
  }
  c.esfera(0.04, cor, 0, 0.245, 0);
  c.montar(g);
  return g;
}

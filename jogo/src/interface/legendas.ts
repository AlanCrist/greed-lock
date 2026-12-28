import type { Ponto } from '../regras/geometria';

/** Quantas cabem na tela, e por quanto tempo cada uma fica. */
const CABEM = 4, DURA = 2600;
export interface Legenda { texto: string; onde?: Ponto | undefined; ate: number }

/** Junta uma legenda às que estão na tela. A repetida só se renova e muda de lugar: passos não enchem a tela. */
export function juntar(lista: readonly Legenda[], texto: string, onde: Ponto | undefined, agora: number): Legenda[] {
  const vivas = lista.filter((l) => l.ate > agora), igual = vivas.find((l) => l.texto === texto);
  if (igual) { igual.onde = onde; igual.ate = agora + DURA; return vivas; }
  return [...vivas, { texto, onde, ate: agora + DURA }].slice(-CABEM);
}
/** Para onde a seta aponta, em radianos: 0 é à frente, positivo é à direita. */
export const rumo = (de: Ponto, giro: number, p: Ponto): number => {
  const dx = p.x - de.x, dz = p.z - de.z;
  return Math.atan2(dx * Math.cos(giro) - dz * Math.sin(giro), -dx * Math.sin(giro) - dz * Math.cos(giro));
};

/** As legendas dos sons que importam, com a direção de onde vêm (D-214). */
export class Legendas {
  private raiz = document.getElementById('legendas')!;
  private lista: Legenda[] = [];
  private desenhado = '';
  soar(texto: string, onde?: Ponto): void { this.lista = juntar(this.lista, texto, onde, performance.now()); }
  atualizar(ligadas: boolean, de: Ponto, giro: number): void {
    const agora = performance.now();
    this.lista = ligadas ? this.lista.filter((l) => l.ate > agora) : [];
    const chave = this.lista.map((l) => `${l.texto}|${!!l.onde}`).join('\n');
    if (chave !== this.desenhado) {
      this.desenhado = chave;
      this.raiz.innerHTML = this.lista.map((l) => `<div>${l.onde ? '<i>▲</i>' : '<i>●</i>'}<span>${l.texto}</span></div>`).join('');
    }
    this.lista.forEach((l, i) => { if (l.onde) (this.raiz.children[i]!.firstElementChild as HTMLElement).style.transform = `rotate(${rumo(de, giro, l.onde).toFixed(2)}rad)`; });
  }
}

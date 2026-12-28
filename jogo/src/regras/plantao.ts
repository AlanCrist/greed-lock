import type { Ponto } from './geometria';
import { QUARTOS, profundidadeDo, type Andar } from './mapa';
import type { Sorteio } from './recipientes';

/** Quem trabalha e quem dorme no hospital: por onde cada um anda, e onde os internos ficam de pé. */
const em = (base: number, ps: [x: number, z: number][]): Ponto[] => ps.map(([x, z]) => ({ x, z: base + z }));
const VOLTAS: Record<string, Ponto[]> = {
  // o Maqueiro da entrada dá a volta pelos dois corredores de lado
  'maqueiro/4': em(-200, [[0, -12.8], [0, 1.2], [6, 8.3], [8.8, 3], [8.5, -7.4], [8.5, -12.8], [9.5, -15.6], [1.2, -16.4], [-6, -16.4], [-8.5, -12.8], [-8.5, -7.4], [-9, 3.4], [-15.4, 3.9], [-6, 3.6], [0, -3.4]]),
  'maqueiro/5': em(-300, [[-12.4, -16.2], [-11.5, -12.6], [-11.9, -4.4], [-8, -4.5], [0, -1.4], [8, -4.5], [11.9, -4.4], [11.5, -12.6], [11.4, -16.2], [8, -4.5], [0, -7.4], [-8, -4.5], [-12.4, -22]]),
  'cirurgiao/5': em(-300, [[0, -7.4], [0, -13.8], [0, -24], [0, -7.4], [8, -4.5], [11.5, -13], [11.9, 1.2], [8, -4.5], [0, -1.4], [-8, -4.5], [-11.5, -13], [-11.9, 1.2], [-8, -4.5]]),
  'maqueiro/6': em(-400, [[0, -12.8], [0, 1.6], [0, -12.8], [-14, -12.8], [-14, -1.6], [-14, -12.8], [11.5, -12.8], [11.5, -8], [11.5, -12.8]]),
  'cirurgiao/6': em(-400, [[0, -16.6], [0, -12.8], [-11, -12.8], [-13, -17.4], [-13, -22], [-4, -20], [-2.4, -16.6], [4, -22.6], [11, -20], [11, -12.8]]),
};
export const rondaDoPlantao = (tipo: string, andar: Andar): Ponto[] => VOLTAS[`${tipo}/${andar}`]!;
const noQuarto = (numero: number): Ponto => { const q = QUARTOS.find((o) => o.numero === numero)!; return { x: q.porta.x + q.lado * 1.4, z: q.porta.z }; };
/** Quartos que a ronda confere por volta. O Cirurgião não os confere: só vai aonde há luz acesa (D-217). */
const CONFERE: Partial<Record<string, [quantos: number, de: number, ate: number]>> = { 'maqueiro/4': [2, 301, 308], 'maqueiro/5': [1, 401, 412], 'maqueiro/6': [2, 501, 506] };
export function voltaDoPlantao(tipo: string, andar: Andar, daqui: Ponto, r: Sorteio): Ponto[] {
  const chave = `${tipo}/${andar}`, volta = VOLTAS[chave]!, c = CONFERE[chave];
  const longe = (p: Ponto) => Math.hypot(p.x - daqui.x, p.z - daqui.z);
  const n = volta.reduce((m, p, k) => (longe(p) < longe(volta[m]!) ? k : m), 0);
  const saida = [...volta.slice(n + 1), ...volta.slice(0, n + 1)];
  if (c) for (let i = 0; i < c[0]; i++) {
    const p = noQuarto(c[1] + Math.floor(r() * (c[2] - c[1] + 1)));
    const k = saida.reduce((m, o, j) => (Math.hypot(o.x - p.x, o.z - p.z) < Math.hypot(saida[m]!.x - p.x, saida[m]!.z - p.z) ? j : m), 0);
    saida.splice(k + 1, 0, p);
  }
  return saida;
}
export const PLANTAO: { tipo: 'maqueiro' | 'cirurgiao'; em: Ponto }[] = [
  { tipo: 'maqueiro', em: { x: -8.5, z: -212.8 } }, { tipo: 'cirurgiao', em: { x: 0, z: -323.6 } }, { tipo: 'maqueiro', em: { x: -12.4, z: -316.2 } }, { tipo: 'cirurgiao', em: { x: 4, z: -422.6 } }, { tipo: 'maqueiro', em: { x: 11.5, z: -412.8 } },
];
/** Onde dormem, de pé. `giro`: para onde a cabeça cai. Em cada andar, a expedição sorteia alguns. */
const POSTOS: Record<4 | 5 | 6, { quantos: number; onde: (Ponto & { giro: number })[] }> = {
  4: { quantos: 3, onde: [[7.2, -21.6, 0], [11.8, -21.4, 0], [6, -15.6, 0], [13.6, -16.4, 0.4], [9.4, -21.7, 0]].map(([x, z, giro]) => ({ x: x!, z: -200 + z!, giro: giro! })) },
  5: { quantos: 7, onde: [[-12.3, -7.6, -1.6], [-11.2, -10, 0], [-12.2, -14, 3.1], [-12.2, -19.6, 1], [-7.9, -21.4, 1.6], [12.3, -7.6, 1.6], [11.2, -10, 0], [12.2, -14, 3.1], [10.4, -20.4, 0.2], [16.4, -21, 2.4], [-1.2, -15.6, -1.6], [1.2, -18.8, 1.6], [-1.3, -22, 0], [1.3, -24.8, 3.1], [1, -20.6, 0.5]].map(([x, z, giro]) => ({ x: x!, z: -300 + z!, giro: giro! })) },
  6: { quantos: 6, onde: [[-1.3, -7.8, 0], [1.3, -10.4, 1.6], [6.6, -12, 3.1], [-8.4, -13.8, 0], [-14.9, -3.4, -1.6], [-13, -10, 1.6], [13.4, -8, 0], [8.9, -3.2, 3], [-3.6, -18, 1], [3.8, -17.6, -1], [11, -17, 0], [14.6, -13.7, 0.3]].map(([x, z, giro]) => ({ x: x!, z: -400 + z!, giro: giro! })) },
};
export function sortearPostos(r: Sorteio): (Ponto & { giro: number })[] {
  return ([4, 5, 6] as const).flatMap((a) => { const livres = [...POSTOS[a].onde]; return Array.from({ length: POSTOS[a].quantos }, () => livres.splice(Math.floor(r() * livres.length), 1)[0]!); });
}
export const TODOS_OS_POSTOS = ([4, 5, 6] as const).flatMap((a) => POSTOS[a].onde);
/** O sono do interno (D-64): cada barulho o deixa mais leve, e o silêncio o aprofunda. */
export const SONO = { passo: 1.5, susto: 0.75, some: 0.09, murmura: 0.45, voltaCom: 0.2, grito: 11, vizinho: 0.4 };
export const luzQueChama = (andar: Andar): number => (profundidadeDo(andar) === 3 ? 26 : 22);

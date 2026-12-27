import { encosta, type Ponto } from './geometria';
import { CAIXAS_DAS_PAREDES, CAIXAS_DOS_MOVEIS, PORTA, QUARTOS } from './mapa';

const L = 0.25;
const X0 = -7, Z0 = -14, COLUNAS = 57, LINHAS = 97;
const RAIO = 0.3;
const FIXOS = [...CAIXAS_DAS_PAREDES, ...CAIXAS_DOS_MOVEIS];
const ponto = (i: number): Ponto => ({ x: X0 + (i % COLUNAS) * L, z: Z0 + Math.floor(i / COLUNAS) * L });
const LIVRE = Array.from({ length: COLUNAS * LINHAS }, (_, i) => !FIXOS.some((c) => encosta(ponto(i), RAIO, c)));

export function casaLivre(p: Ponto): number {
  const cx = Math.round((p.x - X0) / L);
  const cz = Math.round((p.z - Z0) / L);
  let melhor = -1;
  let menor = Infinity;
  for (let r = 0; r <= 8 && melhor < 0; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    const x = cx + dx, z = cz + dz;
    if (x < 0 || z < 0 || x >= COLUNAS || z >= LINHAS || !LIVRE[z * COLUNAS + x]) continue;
    const d = Math.hypot(X0 + x * L - p.x, Z0 + z * L - p.z);
    if (d < menor) { menor = d; melhor = z * COLUNAS + x; }
  }
  return melhor;
}
/** Dá para ir em linha reta? */
function reto(a: Ponto, b: Ponto): boolean {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.15);
  for (let i = 1; i <= n; i++) {
    const p = { x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n };
    if (FIXOS.some((c) => encosta(p, RAIO - 0.03, c))) return false;
  }
  return true;
}

/** Caminho pelos móveis e paredes. Portas não contam como obstáculo: quem anda decide se as abre. */
export function caminho(de: Ponto, ate: Ponto): Ponto[] {
  const a = casaLivre(de);
  const b = casaLivre(ate);
  if (a < 0 || b < 0) return [];
  const veio = new Int32Array(COLUNAS * LINHAS).fill(-1);
  const fila = [a];
  veio[a] = a;
  for (let k = 0; k < fila.length && veio[b]! < 0; k++) {
    const i = fila[k]!;
    const x = i % COLUNAS, z = Math.floor(i / COLUNAS);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= COLUNAS || nz >= LINHAS) continue;
      const n = nz * COLUNAS + nx;
      if (veio[n]! >= 0 || !LIVRE[n]) continue;
      veio[n] = i;
      fila.push(n);
    }
  }
  if (veio[b]! < 0) return [];
  const casas: Ponto[] = [];
  for (let i = b; i !== a; i = veio[i]!) casas.unshift(ponto(i));
  // corta as quinas: segue sempre para o ponto mais longe que dá para alcançar em linha reta
  const saida: Ponto[] = [];
  let aqui = de;
  for (let i = 0; i < casas.length;) {
    let j = Math.min(casas.length - 1, i + 40);
    while (j > i && !reto(aqui, casas[j]!)) j--;
    aqui = casas[j]!;
    saida.push(aqui);
    i = j + 1;
  }
  return saida;
}

/** Porta que o trecho atravessa, se houver. */
export function portaNoTrecho(a: Ponto, b: Ponto): number | undefined {
  for (const q of QUARTOS) {
    const da = a.x - q.porta.x, db = b.x - q.porta.x;
    if (da * db > 0 || da === db) continue;
    const z = a.z + ((b.z - a.z) * da) / (da - db);
    if (Math.abs(z - q.porta.z) < PORTA.largura / 2) return q.numero;
  }
  return undefined;
}

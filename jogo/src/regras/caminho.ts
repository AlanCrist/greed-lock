import { encosta, type Ponto } from './geometria';
import { PORTA, QUARTOS, SOLIDOS, andarEm, type Andar } from './mapa';

const L = 0.25;
const RAIO = 0.3;
/** Uma grade por andar: ninguém usa a escada além do jogador. */
interface Grade { x0: number; z0: number; colunas: number; linhas: number; livre: boolean[] }
function novaGrade(andar: Andar, x0: number, z0: number, colunas: number, linhas: number): Grade {
  const livre = Array.from({ length: colunas * linhas }, (_, i) => {
    const p = { x: x0 + (i % colunas) * L, z: z0 + Math.floor(i / colunas) * L };
    return !SOLIDOS[andar].some((c) => encosta(p, RAIO, c));
  });
  return { x0, z0, colunas, linhas, livre };
}
const MEDIDAS: Record<Andar, [x0: number, z0: number, colunas: number, linhas: number]> = {
  1: [-18, -27.25, 101, 150], 2: [-21, -90, 137, 137], 3: [-7, -152, 97, 161], 4: [-17, -224, 137, 137], 5: [-18, -326, 145, 121], 6: [-16, -425, 129, 117],
};
/** Cada uma se monta na primeira vez que alguém anda ali. */
const PRONTAS = new Map<Andar, Grade>();
const gradeDo = (a: Andar): Grade => { let g = PRONTAS.get(a); if (!g) PRONTAS.set(a, (g = novaGrade(a, ...MEDIDAS[a]))); return g; };

function casaLivre(g: Grade, p: Ponto): number {
  const cx = Math.round((p.x - g.x0) / L);
  const cz = Math.round((p.z - g.z0) / L);
  let melhor = -1;
  let menor = Infinity;
  for (let r = 0; r <= 8 && melhor < 0; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    const x = cx + dx, z = cz + dz;
    if (x < 0 || z < 0 || x >= g.colunas || z >= g.linhas || !g.livre[z * g.colunas + x]) continue;
    const d = Math.hypot(g.x0 + x * L - p.x, g.z0 + z * L - p.z);
    if (d < menor) { menor = d; melhor = z * g.colunas + x; }
  }
  return melhor;
}
/** Dá para ir em linha reta? */
function reto(a: Ponto, b: Ponto): boolean {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.15);
  const solidos = SOLIDOS[andarEm(a)];
  for (let i = 1; i <= n; i++) {
    const p = { x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n };
    if (solidos.some((c) => encosta(p, RAIO - 0.03, c))) return false;
  }
  return true;
}

/** Caminho pelos móveis e paredes. Portas não contam como obstáculo: quem anda decide se as abre. */
export function caminho(de: Ponto, ate: Ponto): Ponto[] {
  if (andarEm(de) !== andarEm(ate)) return [];
  const g = gradeDo(andarEm(de));
  const { colunas, linhas, livre } = g;
  const a = casaLivre(g, de);
  const b = casaLivre(g, ate);
  if (a < 0 || b < 0) return [];
  const veio = new Int32Array(colunas * linhas).fill(-1);
  const fila = [a];
  veio[a] = a;
  for (let k = 0; k < fila.length && veio[b]! < 0; k++) {
    const i = fila[k]!;
    const x = i % colunas, z = Math.floor(i / colunas);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= colunas || nz >= linhas) continue;
      const n = nz * colunas + nx;
      if (veio[n]! >= 0 || !livre[n]) continue;
      veio[n] = i;
      fila.push(n);
    }
  }
  if (veio[b]! < 0) return [];
  const casas: Ponto[] = [];
  for (let i = b; i !== a; i = veio[i]!) casas.unshift({ x: g.x0 + (i % colunas) * L, z: g.z0 + Math.floor(i / colunas) * L });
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

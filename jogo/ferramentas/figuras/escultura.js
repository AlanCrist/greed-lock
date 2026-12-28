// Escultura por código: cada peça é uma função de distância, com uniões suaves, que vira malha lisa.
import * as T from 'three';

const { hypot, max, min, abs, sin, cos } = Math;
const limita = (v, a = 0, b = 1) => max(a, min(b, v));
export const V = (x, y, z) => ({ x, y, z });

export const elipse = (x, y, z, rx, ry, rz) => (px, py, pz) => {
  const a = (px - x) / rx, b = (py - y) / ry, c = (pz - z) / rz, k0 = hypot(a, b, c), k1 = hypot(a / rx, b / ry, c / rz);
  return k1 < 1e-9 ? -min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
/** Membro: raio r1 no começo e r2 no fim. `s` achata em z. */
export const osso = (a, b, r1, r2, s = 1) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = (b[2] - a[2]) / s, q = dx * dx + dy * dy + dz * dz;
  return (x, y, z) => { const u = x - a[0], v = y - a[1], w = (z - a[2]) / s, h = limita((u * dx + v * dy + w * dz) / q); return (hypot(u - dx * h, v - dy * h, w - dz * h) - (r1 + (r2 - r1) * h)) * min(1, s); };
};
export const bloco = (x, y, z, l, a, p, r = 0.02, giro = [0, 0, 0]) => {
  const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(...giro)).invert().elements;
  return (px, py, pz) => {
    const u = px - x, v = py - y, w = pz - z;
    const qx = abs(m[0] * u + m[4] * v + m[8] * w) - l / 2 + r, qy = abs(m[1] * u + m[5] * v + m[9] * w) - a / 2 + r, qz = abs(m[2] * u + m[6] * v + m[10] * w) - p / 2 + r;
    return hypot(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - r;
  };
};
export const une = (k, ...fs) => (x, y, z) => {
  let d = fs[0](x, y, z);
  for (let i = 1; i < fs.length; i++) { const e = fs[i](x, y, z), h = max(k - abs(d - e), 0) / k; d = min(d, e) - h * h * k * 0.25; }
  return d;
};
export const tira = (k, f, ...gs) => (x, y, z) => { let d = f(x, y, z); for (const g of gs) { const e = -g(x, y, z), h = max(k - abs(d - e), 0) / k; d = max(d, e) + h * h * k * 0.25; } return d; };
/** A quina é um pouco arredondada: sem isso, a malha a deixaria serrilhada. */
export const corta = (f, teste, k = 0.005) => (x, y, z) => { const a = f(x, y, z), b = teste(x, y, z), h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * k * 0.25; };
export const infla = (f, n) => (x, y, z) => f(x, y, z) - n;
export const espelha = (f) => (x, y, z) => f(abs(x), y, z);
/** Dobras de tecido: `onde` devolve a força de 0 a 1 e a fase. */
export const dobra = (f, altura, onda) => (x, y, z) => { const d = f(x, y, z); return d > 0.06 || d < -0.06 ? d : d - altura * onda(x, y, z); };

const grad = (f, x, y, z, e = 0.0012) => { const g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)], n = hypot(...g) || 1; return [g[0] / n, g[1] / n, g[2] / n]; };
export function naSuperficie(f, p, folga = 0) { let [x, y, z] = p; for (let i = 0; i < 10; i++) { const d = f(x, y, z) - folga, g = grad(f, x, y, z); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; } return [x, y, z]; }

/** Superfície lisa a partir da função, por "surface nets", com os vértices e as normais ajustados à função exata. */
export function malha(f, [x0, y0, z0], [x1, y1, z1], c = 0.012) {
  const nx = Math.ceil((x1 - x0) / c) + 1, ny = Math.ceil((y1 - y0) / c) + 1, nz = Math.ceil((z1 - z0) / c) + 1;
  const v = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[id(i, j, k)] = f(x0 + i * c, y0 + j * c, z0 + k * c);
  const vert = new Int32Array(v.length).fill(-1), pos = [], idx = [];
  const cantos = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], arestas = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const d = cantos.map(([a, b, e]) => v[id(i + a, j + b, k + e)]);
    let m = 0; for (const q of d) if (q < 0) m++;
    if (m === 0 || m === 8) continue;
    let n = 0, sx = 0, sy = 0, sz = 0;
    for (const [a, b] of arestas) if (d[a] < 0 !== d[b] < 0) { const t = d[a] / (d[a] - d[b]); n++; sx += cantos[a][0] + t * (cantos[b][0] - cantos[a][0]); sy += cantos[a][1] + t * (cantos[b][1] - cantos[a][1]); sz += cantos[a][2] + t * (cantos[b][2] - cantos[a][2]); }
    vert[id(i, j, k)] = pos.length / 3; pos.push(x0 + (i + sx / n) * c, y0 + (j + sy / n) * c, z0 + (k + sz / n) * c);
  }
  const quad = (a, b, d, e, vira) => { if (min(a, b, d, e) < 0) return; if (vira) idx.push(a, d, b, a, e, d); else idx.push(a, b, d, a, d, e); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = v[id(i, j, k)] < 0;
    if (s !== v[id(i + 1, j, k)] < 0) quad(vert[id(i, j - 1, k - 1)], vert[id(i, j, k - 1)], vert[id(i, j, k)], vert[id(i, j - 1, k)], !s);
    if (s !== v[id(i, j + 1, k)] < 0) quad(vert[id(i - 1, j, k - 1)], vert[id(i - 1, j, k)], vert[id(i, j, k)], vert[id(i, j, k - 1)], !s);
    if (s !== v[id(i, j, k + 1)] < 0) quad(vert[id(i - 1, j - 1, k)], vert[id(i, j - 1, k)], vert[id(i, j, k)], vert[id(i - 1, j, k)], !s);
  }
  const nor = new Float32Array(pos.length);
  for (let i = 0; i < pos.length; i += 3) {
    for (let v = 0; v < 2; v++) { const g = grad(f, pos[i], pos[i + 1], pos[i + 2]), d = limita(f(pos[i], pos[i + 1], pos[i + 2]), -c, c); for (let a = 0; a < 3; a++) pos[i + a] -= g[a] * d; }
    nor.set(grad(f, pos[i], pos[i + 1], pos[i + 2]), i);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); geo.setIndex(idx);
  return geo;
}

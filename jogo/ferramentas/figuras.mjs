// Esculpe os corpos de ferramentas/figuras/corpos.js, prende-os a um esqueleto, simplifica as malhas e grava src/dados/figuras.bin.
// `npm run figuras` refaz todos; `npm run figuras interno` refaz só um. Leva cerca de um minuto.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import * as T from 'three';
import * as corpos from './figuras/corpos.js';
import * as catador from './figuras/guarda-roupa.js';
import { malha, naSuperficie } from './figuras/escultura.js';

const aqui = fileURLToPath(import.meta.url), guardados = fileURLToPath(new URL('../node_modules/.figuras/', import.meta.url)), destino = fileURLToPath(new URL('../src/dados/figuras.bin', import.meta.url));
/** Onde ficam as juntas de cada um: ombro, cotovelo, pulso, quadril, joelho, tornozelo e nuca. */
const COMUM = { o: [0.186, 1.5, -0.01], c: [0.248, 1.2, -0.03], p: [0.264, 0.94, 0.045], q: [0.082, 0.98, 0], j: [0.098, 0.54, 0.012], t: [0.104, 0.1, -0.01], n: 1.6 };
const JUNTAS = {
  catador: { o: [0.19, 1.355, -0.01], c: [0.262, 1.1, -0.03], p: [0.285, 0.87, 0.045], q: [0.085, 0.86, 0], j: [0.105, 0.48, 0.016], t: [0.115, 0.1, -0.012], n: 1.44 },
  mensageiro: { o: [0.19, 1.51, -0.01], c: [0.258, 1.13, -0.035], p: [0.27, 0.76, 0.05], q: [0.08, 0.98, 0], j: [0.095, 0.54, 0.012], t: [0.1, 0.1, -0.01], n: 1.62 },
};
const SO_RAIZ = new Set(['mala', 'maca']);
/** As peças do catador se vestem umas sobre as outras; as de quem compra, também. */
const DO_CATADOR = Object.keys(catador).filter((n) => !n.startsWith('velho'));
const NOMES = [...Object.keys(catador), 'mensageiro', 'camareira', 'hospede', 'casaco', 'sombra', 'maqueiro', 'cirurgiao', 'interno', 'mala', 'maca'];

/** Ossos com o pai, a origem e a cápsula que diz o que é deles. */
function esqueleto(nome) {
  if (SO_RAIZ.has(nome)) return [{ nome: 'raiz', pai: -1, em: [0, 0, 0], a: [0, 0, 0], b: [0, 1, 0], r: [1, 1] }];
  const J = JUNTAS[DO_CATADOR.includes(nome) ? 'catador' : nome] ?? COMUM, y = J.q[1], v = ([x, a, z], d) => [x * d, a, z];
  const ossos = [{ nome: 'quadril', pai: -1, em: [0, y, 0], a: [0, y + 0.02, 0], b: [0, y - 0.06, 0], r: [0.15, 0.12] }, { nome: 'tronco', pai: -1, em: [0, y, 0], a: [0, y + 0.12, 0], b: [0, J.o[1] - 0.04, 0], r: [0.16, 0.17] }, { nome: 'cabeca', pai: 1, em: [0, J.n, -0.01], a: [0, J.n + 0.05, 0], b: [0, J.n + 0.25, 0], r: [0.06, 0.13] }];
  for (const [d, l] of [[-1, 'E'], [1, 'D']]) {
    const k = ossos.length;
    ossos.push({ nome: `braco${l}`, pai: 1, em: v(J.o, d), a: v(J.o, d), b: v(J.c, d), r: [0.07, 0.056] }, { nome: `ante${l}`, pai: k, em: v(J.c, d), a: v(J.c, d), b: v(J.p, d), r: [0.056, 0.05] },
      { nome: `coxa${l}`, pai: -1, em: v(J.q, d), a: [J.q[0] * d, y - 0.08, 0], b: v(J.j, d), r: [0.08, 0.063] }, { nome: `canela${l}`, pai: k + 2, em: v(J.j, d), a: v(J.j, d), b: v(J.t, d), r: [0.063, 0.055] });
  }
  if (nome === 'cirurgiao') for (const [k, h, a] of [[2, 1.36, 0.1], [3, 1.22, -0.08]]) for (const [d, l] of [[-1, 'E'], [1, 'D']]) {
    const o = [d * 0.15, h, 0.02], co = [d * 0.33, h - 0.17 + a, 0.05], pu = [d * 0.27, h - 0.2 + a * 1.4, 0.29], i = ossos.length;
    ossos.push({ nome: `braco${k}${l}`, pai: 1, em: o, a: o, b: co, r: [0.052, 0.042] }, { nome: `ante${k}${l}`, pai: i, em: co, a: co, b: pu, r: [0.043, 0.036] });
  }
  return ossos;
}
const longeDaCapsula = (p, { a, b, r }) => {
  const d = [0, 1, 2].map((i) => b[i] - a[i]), q = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1, h = Math.max(0, Math.min(1, [0, 1, 2].reduce((s, i) => s + (p[i] - a[i]) * d[i], 0) / q));
  return Math.hypot(...[0, 1, 2].map((i) => p[i] - a[i] - d[i] * h)) - (r[0] + (r[1] - r[0]) * h);
};
/** Aperta a caixa em volta da forma, para não gastar células no vazio. */
function aperta(f, a, b, c) {
  const n = a.map((v, i) => Math.max(4, Math.min(26, Math.ceil((b[i] - v) / (c * 2.5))))), p = a.map((v, i) => (b[i] - v) / n[i]), folga = Math.hypot(...p) * 0.75;
  const m = [Infinity, Infinity, Infinity], x = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i <= n[0]; i++) for (let j = 0; j <= n[1]; j++) for (let k = 0; k <= n[2]; k++) {
    const q = [a[0] + i * p[0], a[1] + j * p[1], a[2] + k * p[2]];
    if (f(...q) < folga) for (let e = 0; e < 3; e++) { m[e] = Math.min(m[e], q[e]); x[e] = Math.max(x[e], q[e]); }
  }
  if (m[0] === Infinity) return undefined;
  return [m.map((v, e) => Math.max(a[e], v - p[e] - c)), x.map((v, e) => Math.min(b[e], v + p[e] + c))];
}

async function esculpir(nome) {
  await MeshoptSimplifier.ready;
  const ossos = esqueleto(nome), pecas = [], funcoes = [];
  let deQuem = ['tronco'];
  const kit = {
    em: (...n) => { deQuem = n; },
    peca: (f, cor, a, b, c, o = {}) => {
      const caixa = aperta(f, a, b, c);
      if (!caixa) { console.warn(nome, 'peça vazia', cor.toString(16), a, b); return; }
      const g = malha(f, ...caixa, c);
      if (!g.index.count) { console.warn(nome, 'peça vazia', cor.toString(16), a, b); return; }
      funcoes.push([f, ...caixa]);
      const linha = o.contorno === undefined ? 1 : o.contorno > 0.05 || !o.contorno ? o.contorno : Math.min(1, o.contorno / 0.0046);
      pecas.push({ pos: g.getAttribute('position').array, nor: g.getAttribute('normal').array, idx: new Uint32Array(g.index.array), cor, linha, luz: !!o.luz, ossos: deQuem, sombra: !o.luz });
    },
    traco: (f, pts, raio, cor) => {
      const curva = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), n = Math.max(6, Math.min(22, Math.round(curva.getLength() / 0.012)));
      const sobre = curva.getPoints(n).map((p) => new T.Vector3(...naSuperficie(f, [p.x, p.y, p.z], raio * 0.25)));
      const g = new T.TubeGeometry(new T.CatmullRomCurve3(sobre), n, raio, 5);
      pecas.push({ pos: g.getAttribute('position').array, nor: g.getAttribute('normal').array, idx: new Uint32Array(g.index.array), cor, linha: 0, luz: false, ossos: deQuem, sombra: false, pronta: true });
    },
  };
  (catador[nome] ?? corpos[nome])(kit);
  const pos = [], nor = [], cor = [], lin = [], qual = [], peso = [], idx = [];
  let antes = 0;
  for (const p of pecas) {
    antes += p.idx.length / 3;
    let usa = p.idx;
    if (!p.pronta) {
      const n = p.pos.length / 3;
      // erro de até 1,2 mm: o contorno e a sombra não percebem
      [usa] = MeshoptSimplifier.simplifyWithAttributes(p.idx, new Float32Array(p.pos), 3, new Float32Array(p.nor), 3, [0.0035, 0.0035, 0.0035], null, 3 * Math.max(24, Math.round(p.idx.length / 3 * 0.06)), 0.0013, ['ErrorAbsolute']);
      if (n === 0) continue;
    }
    const novo = new Map(), c = new T.Color(p.cor).convertLinearToSRGB(), meus = p.ossos.map((q) => ossos.findIndex((o) => o.nome === q));
    if (meus.includes(-1)) throw new Error(`osso desconhecido em ${nome}: ${p.ossos}`);
    for (const i of usa) {
      if (!novo.has(i)) {
        novo.set(i, pos.length / 3);
        const v = [p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]], m = [p.nor[i * 3], p.nor[i * 3 + 1], p.nor[i * 3 + 2]];
        // sombra de encontro: escurece onde uma peça chega perto de outra
        let s = 0;
        if (p.sombra) for (const e of [0.02, 0.05]) { const q = v.map((x, k) => x + m[k] * e); let d = e; for (const [f, a, b] of funcoes) if (q.every((x, k) => x > a[k] && x < b[k])) d = Math.min(d, f(...q)); s += Math.max(0, 1 - Math.max(0, d) / e) / 2; }
        const luz = 1 - 0.42 * s, l = meus.map((k) => longeDaCapsula(v, ossos[k])), menor = Math.min(...l);
        const w = meus.map((k, a) => [k, Math.exp(-(l[a] - menor) / 0.022)]).filter(([, x]) => x > 0.02).sort((a, b) => b[1] - a[1]).slice(0, 4), t = w.reduce((x, [, y]) => x + y, 0);
        // no jogo a frente é -z
        pos.push(-v[0], v[1], -v[2]); nor.push(-m[0], m[1], -m[2]);
        cor.push(c.r * luz, c.g * luz, c.b * luz, p.luz ? 0 : 1); lin.push(p.linha);
        for (let k = 0; k < 4; k++) { qual.push(w[k]?.[0] ?? 0); peso.push(w[k] ? w[k][1] / t : 0); }
      }
      idx.push(novo.get(i));
    }
  }
  // meia volta: a esquerda de quem esculpe é a direita de quem anda
  const troca = (n) => n.replace(/[ED]$/, (l) => (l === 'E' ? 'D' : 'E'));
  const cabeca = { nome, vertices: pos.length / 3, indices: idx.length, ossos: ossos.map((o) => ({ nome: troca(o.nome), pai: o.pai, em: [-o.em[0], o.em[1], -o.em[2]], ate: [-o.b[0], o.b[1], -o.b[2]] })) };
  const partes = [Int16Array.from(pos, (v) => Math.round(v * 12000)), Int8Array.from(nor, (v) => Math.round(v * 127)), Uint8Array.from(cor, (v) => Math.round(Math.min(1, v) * 255)), Uint8Array.from(lin, (v) => Math.round(v * 255)), Uint8Array.from(qual), Uint8Array.from(peso, (v) => Math.round(v * 255)), Uint16Array.from(idx)];
  if (cabeca.vertices > 65535) throw new Error(`${nome}: vértices demais`);
  mkdirSync(guardados, { recursive: true });
  writeFileSync(`${guardados}${nome}.json`, JSON.stringify(cabeca));
  writeFileSync(`${guardados}${nome}.bin`, Buffer.concat(partes.map((p) => { const b = Buffer.from(p.buffer, p.byteOffset, p.byteLength); return Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4)]); })));
  console.log(`${nome.padEnd(12)} ${pecas.length} peças, ${Math.round(antes)} → ${idx.length / 3} triângulos, ${pos.length / 3} vértices`);
}

const [modo, ...resto] = process.argv.slice(2);
if (modo === '--um') await esculpir(resto[0]);
else {
  const quais = [modo, ...resto].filter(Boolean), fila = (quais.length ? quais : [...NOMES]).slice();
  await Promise.all(Array.from({ length: 6 }, async () => { for (let n; (n = fila.shift()); ) await new Promise((ok, erro) => spawn(process.execPath, [aqui, '--um', n], { stdio: 'inherit' }).on('exit', (c) => (c ? erro(new Error(`falhou: ${n}`)) : ok()))); }));
  const tem = NOMES.filter((n) => existsSync(`${guardados}${n}.json`)), cabecas = tem.map((n) => JSON.parse(readFileSync(`${guardados}${n}.json`, 'utf8'))), dados = tem.map((n) => readFileSync(`${guardados}${n}.bin`));
  const indice = Buffer.from(JSON.stringify(cabecas)), folga = Buffer.alloc((4 - (indice.length % 4)) % 4, 32), tamanho = Buffer.alloc(4);
  tamanho.writeUInt32LE(indice.length + folga.length);
  const tudo = Buffer.concat([tamanho, indice, folga, ...dados]);
  writeFileSync(destino, tudo);
  console.log(`${destino}: ${(tudo.length / 1024).toFixed(0)} KB`);
}

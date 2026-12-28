import * as T from 'three';
import { t } from '../idioma';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { camadaDe, estampas, medidaDe, type Estampa } from './estampas';

/** Estilo de quadrinho (D-163, D-222): três faixas de sombra, de passagem nítida mas sem serrilhado, e um casco preto como contorno. */
const faixas = (() => {
  const t = new Uint8Array(256), l = 0.012;
  const s = (x: number, m: number) => { const v = Math.max(0, Math.min(1, (x - m + l) / (2 * l))); return v * v * (3 - 2 * v); };
  for (let i = 0; i < 256; i++) t[i] = 82 + 86 * s(i / 255, 0.36) + 87 * s(i / 255, 0.66);
  const m = new T.DataTexture(t, 256, 1, T.RedFormat);
  m.minFilter = m.magFilter = T.LinearFilter;
  m.needsUpdate = true;
  return m;
})();
/** O traço engrossa com a distância, para ter quase a mesma largura na tela. `sai`: para onde o casco cresce. */
const TRACO = 'float longe = clamp(-(modelViewMatrix * vec4(transformed, 1.)).z, .6, 9.); float grossura = .0046 * (.45 + longe * .3);';

const TINTA = new T.MeshToonMaterial({ vertexColors: true, gradientMap: faixas });
TINTA.onBeforeCompile = (s) => {
  s.uniforms.estampas = { value: estampas() };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 estampa; varying vec3 vEstampa;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEstampa = estampa;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform mediump sampler2DArray estampas; varying vec3 vEstampa;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= texture(estampas, vEstampa).rgb;');
};
/** Os corpos têm uma luz fina na borda, que os destaca do fundo, e partes que brilham sozinhas (cor com alfa 0). Um material para cada um: o clarão do golpe é só dele. */
export function tintaDeFigura(): T.MeshToonMaterial {
  const m = new T.MeshToonMaterial({ vertexColors: true, gradientMap: faixas });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      float borda = 1. - max(0., dot(normalize(vNormal), normalize(vViewPosition)));
      outgoingLight += diffuseColor.rgb * vec3(1., .84, .64) * smoothstep(.70, .74, borda) * .2;
      outgoingLight = mix(vColor.rgb * 1.25, outgoingLight, vColor.a);
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'figura';
  return m;
}
const CONTORNO = new T.MeshBasicMaterial({ color: 0x080504, side: T.BackSide });
CONTORNO.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 sai;').replace('#include <project_vertex>', `${TRACO} transformed += sai * grossura;\n#include <project_vertex>`);
};
/** Cresce pela normal, depois de dobrar o corpo. `linha`: quanto do traço vale ali. */
export const CONTORNO_DE_FIGURA = new T.MeshBasicMaterial({ color: 0x080504, side: T.BackSide });
CONTORNO_DE_FIGURA.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float linha;').replace('#include <project_vertex>', `${TRACO} transformed += normalize(objectNormal) * grossura * linha;\n#include <project_vertex>`);
};
/** Só marca o que está na frente. */
const MOLDE = new T.MeshBasicMaterial({ colorWrite: false, fog: false });
/** Um só material para tudo o que brilha: escurecê-lo apaga todas as cúpulas de uma vez. */
export const LUMINOSO = new T.MeshBasicMaterial({ vertexColors: true });

/** `estampa`: por padrão, quem decide é a cor. `mundo`: o desenho segue o lugar, e não a peça, e continua de uma parede para a outra. `macio`: raio de um canto bem redondo. */
export interface Opcoes { giro?: [number, number, number]; escala?: [number, number, number]; traco?: number; luminoso?: boolean; estampa?: Estampa; mundo?: boolean; macio?: number }

/** Estas cores são madeira onde quer que apareçam. */
const DE_MADEIRA = new Set([0x74482b, 0x50301e, 0x855030, 0x68412a, 0x7a5230, 0x3a2a20, 0xa8682f, 0xb98a55]);
export const ehMadeira = (cor: number): boolean => DE_MADEIRA.has(cor);

/** Caixa com as quinas cortadas: a luz pega na borda, sem custar mais vértices que a caixa comum. */
const QUINAS = (() => {
  const vertice = (eixo: number, s: number, u: number, v: number) => (eixo * 2 + (s > 0 ? 1 : 0)) * 4 + (u > 0 ? 1 : 0) + (v > 0 ? 2 : 0);
  // em cada face, u e v são os outros dois eixos, em ordem
  const pos = (i: number) => { const f = Math.floor(i / 4), e = Math.floor(f / 2), o = [0, 1, 2].filter((k) => k !== e), p = [0, 0, 0]; p[e] = f % 2 ? 1 : -1; p[o[0]!] = i % 2 ? 0.9 : -0.9; p[o[1]!] = i % 4 > 1 ? 0.9 : -0.9; return new T.Vector3(p[0], p[1], p[2]); };
  const de = (eixo: number, sinais: number[]) => { const o = [0, 1, 2].filter((k) => k !== eixo); return vertice(eixo, sinais[eixo]!, sinais[o[0]!]!, sinais[o[1]!]!); };
  const idx: number[] = [];
  const tri = (a: number, b: number, c: number) => { const [p, q, r] = [pos(a), pos(b), pos(c)]; const n = q.clone().sub(p).cross(r.clone().sub(p)); if (n.dot(p.add(q).add(r)) < 0) idx.push(a, c, b); else idx.push(a, b, c); };
  const S = [-1, 1];
  for (let e = 0; e < 3; e++) for (const s of S) { const f = [0, 1, 2, 3].map((k) => (e * 2 + (s > 0 ? 1 : 0)) * 4 + k) as [number, number, number, number]; tri(f[0], f[1], f[2]); tri(f[1], f[3], f[2]); }
  for (const [i, j, k] of [[0, 1, 2], [0, 2, 1], [1, 2, 0]] as const) for (const s of S) for (const t of S) {
    const q = S.map((u) => { const g = [0, 0, 0]; g[i] = s; g[j] = t; g[k] = u; return [de(i, g), de(j, g)] as const; });
    tri(q[0]![0], q[0]![1], q[1]![0]); tri(q[0]![1], q[1]![1], q[1]![0]);
  }
  for (const a of S) for (const b of S) for (const c of S) tri(de(0, [a, b, c]), de(1, [a, b, c]), de(2, [a, b, c]));
  return idx;
})();
function chanfrada(l: number, a: number, p: number): T.BufferGeometry {
  const m = [l / 2, a / 2, p / 2], c = Math.min(0.014, Math.min(l, a, p) * 0.22), pos = new Float32Array(72), nor = new Float32Array(72);
  for (let i = 0; i < 24; i++) {
    const f = Math.floor(i / 4), e = Math.floor(f / 2), s = f % 2 ? 1 : -1, o = [0, 1, 2].filter((k) => k !== e);
    pos[i * 3 + e] = s * m[e]!; nor[i * 3 + e] = s;
    pos[i * 3 + o[0]!] = (i % 2 ? 1 : -1) * (m[o[0]!]! - c);
    pos[i * 3 + o[1]!] = (i % 4 > 1 ? 1 : -1) * (m[o[1]!]! - c);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.BufferAttribute(nor, 3));
  g.setIndex(QUINAS);
  return g;
}
export const indexada = (g: T.BufferGeometry): T.BufferGeometry => { if (!g.index) g.setIndex(Array.from({ length: g.getAttribute('position').count }, (_, i) => i)); return g; };

/**
 * Junta muitas peças em até três malhas: tinta, contorno e luminoso.
 * O custo de desenhar não cresce com o número de peças.
 */
export class Construtor {
  private tinta: T.BufferGeometry[] = [];
  private contorno: T.BufferGeometry[] = [];
  private luz: T.BufferGeometry[] = [];
  private base: T.Matrix4 | undefined;

  /** Monta algo com a frente para -z e o centro na origem, e o põe em (x, z), virado para `giro`. */
  em(x: number, z: number, giro: number, monta: (c: this) => void): this {
    this.base = new T.Matrix4().makeRotationY(giro).setPosition(x, 0, z);
    monta(this);
    this.base = undefined;
    return this;
  }

  /** `casco`: a forma do contorno, quando é mais simples que a da peça. `pelaNormal`: para formas que não são cheias, como as torneadas. */
  peca(geo: T.BufferGeometry, cor: number, x: number, y: number, z: number, o: Opcoes = {}, casco?: T.BufferGeometry, pelaNormal = false): this {
    const traco = (o.traco ?? 0.012) / 0.012;
    const matriz = new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(...(o.giro ?? [0, 0, 0]))),
      new T.Vector3(...(o.escala ?? [1, 1, 1])),
    );
    if (this.base) matriz.premultiply(this.base);
    geo.computeBoundingBox();
    const t = geo.boundingBox!.getSize(new T.Vector3()), meio = geo.boundingBox!.getCenter(new T.Vector3());
    if (traco > 0) {
      const g = casco ?? geo.clone();
      const pos = g.getAttribute('position'), nor = g.getAttribute('normal'), sai = new Float32Array(pos.count * 3), v = new T.Vector3(), gira = new T.Matrix3().setFromMatrix4(matriz);
      for (let i = 0; i < pos.count; i++) {
        if (pelaNormal) v.fromBufferAttribute(nor, i);
        else v.set(((pos.getX(i) - meio.x) * 2) / (t.x || 1), ((pos.getY(i) - meio.y) * 2) / (t.y || 1), ((pos.getZ(i) - meio.z) * 2) / (t.z || 1));
        const n = v.length();
        v.applyMatrix3(gira).normalize().multiplyScalar(n * traco).toArray(sai, i * 3);
      }
      for (const a of ['uv', 'normal']) g.deleteAttribute(a);
      g.setAttribute('sai', new T.BufferAttribute(sai, 3));
      this.contorno.push(g.applyMatrix4(matriz));
    }
    const n = geo.getAttribute('position').count;
    if (!o.luminoso) {
      const estampa = o.estampa ?? (ehMadeira(cor) ? 'madeira' : 'lisa');
      const est = new Float32Array(n * 3);
      if (estampa !== 'lisa' && !o.mundo) this.desenhoNaPeca(geo, est, estampa, t, x * 3.7 + y * 5.3 + z * 7.1);
      geo.applyMatrix4(matriz);
      if (estampa !== 'lisa' && o.mundo) desenhoNoMundo(geo, est, estampa);
      geo.setAttribute('estampa', new T.BufferAttribute(est, 3));
    } else geo.applyMatrix4(matriz);
    geo.deleteAttribute('uv');
    if (o.luminoso) geo.deleteAttribute('normal');
    const c = new T.Color(cor);
    const cores = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(cores, i * 3);
    geo.setAttribute('color', new T.BufferAttribute(cores, 3));
    (o.luminoso ? this.luz : this.tinta).push(geo);
    return this;
  }
  /** O veio corre ao longo da peça, e cada peça começa em um ponto do desenho. */
  private desenhoNaPeca(geo: T.BufferGeometry, est: Float32Array, estampa: Estampa, t: T.Vector3, acaso: number): void {
    const pos = geo.getAttribute('position'), nor = geo.getAttribute('normal'), [ml, ma] = medidaDe(estampa), camada = camadaDe(estampa);
    const desvio = Math.abs(Math.sin(acaso) * 43.7) % 1, tam = [t.x, t.y, t.z], longo = tam.indexOf(Math.max(...tam));
    for (let i = 0; i < pos.count; i++) {
      const p = [pos.getX(i), pos.getY(i), pos.getZ(i)], m = [Math.abs(nor.getX(i)), Math.abs(nor.getY(i)), Math.abs(nor.getZ(i))];
      const face = m.indexOf(Math.max(...m)), [a, b] = [0, 1, 2].filter((k) => k !== face) as [number, number];
      const v = longo === a ? a : longo === b ? b : tam[a]! > tam[b]! ? a : b, u = v === a ? b : a;
      est[i * 3] = p[u]! / ml + desvio; est[i * 3 + 1] = p[v]! / ma + desvio * 1.7; est[i * 3 + 2] = camada;
    }
  }

  caixa(l: number, a: number, p: number, cor: number, x: number, y: number, z: number, o: Opcoes = {}): this {
    if (o.macio) return this.peca(indexada(new RoundedBoxGeometry(l, a, p, 2, Math.min(o.macio, l / 2.05, a / 2.05, p / 2.05))), cor, x, y, z, o);
    // o que não tem traço é liso, ou fino demais para a quina aparecer
    const simples = o.luminoso || o.traco === 0 || Math.min(l, a, p) < 0.02;
    return this.peca(simples ? new T.BoxGeometry(l, a, p) : chanfrada(l, a, p), cor, x, y, z, o, simples ? undefined : new T.BoxGeometry(l, a, p));
  }
  cilindro(rTopo: number, rBase: number, a: number, cor: number, x: number, y: number, z: number, o?: Opcoes): this {
    return this.peca(new T.CylinderGeometry(rTopo, rBase, a, Math.max(rTopo, rBase) > 0.12 ? 28 : 14), cor, x, y, z, o);
  }
  capsula(r: number, a: number, cor: number, x: number, y: number, z: number, o?: Opcoes): this {
    return this.peca(new T.CapsuleGeometry(r, a, 5, 16), cor, x, y, z, o);
  }
  esfera(r: number, cor: number, x: number, y: number, z: number, o?: Opcoes): this {
    return this.peca(r < 0.06 ? new T.SphereGeometry(r, 12, 8) : new T.SphereGeometry(r, 24, 16), cor, x, y, z, o);
  }
  /** Peça torneada: `perfil` são pares de raio e altura, ligados por uma curva. `quina`: em linha reta. */
  torno(perfil: readonly (readonly [number, number])[], cor: number, x: number, y: number, z: number, o?: Opcoes, quina = false): this {
    const pts = perfil.map(([r, h]) => new T.Vector2(Math.max(0.0001, r), h));
    const g = new T.LatheGeometry(quina ? pts : new T.SplineCurve(pts).getPoints(pts.length * 4), 18);
    return this.peca(g, cor, x, y, z, o, undefined, true);
  }
  tubo(pontos: readonly (readonly [number, number, number])[], r: number, cor: number, x: number, y: number, z: number, o?: Opcoes): this {
    const curva = new T.CatmullRomCurve3(pontos.map((p) => new T.Vector3(...p)));
    return this.peca(new T.TubeGeometry(curva, pontos.length * 6, r, 8), cor, x, y, z, o, undefined, true);
  }

  /** `molde`: para o que cobre a tela inteira. Desenha antes só as distâncias, e a luz, que é cara, só se calcula no que aparece. */
  montar(pai: T.Object3D, projetaSombra = true, molde = false): void {
    for (const [pecas, material] of [[this.tinta, TINTA], [this.contorno, CONTORNO], [this.luz, LUMINOSO]] as const) {
      if (!pecas.length) continue;
      const malha = new T.Mesh(mergeGeometries(pecas), material);
      malha.castShadow = projetaSombra && material === TINTA;
      malha.receiveShadow = material === TINTA;
      pai.add(malha);
      if (molde && material === TINTA) {
        const antes = new T.Mesh(malha.geometry, MOLDE);
        antes.renderOrder = -1;
        pai.add(antes);
      }
      pecas.forEach((g) => g.dispose());
    }
  }
}
function desenhoNoMundo(geo: T.BufferGeometry, est: Float32Array, estampa: Estampa): void {
  const pos = geo.getAttribute('position'), nor = geo.getAttribute('normal'), [ml, ma] = medidaDe(estampa), camada = camadaDe(estampa);
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i)), nz = Math.abs(nor.getZ(i));
    const [u, v] = ny > nx && ny > nz ? [pos.getX(i), pos.getZ(i)] : [nx > nz ? pos.getZ(i) : pos.getX(i), -pos.getY(i)];
    est[i * 3] = u / ml; est[i * 3 + 1] = v / ma; est[i * 3 + 2] = camada;
  }
}

export function letreiro(texto: string, largura: number, altura: number, fundo = '#d8b25a', tinta = '#1a0e08'): T.Mesh {
  const tela = document.createElement('canvas');
  tela.width = 512;
  tela.height = Math.round((512 * altura) / largura);
  const g = tela.getContext('2d')!;
  g.fillStyle = fundo;
  g.fillRect(0, 0, tela.width, tela.height);
  g.strokeStyle = tinta;
  g.lineWidth = 14;
  g.strokeRect(7, 7, tela.width - 14, tela.height - 14);
  const linhas = t(texto).split('\n');
  let corpo = (tela.height / linhas.length) * 0.72;
  g.font = `bold ${corpo}px Georgia`;
  const maior = Math.max(...linhas.map((l) => g.measureText(l).width));
  corpo *= Math.min(1, (tela.width * 0.86) / maior);
  g.font = `bold ${corpo}px Georgia`;
  g.fillStyle = tinta;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  linhas.forEach((l, i) => g.fillText(l, tela.width / 2, (tela.height * (i + 0.53)) / linhas.length));
  const textura = new T.CanvasTexture(tela);
  textura.colorSpace = T.SRGBColorSpace;
  textura.anisotropy = 8;
  return new T.Mesh(new T.PlaneGeometry(largura, altura), new T.MeshBasicMaterial({ map: textura }));
}

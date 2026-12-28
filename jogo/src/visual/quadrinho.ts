import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Estilo de quadrinho (D-163): três faixas de sombra e um casco preto um pouco maior como contorno. */
const faixas = new T.DataTexture(new Uint8Array([85, 165, 255]), 3, 1, T.RedFormat);
faixas.minFilter = faixas.magFilter = T.NearestFilter;
faixas.needsUpdate = true;

const TINTA = new T.MeshToonMaterial({ vertexColors: true, gradientMap: faixas });
const CONTORNO = new T.MeshBasicMaterial({ color: 0x050403, side: T.BackSide });
/** Só marca o que está na frente. */
const MOLDE = new T.MeshBasicMaterial({ colorWrite: false, fog: false });
/** Um só material para tudo o que brilha: escurecê-lo apaga todas as cúpulas de uma vez. */
export const LUMINOSO = new T.MeshBasicMaterial({ vertexColors: true });

export interface Opcoes { giro?: [number, number, number]; escala?: [number, number, number]; traco?: number; luminoso?: boolean }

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

  peca(geo: T.BufferGeometry, cor: number, x: number, y: number, z: number, o: Opcoes = {}): this {
    const traco = o.traco ?? 0.012;
    const matriz = new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(...(o.giro ?? [0, 0, 0]))),
      new T.Vector3(...(o.escala ?? [1, 1, 1])),
    );
    if (this.base) matriz.premultiply(this.base);
    geo.deleteAttribute('uv');
    if (traco > 0) {
      geo.computeBoundingBox();
      const t = geo.boundingBox!.getSize(new T.Vector3());
      const casco = geo.clone();
      casco.scale(1 + (2 * traco) / t.x, 1 + (2 * traco) / t.y, 1 + (2 * traco) / t.z);
      this.contorno.push(casco.applyMatrix4(matriz));
    }
    const c = new T.Color(cor);
    const n = geo.getAttribute('position').count;
    const cores = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(cores, i * 3);
    geo.setAttribute('color', new T.BufferAttribute(cores, 3));
    (o.luminoso ? this.luz : this.tinta).push(geo.applyMatrix4(matriz));
    return this;
  }

  caixa(l: number, a: number, p: number, cor: number, x: number, y: number, z: number, o?: Opcoes): this {
    return this.peca(new T.BoxGeometry(l, a, p), cor, x, y, z, o);
  }
  cilindro(rTopo: number, rBase: number, a: number, cor: number, x: number, y: number, z: number, o?: Opcoes): this {
    return this.peca(new T.CylinderGeometry(rTopo, rBase, a, 16), cor, x, y, z, o);
  }
  capsula(r: number, a: number, cor: number, x: number, y: number, z: number, o?: Opcoes): this {
    return this.peca(new T.CapsuleGeometry(r, a, 5, 14), cor, x, y, z, o);
  }
  esfera(r: number, cor: number, x: number, y: number, z: number, o?: Opcoes): this {
    return this.peca(new T.SphereGeometry(r, 18, 12), cor, x, y, z, o);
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
  const linhas = texto.split('\n');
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

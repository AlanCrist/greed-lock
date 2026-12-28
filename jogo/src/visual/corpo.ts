import * as T from 'three';
import arquivo from '../dados/figuras.bin?url';
import { CONTORNO_DE_FIGURA, tintaDeFigura } from './quadrinho';

/** Corpos esculpidos por `npm run figuras`, com esqueleto. A frente é -z, e a esquerda, -x. */
/** O catador se monta de três: rosto, roupa e mochila (D-211). Quem compra, de duas: o casaco e a cabeça. */
type Rosto = 1 | 2 | 3 | 4;
export type NomeDaFigura = `rosto${Rosto}` | `velho${Rosto}` | `roupa${string}` | `mochila${string}` | 'mensageiro' | 'camareira' | 'hospede' | 'casaco' | 'sombra' | 'maqueiro' | 'cirurgiao' | 'interno' | 'mala' | 'maca';
interface Osso { nome: string; pai: number; em: [number, number, number]; ate: [number, number, number] }
interface Molde { ossos: Osso[]; geometria: T.BufferGeometry }
const linear = (v: number): number => (v < 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const MOLDES = new Map<string, Molde>();
/** Antes disto, nenhum corpo pode ser montado. */
export async function carregarFiguras(): Promise<void> {
  const b = await (await fetch(arquivo)).arrayBuffer();
  const n = new DataView(b).getUint32(0, true);
  let p = 4 + n;
  for (const c of JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as { nome: string; vertices: number; indices: number; ossos: Osso[] }[]) {
    const v = c.vertices, le = <A extends Int16Array | Int8Array | Uint8Array | Uint16Array>(Tipo: new (b: ArrayBuffer, o: number, n: number) => A, quantos: number): A => { const a = new Tipo(b, p, quantos); p += Math.ceil(a.byteLength / 4) * 4; return a; };
    const pos = Float32Array.from(le(Int16Array, v * 3), (x) => x / 12000);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.BufferAttribute(Float32Array.from(le(Int8Array, v * 3), (x) => x / 127), 3));
    // guardadas como se veem; a luz se calcula na escala linear
    const cores = Uint16Array.from(le(Uint8Array, v * 4), (x, i) => Math.round((i % 4 === 3 ? x / 255 : linear(x / 255)) * 65535));
    g.setAttribute('color', new T.BufferAttribute(cores, 4, true));
    g.setAttribute('linha', new T.BufferAttribute(le(Uint8Array, v), 1, true));
    g.setAttribute('skinIndex', new T.BufferAttribute(le(Uint8Array, v * 4), 4));
    g.setAttribute('skinWeight', new T.BufferAttribute(le(Uint8Array, v * 4), 4, true));
    g.setIndex(new T.BufferAttribute(le(Uint16Array, c.indices), 1));
    MOLDES.set(c.nome, { ossos: c.ossos, geometria: g });
  }
}

const EM_VOLTA = new T.Sphere(new T.Vector3(0, 1, 0), 2.4);
export class Corpo3D {
  readonly grupo = new T.Group();
  readonly tinta = tintaDeFigura();
  private ossos = new Map<string, T.Bone>();
  private molde: Molde;
  private esqueleto: T.Skeleton;
  private vestido = '';
  private malhas: T.SkinnedMesh[] = [];

  /** Peças de um mesmo corpo têm todas o mesmo esqueleto. */
  constructor(...nomes: NomeDaFigura[]) {
    this.molde = MOLDES.get(nomes[0]!)!;
    const bones = this.molde.ossos.map((o) => {
      const b = new T.Bone(), pai = this.molde.ossos[o.pai];
      b.position.set(...o.em);
      if (pai) b.position.sub(new T.Vector3(...pai.em));
      this.ossos.set(o.nome, b);
      return b;
    });
    this.molde.ossos.forEach((o, i) => (bones[o.pai] ?? this.grupo).add(bones[i]!));
    this.grupo.updateMatrixWorld(true);
    this.esqueleto = new T.Skeleton(bones);
    this.vestir(...nomes);
  }
  /** Troca as peças. As mesmas de antes não custam nada. */
  vestir(...nomes: NomeDaFigura[]): void {
    if (this.vestido === nomes.join()) return;
    this.vestido = nomes.join();
    this.grupo.remove(...this.malhas);
    this.malhas = nomes.flatMap((n) => [this.tinta, CONTORNO_DE_FIGURA].map((material) => {
      const m = new T.SkinnedMesh(MOLDES.get(n)!.geometria, material);
      m.castShadow = m.receiveShadow = material === this.tinta;
      m.boundingSphere = EM_VOLTA;
      m.bind(this.esqueleto, new T.Matrix4());
      return m;
    }));
    this.grupo.add(...this.malhas);
  }
  osso(nome: string): T.Bone { return this.ossos.get(nome)!; }
  /** Onde fica a palma, a partir do osso do antebraço. */
  palma(lado: 'E' | 'D'): T.Vector3 {
    const o = this.molde.ossos.find((x) => x.nome === `ante${lado}`)!;
    return new T.Vector3(...o.ate).sub(new T.Vector3(...o.em)).add(new T.Vector3(0, -0.115, -0.01));
  }
}

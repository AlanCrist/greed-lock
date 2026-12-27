import * as T from 'three';

const DURACAO = 0.18;
const VAGAS = 4;

function estrela(raio: number, dentro: number): T.BufferGeometry {
  const f = new T.Shape();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 ? dentro : raio * (i % 4 ? 0.75 : 1);
    const a = (i * Math.PI) / 8;
    if (i) f.lineTo(Math.cos(a) * r, Math.sin(a) * r); else f.moveTo(r, 0);
  }
  return new T.ShapeGeometry(f);
}

/** O estouro de quadrinho onde um golpe pega. Poucas malhas, sempre as mesmas. */
export class Impactos {
  readonly grupo = new T.Group();
  private vagas: { g: T.Group; cor: T.MeshBasicMaterial; falta: number }[] = [];
  private proxima = 0;

  constructor() {
    const partes: [T.BufferGeometry, number][] = [[estrela(0.5, 0.25), 0x050403], [estrela(0.43, 0.2), 0xffffff], [estrela(0.24, 0.12), 0xffffff]];
    for (let i = 0; i < VAGAS; i++) {
      const g = new T.Group();
      const cor = new T.MeshBasicMaterial({ depthTest: false, transparent: true });
      partes.forEach(([geo, c], k) => {
        const m = new T.Mesh(geo, k === 1 ? cor : new T.MeshBasicMaterial({ color: c, depthTest: false, transparent: true }));
        m.renderOrder = 10 + k;
        g.add(m);
      });
      g.visible = false;
      this.grupo.add(g);
      this.vagas.push({ g, cor, falta: 0 });
    }
  }
  novo(x: number, y: number, z: number, cor: number): void {
    const v = this.vagas[this.proxima++ % VAGAS]!;
    v.g.position.set(x, y, z);
    v.g.userData.giro = Math.random() * 6;
    v.cor.color.setHex(cor);
    v.falta = DURACAO;
  }
  atualizar(camera: T.Camera, dt: number): void {
    for (const v of this.vagas) {
      v.g.visible = v.falta > 0;
      if (v.falta <= 0) continue;
      const t = 1 - v.falta / DURACAO;
      v.falta -= dt;
      v.g.quaternion.copy(camera.quaternion);
      v.g.rotateZ(v.g.userData.giro as number);
      v.g.scale.setScalar(0.55 + 0.6 * Math.sqrt(t) - (t > 0.75 ? (t - 0.75) * 3 : 0));
    }
  }
}

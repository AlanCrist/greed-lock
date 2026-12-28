import * as T from 'three';
import { TELEFONES } from '../regras/telefone';
import { Construtor } from './quadrinho';

/** Um telefone de parede antigo, de madeira, com o bocal na frente e o fone no gancho. A parede fica atrás, em +z. */
function aparelho(): { grupo: T.Group; fone: T.Group } {
  const MAD = 0x5a3220, OURO = 0xd0a040, PRETO = 0x1c1a1c;
  const grupo = new T.Group(), fone = new T.Group();
  const c = new Construtor().caixa(0.34, 0.56, 0.14, MAD, 0, 0, 0, { macio: 0.02 }).caixa(0.4, 0.05, 0.18, MAD, 0, 0.29, 0).caixa(0.4, 0.05, 0.18, MAD, 0, -0.29, 0);
  // as duas campainhas, o disco e o bocal
  for (const d of [-1, 1]) c.esfera(0.062, OURO, d * 0.085, 0.17, -0.085).esfera(0.014, PRETO, d * 0.085, 0.17, -0.147, { traco: 0 });
  c.cilindro(0.085, 0.085, 0.02, 0xe8e2d4, 0, -0.01, -0.075, { giro: [Math.PI / 2, 0, 0] }).cilindro(0.03, 0.03, 0.03, OURO, 0, -0.01, -0.085, { giro: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 8; i++) { const a = i * 0.7 - 0.6; c.esfera(0.012, PRETO, Math.cos(a) * 0.058, -0.01 + Math.sin(a) * 0.058, -0.086, { traco: 0 }); }
  c.cilindro(0.055, 0.025, 0.1, PRETO, 0, -0.19, -0.11, { giro: [-Math.PI / 2, 0, 0] }).caixa(0.05, 0.03, 0.06, OURO, -0.2, 0.12, 0);
  c.montar(grupo, false);
  new Construtor().capsula(0.026, 0.2, PRETO, 0, 0, 0).cilindro(0.052, 0.035, 0.05, PRETO, 0, 0.14, -0.012).cilindro(0.045, 0.03, 0.045, PRETO, 0, -0.14, -0.012).montar(fone, false);
  fone.position.set(-0.225, 0.02, -0.02);
  grupo.add(fone);
  return { grupo, fone };
}
/** Os telefones do hotel. O que toca treme na parede. */
export class Telefones {
  private todos = TELEFONES.map((t) => {
    const a = aparelho();
    a.grupo.position.set(t.x + Math.sin(t.giro) * 0.01, 1.42, t.z + Math.cos(t.giro) * 0.01);
    a.grupo.rotation.y = t.giro + Math.PI;
    return a;
  });
  constructor(por: (i: number, g: T.Group) => void) { this.todos.forEach((t, i) => por(i, t.grupo)); }
  atualizar(toca: number | undefined, tempo: number, quieto: boolean): void {
    this.todos.forEach(({ fone }, i) => {
      const bate = i === toca && tempo % 3.4 < 1.9 && !quieto;
      fone.rotation.z = bate ? Math.sin(tempo * 55) * 0.09 : 0;
      fone.position.x = -0.225 + (bate ? Math.sin(tempo * 47) * 0.012 : 0);
    });
  }
}

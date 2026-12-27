import { encosta, type Caixa, type Ponto } from './geometria';

export const RAIO = 0.28;
export const VELOCIDADE = { agachado: 1.2, andando: 2.3, correndo: 4.3 };
export const FOLEGO = { gastoCorrendo: 0.2, recupera: 0.16, espera: 0.6, minimoParaVoltar: 0.25 };
const ACELERACAO = 14;
/** Passo máximo por conta de colisão: menor que a parede, para nunca atravessá-la. */
const PASSO = 0.08;

export interface Comando { frente: number; lado: number; correr: boolean; agachar: boolean }
export interface Corpo {
  x: number; z: number; vx: number; vz: number;
  folego: number; exausto: boolean; descanso: number;
  correndo: boolean; agachado: boolean;
}

export const novoCorpo = (p: Ponto): Corpo => ({
  x: p.x, z: p.z, vx: 0, vz: 0, folego: 1, exausto: false, descanso: 0, correndo: false, agachado: false,
});

export const rapidez = (c: Corpo): number => Math.hypot(c.vx, c.vz);

/** Quanto barulho o movimento faz, de 0 a 1. A etapa 3 o usa na atenção do lugar (D-18). */
export function barulho(c: Corpo): number {
  if (rapidez(c) < 0.3) return 0;
  return c.agachado ? 0.05 : c.correndo ? 1 : 0.35;
}

const livre = (p: Ponto, solidos: readonly Caixa[]) => !solidos.some((s) => encosta(p, RAIO, s));

export function mover(c: Corpo, cmd: Comando, giro: number, dt: number, solidos: readonly Caixa[]): void {
  const tamanho = Math.hypot(cmd.frente, cmd.lado);
  const andando = tamanho > 0;
  c.agachado = cmd.agachar;
  c.correndo = andando && cmd.correr && !cmd.agachar && !c.exausto && c.folego > 0;

  if (c.correndo) {
    c.folego = Math.max(0, c.folego - FOLEGO.gastoCorrendo * dt);
    c.descanso = 0;
    if (c.folego === 0) c.exausto = true;
  } else {
    c.descanso += dt;
    if (c.descanso >= FOLEGO.espera) c.folego = Math.min(1, c.folego + FOLEGO.recupera * dt);
    if (c.exausto && c.folego >= FOLEGO.minimoParaVoltar) c.exausto = false;
  }

  const alvo = !andando ? 0 : c.agachado ? VELOCIDADE.agachado : c.correndo ? VELOCIDADE.correndo : VELOCIDADE.andando;
  const f = andando ? cmd.frente / tamanho : 0;
  const l = andando ? cmd.lado / tamanho : 0;
  const cos = Math.cos(giro);
  const sen = Math.sin(giro);
  const mistura = 1 - Math.exp(-ACELERACAO * dt);
  c.vx += ((l * cos - f * sen) * alvo - c.vx) * mistura;
  c.vz += ((-l * sen - f * cos) * alvo - c.vz) * mistura;

  // cada eixo se resolve sozinho: encostar em uma parede faz deslizar, e não travar
  const partes = Math.max(1, Math.ceil((rapidez(c) * dt) / PASSO));
  for (let i = 0; i < partes; i++) {
    const nx = c.x + (c.vx * dt) / partes;
    if (livre({ x: nx, z: c.z }, solidos)) c.x = nx; else c.vx = 0;
    const nz = c.z + (c.vz * dt) / partes;
    if (livre({ x: c.x, z: nz }, solidos)) c.z = nz; else c.vz = 0;
  }
}

import type { Ponto } from '../regras/geometria';
import { SAIDAS } from '../regras/saidas';
import { CORREDOR, PORTA, QUARTOS, SAGUAO, type Area } from '../regras/mapa';

/** Para cima no mapa é sempre o fundo do corredor. */
export class Minimapa {
  private g: CanvasRenderingContext2D;
  private antes = '';
  constructor(private tela: HTMLCanvasElement) { this.g = tela.getContext('2d')!; }

  atualizar(p: Ponto, giro: number, vistas: ReadonlySet<string>, grande: boolean, saida: number, venda: Ponto & { area: string }): void {
    const chave = `${p.x.toFixed(2)} ${p.z.toFixed(2)} ${giro.toFixed(2)} ${vistas.size} ${grande} ${innerHeight} ${saida} ${venda.x}`;
    if (chave === this.antes) return;
    this.antes = chave;
    const { g, tela } = this;
    const [l, a] = grande ? [Math.min(innerHeight * 0.62, 620), Math.min(innerHeight * 0.86, 860)] : [230, 180];
    if (tela.width !== Math.round(l) || tela.height !== Math.round(a)) { tela.width = l; tela.height = a; }
    tela.classList.toggle('grande', grande);
    const e = grande ? Math.min(l / 16, a / 27) : 15;
    const centro = grande ? { x: 0, z: -2 } : p;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#efe4c6';
    g.fillRect(0, 0, l, a);
    g.setTransform(e, 0, 0, e, l / 2 - centro.x * e, a / 2 - centro.z * e);

    const sala = (s: Area, cor: string) => {
      g.fillStyle = cor;
      g.fillRect(s.x0, s.z0, s.x1 - s.x0, s.z1 - s.z0);
      g.strokeStyle = '#1a120b';
      g.lineWidth = 0.18;
      g.strokeRect(s.x0, s.z0, s.x1 - s.x0, s.z1 - s.z0);
    };
    const texto = (t: string, x: number, z: number, corpo: number, cor = '#1a120b') => {
      g.fillStyle = cor;
      g.font = `bold ${corpo}px Arial`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(t, x, z);
    };
    if (vistas.has(SAGUAO.id)) sala(SAGUAO, '#d8c8a0');
    if (vistas.has(CORREDOR.id)) sala(CORREDOR, '#c2ad84');
    for (const q of QUARTOS) {
      if (!vistas.has(q.id)) continue;
      sala(q, '#e6d9b8');
      g.fillStyle = '#8a4a20';
      g.fillRect(q.porta.x - 0.2, q.porta.z - PORTA.largura / 2, 0.4, PORTA.largura);
      texto(String(q.numero), (q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2, 1.1);
    }
    if (vistas.has(SAGUAO.id)) {
      g.fillStyle = '#d8c8a0'; // passagem aberta para o corredor
      g.fillRect(-1.4, -0.15, 2.8, 0.3);
    }
    // saídas e ponto de venda já vistos (D-168)
    const etiqueta = (t: string, x: number, z: number, l: number, cor: string) => {
      g.fillStyle = cor;
      g.fillRect(x - l / 2, z - 0.6, l, 1.2);
      texto(t, x, z + 0.04, 0.85, '#fff');
    };
    SAIDAS.forEach((s, i) => { if (vistas.has(s.area)) etiqueta(i === saida ? 'SAÍDA' : 'FECHADA', s.ponto.x, s.ponto.z + (i ? -0.3 : 1.1), i === saida ? 3.2 : 4, i === saida ? '#2f7d46' : '#6b5f55'); });
    if (vistas.has(venda.area)) etiqueta('$', venda.x, venda.z, 1.2, '#b9860f');
    g.translate(p.x, p.z);
    g.rotate(-giro);
    const t = grande ? 0.8 : 1;
    g.beginPath();
    g.moveTo(0, -0.75 * t); g.lineTo(0.5 * t, 0.55 * t); g.lineTo(0, 0.25 * t); g.lineTo(-0.5 * t, 0.55 * t);
    g.closePath();
    g.fillStyle = '#d8343a';
    g.fill();
    g.strokeStyle = '#000';
    g.lineWidth = 0.14;
    g.stroke();
  }
}

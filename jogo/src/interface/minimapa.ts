import type { Ponto } from '../regras/geometria';
import { SAIDAS, funciona, type Saidas } from '../regras/saidas';
import type { EstadoDoQuarto } from '../regras/quartos';
import { t as traduz } from '../idioma';
import { CORES } from './icones';
import { alaFechada, type Alas } from '../regras/alas';
import { AREAS_DO_HOSPITAL, PORTAS_DAS_ALAS } from '../regras/hospital';
import { ALTURA, AREAS, CAIXAS_DAS_PAREDES, GERENCIA, COZINHA, LAVANDERIA, RESTAURANTE, SALAO, ESCADAS, PORTA, QUARTOS, andarEm, areaEm, placaDe, type Andar } from '../regras/mapa';

/** Tamanho e centro de cada andar no mapa ampliado. */
const INTEIRO: Record<Andar, { l: number; a: number; centro: Ponto }> = { 1: { l: 27, a: 40, centro: { x: -5.5, z: -8.6 } }, 2: { l: 36, a: 36, centro: { x: -4, z: -73 } }, 3: { l: 28, a: 44, centro: { x: 5, z: -132 } },
  4: { l: 38, a: 38, centro: { x: 0, z: -207 } }, 5: { l: 40, a: 36, centro: { x: 0, z: -311 } }, 6: { l: 36, a: 34, centro: { x: 0, z: -410.5 } } };
/** Áreas que o mapa escreve pelo nome. */
const COM_NOME = new Set([RESTAURANTE, COZINHA, SALAO, LAVANDERIA, GERENCIA, ...AREAS_DO_HOSPITAL.filter((a) => a.tipo === 'comum' && !a.id.startsWith('patamar') && a.id !== 'elevadores')]);
const CURTO: Record<string, string> = { 'Posto de enfermagem': 'Posto', 'Sala de recreação': 'Recreação', 'Centro cirúrgico': 'Cirurgia' };

/** Para cima no mapa é sempre o fundo do corredor. */
export class Minimapa {
  private g: CanvasRenderingContext2D;
  private antes = '';
  constructor(private tela: HTMLCanvasElement) { this.g = tela.getContext('2d')!; }

  atualizar(p: Ponto, giro: number, vistas: ReadonlySet<string>, grande: boolean, saidas: Saidas, venda: Ponto & { area: string }, escadas: boolean, quartos: readonly EstadoDoQuarto[], alas?: Alas, marcas: readonly { texto: string; x: number; z: number }[] = []): void {
    const andar = andarEm(p);
    const inteiro = INTEIRO[andar];
    const chave = `${marcas.map((m) => m.texto + m.x + m.z).join()} ${p.x.toFixed(2)} ${p.z.toFixed(2)} ${giro.toFixed(2)} ${vistas.size} ${grande} ${innerHeight} ${saidas[andar].ativa} ${venda.x} ${quartos.filter((q) => q.tranca).length} ${alas && PORTAS_DAS_ALAS.map((_, i) => alaFechada(alas, i)).join()}`;
    if (chave === this.antes) return;
    this.antes = chave;
    const { g, tela } = this;
    const [l, a] = grande ? (andar === 1 || andar === 3 ? [Math.min(innerHeight * 0.6, 600), Math.min(innerHeight * 0.88, 880)] : [Math.min(innerHeight * 0.88, 880), Math.min(innerHeight * 0.88, 880)]) : [230, 180];
    if (tela.width !== Math.round(l) || tela.height !== Math.round(a)) { tela.width = l; tela.height = a; }
    tela.classList.toggle('grande', grande);
    const e = grande ? Math.min(l / inteiro.l, a / inteiro.a) : 15;
    const centro = grande ? inteiro.centro : p;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#efe4c6';
    g.fillRect(0, 0, l, a);
    g.setTransform(e, 0, 0, e, l / 2 - centro.x * e, a / 2 - centro.z * e);

    const texto = (t: string, x: number, z: number, corpo: number, cor = '#1a120b') => {
      g.fillStyle = cor;
      g.font = `bold ${corpo}px Arial`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(traduz(t), x, z);
    };
    const daqui = AREAS.filter((s) => vistas.has(s.id) && andarEm({ z: s.z0 }) === andar);
    for (const s of daqui) {
      g.fillStyle = { comum: '#d8c8a0', corredor: '#c2ad84', quarto: '#e6d9b8' }[s.tipo];
      g.fillRect(s.x0, s.z0, s.x1 - s.x0, s.z1 - s.z0);
    }
    // só as paredes encostadas no que já foi visto
    g.fillStyle = '#1a120b';
    for (const c of CAIXAS_DAS_PAREDES) {
      if (c.y0 > 0 || c.y1 < ALTURA) continue;
      for (const s of daqui) {
        const x0 = Math.max(c.x0, s.x0 - 0.1), x1 = Math.min(c.x1, s.x1 + 0.1), z0 = Math.max(c.z0, s.z0 - 0.1), z1 = Math.min(c.z1, s.z1 + 0.1);
        if (x1 > x0 && z1 > z0) g.fillRect(x0, z0, x1 - x0, z1 - z0);
      }
    }
    for (const a of daqui)
      if (COM_NOME.has(a)) texto(a === SALAO ? 'Salão' : CURTO[a.nome] ?? a.nome, (a.x0 + a.x1) / 2, (a.z0 + a.z1) / 2, 1.1, '#5a4630');
    for (const q of QUARTOS) {
      if (!daqui.includes(q)) continue;
      g.fillStyle = '#8a4a20';
      g.fillRect(q.porta.x - 0.2, q.porta.z - PORTA.largura / 2, 0.4, PORTA.largura);
      texto(placaDe(q.numero), (q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2, 1.1);
    }
    if (alas && andar === 5) PORTAS_DAS_ALAS.forEach((p, i) => {
      if (!vistas.has('posto')) return;
      g.fillStyle = alaFechada(alas, i) ? '#c23a34' : '#2f7d46';
      g.fillRect(p.x - (p.giro ? 0.25 : 1.1), p.z - (p.giro ? 1 : 0.25), p.giro ? 0.5 : 2.2, p.giro ? 2 : 0.5);
    });
    // saídas e ponto de venda já vistos (D-168)
    const etiqueta = (t: string, x: number, z: number, l: number, cor: string) => {
      g.fillStyle = cor;
      g.fillRect(x - l / 2, z - 0.6, l, 1.2);
      texto(t, x, z + 0.04, 0.85, '#fff');
    };
    // porta trancada já vista: a cor e a letra da chave
    for (const { tranca, quarto: { porta: p, lado } } of quartos) {
      if (tranca && andarEm(p) === andar && vistas.has(areaEm({ x: p.x - lado * 0.6, z: p.z })?.id ?? '')) etiqueta(tranca, p.x, p.z, 1.2, CORES[tranca]);
    }
    SAIDAS.forEach((s, i) => {
      if (!vistas.has(s.area) || andarEm(s.ponto) !== andar) return;
      const abre = funciona(saidas, i);
      etiqueta(abre ? 'SAÍDA' : 'FECHADA', s.ponto.x, s.ponto.z + (i ? 0 : 1.1), abre ? 3.2 : 4, abre ? '#2f7d46' : '#6b5f55');
    });
    if (escadas) for (const e of ESCADAS) if (andarEm(e.ponto) === andar && vistas.has(areaEm(e.ponto)!.id)) etiqueta((andarEm(e.chega) > andar) === (andar < 4) ? '▼' : '▲', e.ponto.x, e.ponto.z, 1.2, '#3d5480');
    for (const m of marcas) if (andarEm(m) === andar && vistas.has(areaEm(m)?.id ?? '')) etiqueta(m.texto, m.x, m.z, 1.2, '#c23038');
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

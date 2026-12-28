import { t } from './idioma';

/** O que o jogador ajusta na tela de opções (D-172, D-209, D-214). Fica no navegador, fora do progresso: vale para qualquer partida. */
export const TECLAS_PADRAO = {
  frente: 'KeyW', tras: 'KeyS', esquerda: 'KeyA', direita: 'KeyD',
  correr: 'ShiftLeft', agachar: 'KeyC', usar: 'KeyE', ombro: 'KeyQ', medidor: 'F3',
  mochila: 'Tab', mapa: 'KeyM', arma1: 'Digit1', arma2: 'Digit2', curativo: 'Digit3', calmante: 'Digit4',
  esquiva: 'Space', recarregar: 'KeyR',
};
export type Acao = keyof typeof TECLAS_PADRAO;
export const ACOES = Object.keys(TECLAS_PADRAO) as Acao[];

const PADRAO = {
  geral: 100, musica: 100, efeitos: 100,
  idioma: undefined as 'pt' | 'en' | undefined, resolucao: 0, brilho: 100,
  sensibilidade: 100, teclas: { ...TECLAS_PADRAO } as Record<Acao, string>,
  textos: 1, legendas: false, menosLuzes: false, menosTremor: false, padroes: false, alternar: false,
};
export type Opcoes = typeof PADRAO;
/** Os valores possíveis de cada número. `resolucao`: 0 é a automática; as outras, em porcentagem. */
export const VALORES = {
  geral: [0, 100, 10], musica: [0, 100, 10], efeitos: [0, 100, 10], brilho: [70, 160, 10], sensibilidade: [20, 300, 10],
} as const satisfies Partial<Record<keyof Opcoes, readonly [number, number, number]>>;
export const RESOLUCOES = [0, 100, 85, 70];
/** Quanto o texto cresce em cada tamanho. */
export const TAMANHOS = [1, 1.2, 1.4];

/** O navegador usa estas: Ctrl + W fecha a aba, e Esc solta o mouse. */
export const teclaServe = (codigo: string): boolean => !!codigo && !/^(?:Escape|Control|Meta|Alt|ContextMenu|OS)/.test(codigo);

/** O que veio do navegador pode ser antigo ou estar estragado: o que não serve fica no padrão. */
export function lerOpcoes(texto: string | null): Opcoes {
  const o: Opcoes = { ...PADRAO, teclas: { ...TECLAS_PADRAO } };
  let lido: Partial<Record<keyof Opcoes, unknown>> = {};
  try { lido = (JSON.parse(texto ?? '{}') as typeof lido | null) ?? {}; } catch { /* fica o padrão */ }
  for (const c of Object.keys(VALORES) as (keyof typeof VALORES)[]) {
    const v = lido[c], [menor, maior] = VALORES[c];
    if (typeof v === 'number' && v >= menor && v <= maior) o[c] = v;
  }
  for (const c of ['legendas', 'menosLuzes', 'menosTremor', 'padroes', 'alternar'] as const) if (typeof lido[c] === 'boolean') o[c] = lido[c];
  if (lido.idioma === 'pt' || lido.idioma === 'en') o.idioma = lido.idioma;
  if (RESOLUCOES.includes(lido.resolucao as number)) o.resolucao = lido.resolucao as number;
  if (TAMANHOS[lido.textos as number]) o.textos = lido.textos as number;
  const teclas = (lido.teclas ?? {}) as Partial<Record<Acao, unknown>>;
  for (const a of ACOES) { const c = teclas[a]; if (typeof c === 'string' && teclaServe(c)) o.teclas[a] = c; }
  // duas ações na mesma tecla: só pode ser estrago
  if (new Set(Object.values(o.teclas)).size < ACOES.length) o.teclas = { ...TECLAS_PADRAO };
  return o;
}

const CHAVE = 'greedlock-opcoes';
const guardado = (): string | null => { try { return localStorage.getItem(CHAVE); } catch { return null; } };
export const opcoes: Opcoes = lerOpcoes(guardado());
export const gravarOpcoes = (): void => { try { localStorage.setItem(CHAVE, JSON.stringify(opcoes)); } catch { /* vale só até fechar */ } };

/** Troca a tecla de uma ação. Se ela já for de outra, as duas trocam entre si. */
export function trocarTecla(teclas: Record<Acao, string>, acao: Acao, codigo: string): boolean {
  if (!teclaServe(codigo)) return false;
  const outra = ACOES.find((a) => teclas[a] === codigo);
  if (outra) teclas[outra] = teclas[acao];
  teclas[acao] = codigo;
  return true;
}

/** Em teclados que não são QWERTY, a letra escrita na tecla é outra. */
let letras: ReadonlyMap<string, string> | undefined;
export async function lerTeclado(): Promise<void> {
  const t = (navigator as { keyboard?: { getLayoutMap?: () => Promise<ReadonlyMap<string, string>> } }).keyboard;
  try { letras = await t?.getLayoutMap?.(); } catch { /* ficam as letras padrão */ }
}
const NOMES: Record<string, string> = { Space: 'Espaço', ShiftLeft: 'Shift', ShiftRight: 'Shift →', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
/** Como a tecla se chama na tela. */
export const nomeDoCodigo = (c: string): string => (NOMES[c] && t(NOMES[c])) ?? (/^(?:Key|Digit)/.test(c) || letras?.has(c) ? (letras?.get(c)?.toUpperCase() ?? c.replace(/^(?:Key|Digit)/, '')) : c.replace(/^Numpad/, 'Num '));
export const tecla = (a: Acao): string => nomeDoCodigo(opcoes.teclas[a]);
/** O desenho da tecla, que muda sozinho quando o jogador a troca. */
export const kbd = (a: Acao): string => `<kbd data-tecla="${a}">${tecla(a)}</kbd>`;

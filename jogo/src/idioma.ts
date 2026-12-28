import { INGLES } from './dados/ingles';

/**
 * O jogo é escrito em português, e só o que aparece na tela se traduz (D-214).
 * No dicionário, `{0}` e `{1}` são os pedaços que mudam; cada um também se traduz. Partes separadas por ` · ` valem cada uma por si.
 */
export type Idioma = 'pt' | 'en';
let idioma: Idioma = 'pt';
export const idiomaAtual = (): Idioma => idioma;

const vistos = new Map<string, string>();
/** O que apareceu na tela sem tradução: os testes conferem se está vazio. */
export const faltam = new Set<string>();
export function mudarIdioma(novo: Idioma): void { idioma = novo; vistos.clear(); }

const letras = (s: string) => s.replace(/\{\d\}/g, '').length;
let modelos: { regra: RegExp; em: string }[] | undefined;
/** Do mais específico para o mais geral. */
const montar = () => Object.entries(INGLES).filter(([pt]) => pt.includes('{0}')).sort(([a], [b]) => letras(b) - letras(a))
  .map(([pt, em]) => ({ regra: new RegExp(`^${pt.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\d\}/g, '(.+?)')}$`), em }));

/** Números, níveis e placas são iguais nos dois; só o ponto dos milhares muda. */
const IGUAL = /^(?:Kit|S\+|Shift|Tab|F\d+|.|[^\p{L}]*)$/u;
const dinheiro = (s: string) => s.replace(/\$ (\d[\d.]*)/g, (_, n: string) => `$${n.replace(/\.(?=\d{3})/g, ',')}`);

function buscar(s: string): string | undefined {
  const exato = INGLES[s];
  if (exato !== undefined) return exato;
  if (s.includes(' · ')) return s.split(' · ').map(t).join(' · ');
  if (IGUAL.test(s)) return dinheiro(s);
  for (const { regra, em } of (modelos ??= montar())) {
    const m = regra.exec(s);
    if (m) return em.replace(/\{(\d)\}/g, (_, i: string) => t(m[Number(i) + 1]!));
  }
  return undefined;
}

export function t(texto: string): string {
  if (idioma === 'pt') return texto;
  const [, antes, miolo, depois] = /^(\s*)([^]*?)(\s*)$/.exec(texto)!;
  if (!miolo) return texto;
  let r = vistos.get(miolo!);
  if (r === undefined) {
    r = buscar(miolo!);
    if (r === undefined) { if (!faltam.has(miolo!) && import.meta.env.DEV) console.debug('sem tradução:', miolo); faltam.add(miolo!); r = miolo!; }
    if (vistos.size > 3000) vistos.clear();
    vistos.set(miolo!, r);
  }
  return antes + r + depois;
}

const ATRIBUTOS = ['title', 'aria-label', 'alt'];
/** Traduz a página, e tudo o que entrar nela, antes de cada quadro aparecer. */
export function traduzirPagina(raiz: HTMLElement): void {
  if (idioma === 'pt') return;
  document.documentElement.lang = 'en';
  const feitos = new WeakMap<Text, string>();
  const texto = (n: Text) => {
    if (feitos.get(n) === n.data || n.parentElement?.closest('kbd, script, style, [translate=no]')) return;
    const novo = t(n.data);
    feitos.set(n, novo);
    if (novo !== n.data) n.data = novo;
  };
  const no = (n: Node) => {
    if (n instanceof Text) { texto(n); return; }
    if (!(n instanceof Element)) return;
    for (const e of [n, ...n.querySelectorAll('*')]) for (const a of ATRIBUTOS) { const v = e.getAttribute(a); if (v) e.setAttribute(a, t(v)); }
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) texto(w.currentNode as Text);
  };
  no(raiz);
  new MutationObserver((ms) => { for (const m of ms) if (m.type === 'characterData') texto(m.target as Text); else m.addedNodes.forEach(no); }).observe(raiz, { childList: true, characterData: true, subtree: true });
}

import type { Estilo, EstiloDeFogo } from '../regras/armas';
import type { Classe, Item } from '../regras/itens';
import type { Estacao, Melhoria } from '../regras/oficio';

const svg = (corpo: string) => `<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#000" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${corpo}</g></svg>`;
/** Uma cor por nível, em toda a interface e nas placas dos quartos trancados. */
export const CORES: Record<Item['nivel'], string> = { Kit: '#3f3a37', C: '#7a5c45', B: '#378f4e', A: '#2f69cf', S: '#8446bd', 'S+': '#b9860f' };
/** Desenhos do equipamento (D-169). */
export const ICONES: Record<Classe | 'curativo' | 'municao' | 'coracao' | 'sanidade' | 'calmante' | 'dinheiro' | 'chave' | 'broca', string> = {
  corpo: svg('<path d="M12 54 44 20" stroke-width="12"/><path d="M12 54 44 20q6-8 12 0v8" fill="none" stroke-width="12"/><path d="M12 54 44 20q6-8 12 0v8" fill="none" stroke="#d8343a" stroke-width="6"/>'),
  fogo: svg('<path fill="#c9cdd2" d="M6 16h52v14H34l-4 6H26l4 18H16l-2-24H6z"/>'),
  protecao: svg('<path fill="#5f7a8c" d="M14 8h10l8 12 8-12h10l4 48H10z"/><path d="M14 38h36M13 47h38"/>'),
  ferramenta: svg('<path fill="#c9cdd2" d="M28 6h8v26h-8z"/><rect fill="#e0a52e" x="24" y="32" width="16" height="26" rx="4"/>'),
  mochila: svg('<rect fill="#a8682f" x="12" y="8" width="40" height="48" rx="10"/><rect fill="#7a4a20" x="19" y="34" width="26" height="16" rx="4"/><path d="M12 24h40"/>'),
  curativo: svg('<rect fill="#f4efe6" x="8" y="14" width="48" height="36" rx="7"/><path stroke="none" fill="#d8343a" d="M28 20h8v8h8v8h-8v8h-8v-8h-8v-8h8z"/>'),
  municao: svg('<path fill="#d0a040" d="M12 28q0-14 6-18 6 4 6 18v26H12zM27 28q0-14 6-18 6 4 6 18v26H27zM42 28q0-14 6-18 6 4 6 18v26H42z"/>'),
  dinheiro: svg('<rect fill="#4f9a5b" x="6" y="22" width="52" height="30" rx="4"/><rect fill="#79c184" x="6" y="14" width="52" height="30" rx="4"/><circle fill="#4f9a5b" cx="32" cy="29" r="9"/>'),
  chave: svg('<circle fill="#e0a52e" cx="20" cy="20" r="13"/><circle fill="#1a1714" cx="20" cy="20" r="5"/><path fill="#e0a52e" d="m27 33 6-6 25 25-6 6-5-5-5 5-5-5 5-5z"/>'),
  broca: svg('<path fill="#c23038" d="M8 12h30v18H26l-3 24H11l2-24H8z"/><path fill="#c9cdd2" d="M38 16h8v10h-8zM46 18l14 3-14 3z"/>'),
  calmante: svg('<rect fill="#e07b2a" x="15" y="18" width="34" height="40" rx="6"/><rect fill="#f4efe6" x="19" y="6" width="26" height="12" rx="3"/><rect fill="#f4efe6" x="15" y="29" width="34" height="18"/><path fill="#8d5bd0" d="M20 38q12-13 24 0-12 13-24 0z"/>'),
  sanidade: svg('<path fill="#8d5bd0" d="M4 32Q32 4 60 32 32 60 4 32z"/><circle fill="#f4efe6" cx="32" cy="32" r="12"/><circle fill="#1a1714" stroke="none" cx="32" cy="32" r="5"/>'),
  coracao: svg('<path fill="#d8343a" d="M32 56C4 36 8 10 22 10c6 0 10 6 10 10 0-4 4-10 10-10 14 0 18 26-10 46z"/>'),
};

/** O que se compra para a casa: o depósito, as mesas e as melhorias visuais. */
export const DA_CASA: Record<'deposito' | Estacao | Melhoria, string> = {
  deposito: svg('<path fill="#8a5a34" d="M6 6h52v6H6zM6 28h52v6H6zM6 50h52v6H6z"/><path d="M9 6v52M55 6v52" stroke-width="5"/><path fill="#c09258" d="M14 16h14v12H14zM34 14h16v14H34zM16 38h20v12H16zM42 40h10v10H42z"/>'),
  bancada: svg('<path fill="#8a5a34" d="M4 30h56v8H4zM10 38h7v20h-7zM47 38h7v20h-7z"/><path fill="#9aa3a8" d="M12 18h12v-6h12v6h4v8H12z"/><path stroke="#a8682f" stroke-width="5" d="m46 28 8-18"/>'),
  abertura: svg('<path fill="#7a3b3b" d="M8 36h48v20H8z"/><path fill="#c9cdd2" d="M32 6l5 6 8-2 1 8 8 3-4 7 4 7H10l4-7-4-7 8-3 1-8 8 2z"/><circle fill="#d8343a" cx="32" cy="26" r="5"/>'),
  colecao: svg('<path fill="#c09258" d="M8 24h48v32H8z"/><path fill="#d8343a" d="M27 24h10v32H27zM6 14h52v12H6z"/><path fill="#ffdb5c" d="M32 14C22 0 12 8 20 14zM32 14C42 0 52 8 44 14z"/>'),
  paredes: svg('<path fill="#5f8a6a" d="M8 8h36v14H8z"/><path d="M44 14h10v14H30v8"/><path fill="#a8682f" d="M26 36h8v22h-8z"/>'),
  piso: svg('<path fill="#a8682f" d="M4 40 20 14h24l16 26v12H4z"/><path d="M4 40h56M26 14l-8 26M38 14l8 26M12 27h40"/>'),
  luzes: svg('<path d="M32 4v10"/><path fill="#c0923f" d="M16 34 24 14h16l8 20z"/><circle fill="#ffe066" cx="32" cy="38" r="8"/><path d="M14 46l-6 6M32 52v8M50 46l6 6" stroke="#ffe066"/>'),
  valsa: svg('<rect fill="#a8682f" x="6" y="22" width="52" height="34" rx="6"/><circle fill="#d8c79a" cx="22" cy="39" r="10"/><path fill="#ffe066" d="M38 30h14v8H38z"/><path d="M44 22 54 6M40 48h10"/>'),
  plantas: svg('<path fill="#3f8a4c" d="M32 40C10 38 10 18 14 10c12 4 18 14 18 30zM32 40c22-2 22-18 20-26-12 2-20 12-20 26z"/><path fill="#c0603a" d="M18 40h28l-5 18H23z"/>'),
  vitrine: svg('<rect fill="#a9d4dc" x="8" y="8" width="48" height="48" rx="3"/><path d="M8 32h48M32 8v48"/><circle fill="#ffdb5c" cx="20" cy="22" r="5"/><path fill="#d8343a" d="M40 16h8v10h-8zM16 42h10v8H16z"/>'),
  sala: svg('<path fill="#8f2f3a" d="M14 10h36v26H14z"/><path fill="#b8434f" d="M6 24h10v14h32V24h10v26H6z"/><path d="M12 50v8M52 50v8" stroke-width="5"/>'),
  neon: svg('<rect fill="#1a1428" x="4" y="14" width="56" height="36" rx="6"/><path d="M42 24q-20-6-22 8t20 8v-8h-8" fill="none" stroke="#ff4fa0" stroke-width="5"/>'),
};
const CORPO_A_CORPO: Record<string, string> = {
  Kit: svg('<path d="M10 56 52 10" stroke-width="10"/><path d="M10 56 52 10" stroke="#b98a55" stroke-width="5"/>'),
  C: svg('<path fill="#b98a55" d="m10 52 24-26L46 8q6-4 10 0t0 10L38 32 14 56z"/>'),
  A: svg('<path d="M20 58 40 12" stroke-width="10"/><path d="M20 58 40 12" stroke="#a8682f" stroke-width="5"/><path fill="#d8343a" d="m30 8 14 6-6 16-14-6z"/><path fill="#c9cdd2" d="m30 8-6 16q-8-1-14-8 8-9 20-8z"/>'),
};
/** Um desenho por tipo de arma. O equilibrado muda com o nível. */
const POR_ESTILO: Partial<Record<Estilo, string>> = {
  rapida: svg('<path fill="#c9cdd2" d="M54 6 30 40l-8-6L44 8z"/><path fill="#7a3b3b" d="m30 40-14 18-8-6 14-18z"/>'),
  pesada: svg('<path d="M12 58 38 26" stroke-width="10"/><path d="M12 58 38 26" stroke="#a8682f" stroke-width="5"/><path fill="#9aa3a8" d="m26 8 32 26-12 14-32-26z"/>'),
  longa: svg('<path d="M8 58 46 18" stroke-width="8"/><path d="M8 58 46 18" stroke="#a8682f" stroke-width="3"/><path fill="#c9cdd2" d="M60 4 54 26 38 12z"/>'),
  espingarda: svg('<path fill="#8b949a" d="M4 18h36v10H4z"/><path d="M4 23h36"/><path fill="#a8682f" d="M38 16h10l12 14v14l-14-14H26v-4h12z"/>'),
  pregos: svg('<path fill="#d0a040" d="M10 12h44v18H10z"/><path fill="#24262b" stroke="#6b6f76" d="M4 14h8v22H4zM36 30h12l4 26H40z"/><path fill="#9aa3a8" d="m12 40 24-6v8l-22 6z"/>'),
  besta: svg('<path d="M14 6q18 26 0 52" fill="none" stroke-width="9"/><path d="M14 6q18 26 0 52" fill="none" stroke="#9aa3a8" stroke-width="4"/><path d="M14 6 40 32 14 58" fill="none"/><path fill="#a8682f" d="M16 28h32l12 6v8l-14-6H16z"/><path fill="#e8e2d4" d="M2 26h34v4H2z"/>'),
};
const POR_MUNICAO: Partial<Record<EstiloDeFogo, string>> = {
  espingarda: svg('<path fill="#d8343a" d="M10 8h18v36H10zM36 8h18v36H36z"/><path fill="#d0a040" d="M8 44h22v12H8zM34 44h22v12H34z"/>'),
  pregos: svg('<path fill="#c9cdd2" d="M8 8h12v6h-4v34l-2 8-2-8V14H8zM26 8h12v6h-4v34l-2 8-2-8V14h-4zM44 8h12v6h-4v34l-2 8-2-8V14h-4z"/>'),
  besta: svg('<path d="M10 54 48 16" stroke-width="8"/><path d="M10 54 48 16" stroke="#e8e2d4" stroke-width="3"/><path fill="#9aa3a8" d="M60 4 54 24 40 10z"/><path fill="#d8343a" d="m6 46 12-2 2 2-2 12-6 0-6-6z"/>'),
};
/** Mais claras que o fundo do nível, para a chave se destacar dele. */
const COR_DA_CHAVE: Partial<Record<Item['nivel'], string>> = { A: '#86b6ff', S: '#cfa2ff', 'S+': '#ffdb5c' };
/** As peças da bancada têm o desenho das outras, em prata e roxo (S) ou em ouro e preto (S+). */
const DA_BANCADA: Partial<Record<Item['nivel'], Record<string, string>>> = {
  S: { '#c9cdd2': '#f1ecff', '#9aa3a8': '#ded2f5', '#8b949a': '#ded2f5', '#d8343a': '#5b2b8c', '#a8682f': '#3a2350', '#7a3b3b': '#3a2350', '#5f7a8c': '#b79be0', '#7a4a20': '#2a1838', '#d0a040': '#d9cdf2', '#e0a52e': '#d9cdf2' },
  'S+': { '#c9cdd2': '#ffe58a', '#9aa3a8': '#ffdb5c', '#8b949a': '#ffdb5c', '#d8343a': '#201a24', '#a8682f': '#201a24', '#7a3b3b': '#201a24', '#5f7a8c': '#201a24', '#7a4a20': '#7e1f2e', '#d0a040': '#fff0b8', '#e0a52e': '#7e1f2e' },
};
/** Desenho de uma peça: as armas de perto mudam com o nível. */
export function icone(i: Item): string {
  if (i.uso === 'chave') return ICONES.chave.replaceAll('#e0a52e', COR_DA_CHAVE[i.nivel] ?? '#e0a52e');
  if (i.uso) return (i.municao && POR_MUNICAO[i.municao]) ?? ICONES[i.uso];
  const { classe, estilo } = i.peca!, rara = DA_BANCADA[i.nivel];
  const base = (estilo && POR_ESTILO[estilo]) ?? (classe === 'corpo' ? CORPO_A_CORPO[rara ? 'A' : i.nivel] : undefined) ?? ICONES[classe];
  return rara ? base.replace(/#[0-9a-f]{6}/g, (c) => rara[c] ?? c) : base;
}

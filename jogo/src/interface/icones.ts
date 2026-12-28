import type { Classe, Item } from '../regras/itens';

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

const CORPO_A_CORPO: Record<string, string> = {
  Kit: svg('<path d="M10 56 52 10" stroke-width="10"/><path d="M10 56 52 10" stroke="#b98a55" stroke-width="5"/>'),
  C: svg('<path fill="#b98a55" d="m10 52 24-26L46 8q6-4 10 0t0 10L38 32 14 56z"/>'),
  A: svg('<path d="M20 58 40 12" stroke-width="10"/><path d="M20 58 40 12" stroke="#a8682f" stroke-width="5"/><path fill="#d8343a" d="m30 8 14 6-6 16-14-6z"/><path fill="#c9cdd2" d="m30 8-6 16q-8-1-14-8 8-9 20-8z"/>'),
};
/** Desenho de uma peça: as armas de perto mudam com o nível. */
export function icone(i: Item): string {
  if (i.uso) return ICONES[i.uso];
  const { classe } = i.peca!;
  return (classe === 'corpo' ? CORPO_A_CORPO[i.nivel] : undefined) ?? ICONES[classe];
}

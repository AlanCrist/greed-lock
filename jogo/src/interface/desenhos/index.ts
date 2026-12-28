import type { Item } from '../../regras/itens';
import { GENERICO, ROUPA } from './genericos';
import { HOSPITAL } from './hospital';
import { HOTEL } from './hotel';

/** Todos os itens de coleção têm um desenho em quadrinho (D-234): a figura do tipo, com as cores e os detalhes de cada um. */
const TIPOS = { ...HOTEL, ...HOSPITAL, ...GENERICO, ...ROUPA };
const feitos = new Map<string, string | undefined>();

export function svg(item: Pick<Item, 'tipo' | 'nome' | 'largura' | 'altura'>): string | undefined {
  const tipo = TIPOS[item.tipo], v = tipo?.v[item.nome];
  if (!tipo || !v) return undefined;
  const l = item.largura * 64, a = item.altura * 64;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${l * 2}" height="${a * 2}" viewBox="0 0 ${l} ${a}" stroke="#000" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" fill-rule="evenodd" clip-rule="evenodd">${tipo.f(v[0], v[1] ?? '', v[2] ?? '')}</svg>`;
}

/** O endereço da imagem. Cada uma é feita uma vez só, na primeira vez que aparece. */
export function desenho(item: Item): string | undefined {
  if (!feitos.has(item.id)) {
    const s = svg(item);
    feitos.set(item.id, s && `data:image/svg+xml,${encodeURIComponent(s)}`);
  }
  return feitos.get(item.id);
}

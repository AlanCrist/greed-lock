import { describe, expect, it } from 'vitest';
import { svg } from '../src/interface/desenhos';
import { GENERICO, ROUPA } from '../src/interface/desenhos/genericos';
import { HOSPITAL } from '../src/interface/desenhos/hospital';
import { HOTEL } from '../src/interface/desenhos/hotel';
import { GENERICOS } from '../src/regras/coleta';
import { ITEM_MAQUETE, ITEM_PRONTUARIO } from '../src/regras/fundo';
import { ITEM_ROUPA } from '../src/regras/roupas';
import { CATALOGO } from '../src/regras/itens';

/** Os recortes têm um número que muda a cada desenho: sem ele, dá para comparar. */
const semNumeros = (s: string): string => s.replace(/r\d+(?=["\)])/g, 'r');

describe('desenhos dos itens (D-234)', () => {
  const itens = [...CATALOGO, ...GENERICOS, ITEM_MAQUETE, ITEM_PRONTUARIO, ...Object.values(ITEM_ROUPA)];
  const feitos = itens.map((i) => [i.id, svg(i) ?? ''] as const);
  it('todo item do catálogo, os genéricos, os dois tesouros únicos e as roupas achadas têm um desenho, sem conta errada nem texto perdido', () => {
    for (const [id, s] of feitos) {
      expect(s, id).not.toBe('');
      const erro = s.match(/.{60}(NaN|undefined|null|Infinity|\[object|fill=""|stroke="")/);
      expect(erro?.[0], id).toBeUndefined();
    }
  });
  it('não há dois itens com o mesmo desenho', () => {
    const vistos = new Map<string, string>();
    for (const [id, s] of feitos) {
      const chave = semNumeros(s);
      expect(vistos.get(chave), `${id} é igual a outro`).toBeUndefined();
      vistos.set(chave, id);
    }
  });
  it('não sobra desenho sem item', () => {
    const ids = new Set(itens.map((i) => `${i.tipo}/${i.nome}`));
    for (const [tipo, t] of Object.entries({ ...HOTEL, ...HOSPITAL, ...GENERICO, ...ROUPA })) for (const nome of Object.keys(t.v)) expect(ids.has(`${tipo}/${nome}`), `${tipo}/${nome}`).toBe(true);
  });
});

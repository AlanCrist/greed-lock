import { describe, expect, it } from 'vitest';
import { CATALOGO, GRADE, NIVEIS, peca, type Item, type Nivel } from '../src/regras/itens';
import { cabe, colocar, equipar, executar, guardar, novaMochila, novoJogador, planejar, podeEquipar, trocarGrade, valorTotal, type Mochila, type PilhaNaGrade } from '../src/regras/mochila';
import { CHANCES, GRADES, QUANTIDADE, TEMAS, devolver, esconder, espalharLoot, itensDoTema, largar, novosRecipientes, recipientePerto, sorteio, vasculhar, visivel } from '../src/regras/recipientes';
import { explorar } from '../src/regras/exploracao';
import { MOVEIS, QUARTOS } from '../src/regras/mapa';
import { distanciaDaCaixa } from '../src/regras/geometria';
// @ts-expect-error a ferramenta é JavaScript puro
import { lerCatalogo } from '../ferramentas/catalogo.mjs';

const item = (id: string): Item => CATALOGO.find((i) => i.id === id)!;
const lata = item('Refrigerante em lata/Cola Andorinha');
const quadro = item('Quadro/Flores');
const outra = item('Sabonete/Lavanda');
const roupao = item('Roupão/Branco');
const colcha = item('Colcha/Xadrez');

describe('catálogo', () => {
  it('é igual ao documento, com 199 itens do hotel e 168 do hospital', () => {
    expect(CATALOGO).toHaveLength(199 + 168);
    expect(CATALOGO).toEqual(lerCatalogo());
    expect(new Set(CATALOGO.map((i) => i.id)).size).toBe(199 + 168);
  });
  it('todo tema de recipiente existe', () => {
    const nomes = new Set(CATALOGO.flatMap((i) => [i.tema, i.tipo]));
    for (const t of Object.values(TEMAS).flat()) expect(nomes, t).toContain(t);
  });
});

describe('mochila', () => {
  it('empilha até 3 e abre outro espaço no quarto', () => {
    const m = novaMochila([6, 5]);
    expect(guardar(m, { item: lata, n: 4 })).toBe(0);
    expect(m.pilhas.map((p) => p.n)).toEqual([3, 1]);
    expect(valorTotal(m)).toBe(4 * lata.valor);
  });
  it('não deixa itens saírem da grade nem se sobreporem', () => {
    const m = novaMochila([6, 5]);
    expect(cabe(m, quadro, 4, 0)).toBe(false);
    expect(colocar(m, { item: quadro, n: 1 }, 1, 1)).toBe(0);
    expect(cabe(m, lata, 3, 2)).toBe(false);
    expect(cabe(m, lata, 4, 2)).toBe(true);
  });
  it('devolve o que não coube', () => {
    const m = novaMochila([3, 2]);
    expect(guardar(m, { item: colcha, n: 3 })).toBe(0);
    expect(guardar(m, { item: colcha, n: 1 })).toBe(1);
  });
  const solta = (de: Mochila, p: PilhaNaGrade, para: Mochila, x: number, y: number, ocultas: PilhaNaGrade[] = []) => {
    const plano = planejar(de, p, para, x, y, ocultas);
    if (plano) executar(plano, de, p, para, x, y);
    return plano?.tipo;
  };
  const lugares = (m: Mochila) => m.pilhas.map((p) => `${p.item.tipo[0]}${p.n}@${p.x},${p.y}`).sort();
  it('mover, juntar e recusar', () => {
    const m = novaMochila([6, 5]);
    colocar(m, { item: lata, n: 1 }, 0, 0);
    colocar(m, { item: lata, n: 2 }, 2, 0);
    colocar(m, { item: colcha, n: 1 }, 0, 2);
    expect(solta(m, m.pilhas[2]!, m, 1, 2)).toBe('mover');
    expect(solta(m, m.pilhas[2]!, m, 5, 2)).toBeUndefined();
    expect(solta(m, m.pilhas[0]!, m, 2, 0)).toBe('juntar');
    expect(lugares(m)).toEqual(['C1@1,2', 'R3@2,0']);
  });
  it('sobrepor troca de lugar quando os tamanhos permitem', () => {
    const m = novaMochila([6, 5]);
    colocar(m, { item: colcha, n: 1 }, 0, 0);
    colocar(m, { item: lata, n: 1 }, 3, 0);
    colocar(m, { item: outra, n: 2 }, 4, 1);
    // o grande sobre dois pequenos: os dois vão para o lugar dele, na mesma posição
    expect(solta(m, m.pilhas[0]!, m, 3, 0)).toBe('trocar');
    expect(lugares(m)).toEqual(['C1@3,0', 'R1@0,0', 'S2@1,1']);
    // o pequeno sobre o grande: só se o grande couber no lugar do pequeno
    expect(solta(m, m.pilhas.find((p) => p.item === lata)!, m, 3, 0)).toBeUndefined();
  });
  it('troca entre a mochila e um recipiente, mas nunca com um item oculto', () => {
    const a = novaMochila([2, 2]);
    const b = novaMochila([4, 3]);
    colocar(a, { item: colcha, n: 1 }, 0, 0);
    colocar(b, { item: roupao, n: 1 }, 1, 1);
    expect(planejar(a, a.pilhas[0]!, b, 1, 1, b.pilhas)).toBeUndefined();
    expect(solta(a, a.pilhas[0]!, b, 1, 1)).toBe('trocar');
    expect([lugares(a), lugares(b)]).toEqual([['R1@0,0'], ['C1@1,1']]);
  });
  it('nenhuma ação sobrepõe, perde ou cria itens', () => {
    const r = sorteio(3);
    const n = (k: number) => Math.floor(r() * k);
    for (let caso = 0; caso < 300; caso++) {
      const grades = [novaMochila([6, 5]), novaMochila([4, 3])];
      for (let i = 0; i < 14; i++) guardar(grades[n(2)]!, { item: CATALOGO[n(199)]!, n: 1 + n(3) });
      const conta = () => grades.flatMap((m) => m.pilhas).flatMap((p) => Array<string>(p.n).fill(p.item.id)).sort();
      const antes = conta();
      for (let i = 0; i < 40; i++) {
        const de = grades[n(2)]!;
        if (de.pilhas.length) solta(de, de.pilhas[n(de.pilhas.length)]!, grades[n(2)]!, n(6), n(5));
      }
      expect(conta()).toEqual(antes);
      for (const m of grades) for (const p of m.pilhas) expect(cabe(m, p.item, p.x, p.y, p)).toBe(true);
    }
  });
});

describe('equipamento', () => {
  it('a peça antiga fica no lugar da nova, mesmo com a mochila cheia', () => {
    const j = novoJogador();
    colocar(j.mochila, { item: peca('protecao', 'A'), n: 1 }, 2, 1);
    while (guardar(j.mochila, { item: lata, n: 3 }) === 0);
    expect(equipar(j, j.mochila, j.mochila.pilhas[0]!)).toEqual({ ok: true });
    expect(j.equipado.protecao!.nivel).toBe('A');
    expect(j.mochila.pilhas.find((p) => p.item.peca)).toMatchObject({ x: 2, y: 1, item: { id: 'peca/protecao/Kit' } });
  });
  it('troca direto com um recipiente', () => {
    const j = novoJogador();
    const g = novaMochila([4, 3]);
    colocar(g, { item: peca('mochila', 'B'), n: 1 }, 1, 0);
    guardar(j.mochila, { item: lata, n: 2 });
    expect(equipar(j, g, g.pilhas[0]!)).toEqual({ ok: true });
    expect([j.mochila.largura, j.mochila.altura]).toEqual(GRADE.B);
    expect(j.mochila.pilhas).toHaveLength(1);
    expect(g.pilhas.map((p) => p.item.id)).toEqual(['peca/mochila/Kit']);
  });
  it('a mochila equipada a partir dela mesma também troca', () => {
    const j = novoJogador();
    colocar(j.mochila, { item: peca('mochila', 'C'), n: 1 }, 0, 0);
    expect(equipar(j, j.mochila, j.mochila.pilhas[0]!)).toEqual({ ok: true });
    expect([j.mochila.largura, j.mochila.altura]).toEqual(GRADE.C);
    expect(j.mochila.pilhas.map((p) => p.item.id)).toEqual(['peca/mochila/Kit']);
  });
  it('mochila menor só entra se os itens couberem', () => {
    const cheia = novaMochila(GRADE.A);
    while (guardar(cheia, { item: colcha, n: 3 }) === 0);
    expect(trocarGrade(cheia, GRADE.Kit)).toBeUndefined();
    const j = novoJogador();
    j.mochila = cheia;
    const g = novaMochila([4, 3]);
    colocar(g, { item: peca('mochila', 'C'), n: 1 }, 0, 0);
    expect(podeEquipar(j, g, g.pilhas[0]!)).toBe(false);
    expect(equipar(j, g, g.pilhas[0]!)).toEqual({ ok: false });
    expect(g.pilhas).toHaveLength(1);
    const pouca = novaMochila(GRADE.A);
    colocar(pouca, { item: colcha, n: 1 }, 5, 4);
    expect(trocarGrade(pouca, GRADE.Kit)!.pilhas[0]).toMatchObject({ x: 0, y: 0 });
  });
});

describe('recipientes', () => {
  it('a mesma semente dá o mesmo loot, sempre do tema', () => {
    const faz = (s: number) => { const rs = novosRecipientes(); espalharLoot(rs, sorteio(s)); return rs; };
    expect(faz(5)).toEqual(faz(5));
    expect(faz(5)).not.toEqual(faz(6));
    for (let s = 0; s < 200; s++) for (const r of faz(s)) for (const { item: i } of r.grade.pilhas)
      if (!i.peca && !i.uso) expect(itensDoTema(r.tipo as keyof typeof TEMAS)).toContain(i);
  });
  it('as chances por nível seguem a D-200, sem S nem S+ na entrada, e as de equipamento, a D-173', () => {
    const media = (n: Nivel) => n === 'C' || n === 'B' ? Object.entries(QUANTIDADE[n]).reduce((s, [q, w]) => s + (Number(q) * w) / 100, 0) : 1;
    const conta: Record<string, number> = {};
    const r = sorteio(1);
    for (let k = 0; k < 4000; k++) {
      const rs = novosRecipientes();
      espalharLoot(rs, r, 1, 18, 0);
      for (const { item: i, n } of rs.flatMap((x) => x.grade.pilhas)) {
        if (i.uso) continue;
        const c = i.peca ? 'peca' : i.nivel;
        // itens fechados vêm sozinhos: cada um vale por um sorteio
        conta[c] = (conta[c] ?? 0) + n * (i.tema === 'Itens fechados' ? media(i.nivel as Nivel) : 1);
      }
    }
    const porSorteio = (c: string) => (conta[c] ?? 0) / (18 * 4000);
    expect(porSorteio('peca')).toBeCloseTo(0.06, 2);
    for (const n of NIVEIS) expect(Math.abs((100 * porSorteio(n)) / media(n) / 0.94 - CHANCES[1][n]), n).toBeLessThan(0.8);
  });
  it('vasculhar revela um item por vez, e um vazio também leva tempo', () => {
    const r = novosRecipientes()[0]!;
    esconder(r, { item: lata, n: 1 });
    esconder(r, { item: colcha, n: 1 });
    const [a, b] = r.ocultos;
    expect(vasculhar(r, 0.5)).toBeUndefined();
    expect(visivel(r, a!)).toBe(false);
    expect(vasculhar(r, 0.2)).toBe(a);
    expect([visivel(r, a!), visivel(r, b!), r.conferido]).toEqual([true, false, false]);
    expect(vasculhar(r, 1)).toBe(b);
    expect(r.conferido).toBe(true);
    const vazio = novosRecipientes()[0]!;
    vasculhar(vazio, 0.3);
    expect(vazio.conferido).toBe(false);
    vasculhar(vazio, 0.4);
    expect(vazio.conferido).toBe(true);
  });
  it('não empilha em um item ainda oculto: isso o denunciaria', () => {
    const r = novosRecipientes()[0]!;
    esconder(r, { item: lata, n: 1 });
    expect(devolver(r, { item: lata, n: 1 })).toBe(0);
    expect(r.grade.pilhas.map((p) => p.n)).toEqual([1, 1]);
    expect(planejar(r.grade, r.grade.pilhas[1]!, r.grade, 0, 0, r.ocultos)).toBeUndefined();
  });
  it('o loot vem arrumado: iguais em uma pilha só, até completar 3', () => {
    for (let s = 0; s < 200; s++) {
      const rs = novosRecipientes();
      espalharLoot(rs, sorteio(s));
      for (const r of rs) {
        const incompletas = r.grade.pilhas.filter((p) => p.n < 3).map((p) => p.item.id);
        expect(new Set(incompletas).size).toBe(incompletas.length);
        expect(r.ocultos).toHaveLength(r.grade.pilhas.length);
        for (const p of r.grade.pilhas) expect(cabe(r.grade, p.item, p.x, p.y, p)).toBe(true);
      }
    }
  });
  it('todo item cabe na grade dos lugares em que pode aparecer', () => {
    for (const t of Object.keys(TEMAS) as (keyof typeof TEMAS)[]) for (const i of itensDoTema(t))
      expect(i.largura <= GRADES[t][0] && i.altura <= GRADES[t][1], `${i.id} em ${t}`).toBe(true);
  });
  it('dá para empilhar, e o loot não cabe todo na mochila inicial', () => {
    let unidades = 0, empilhaveis = 0, espacos = 0, valor = 0, vazios = 0;
    for (let s = 0; s < 1000; s++) {
      const rs = novosRecipientes();
      espalharLoot(rs, sorteio(s));
      const conta = new Map<string, number>();
      for (const p of rs.flatMap((x) => x.grade.pilhas)) { unidades += p.n; conta.set(p.item.id, (conta.get(p.item.id) ?? 0) + p.n); }
      const m = novaMochila([40, 40]);
      for (const p of rs.flatMap((x) => x.grade.pilhas)) guardar(m, p);
      espacos += m.pilhas.reduce((v, p) => v + p.item.largura * p.item.altura, 0);
      valor += valorTotal(m) / 1000;
      vazios += rs.filter((x) => !x.grade.pilhas.length).length / 1000;
      if ([...conta.values()].filter((n) => n > 1).length >= 3) empilhaveis++;
    }
    console.log(`por expedição: ${unidades / 1000} unidades, ${espacos / 1000} espaços, $ ${Math.round(valor)}, ${vazios.toFixed(1)} lugares vazios; com 3 ou mais itens empilháveis: ${empilhaveis / 10}%`);
    expect(empilhaveis).toBeGreaterThan(900);
    expect(espacos / 1000).toBeGreaterThan(36);
  });
  it('todo recipiente é alcançável de frente, e nenhum através da parede', () => {
    const rs = novosRecipientes();
    expect(rs).toHaveLength(MOVEIS.filter((m) => m.tipo in TEMAS && m.z > -180).length);
    const guardaRoupa = rs.find((r) => r.tipo === 'guardaRoupa' && r.quarto === 103)!;
    const cx = (guardaRoupa.caixa.x0 + guardaRoupa.caixa.x1) / 2;
    expect(recipientePerto(rs, { x: cx, z: guardaRoupa.caixa.z0 - 0.5 }, Math.PI)).toBe(guardaRoupa);
    expect(recipientePerto(rs, { x: cx, z: guardaRoupa.caixa.z0 - 0.5 }, 0)).toBeUndefined();
    const doOutroLado = { x: cx, z: guardaRoupa.caixa.z1 + 0.45 };
    expect(distanciaDaCaixa(doOutroLado, guardaRoupa.caixa)).toBeLessThan(1);
    expect(recipientePerto(rs, doOutroLado, 0)).not.toBe(guardaRoupa);
  });
  it('largar junta no mesmo monte', () => {
    const rs = novosRecipientes();
    const n = rs.length;
    largar(rs, { x: 0, z: 5 }, { item: lata, n: 1 });
    largar(rs, { x: 0.2, z: 5 }, { item: colcha, n: 1 });
    largar(rs, { x: 3, z: 3 }, { item: lata, n: 1 });
    expect(rs).toHaveLength(n + 2);
    expect(rs[n]!.grade.pilhas).toHaveLength(2);
    expect(rs[n]!.ocultos).toHaveLength(0);
  });
});

describe('mapa', () => {
  it('mostra o quarto ao passar pela porta, sem denunciar os visitados', () => {
    const v = new Set<string>();
    explorar(v, { x: 0, z: 5 });
    expect([...v]).toEqual(['saguao']);
    explorar(v, { x: 0, z: QUARTOS[0]!.porta.z });
    expect(v).toContain('quarto-101');
    expect(v).toContain('quarto-102');
    expect(v).not.toContain('quarto-103');
  });
});

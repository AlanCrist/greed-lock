import { describe, expect, it } from 'vitest';
import { DE_FOGO, DE_PERTO, ESTILOS_DE_FOGO, ESTILOS_DE_PERTO, restaDoDano } from '../src/regras/armas';
import { OFERTAS, comprar, desequipar, novaCasa } from '../src/regras/casa';
import { MUNICAO, atualizarLuta, atirar, danoDoGolpe, golpear, novaLuta, recarregar, reserva } from '../src/regras/combate';
import { itemPorId } from '../src/regras/gravacao';
import { MENSAGEIRO, ferir, novaCamareira, novoMensageiro } from '../src/regras/inimigo';
import { arma, danoDaArma } from '../src/regras/itens';
import { guardar, novoJogador, trocarFogo } from '../src/regras/mochila';
import { novoCorpo } from '../src/regras/movimento';
import { espalharLoot, novosRecipientes, sorteio } from '../src/regras/recipientes';

const NIVEIS = ['C', 'B', 'A'] as const;
const TODOS = [...ESTILOS_DE_PERTO, ...ESTILOS_DE_FOGO];

describe('tipos de arma', () => {
  it('24 armas com identidade própria, que a gravação reconhece', () => {
    const todas = TODOS.flatMap((e) => NIVEIS.map((n) => arma(e, n)));
    expect(new Set(todas.map((a) => a.id)).size).toBe(24);
    expect(new Set(todas.map((a) => a.tipo)).size).toBe(24);
    for (const a of todas) expect(itemPorId(a.id)).toEqual(a);
  });
  it('nenhuma arma à distância C derruba o Mensageiro com um tiro (D-202)', () => {
    for (const e of ESTILOS_DE_FOGO) expect(danoDaArma(arma(e, 'C').peca!), e).toBeLessThan(MENSAGEIRO.saude);
  });
  it('o nível sempre melhora o dano, e nenhum tipo de perto rende muito mais que os outros', () => {
    for (const e of TODOS) { const [c, b, a] = NIVEIS.map((n) => danoDaArma(arma(e, n).peca!)); expect(c).toBeLessThan(b!); expect(b).toBeLessThan(a!); }
    const porSegundo = ESTILOS_DE_PERTO.map((e) => DE_PERTO[e].dano / DE_PERTO[e].duracao);
    expect(Math.max(...porSegundo) / Math.min(...porSegundo)).toBeLessThan(1.5);
  });
  it('cada golpe dura o seu tempo e acerta uma vez', () => {
    for (const e of ESTILOS_DE_PERTO) {
      const l = novaLuta(), c = novoCorpo({ x: 0, z: 0 }), j = novoJogador();
      expect(golpear(l, c, e)).toBe(true);
      let t = 0, acertos = 0, quando = 0;
      while (l.golpe > 0) { t += 0.01; if (atualizarLuta(l, j, 0.01).impacto) { acertos++; quando = t; } }
      expect(acertos).toBe(1);
      expect(t).toBeCloseTo(DE_PERTO[e].duracao, 1);
      expect(quando).toBeCloseTo(DE_PERTO[e].impacto, 1);
      expect(c.folego).toBeCloseTo(1 - DE_PERTO[e].folego);
    }
  });
  it('a pesada derruba até a Camareira, mas não duas vezes seguidas', () => {
    for (const i of [novoMensageiro(), novaCamareira()]) {
      i.situacao = 'prepara'; i.saude = 1000;
      ferir(i, 1, { x: i.x + 1, z: i.z }, 6, 1);
      expect([i.situacao, i.tempo]).toEqual(['atordoado', 1]);
      i.situacao = 'prepara';
      ferir(i, 1, { x: i.x + 1, z: i.z }, 6, 1);
      expect(i.situacao).toBe('prepara');
    }
  });
  it('a espingarda perde força com a distância, e o revólver não', () => {
    expect([1, 3, 9, 20].map((d) => restaDoDano(DE_FOGO.espingarda, d))).toEqual([1, 1, 0.15, 0.15].map((v) => expect.closeTo(v)));
    expect(restaDoDano(DE_FOGO.revolver, 20)).toBe(1);
  });
});

describe('munição', () => {
  it('cada arma só usa a sua', () => {
    for (const e of ESTILOS_DE_FOGO) {
      const j = novoJogador(), l = novaLuta();
      trocarFogo(j, arma(e, 'C'));
      for (const o of ESTILOS_DE_FOGO) if (o !== e) guardar(j.mochila, { item: MUNICAO[o], n: 1 });
      expect([reserva(j), recarregar(l, j)]).toEqual([0, false]);
      guardar(j.mochila, { item: MUNICAO[e], n: 1 });
      expect(recarregar(l, j)).toBe(true);
      atualizarLuta(l, j, 5);
      expect(j.tiros).toBe(Math.min(DE_FOGO[e].carregador, DE_FOGO[e].municao.tiros));
      expect(j.mochila.pilhas).toHaveLength(3);
      expect(atirar(l, j)).toBe(true);
    }
  });
  it('trocar de arma não perde nem transforma os tiros', () => {
    const j = novoJogador();
    trocarFogo(j, arma('revolver', 'C')); Object.assign(j, { tiros: 5, municao: 2 });
    trocarFogo(j, arma('pregos', 'B')); expect([j.tiros, j.municao]).toEqual([0, 0]);
    j.tiros = 9;
    trocarFogo(j, null); expect([j.tiros, j.municao]).toEqual([0, 0]);
    trocarFogo(j, arma('besta', 'C')); expect(j.tiros).toBe(0);
    trocarFogo(j, arma('revolver', 'A')); expect([j.tiros, j.municao]).toEqual([5, 2]);
    trocarFogo(j, arma('pregos', 'C')); expect(j.tiros).toBe(9);
  });
});

describe('loja e loot', () => {
  it('a loja vende as 24, e a comprada já vai para a mão', () => {
    expect(OFERTAS.filter((o) => o.item.peca && ['corpo', 'fogo'].includes(o.item.peca.classe))).toHaveLength(24);
    expect(new Set(OFERTAS.map((o) => o.id)).size).toBe(OFERTAS.length);
    const c = novaCasa(); c.dinheiro = 50000;
    expect(comprar(c, OFERTAS.find((o) => o.id === 'corpo-B-pesada')!)).toBe('em uso');
    expect(danoDoGolpe(c.jogador)).toBe(48);
    expect(comprar(c, OFERTAS.find((o) => o.id === 'fogo-C-besta')!)).toBe('em uso');
    expect(desequipar(c, 'fogo')).toBe(true);
    expect(c.jogador.equipado.fogo).toBeNull();
  });
  it('os oito tipos aparecem no hotel, e a arma à distância vem com a munição dela', () => {
    const vistos = new Set<string>();
    for (let s = 0; s < 500; s++) {
      const rs = novosRecipientes(); espalharLoot(rs, sorteio(s)); espalharLoot(rs, sorteio(s), 2);
      const itens = rs.flatMap((r) => r.grade.pilhas.map((p) => p.item));
      for (const i of itens) if (i.peca && (i.peca.classe === 'corpo' || i.peca.classe === 'fogo')) vistos.add(i.peca.estilo ?? (i.peca.classe === 'corpo' ? 'equilibrada' : 'revolver'));
    }
    expect([...vistos].sort()).toEqual([...TODOS].sort());
  });
});

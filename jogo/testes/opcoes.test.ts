import { describe, expect, it } from 'vitest';
import catalogo from '../src/dados/catalogo.json';
import { INGLES } from '../src/dados/ingles';
import { faltam, mudarIdioma, t } from '../src/idioma';
import { juntar, rumo } from '../src/interface/legendas';
import { ACOES, TECLAS_PADRAO, lerOpcoes, trocarTecla } from '../src/opcoes';
import { MUNICAO, usavel } from '../src/regras/combate';
import { NOME_DA_COLETA } from '../src/regras/coleta';
import { OFERTAS } from '../src/regras/casa';
import { BOTAO, PINGENTE, SELO } from '../src/regras/coleta';
import { CAIXAS } from '../src/regras/caixas';
import { ESTILOS_DE_FOGO, ESTILOS_DE_PERTO } from '../src/regras/armas';
import { ESTACOES, MELHORIAS } from '../src/regras/oficio';
import { UNICOS } from '../src/regras/fundo';
import { PORTAS_DAS_ALAS } from '../src/regras/hospital';
import { CLASSES, arma, efeito } from '../src/regras/itens';
import { AREAS, ESCADAS } from '../src/regras/mapa';
import { NOMES } from '../src/regras/recipientes';
import { ITEM_ROUPA, ROSTOS, ROUPAS } from '../src/regras/roupas';
import { SAIDAS } from '../src/regras/saidas';
import { TODAS_AS_CHAVES, ITEM_BROCA } from '../src/regras/tesouros';
import { ITEM_DINHEIRO } from '../src/regras/venda';

describe('inglês', () => {
  it('tudo o que vem das regras tem tradução', () => {
    mudarIdioma('en');
    faltam.clear();
    const itens = [...catalogo, ...OFERTAS.map((o) => o.item), ...Object.values(MUNICAO), ...Object.values(UNICOS), ...Object.values(ITEM_ROUPA), ...TODAS_AS_CHAVES, ITEM_BROCA, ITEM_DINHEIRO, usavel('calmante', 'Calmante'), SELO, BOTAO, PINGENTE, ...[...ESTILOS_DE_PERTO, ...ESTILOS_DE_FOGO].flatMap((e) => [arma(e, 'S'), arma(e, 'S+')])];
    for (const i of itens) { t(i.tipo); t(i.nome); }
    for (const o of OFERTAS) if (o.item.peca) t(efeito(o.item.peca));
    for (const c of Object.values(CLASSES)) { t(c.nome); for (const n of Object.values(c.pecas)) if (n) t(n); }
    for (const n of [...Object.values(NOMES), ...Object.values(NOME_DA_COLETA), ...ROSTOS.map((r) => r.nome), ...Object.values(ROUPAS).map((r) => r.nome), ...AREAS.filter((a) => a.tipo !== 'quarto').map((a) => a.nome), ...PORTAS_DAS_ALAS.map((p) => p.nome)]) t(n);
    for (const m of [...Object.values(ESTACOES), ...Object.values(MELHORIAS)]) { t(m.nome); t(m.nota); if ('pede' in m) t(m.pede as string); }
    for (const c of Object.values(CAIXAS)) t(c.nome);
    for (const s of SAIDAS) { t(s.nome); t(s.onde); }
    for (const e of ESCADAS) t(`Segure: ${e.nome[0]!.toLowerCase()}${e.nome.slice(1)}`);
    expect([...faltam]).toEqual([]);
    mudarIdioma('pt');
  });
  it('os pedaços que mudam aparecem todos na tradução', () => {
    for (const [pt, en] of Object.entries(INGLES)) expect((en.match(/\{\d\}/g) ?? []).sort(), pt).toEqual((pt.match(/\{\d\}/g) ?? []).sort());
  });
  it('monta frases, dinheiro e partes separadas', () => {
    mudarIdioma('en');
    expect(t('Vasculhar · Segure: esconder-se')).toBe('Search · Hold: hide');
    expect(t('O 101 está trancado: precisa da chave 101')).toBe('101 is locked: needs key 101');
    expect(t('Vendido por $ 1.234.567')).toBe('Sold for $1,234,567');
    expect(t('Pegar: Toalha ×2')).toBe('Take: Towel ×2');
    expect(t('Botão de uniforme ×3')).toBe('Uniform button ×3');
    expect(t('1 de 4 idas')).toBe('1 of 4 runs');
    expect(t(', Laranjada Solar ×2, nível C, $ 1.040')).toBe(', Solar Orange ×2, tier C, $1,040');
    mudarIdioma('pt');
    expect(t('Vendido por $ 1.234')).toBe('Vendido por $ 1.234');
  });
});
describe('opções', () => {
  it('o que veio estragado fica no padrão', () => {
    const p = lerOpcoes(null);
    for (const ruim of ['', 'x', 'null', '[]', '{"geral":900,"legendas":1,"textos":7,"resolucao":3,"teclas":{"usar":"Escape"}}', '{"teclas":{"usar":"KeyW"}}']) expect(lerOpcoes(ruim), ruim).toEqual(p);
    expect(lerOpcoes('{"geral":30,"legendas":true,"idioma":"en"}')).toMatchObject({ geral: 30, legendas: true, idioma: 'en' });
  });
  it('trocar para uma tecla ocupada troca as duas, e nenhuma ação fica sem tecla', () => {
    const k = { ...TECLAS_PADRAO };
    expect(trocarTecla(k, 'usar', 'KeyQ')).toBe(true);
    expect([k.usar, k.ombro]).toEqual(['KeyQ', 'KeyE']);
    for (const ruim of ['Escape', 'ControlLeft', 'MetaLeft', 'AltLeft', '']) expect(trocarTecla(k, 'usar', ruim)).toBe(false);
    expect(new Set(Object.values(k)).size).toBe(ACOES.length);
  });
});
describe('legendas', () => {
  it('a repetida se renova, e só cabem quatro', () => {
    let l = juntar([], 'a', { x: 0, z: 0 }, 0);
    l = juntar(l, 'a', { x: 1, z: 0 }, 1000);
    expect(l).toHaveLength(1);
    expect(l[0]!.onde!.x).toBe(1);
    for (const n of 'bcde') l = juntar(l, n, undefined, 1100);
    expect(l.map((x) => x.texto).join('')).toBe('bcde');
    expect(juntar(l, 'f', undefined, 9000)).toHaveLength(1);
  });
  it('a seta aponta para o som', () => {
    const de = { x: 0, z: 0 };
    expect(rumo(de, 0, { x: 0, z: -5 })).toBeCloseTo(0);
    expect(rumo(de, 0, { x: 5, z: 0 })).toBeCloseTo(Math.PI / 2);
    expect(rumo(de, Math.PI / 2, { x: -5, z: 0 })).toBeCloseTo(0);
  });
});

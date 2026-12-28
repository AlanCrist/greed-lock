import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { TODAS, frequencia, ler } from '../src/musica';
import { PACOTES, SONS } from '../ferramentas/sons/receita.js';

test('as notas têm a altura certa', () => {
  expect(frequencia('A4')).toBe(440);
  expect(frequencia('C4')).toBeCloseTo(261.63, 1);
  expect(frequencia('Bb3')).toBeCloseTo(233.08, 1);
  expect(ler('C5:2 . A3+C4:1.5')).toMatchObject({ total: 4.5, notas: [{ em: 0, dura: 2 }, { em: 3, dura: 1.5 }] });
});

test('em cada música, as vozes acabam juntas: nenhuma se atrasa das outras a cada volta', () => {
  for (const [nome, { vozes }] of Object.entries(TODAS)) {
    if (['saiu', 'morreu', 'regra'].includes(nome)) continue;
    const totais = vozes.map((v) => ler(v.notas).total), maior = Math.max(...totais);
    for (const t of totais) expect(maior % t, `${nome}: ${totais.join(', ')}`).toBe(0);
  }
});

const b = readFileSync(new URL('../src/dados/sons.bin', import.meta.url));
const tamanho = b.readUInt32LE(0);
const indice = JSON.parse(b.toString('utf8', 4, 4 + tamanho));
test('o arquivo de sons tem tudo o que a receita pede, inteiro', () => {
  expect(indice.map((s) => s.nome)).toEqual(Object.keys(SONS));
  let p = 4 + tamanho;
  for (const { nome, bytes } of indice) { expect(b.toString('latin1', p, p + 4), nome).toBe('OggS'); p += bytes; }
  expect(p).toBe(b.length);
});

test('todo som que o jogo pede existe, e todo som gravado é usado', () => {
  const codigo = readFileSync(new URL('../src/som.ts', import.meta.url), 'utf8');
  const nomes = new Set(indice.map((s) => s.nome.replace(/\d+$/, '')));
  const citados = new Set([...codigo.matchAll(/'([a-zA-Z]+)'/g)].map((m) => m[1]));
  for (const t of ['mensageiro', 'camareira', 'hospede', 'maqueiro', 'cirurgiao', 'interno']) for (const f of ['Percebe', 'Sofre']) citados.add(t + f);
  expect([...nomes].filter((n) => !citados.has(n))).toEqual([]);
  for (const [, n] of codigo.matchAll(/amostra\('([a-zA-Z]+)'/g)) expect(nomes, n).toContain(n);
});

test('todo arquivo de som tem a licença anotada', () => {
  const licencas = readFileSync(new URL('../ferramentas/sons/LICENCAS.md', import.meta.url), 'utf8');
  for (const { de } of Object.values(SONS)) {
    expect(PACOTES, de).toHaveProperty(de.split('/')[0]);
    expect(licencas).toContain(`\`${de}.`);
  }
});

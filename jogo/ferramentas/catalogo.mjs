// Gera src/dados/catalogo.json a partir de docs/catalogo/hotel.md, que é a fonte dos itens.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CURTOS = {
  'Refrigerante em lata': 'Lata', 'Água mineral': 'Água', 'Garrafa de vinho': 'Vinho', 'Miniatura de bebida': 'Miniatura',
  'Joia esquecida': 'Joia', 'Relógio de bolso': 'Relógio', 'Relógio de parede': 'Relógio', 'Placa de porta': 'Placa',
  'Televisor portátil': 'Televisor', 'Chaveiro sem chave': 'Chaveiro', 'Cartão-postal': 'Postal',
  'Embrulho de presente': 'Presente', 'Baú de viagem': 'Baú', Despertador: 'Desperta.',
};
const caminho = (r) => fileURLToPath(new URL(r, import.meta.url));

export function lerCatalogo() {
  const itens = [];
  let tema = '', tipo = '', largura = 0, altura = 0;
  for (const linha of readFileSync(caminho('../../docs/catalogo/hotel.md'), 'utf8').split('\n')) {
    if (linha.startsWith('## ')) tema = linha.slice(3).trim();
    const m = /^\| (?:\*\*(.+?)\*\*)? *\| *(\d×\d)? *\| (.+?) \| (C|B|A|S\+|S) \| (\d+) \|/.exec(linha);
    if (!m) continue;
    if (m[1]) { tipo = m[1]; [largura, altura] = m[2].split('×').map(Number); }
    itens.push({ id: `${tipo}/${m[3]}`, tema, tipo, curto: CURTOS[tipo] ?? tipo, nome: m[3], largura, altura, nivel: m[4], valor: Number(m[5]) });
  }
  return itens;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const itens = lerCatalogo();
  writeFileSync(caminho('../src/dados/catalogo.json'), `[\n${itens.map((i) => '  ' + JSON.stringify(i)).join(',\n')}\n]\n`);
  console.log(`${itens.length} itens`);
}

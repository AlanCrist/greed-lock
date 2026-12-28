// Gera src/dados/catalogo.json a partir de docs/catalogo/hotel.md e hospital.md, que são a fonte dos itens.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CURTOS = {
  'Refrigerante em lata': 'Lata', 'Água mineral': 'Água', 'Garrafa de vinho': 'Vinho', 'Miniatura de bebida': 'Miniatura',
  'Joia esquecida': 'Joia', 'Relógio de bolso': 'Relógio', 'Relógio de parede': 'Relógio', 'Placa de porta': 'Placa',
  'Televisor portátil': 'Televisor', 'Chaveiro sem chave': 'Chaveiro', 'Cartão-postal': 'Postal',
  'Frasco de comprimidos': 'Comprim.', 'Medidor de pressão': 'Pressão', 'Bacia esmaltada': 'Bacia', 'Lanterna clínica': 'Lanterna', 'Balança de precisão': 'Balança', 'Vidro de botica': 'Botica', 'Serra de osso': 'Serra', 'Luvas cirúrgicas': 'Luvas', 'Estojo cirúrgico': 'Estojo',
  'Ficha de paciente': 'Ficha', 'Atlas de anatomia': 'Atlas', 'Relógio de pulso': 'Relógio', 'Sopa em lata': 'Sopa', 'Suco de caixinha': 'Suco', 'Café em pó': 'Café', 'Imagem de santo': 'Santo', 'Jogo de xadrez': 'Xadrez', 'Touca cirúrgica': 'Touca', 'Sapato branco': 'Sapato', 'Sineta de cabeceira': 'Sineta',
  'Caixa de medicamentos': 'Remédios', 'Maleta de médico': 'Maleta', Termômetro: 'Termôm.', Estetoscópio: 'Estetosc.', Radiografia: 'Radiog.',
  'Embrulho de presente': 'Presente', 'Baú de viagem': 'Baú', Despertador: 'Desperta.',
};
const caminho = (r) => fileURLToPath(new URL(r, import.meta.url));

export function lerCatalogo(lugar) {
  const itens = [];
  if (!lugar) return [...lerCatalogo('hotel'), ...lerCatalogo('hospital')];
  let tema = '', tipo = '', largura = 0, altura = 0;
  for (const linha of readFileSync(caminho(`../../docs/catalogo/${lugar}.md`), 'utf8').split('\n')) {
    if (linha.startsWith('## ')) tema = linha.slice(3).trim();
    const m = /^\| (?:\*\*(.+?)\*\*)? *\| *(\d×\d)? *\| (.+?) \| (C|B|A|S\+|S) \| (\d+) \|/.exec(linha);
    if (!m) continue;
    if (m[1]) { tipo = m[1]; [largura, altura] = m[2].split('×').map(Number); }
    itens.push({ id: `${tipo}/${m[3]}`, tema, tipo, curto: CURTOS[tipo] ?? tipo, nome: m[3], largura, altura, nivel: m[4], valor: Number(m[5]), ...(lugar === 'hospital' && { lugar }) });
  }
  return itens;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const itens = lerCatalogo();
  writeFileSync(caminho('../src/dados/catalogo.json'), `[\n${itens.map((i) => '  ' + JSON.stringify(i)).join(',\n')}\n]\n`);
  console.log(`${itens.length} itens`);
}

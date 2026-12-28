// Simula a economia com as regras, o loot e os preços do próprio jogo: `npm run economia`.
// Supostos: a chance de morrer, a parte dos lugares que se vasculha e a ordem das compras. O resto vem de src/regras.
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { createServer } from 'vite';

// cada parte roda em um processo, ao mesmo tempo
const PARTES = ['rendas', 'cuidadoso', 'médio', 'ousado', 'hospital'], parteDaqui = process.argv[2];
if (!parteDaqui) {
  const saidas = await Promise.all(PARTES.map((p) => promisify(execFile)(process.execPath, [fileURLToPath(import.meta.url), p])));
  for (const { stdout } of saidas) process.stdout.write(stdout);
  process.exit(0);
}

const servidor = await createServer({ logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' });
const m = async (n) => servidor.ssrLoadModule(`/src/regras/${n}.ts`);
const [{ OFERTAS }, { CLASSES, GRADE }, { FORA_DO_COMECO, ANDARES_DO, andarEm, profundidadeDo }, { novaMochila, guardar }, { novosQuartos }, R, T, { HOSPEDES }, F] =
  await Promise.all(['casa', 'itens', 'mapa', 'mochila', 'quartos', 'recipientes', 'tesouros', 'inimigo', 'fundo'].map(m));

/** Chance de morrer em um andar no alcance do equipamento, ou um nível acima dele (docs/avaliacoes/economia.md). */
const RISCO = [0.12, 0.35];
const PERFIS = { cuidadoso: { abre: 0.65, risco: 0.7, desce: 2 }, médio: { abre: 0.5, risco: 1, desce: 2 }, ousado: { abre: 0.65, risco: 1, desce: 1 } };
const NIVEIS = ['Kit', 'C', 'B', 'A'];
const PRECO = Object.fromEntries(['C', 'B', 'A'].map((n) => [n, Object.keys(CLASSES).filter((c) => c !== 'fogo').map((c) => CLASSES[c].loja[n])]));
const conjunto = (n) => PRECO[n].reduce((a, b) => a + b, 0);
if (!OFERTAS.length || !HOSPEDES) throw new Error('as regras mudaram');

/** Enche a mochila pelo que vale mais por espaço, e vende uma vez no guichê do andar. */
function cabe(pilhas, grade) {
  const mochila = novaMochila(grade);
  let valor = 0;
  for (const p of pilhas.filter((o) => o.item.valor > 0 && !o.item.uso).sort((a, b) => b.item.valor / (b.item.largura * b.item.altura) - a.item.valor / (a.item.largura * a.item.altura)))
    valor += (p.n - guardar(mochila, { item: p.item, n: p.n })) * p.item.valor;
  return valor;
}
function expedicao(semente, primeira, desce, nivel, abre, brocas, lugar = 'hotel') {
  const doLugar = ANDARES_DO[lugar], fundura = (p) => profundidadeDo(andarEm(p));
  const r = R.sorteio(semente), rs = R.novosRecipientes(lugar), es = novosQuartos(lugar), andares = primeira ? [1] : doLugar;
  T.trancarQuartos(es, r, [], primeira);
  const trancados = new Set(es.filter((e) => e.tranca).map((e) => e.quarto.numero));
  const livres = rs.filter((x) => !trancados.has(x.quarto) && !(primeira && FORA_DO_COMECO.has(x.area)));
  T.esconderChaves(livres, r, andares);
  R.espalharLoot(livres, r, doLugar[0], ...(primeira ? [R.NO_COMECO.itens, R.NO_COMECO.comuns] : []));
  if (!primeira) for (const a of doLugar.slice(1)) R.espalharLoot(livres, r, a);
  T.encherTrancados(rs, es, r);
  F.encherFundo(rs, r, true, lugar);
  const chaves = { A: 0, S: 0, 'S+': 0 }, ganho = { 1: 0, 2: 0, 3: 0 };
  let gastas = 0;
  for (const andar of [1, 2, 3].slice(0, desce + 1)) {
    const achado = [];
    for (const x of livres) if (fundura({ z: x.caixa.z0 }) === andar && r() < abre) for (const p of x.grade.pilhas) {
      const n = ['A', 'S', 'S+'].find((k) => p.item === T.ITEM_CHAVE[k]);
      if (n) chaves[n]++; else achado.push(p);
    }
    const n = ['A', 'S', 'S+'][andar - 1];
    for (const e of es) if (e.tranca === n && fundura(e.quarto.porta) === andar && chaves[n] > 0) {
      chaves[n]--;
      for (const x of rs) if (x.quarto === e.quarto.numero) {
        if (x.tipo === 'cofre') { if (gastas >= brocas) continue; gastas++; }
        achado.push(...x.grade.pilhas);
      }
    }
    // o cofre final não gasta broca, só o tempo de achar o bilhete
    if (andar === 3) achado.push(...rs.find((x) => x.tipo === (lugar === 'hotel' ? 'cofreFinal' : 'gavetaFinal')).grade.pilhas);
    ganho[andar] = cabe(achado, GRADE[nivel]);
  }
  return { ganho, gastas };
}

const mediana = (l) => { const o = [...l].sort((a, b) => a - b); return o[Math.floor(o.length / 2)] ?? 0; };
const parte = (l, p) => [...l].sort((a, b) => a - b)[Math.floor(l.length * p)];
const N = 250, MAXIMO = 60;
if (parteDaqui === 'rendas') console.log(`conjuntos sem arma de fogo: C ${conjunto('C')}, B ${conjunto('B')}, A ${conjunto('A')}\n`);
const renda = (nome, primeira, desce, nivel, brocas, lugar) => {
  const v = Array.from({ length: 1500 }, (_, s) => { const { ganho, gastas } = expedicao(s, primeira, desce, nivel, 0.55, brocas, lugar); return ganho[1] + ganho[2] + ganho[3] - gastas * T.PRECO_DA_BROCA; });
  console.log(`${nome.padEnd(34)} mediana ${mediana(v)}, 10% melhores ${parte(v, 0.9)}, média ${Math.round(v.reduce((a, b) => a + b) / v.length)}`);
};
if (parteDaqui === 'rendas') {
  renda('primeira expedição, kit', true, 0, 'Kit', 0);
  renda('só a entrada, kit', false, 0, 'Kit', 0);
  renda('só a entrada, C, 1 broca', false, 0, 'C', 1);
  renda('entrada e meio, C, 1 broca', false, 1, 'C', 1);
  renda('entrada e meio, B, 2 brocas', false, 1, 'B', 2);
  renda('entrada e meio, A, 2 brocas', false, 1, 'A', 2);
  renda('até o fundo, B, 2 brocas', false, 2, 'B', 2);
  renda('até o fundo, A, 2 brocas', false, 2, 'A', 2);
}

if (parteDaqui === 'hospital') {
  renda('hospital, só o térreo, B, 2 brocas', false, 0, 'B', 2, 'hospital');
  renda('hospital, até as alas, B, 2 brocas', false, 1, 'B', 2, 'hospital');
  renda('hospital, até as alas, A, 2 brocas', false, 1, 'A', 2, 'hospital');
  renda('hospital, até o topo, A, 2 brocas', false, 2, 'A', 2, 'hospital');
}

for (const [nome, p] of Object.entries(PERFIS).filter(([n]) => n === parteDaqui)) {
  const marcos = { C: [], B: [], A: [], fundo: [] };
  let mortes = 0, idas = 0;
  for (let j = 0; j < N; j++) {
    const r = R.sorteio(9000 + j);
    let nivel = 0, dinheiro = 0;
    for (let e = 1; e <= MAXIMO && marcos.fundo[j] === undefined; e++) {
      const desce = e === 1 || nivel < p.desce ? 0 : nivel < 3 ? 1 : 2, brocas = nivel && dinheiro > 3000 ? 1 : 0;
      const { ganho, gastas } = expedicao(j * 1000 + e, e === 1, desce, NIVEIS[nivel], p.abre, brocas);
      idas++;
      dinheiro -= brocas * T.PRECO_DA_BROCA * (gastas ? 1 : 0);
      const morre = r() < RISCO[0] * p.risco || (desce && r() < RISCO[nivel >= 2 ? 0 : 1] * p.risco) || (desce > 1 && r() < RISCO[1] * p.risco);
      // na morte, o equipamento em uso se perde: compra de novo o mesmo nível, se puder
      if (morre) { mortes++; const n = NIVEIS[nivel]; if (nivel) { if (dinheiro >= conjunto(n)) dinheiro -= conjunto(n); else nivel--; } continue; }
      if (desce > 1) marcos.fundo[j] = e;
      dinheiro += ganho[1] + ganho[2] + ganho[3];
      while (nivel < 3 && dinheiro >= conjunto(NIVEIS[nivel + 1])) { nivel++; dinheiro -= conjunto(NIVEIS[nivel]); (marcos[NIVEIS[nivel]][j] === undefined) && (marcos[NIVEIS[nivel]][j] = e); }
    }
  }
  const conta = (n) => { const l = Array.from({ length: N }, (_, j) => marcos[n][j] ?? 999); const v = mediana(l); return v > MAXIMO ? `mais de ${MAXIMO}` : v; };
  console.log(`${nome.padEnd(10)} conjunto C na ${conta('C')}ª, B na ${conta('B')}ª, A na ${conta('A')}ª, volta do fundo na ${conta('fundo')}ª; morre em ${Math.round((100 * mortes) / idas)}% das idas`);
}
await servidor.close();

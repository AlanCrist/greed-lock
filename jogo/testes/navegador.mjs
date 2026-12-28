// Abre o jogo no Chrome, ou no Firefox com NAVEGADOR=firefox, sem janela. Joga um roteiro curto, tira fotos e mede o tempo de quadro.
import { mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';

// `roteiro`, `loot`, `coleta`, `aparencia`, `perigo`, `ciclo`, `descer`, `tesouros`, `armas`, `hotel`, `fundo`, `hospital`, `alas`, `topo`, `opcoes`, `casa`, `telefone` ou `medir` roda só uma das partes
const parte = process.argv[2];
const roda = (nome) => !parte || parte === nome;

const raiz = fileURLToPath(new URL('..', import.meta.url));
// IDIOMA=en joga a mesma parte em inglês e lista o que apareceu sem tradução; as conferências que leem textos em português falham
const ingles = process.env.IDIOMA === 'en';
const saida = `${raiz}testes/saida${ingles ? '-en' : ''}`;
mkdirSync(saida, { recursive: true });
const servidor = await createServer({ root: raiz, server: { port: 5199, strictPort: false }, logLevel: 'error' });
await servidor.listen();
const firefox = process.env.NAVEGADOR === 'firefox';
// o Firefox do Ubuntu (snap) não enxerga /tmp: o perfil descartável fica aqui
const perfil = `${saida}/perfil-firefox-${parte ?? 'tudo'}-${process.pid}`;
if (firefox) { rmSync(perfil, { recursive: true, force: true }); mkdirSync(perfil); }
const navegador = await puppeteer.launch(firefox ? { browser: 'firefox', handleSIGTERM: false, handleSIGINT: false,  executablePath: process.env.FIREFOX ?? '/bin/firefox', headless: true, userDataDir: perfil } : {
  handleSIGTERM: false, handleSIGINT: false,
  executablePath: process.env.CHROME ?? '/bin/google-chrome', headless: true,
  ignoreDefaultArgs: ['--disable-gpu'],
  args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--no-first-run'],
});
// interrompido, fecha o navegador: o Firefox do snap não aceita ser encerrado por fora
for (const sinal of ['SIGTERM', 'SIGINT']) {
  process.removeAllListeners(sinal); // o Vite sairia antes de o navegador fechar
  process.once(sinal, () => { void navegador.close().finally(() => { console.log('interrompido: navegador fechado'); process.exit(1); }); });
}
let falhas = 0;
const semTraducao = new Set();
const confere = (nome, ok, extra = '') => { console.log(`${ok ? 'ok   ' : 'FALHA'} ${nome} ${extra}`); if (!ok) falhas++; };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  const p = await navegador.newPage();
  const erros = [];
  p.on('pageerror', (e) => erros.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warn') erros.push(m.text()); });
  await p.setViewport({ width: 1280, height: 720 });
  // sem escolha do jogador, vale o idioma do navegador
  await p.evaluateOnNewDocument((l) => Object.defineProperty(navigator, 'language', { get: () => l }), ingles ? 'en-US' : 'pt-BR');
  p.on('console', (m) => { if (m.text().startsWith('sem tradução:')) semTraducao.add(m.text().slice(14)); });
  await p.goto(`${servidor.resolvedUrls.local[0]}?semente=7`, { waitUntil: 'load' });
  await p.waitForFunction('window.greedlock');
  await espera(500);
  await p.screenshot({ path: `${saida}/0-capa.png` });
  await p.click('#capa');
  await espera(500);
  const preso = await p.evaluate(() => greedlock.entrada.ativa);
  confere('clicar na capa prende o mouse e começa', preso);
  // o roteiro tira fotos, que atrasam os quadros: a escala fica fixa
  await p.evaluate(() => greedlock.fixarEscala(0));

  // os roteiros entram no 101, que esta semente tranca. A parte `tesouros` recarrega a página e o encontra trancado
  await p.evaluate(() => { const j = greedlock.jogo; for (const q of j.quartos) delete q.tranca; for (let i = j.recipientes.length - 1; i >= 0; i--) if (['cofre', 'bagagem'].includes(j.recipientes[i].tipo)) j.recipientes.splice(i, 1); });

  const foto = (n) => p.screenshot({ path: `${saida}/${n}.png` });
  const corpo = () => p.evaluate(() => ({ ...greedlock.jogo.corpo }));
  const quarto = (n) => p.evaluate((n) => { const { quarto, ...e } = greedlock.jogo.quartos.find((q) => q.quarto.numero === n); return e; }, n);
  const poe = async (x, z, giro, inclinacao = -0.08) => {
    await p.evaluate((x, z, g, i) => { const j = greedlock.jogo; j.corpo.x = x; j.corpo.z = z; j.ombro.giro = g; j.ombro.inclinacao = i; }, x, z, giro, inclinacao);
    await espera(900);
  };
  const segura = async (tecla, ms) => { await p.keyboard.down(tecla); await espera(ms); await p.keyboard.up(tecla); };

  // longe e parado, para não atrapalhar os roteiros que não são sobre ele
  const semInimigo = () => p.evaluate(() => { for (const i of greedlock.jogo.inimigos) Object.assign(i, { situacao: 'morto', z: -200, tempo: -1e9 }); greedlock.jogo.mudarDeAndar(); });

  if (roda('roteiro')) {
  await semInimigo();
  // um som em x = 2, z = -10, ouvido de perto olhando para cada lado, e de longe
  const som = await p.evaluate(async () => {
    const { posicionarOuvinte } = await import('/src/som.ts');
    const ouve = async (pos, dir) => {
      const c = new OfflineAudioContext(2, 8820, 44100);
      posicionarOuvinte(c.listener, pos, dir);
      const b = c.createBuffer(1, 8820, 44100);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.sin(i * 0.2) * 0.5;
      const f = new AudioBufferSourceNode(c, { buffer: b });
      f.connect(new PannerNode(c, { panningModel: 'HRTF', refDistance: 1.5, rolloffFactor: 1.3, positionX: 2, positionZ: -10 })).connect(c.destination);
      f.start();
      const r = await c.startRendering();
      return [0, 1].map((k) => Math.sqrt(r.getChannelData(k).slice(2000).reduce((s, v) => s + v * v, 0) / 6820));
    };
    const perto = { x: 0, y: 0, z: -10 };
    return { frente: await ouve(perto, { x: 0, y: 0, z: -1 }), costas: await ouve(perto, { x: 0, y: 0, z: 1 }), longe: await ouve({ x: 0, y: 0, z: 8 }, { x: 0, y: 0, z: -1 }) };
  });
  const txt = JSON.stringify(som, (_, v) => (typeof v === 'number' ? +v.toFixed(3) : v));
  confere('som à direita sai no fone direito', som.frente[1] > som.frente[0] * 1.2, txt);
  confere('ao virar de costas, passa para o esquerdo', som.costas[0] > som.costas[1] * 1.2);
  confere('de longe fica mais baixo', som.longe[0] + som.longe[1] < (som.frente[0] + som.frente[1]) / 2);
  // cada efeito gravado a 2 m, já com o nivelamento: o volume que se ouve, em dB
  const volumes = await p.evaluate(async () => {
    const { Som, posicionarOuvinte } = await import('/src/som.ts');
    const casos = {
      passo: (s) => s.passo(0, -2, 0.35), 'passo no piso duro': (s) => s.passo(0, -2, 0.35, 'ladrilho'), corrida: (s) => s.passo(0, -2, 1),
      'passo dele': (s) => s.passoDele('mensageiro', 0, -2, false), 'passo dele a 8 m': (s) => s.passoDele('mensageiro', 0, -8, false), 'passo dele atrás da parede': (s) => s.passoDele('mensageiro', 0, -5, false, false, true),
      porta: (s) => s.porta(0, -2, true), batida: (s) => s.batida(0, -2), item: (s) => s.item(0, -2), 'golpe no ar': (s) => s.golpeNoAr(0, -2),
      pancada: (s) => s.pancada(0, -2), dor: (s) => s.dor(0, -2), percebeu: (s) => s.percebeu(0, -2), prepara: (s) => s.prepara(0, -2), 'nível C': (s) => s.revelar('C'), 'nível S': (s) => s.revelar('S'), regra: (s) => s.regraQuebrada(), tiro: (s) => s.tiro(0, -2),
    };
    const r = {};
    for (const [nome, toca] of Object.entries(casos)) {
      const c = new OfflineAudioContext(2, 44100, 44100);
      posicionarOuvinte(c.listener, { x: 0, y: 1.6, z: 0 }, { x: 0, y: 0, z: -1 });
      const s = new Som(() => true);
      s.montar(c); toca(s);
      const b = await c.startRendering();
      const d = b.getChannelData(0), e = b.getChannelData(1);
      // o trecho de 50 ms mais forte é o que o ouvido compara
      let maior = 0;
      for (let i = 0; i + 2205 < d.length; i += 1100) { let v = 0; for (let k = i; k < i + 2205; k++) v += d[k] * d[k] + e[k] * e[k]; maior = Math.max(maior, v / 4410); }
      r[nome] = +(10 * Math.log10(maior + 1e-12)).toFixed(1);
    }
    return r;
  });
  console.log('      volumes (dB):', Object.entries(volumes).map(([k, v]) => `${k} ${v}`).join(', '));
  confere('o tiro é o mais alto, mas não destoa: até 12 dB acima da pancada, da batida e da porta', ['pancada', 'batida', 'porta'].every((k) => volumes.tiro > volumes[k] - 1 && volumes.tiro - volumes[k] < 12));
  confere('o passo dele se ouve de longe e atrás da parede', volumes['passo dele a 8 m'] > volumes.tiro - 32 && volumes['passo dele'] > volumes['passo dele a 8 m'] + 4 && volumes['passo dele atrás da parede'] < volumes['passo dele']);
  // a música toca onde deve, falha no atento e para no auge
  const toca = (qual) => p.waitForFunction((q) => (greedlock.som.tocando ?? '') === q, { timeout: 8000 }, qual).then(() => true, () => false);
  confere('no hotel calmo toca a valsa', await toca('valsa'));
  await p.evaluate(() => Object.defineProperty(greedlock.jogo, 'nivel', { configurable: true, get: () => 'auge' }));
  confere('no auge, a música para', await toca(''));
  await p.evaluate(() => { delete greedlock.jogo.nivel; });
  confere('e volta quando o lugar se acalma', await toca('valsa'));
  await foto('1-saguao');
  const a = await corpo();
  await segura('KeyW', 1000);
  const b = await corpo();
  confere('W anda para a frente', a.z - b.z > 1.2, `${(a.z - b.z).toFixed(2)} m`);
  await p.keyboard.down('ShiftLeft');
  await segura('KeyW', 900);
  const c = await corpo();
  confere('Shift corre e gasta fôlego', b.z - c.z > a.z - b.z && c.folego < 1, `${(b.z - c.z).toFixed(2)} m, fôlego ${c.folego.toFixed(2)}`);
  await foto('2-folego');
  await p.keyboard.up('ShiftLeft');

  await poe(-1.6, 4.6, 1.1); await foto('3-recepcao');
  await poe(3, 4.6, -0.9); await foto('4-escada');
  await poe(0, -1.5, 0); await foto('5-corredor');

  await poe(-1.3, -4.2, Math.PI / 2);
  confere('aparece o convite da porta', (await p.$eval('#acao', (e) => e.textContent)).includes('101'));
  await segura('KeyW', 900);
  confere('porta fechada barra', (await corpo()).x > -2);
  await foto('6-porta');
  await p.keyboard.press('KeyE'); await espera(900);
  confere('E abre a porta', (await quarto(101)).abertura === 1);
  await foto('7-porta-aberta');
  await segura('KeyW', 1400);
  confere('entrou no 101', (await quarto(101)).dentro);
  await foto('8-quarto');
  await poe(-3.2, -4.2, -Math.PI / 2);
  await segura('KeyW', 1600);
  await p.waitForFunction(() => !greedlock.jogo.quartos[0].dentro, { timeout: 3000 }).catch(() => {});
  const fora = await quarto(101);
  confere('saiu e a visita contou', !fora.dentro && fora.visitas === 1, JSON.stringify(fora));
  await poe(-1.2, -4.2, Math.PI / 2);
  await p.keyboard.press('KeyE'); await espera(900);
  confere('E fecha a porta', (await quarto(101)).abertura === 0);
  await poe(0.6, -2.6, 0.75, -0.35); await foto('9-luz-sob-a-porta');
  await poe(-1.2, -4.2, Math.PI / 2);
  await p.keyboard.press('KeyE'); await espera(900);
  await segura('KeyW', 1400); await foto('10-quarto-arrumado');

  await poe(0, -8, 0);
  await p.keyboard.press('KeyQ'); await p.keyboard.press('KeyC'); await espera(800);
  confere('um toque em C agacha e mantém', (await corpo()).agachado);
  await foto('11-agachado-outro-ombro');
  // espera o resultado, e não um tempo fixo: um quadro lento não é um toque perdido
  const fica = (v) => p.waitForFunction((v) => greedlock.jogo.corpo.agachado === v, { timeout: 4000 }, v).then(() => true, () => false);
  let certos = 0;
  for (let i = 0; i < 20; i++) { await p.keyboard.press('KeyC'); if (await fica(i % 2 === 1)) certos++; }
  confere('C alterna a cada toque', certos === 20, `${certos} de 20`);
  await p.keyboard.press('ShiftLeft');
  confere('Shift também levanta', await fica(false));
  }

  if (roda('loot')) {
    await semInimigo();
    await p.evaluate(() => { greedlock.jogo.jogador.mochila.pilhas = []; });
    // espera o painel mudar, e não um tempo fixo: um quadro lento atrasa tudo
    const tecla = async (t) => {
      const antes = await p.evaluate(() => greedlock.jogo.painelAberto);
      await p.keyboard.press(t);
      await p.waitForFunction((a) => greedlock.jogo.painelAberto !== a && greedlock.jogo.painelAberto === !document.pointerLockElement, { timeout: 4000 }, antes);
      await espera(100);
    };
    const estado = () => p.evaluate(() => { const j = greedlock.jogo; return {
      painel: j.painelAberto, aberto: j.aberto?.tipo, naoVistos: j.aberto?.ocultos.length, noRecipiente: j.aberto?.grade.pilhas.length,
      pilhas: j.jogador.mochila.pilhas.map((q) => [q.item.id, q.n, q.x, q.y]), grade: [j.jogador.mochila.largura, j.jogador.mochila.altura],
      corpo: j.jogador.equipado.corpo.nivel, fogo: j.jogador.equipado.fogo?.nivel, chao: j.recipientes.filter((q) => q.tipo === 'chao').map((q) => q.grade.pilhas.length), aviso: j.aviso.texto }; });
    const aponta = async (seletor, fx = 0.5, fy = 0.5) => {
      const [x, y] = await p.evaluate((s, fx, fy) => { const b = document.querySelector(s).getBoundingClientRect(); return [b.left + b.width * fx, b.top + b.height * fy]; }, seletor, fx, fy);
      await p.mouse.move(x, y);
    };
    const casa = async (x, y) => { const [l, a] = (await estado()).grade; await aponta('#grade-mochila', (x + 0.5) / l, (y + 0.5) / a); };
    const la = async (x, y) => { const [l, a] = await p.evaluate(() => [greedlock.jogo.aberto.grade.largura, greedlock.jogo.aberto.grade.altura]); await aponta('#grade-recipiente', (x + 0.5) / l, (y + 0.5) / a); };
    const primeiro = () => p.evaluate(() => { const q = greedlock.jogo.aberto.grade.pilhas[0]; return [q.x, q.y]; });
    const pronto = () => p.waitForFunction(() => greedlock.jogo.aberto?.conferido, { timeout: 8000 });
    const clica = async (button = 'left') => { await p.mouse.down({ button }); await espera(60); await p.mouse.up({ button }); await espera(120); };
    const duplo = async () => { for (let i = 0; i < 2; i++) { await p.mouse.down(); await p.mouse.up(); } await espera(150); };
    const arrasta = async (de, para) => { await de(); await p.mouse.down(); await espera(60); await para(); await espera(120); await p.mouse.up(); await espera(120); };

    // conteúdo conhecido no guarda-roupa do 101
    await p.evaluate(async () => {
      const { CATALOGO, peca } = await import('/src/regras/itens.ts');
      const i = (id) => CATALOGO.find((c) => c.id === id);
      const j = greedlock.jogo;
      const enche = (tipo, itens) => {
        const q = j.recipientes.find((o) => o.tipo === tipo && o.quarto === 101);
        q.grade.pilhas = itens.map(([item, x, y, n = 1]) => ({ item, n, x, y }));
        q.ocultos = [...q.grade.pilhas];
      };
      enche('guardaRoupa', [[i('Roupão/De seda do proprietário'), 0, 0], [i('Toalha/Branca'), 3, 0, 2], [peca('corpo', 'A'), 5, 1]]);
      enche('criadoMudo', [[i('Joia esquecida/Tiara da última festa'), 0, 0], [peca('mochila', 'B'), 1, 0], [peca('fogo', 'C'), 0, 2]]);
      enche('frigobar', []);
      j.quartos[0].aberta = true;
    });
    await foto('20-hud');
    await poe(-4.6, -2.7, Math.PI);
    { const convite = await p.$eval('#acao', (e) => e.textContent); confere('aparece o convite de vasculhar e de esconder-se', convite.includes('Vasculhar') && convite.includes('esconder-se')); }
    await tecla('KeyE'); await espera(250);
    let e = await estado();
    confere('E abre, e os itens ficam cobertos', e.painel && e.aberto === 'guardaRoupa' && e.naoVistos > 0 && (await p.$$('.oculto')).length > 0);
    await foto('28-vasculhando');
    await la(5, 2); await duplo();
    confere('não dá para pegar um item coberto', (await estado()).pilhas.length === 0);
    await pronto(); await espera(150);
    confere('os três itens aparecem', (await p.$$('.oculto')).length === 0 && (await p.$$('#achados .item')).length === 3);
    await la(0, 0); await clica(); await espera(500);
    confere('um clique só não pega', (await estado()).noRecipiente === 3);
    await foto('21-guarda-roupa');
    await duplo();
    e = await estado();
    confere('duplo clique pega', e.pilhas.length === 1 && e.noRecipiente === 2, JSON.stringify(e.pilhas));
    await arrasta(() => la(3, 0), () => casa(3, 4));
    e = await estado();
    confere('arrastar põe no espaço escolhido', e.pilhas.some((q) => q[0] === 'Toalha/Branca' && q[2] === 3 && q[3] === 4), JSON.stringify(e.pilhas));
    await la(5, 1); await duplo();
    await arrasta(() => casa(1, 1), () => casa(5, 1));
    e = await estado();
    confere('arrastar muda de lugar dentro da mochila', e.pilhas.some((q) => q[0].startsWith('Roupão') && q[2] === 4 && q[3] === 0), JSON.stringify(e.pilhas));
    const arma = e.pilhas.find((q) => q[0] === 'peca/corpo/A');
    await casa(arma[2], arma[3]); await duplo();
    e = await estado();
    confere('duplo clique equipa, e a antiga volta para a mochila', e.corpo === 'A' && e.pilhas.some((q) => q[0] === 'peca/corpo/Kit'));
    const velha = e.pilhas.find((q) => q[0] === 'peca/corpo/Kit');
    await casa(velha[2], velha[3]); await clica('right');
    confere('botão direito devolve ao recipiente', (await estado()).noRecipiente === 1);
    await segura('KeyW', 100); await segura('KeyS', 1300);
    confere('afastar-se fecha o painel', !(await estado()).painel);

    await poe(-5.8, -4.5, Math.PI / 2);
    await tecla('KeyE');
    await pronto();
    for (let i = 0; i < 3; i++) { await espera(150); await la(...await primeiro()); await duplo(); }
    e = await estado();
    const nova = e.pilhas.find((q) => q[0] === 'peca/mochila/B');
    await arrasta(() => casa(nova[2], nova[3]), () => aponta('[data-classe="mochila"]'));
    e = await estado();
    confere('a mochila achada aumenta a grade', e.grade.join() === '7,6', e.grade.join('×'));
    const fogo = e.pilhas.find((q) => q[0] === 'peca/fogo/C');
    await casa(fogo[2], fogo[3]); await duplo();
    await p.keyboard.press('Digit2');
    confere('2 escolhe a arma de fogo achada', (await estado()).fogo === 'C' && await p.waitForFunction(() => document.querySelector('#arma').textContent.includes('0 / 0'), { timeout: 4000 }).then(() => true, () => false), JSON.stringify(await p.$eval('#arma', (x) => x.textContent)));
    await casa(0, 0); await foto('22-mochila-cheia');
    // loot, mochila e equipamento com conteúdo conhecido, para arrastar
    await tecla('KeyE');
    await p.evaluate(async () => {
      const { CATALOGO, peca } = await import('/src/regras/itens.ts');
      const i = (id) => CATALOGO.find((c) => c.id === id);
      const m = greedlock.jogo.jogador.mochila;
      m.pilhas = [{ item: i('Roupão/Branco'), n: 1, x: 0, y: 0 }, { item: i('Sabonete/Lavanda'), n: 2, x: 3, y: 0 }, { item: i('Sabonete/Rosas'), n: 1, x: 4, y: 1 }, { item: peca('corpo', 'C'), n: 1, x: 6, y: 0 }];
      const g = greedlock.jogo.recipientes.find((q) => q.tipo === 'criadoMudo' && q.quarto === 101).grade;
      g.pilhas = [{ item: i('Rádio/De madeira'), n: 1, x: 0, y: 0 }, { item: peca('protecao', 'B'), n: 1, x: 2, y: 0 }];
    });
    await tecla('KeyE');
    const onde = async (id) => (await estado()).pilhas.find((q) => q[0] === id)?.slice(1).join();
    const borda = () => p.$eval('#fantasma', (x) => x.style.borderColor);
    await casa(0, 0); await p.mouse.down(); await casa(3, 0); await espera(200);
    confere('borda verde quando cabe', (await borda()) === 'rgb(61, 220, 104)', await borda());
    await foto('29-verde');
    await p.mouse.up(); await espera(150);
    confere('sobrepor troca os itens de lugar', (await onde('Roupão/Branco')) === '1,3,0' && (await onde('Sabonete/Lavanda')) === '2,0,0' && (await onde('Sabonete/Rosas')) === '1,1,1');
    await casa(0, 0); await p.mouse.down(); await casa(3, 0); await espera(200);
    confere('borda vermelha quando não cabe', (await borda()) === 'rgb(255, 59, 59)', await borda());
    await foto('30-vermelho');
    await p.mouse.up(); await espera(150);
    confere('no vermelho nada acontece', (await onde('Sabonete/Lavanda')) === '2,0,0' && (await onde('Roupão/Branco')) === '1,3,0');
    const usa = (c) => p.evaluate((c) => greedlock.jogo.jogador.equipado[c].nivel, c);
    await arrasta(() => casa(6, 1), () => aponta('[data-classe="corpo"]'));
    confere('arrastar sobre o equipado troca', (await usa('corpo')) === 'C' && (await onde('peca/corpo/A')) === '1,6,0');
    await arrasta(() => aponta('[data-classe="corpo"]'), () => casa(6, 1));
    confere('arrastar o equipado sobre outro também troca', (await usa('corpo')) === 'A' && (await onde('peca/corpo/C')) === '1,6,0');
    await arrasta(() => la(2, 0), () => aponta('[data-classe="protecao"]'));
    confere('troca direto do loot para o corpo', (await usa('protecao')) === 'B' && (await estado()).noRecipiente === 2);
    const fora = () => p.mouse.move(1280 * 0.36, 30);
    const certeza = (tem) => p.waitForFunction((t) => !!document.querySelector('#certeza') === t, { timeout: 4000 }, tem).then(() => true, () => false);
    const responde = async (qual) => { await certeza(true); await aponta(`[data-resposta="${qual}"]`); await clica(); return certeza(false); };
    await arrasta(() => casa(1, 1), fora);
    confere('fora dos quadros pede confirmação', (await certeza(true)) && (await onde('Sabonete/Rosas')) === '1,1,1');
    await foto('31-limbo');
    await responde('nao'); await casa(1, 1); await p.mouse.down(); await casa(2, 2);
    const peso = await p.evaluate(() => new Promise((fim) => { const t = []; let u = performance.now(); const f = () => { const n = performance.now(); t.push(n - u); u = n; if (t.length < 90) requestAnimationFrame(f); else fim(t.reduce((a, b) => a + b) / t.length); }; requestAnimationFrame(f); }));
    console.log(`      arrastando: ${peso.toFixed(1)} ms por quadro`);
    await fora(); await espera(100); await p.mouse.up();
    confere('cancelar mantém o item', (await responde('nao')) && (await onde('Sabonete/Rosas')) === '1,1,1');
    await arrasta(() => casa(1, 1), fora); await responde('sim');
    confere('confirmar joga no limbo', (await onde('Sabonete/Rosas')) === undefined && (await estado()).chao.length === 0);
    await arrasta(() => la(0, 0), fora); await responde('sim');
    confere('do loot também vai para o limbo', (await estado()).noRecipiente === 1);
    await tecla('KeyE');

    await poe(-5.9, -1.95, Math.PI / 2 + 0.3);
    await tecla('KeyE'); await pronto(); await espera(150);
    confere('frigobar vazio avisa', (await p.$eval('#achados', (x) => x.textContent)).includes('Vazio'));
    await foto('23-frigobar');
    await tecla('Tab'); await espera(200);

    await poe(-4, -4.6, Math.PI / 2);
    await tecla('Tab'); await espera(200);
    const alguma = (await estado()).pilhas[0];
    await casa(alguma[2], alguma[3]); await clica('right');
    await tecla('Tab'); await espera(400);
    confere('largar deixa um monte no chão', (await estado()).chao.join() === '1');
    await poe(-3.3, -4.6, Math.PI / 2); await foto('24-chao');
    await tecla('KeyE'); await espera(300);
    await la(...await primeiro()); await duplo(); await tecla('KeyE'); await espera(300);
    confere('pegar de volta some com o monte', (await estado()).chao.length === 0);

    await poe(-3.7, 4, Math.PI / 2 ); await tecla('KeyE'); await espera(700); await foto('25-balcao'); await tecla('KeyE');
    await poe(-3.9, 8.7, 2 ); await tecla('KeyE'); await espera(700); await foto('26-carrinho'); await tecla('KeyE');
    await poe(0, -5, 0); await p.keyboard.press('KeyM'); await espera(300); await foto('27-mapa'); await p.keyboard.press('KeyM');
  }

  if (roda('perigo')) {
    const quando = (f, ms = 8000) => p.waitForFunction(f, { timeout: ms }).then(() => true, () => false);
    const le = (f) => p.evaluate(f);
    const cena = (o) => p.evaluate((o) => {
      const j = greedlock.jogo, i = j.inimigo;
      Object.assign(j.corpo, { vx: 0, vz: 0, folego: 1, exausto: false }, o.corpo);
      if (o.giro !== undefined) j.ombro.giro = o.giro;
      Object.assign(i, { situacao: 'ronda', suspeita: 0, espera: 0, rota: [], refazer: 0, tempo: 0, saude: 40 }, o.dele);
      Object.assign(j.jogador, { saude: 100 }, o.jogador);
      if (o.atencao) Object.assign(j.atencao, o.atencao);
    }, o);
    const clica = async (button = 'left') => { await p.mouse.down({ button }); await p.mouse.up({ button }); };

    await cena({ corpo: { x: 0, z: -4 }, giro: 0, dele: { x: 0, z: -10, giro: Math.PI, espera: 60 } });
    await foto('40-mensageiro-ronda');
    confere('ele percebe o jogador à frente', await quando(() => greedlock.jogo.inimigo.situacao === 'persegue'));
    confere('ergue o braço antes de bater', await quando(() => greedlock.jogo.inimigo.situacao === 'prepara' && greedlock.jogo.inimigo.tempo < 0.3));
    await foto('41-prepara');
    confere('quem fica parado leva 12 de dano', await quando(() => greedlock.jogo.jogador.saude < 100) && (await le(() => greedlock.jogo.jogador.saude)) === 88);
    await foto('42-ferido');

    // esquiva para trás no aviso: sem dano
    await cena({ corpo: { x: 0, z: -4 }, giro: 0, dele: { x: 0, z: -5.4, giro: Math.PI, situacao: 'persegue' } });
    await quando(() => greedlock.jogo.inimigo.situacao === 'prepara' && greedlock.jogo.inimigo.tempo < 0.4);
    await p.keyboard.press('Space');
    await quando(() => greedlock.jogo.inimigo.situacao === 'recupera');
    confere('Espaço esquiva do golpe', (await le(() => greedlock.jogo.jogador.saude)) === 100, `a ${(await le(() => Math.hypot(greedlock.jogo.corpo.x - greedlock.jogo.inimigo.x, greedlock.jogo.corpo.z - greedlock.jogo.inimigo.z))).toFixed(1)} m`);

    await cena({ corpo: { x: 0, z: -4 }, giro: 0, dele: { x: 0, z: -5.1, giro: 0, situacao: 'atordoado', tempo: 60 } });
    await clica(); await quando(() => greedlock.jogo.luta.golpe > 0 && greedlock.jogo.luta.golpe < 0.36);
    await foto('43-golpe');
    confere('o golpe tira 10 com o kit', await quando(() => greedlock.jogo.inimigo.saude === 30));
    for (let k = 0; k < 3; k++) {
      await quando(() => greedlock.jogo.luta.golpe === 0);
      await le(() => { greedlock.jogo.corpo.folego = 1; Object.assign(greedlock.jogo.inimigo, { x: greedlock.jogo.corpo.x, z: greedlock.jogo.corpo.z - 1.1, situacao: 'atordoado', tempo: 60 }); });
      await clica(); await quando(() => greedlock.jogo.luta.bateu);
    }
    confere('quatro golpes o vencem, e ele deixa as malas', (await le(() => greedlock.jogo.inimigo.situacao)) === 'morto' && (await le(() => greedlock.jogo.recipientes.some((q) => q.tipo === 'malas'))));
    await espera(900);
    await le(() => { const j = greedlock.jogo, m = j.recipientes.find((q) => q.tipo === 'malas').caixa; const x = (m.x0 + m.x1) / 2, z = (m.z0 + m.z1) / 2; Object.assign(j.corpo, { x: x - 0.7, z: z + 0.8 }); j.ombro.giro = 0; j.ombro.inclinacao = -0.5; });
    await espera(400); await foto('44-vencido');
    await p.keyboard.press('KeyE'); await quando(() => greedlock.jogo.aberto?.conferido);
    confere('as malas têm loot', (await le(() => greedlock.jogo.aberto?.tipo)) === 'malas' && (await le(() => greedlock.jogo.aberto.grade.pilhas.length)) > 0);
    await foto('45-malas'); await p.keyboard.press('KeyE');

    await cena({ corpo: { x: 0, z: -3 }, dele: { situacao: 'morto' }, jogador: { saude: 40 } });
    await p.keyboard.press('Digit3');
    confere('3 usa o curativo do kit: 50 de saúde', await quando(() => greedlock.jogo.jogador.saude === 90) && (await p.$eval('#atalhos', (e) => e.textContent)).includes('×'));

    await p.evaluate(async () => { const { peca } = await import('/src/regras/itens.ts'); const j = greedlock.jogo.jogador; j.equipado.fogo = peca('fogo', 'C'); j.tiros = 6; });
    await cena({ corpo: { x: 0, z: -2 }, giro: 0, dele: { x: 0.35, z: -9, giro: 0, espera: 60 } });
    await p.keyboard.press('Digit2'); await p.mouse.down({ button: 'right' }); await espera(700);
    await le(() => { const j = greedlock.jogo, c = j.ombro.camera.position, i = j.inimigo; j.ombro.giro = Math.atan2(-(i.x - c.x), -(i.z - c.z)); j.ombro.inclinacao = -0.06; });
    await espera(300); await foto('46-mira');
    await clica();
    confere('um tiro da Garrucha fere, mas não derruba (30 contra 40)', await quando(() => greedlock.jogo.inimigo.saude === 10) && (await le(() => greedlock.jogo.jogador.tiros)) === 5);
    await quando(() => greedlock.jogo.luta.tiro === 0);
    await le(() => { const j = greedlock.jogo, c = j.ombro.camera.position, i = j.inimigo; j.ombro.giro = Math.atan2(-(i.x - c.x), -(i.z - c.z)); }); await espera(120);
    await clica();
    confere('o segundo derruba', await quando(() => greedlock.jogo.inimigo.situacao === 'morto') && (await le(() => greedlock.jogo.jogador.tiros)) === 4);
    await p.mouse.up({ button: 'right' }); await p.keyboard.press('Digit1');

    // esconderijo
    await le(() => { greedlock.jogo.quartos[0].aberta = true; });
    await cena({ corpo: { x: -4.6, z: -2.7 }, giro: Math.PI, dele: { situacao: 'morto', z: -60 } }); await espera(500);
    await p.keyboard.down('KeyE');
    confere('segurar E no guarda-roupa esconde', await quando(() => greedlock.jogo.escondido)); await p.keyboard.up('KeyE');
    await espera(300); await foto('47-escondido');
    await p.keyboard.press('KeyE');
    confere('E sai', await quando(() => !greedlock.jogo.escondido));

    // armários de serviço: um toque basta
    for (const [n, x, z, g] of [['54-armario-corredor', 0.6, -7, -Math.PI / 2], ['55-armario-saguao', -3.3, 1.4, 0], ['56-armario-fundo', 0.9, -25.8, 0]]) {
      await cena({ corpo: { x, z }, giro: g, dele: { situacao: 'morto', z: -60 } }); await espera(600); await foto(n);
      await p.keyboard.press('KeyE');
      confere(`esconde-se no armário (${n.slice(11)})`, await quando(() => greedlock.jogo.escondido?.tipo === 'armario')); await espera(250);
      await foto(`${n}-dentro`); await p.keyboard.press('KeyE'); await quando(() => !greedlock.jogo.escondido);
    }

    // as duas regras
    await cena({ corpo: { x: 0, z: -2 }, giro: 0, dele: { situacao: 'morto', z: -60 }, atencao: { base: 0, pico: 0, sanidade: 100, aviso: 0 } });
    await le(() => { for (const q of greedlock.jogo.quartos) { q.aberta = false; q.visitas = 0; } const rs = greedlock.jogo.recipientes; for (let k = rs.length; k--;) if (rs[k].tipo === 'malas') rs.splice(k, 1); }); await espera(500);
    await le(() => { const j = greedlock.jogo; Object.assign(j.corpo, { x: -1.2, z: -4.2 }); }); await espera(200);
    await p.keyboard.press('KeyE'); await espera(500);
    await le(() => { Object.assign(greedlock.jogo.corpo, { x: 0, z: 4 }); });
    confere('esquecer a porta aberta quebra a regra', await quando(() => greedlock.jogo.atencao.sanidade === 80));
    confere('e o lugar já fica atento, com o mapa falhando', await quando(() => document.querySelector('#mapa').dataset.estado === 'falha' && greedlock.jogo.nivelAntes === 'atento'));
    confere('a mensagem diz qual regra e qual porta', (await p.$eval('#regra', (e) => e.textContent)).includes('O 101 ficou aberto'));
    await foto('48-regra');
    await le(() => { greedlock.jogo.quartos[0].visitas = 1; Object.assign(greedlock.jogo.corpo, { x: -4, z: -4.2 }); });
    confere('entrar de novo no mesmo quarto também', await quando(() => greedlock.jogo.atencao.sanidade === 46));
    confere('na segunda quebra, o mapa some', await quando(() => getComputedStyle(document.querySelector('#mapa')).opacity === '0'));
    confere('e a mensagem diz que voltou ao quarto', (await p.$eval('#regra', (e) => e.textContent)).includes('Você voltou ao 101'));
    await foto('53-sem-mapa');
    await p.evaluate(async () => { const { ITEM_CALMANTE } = await import('/src/regras/combate.ts'); const { guardar } = await import('/src/regras/mochila.ts'); guardar(greedlock.jogo.jogador.mochila, { item: ITEM_CALMANTE, n: 1 }); });
    await p.keyboard.press('Digit4');
    confere('4 toma o calmante: 35 de sanidade, e o mapa volta a falhar em vez de sumir', await quando(() => greedlock.jogo.atencao.sanidade === 81 && document.querySelector('#mapa').dataset.estado === 'falha'));

    // a batida: na porta do quarto dele, aparece; na do vizinho, não
    const bate = (z, giro) => p.evaluate((z, giro) => {
      const j = greedlock.jogo;
      for (const q of j.quartos) { q.aberta = false; q.abertura = 0; q.visitas = 0; }
      Object.assign(j.corpo, { x: -4.5, z: -4.2, vx: 0, vz: 0 }); j.ombro.giro = giro;
      Object.assign(j.inimigo, { situacao: 'ronda', suspeita: 0, espera: 0, saude: 40, x: -1.2, z, rota: [], refazer: 0, batendo: 0, volta: [{ x: -3.9, z }] });
    }, z, giro);
    await bate(-9.8, -Math.PI / 2); await quando(() => greedlock.jogo.inimigo.batendo > 0.6);
    confere('batida na porta do vizinho não aparece', await p.$eval('#batida', (e) => e.hidden));
    await bate(-4.2, -Math.PI / 2);
    confere('batida na minha porta aparece sobre ela', await quando(() => !document.querySelector('#batida').hidden && document.querySelector('#batida').dataset.lado === ''));
    await espera(150); await foto('57-toc');
    await bate(-4.2, 0);
    confere('de costas ou de lado, aponta o lado da porta', await quando(() => document.querySelector('#batida').dataset.lado === 'direita'));
    await espera(150); await foto('58-toc-lado');

    for (const [nome, base] of [['49-atento', 50], ['50-auge', 90]]) {
      await cena({ corpo: { x: 0, z: -0.5 }, giro: 0, dele: { situacao: 'morto', z: -60 }, atencao: { base, pico: 0, sanidade: 100, aviso: 0 } });
      await espera(3000); await foto(nome);
    }
    confere('no auge aparecem portas que não estavam ali', await le(() => greedlock.jogo.cenario.intrusas.visible));

    await cena({ corpo: { x: 0, z: -4 }, giro: 0, dele: { x: 0, z: -5.3, giro: Math.PI, situacao: 'persegue' }, jogador: { saude: 5 } });
    confere('sem saúde, morre', await quando(() => !greedlock.jogo.vivo));
    await espera(1300); await foto('51-morte');
    confere('a tela de morte aparece', await quando(() => !document.querySelector('#resumo').hidden && document.querySelector('#resumo').textContent.includes('Você morreu')));
    await foto('52-tela-de-morte');
  }

  if (roda('opcoes')) {
    const url = servidor.resolvedUrls.local[0], le = (f, ...a) => p.evaluate(f, ...a);
    const quando = (f) => p.waitForFunction(f, { timeout: 5000 }).then(() => true, () => false);
    const vai = async (extra = '') => { await p.goto(url + extra, { waitUntil: 'load' }); await p.waitForFunction('window.greedlock'); await espera(300); };
    const aba = (n) => p.click(`#ajustes nav button:nth-child(${n})`);
    const clica = (s) => p.click(`#ajustes ${s}`);
    const guardado = () => le(() => JSON.parse(localStorage.getItem('greedlock-opcoes') ?? '{}'));
    await le(() => localStorage.clear());
    await vai(); await p.click('#ajustar');
    confere('as opções abrem na capa, e o jogo não começa', await le(() => !document.querySelector('#ajustes').hidden && !greedlock.entrada.ativa));
    await p.screenshot({ path: `${saida}/300-opcoes-som.png` });
    await p.focus('[data-numero=musica]'); await p.keyboard.press('Home');
    confere('o volume vale na hora e fica gravado', (await guardado()).musica === 0 && await le(() => greedlock.opcoes.musica === 0));
    await aba(2); await p.screenshot({ path: `${saida}/301-opcoes-imagem.png` });
    await clica('[data-resolucao]'); await clica('[data-resolucao]'); confere('a resolução escolhida é a desenhada', await le(() => greedlock.renderer.getPixelRatio()) === 0.85); await clica('[data-resolucao]'); await clica('[data-resolucao]');
    await aba(3); await clica('[data-tecla=usar]'); await p.screenshot({ path: `${saida}/302-opcoes-teclas.png` }); await p.keyboard.press('KeyQ');
    confere('tecla ocupada: as duas trocam', await le(() => greedlock.opcoes.teclas.usar === 'KeyQ' && greedlock.opcoes.teclas.ombro === 'KeyE') && await le(() => document.querySelector('dt[data-tecla=usar]').textContent === 'Q'));
    await clica('[data-tecla=mapa]'); await p.keyboard.press('Escape'); confere('Esc desiste da troca, sem fechar a tela', await le(() => greedlock.opcoes.teclas.mapa === 'KeyM' && !document.querySelector('#ajustes').hidden));
    await aba(4); for (const c of ['legendas', 'menosLuzes', 'menosTremor', 'padroes', 'alternar']) await clica(`[data-chave=${c}]`);
    await clica('[data-textos]'); await p.screenshot({ path: `${saida}/303-opcoes-leitura.png` });
    for (const [l, a] of [[1024, 640], [1920, 1080]]) { await p.setViewport({ width: l, height: a }); for (const n of [2, 3, 4]) { await aba(n); const d = await le(() => { const r = document.querySelector('#ajustes'); return [r.scrollWidth - r.clientWidth, Math.max(...[...r.querySelectorAll('.linha')].map((x) => x.scrollWidth - x.clientWidth))]; }); confere(`aba ${n} cabe em ${l}×${a}`, d.every((x) => x <= 1), d.join()); } await p.screenshot({ path: `${saida}/304-opcoes-${l}.png` }); }
    await p.setViewport({ width: 1280, height: 720 }); await clica('[data-voltar]');
    await p.screenshot({ path: `${saida}/305-capa-grande.png` });

    // na garagem: a tecla nova abre, a antiga não
    await p.click('#capa main h1'); await quando(() => greedlock.entrada.ativa);
    const poe = (x, z, giro, inc = -0.2) => le((x, z, giro, inc) => { const j = greedlock.jogo; Object.assign(j.corpo, { x, z, vx: 0, vz: 0 }); j.ombro.giro = giro; j.ombro.inclinacao = inc; }, x, z, giro, inc);
    await poe(1.7, -2.4, 0); await espera(300);
    confere('o convite mostra a tecla nova', await le(() => document.querySelector('#acao kbd')?.textContent) === 'Q');
    await p.keyboard.press('KeyE'); await espera(150); const antes = await le(() => greedlock.jogo.painelAberto);
    await p.keyboard.press('KeyQ'); confere('só a tecla nova usa', !antes && await quando(() => greedlock.jogo.painelAberto)); await espera(300);
    await p.screenshot({ path: `${saida}/306-loja-letra-grande.png` });
    await p.keyboard.press('Tab'); await quando(() => greedlock.entrada.ativa && !greedlock.jogo.painelAberto && document.pointerLockElement); await espera(200);
    // alternar: um toque no portão basta, e um segundo toque desiste
    await poe(0, 3, Math.PI); await espera(200); await p.keyboard.press('KeyQ'); await espera(250); const indo = await le(() => greedlock.jogo.segurando > 0);
    await p.keyboard.press('KeyQ'); await espera(150); confere('alternar: um toque segura, e outro solta', indo && await le(() => greedlock.jogo.nome === 'garagem' && greedlock.jogo.segurando === 0));
    await p.keyboard.press('KeyQ'); confere('alternar: um toque abre o portão', await quando(() => greedlock.jogo.nome === 'hotel')); await espera(500);

    // no hotel: legendas com direção, letras grandes e o idioma travado
    await le(() => { for (const i of greedlock.jogo.inimigos) Object.assign(i, { situacao: 'morto', z: -900, tempo: -1e9 }); const c = greedlock.jogo.corpo; greedlock.jogo.ombro.giro = 0; greedlock.som.passoDele('mensageiro', c.x + 5, c.z + 1, false); greedlock.som.batida(c.x - 6, c.z, false); greedlock.som.chamada(); greedlock.som.passoDele('camareira', c.x + 40, c.z, false); });
    await espera(150); await p.screenshot({ path: `${saida}/307-legendas.png` });
    const ls = await le(() => [...document.querySelectorAll('#legendas div')].map((d) => [d.textContent, d.firstElementChild.style.transform]));
    confere('três legendas: a de longe não aparece', ls.length === 3, JSON.stringify(ls));
    confere('as setas apontam para os lados certos', parseFloat(ls[0]?.[1].slice(7)) > 1 && parseFloat(ls[1]?.[1].slice(7)) < -1 && !ls[2]?.[1]);
    confere('a legenda some', await quando(() => !document.querySelector('#legendas div')));
    await le(() => { greedlock.jogo.ombro.tranco(1); greedlock.jogo.atencao.sanidade = 20; }); await espera(200);
    confere('sem tremor nem balanço da câmera', Math.abs(await le(() => greedlock.jogo.ombro.camera.rotation.z)) < 1e-6);
    await p.screenshot({ path: `${saida}/309-hud-grande.png` });
    await p.keyboard.press('Escape'); await le(() => document.exitPointerLock()); await quando(() => !greedlock.entrada.ativa); await p.click('#ajustar'); await aba(2);
    confere('na expedição, o idioma não se troca', await le(() => document.querySelector('[data-idioma=en]').disabled)); await clica('[data-voltar]');

    // o idioma: troca na capa, recarrega e fica
    await vai('?semente=7'); await le(() => localStorage.removeItem('greedlock')); await vai(); await le(() => { const o = greedlock.opcoes; Object.assign(o, { textos: 0 }); greedlock.aplicarOpcoes(); });
    // a página só recarrega se o idioma mudar: em inglês, passa antes para o português
    if (ingles) { await p.click('#ajustar'); await aba(2); await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), clica('[data-idioma=pt]')]); await p.waitForFunction('window.greedlock'); await espera(400); }
    await p.click('#ajustar'); await aba(2); await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), clica('[data-idioma=en]')]); await p.waitForFunction('window.greedlock'); await espera(400);
    confere('o jogo volta em inglês', (await le(() => [document.documentElement.lang, document.querySelector('#convite').textContent].join())) === 'en,Click to enter the garage'); await p.screenshot({ path: `${saida}/310-capa-ingles.png` });
    await p.click('#ajustar'); for (const n of [1, 2, 3, 4]) { await aba(n); await espera(60); } await p.screenshot({ path: `${saida}/311-opcoes-ingles.png` }); await clica('[data-voltar]');
    await p.click('#capa main h1'); await quando(() => greedlock.entrada.ativa); await poe(1.7, -2.4, 0); await espera(200); await p.keyboard.press('KeyQ'); await espera(400); await p.screenshot({ path: `${saida}/312-loja-ingles.png` });
    confere('nada sem tradução', semTraducao.size === 0, [...semTraducao].join(' / '));
    await le(() => localStorage.clear()); await vai('?semente=7'); await p.click('#capa main h1'); await quando(() => greedlock.entrada.ativa);
  }

  if (roda('ciclo')) {
    const quando = (f, ms = 8000, ...a) => p.waitForFunction(f, { timeout: ms }, ...a).then(() => true, () => false);
    const le = (f, ...a) => p.evaluate(f, ...a);
    const vai = (x, z, giro) => le((x, z, g) => { const j = greedlock.jogo; Object.assign(j.corpo, { x, z, vx: 0, vz: 0 }); j.ombro.giro = g; j.ombro.inclinacao = -0.08; }, x, z, giro);
    const entra = async () => { await p.waitForFunction('window.greedlock'); await espera(1500); await p.click('#capa main h1'); return quando(() => greedlock.entrada.ativa); };
    const segurar = async (f, ms = 6000) => { await p.keyboard.down('KeyE'); const ok = await quando(f, ms); await p.keyboard.up('KeyE'); return ok; };
    const clicaEm = async (s) => { const c = await p.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, s); await p.mouse.move(...c); await espera(150); await p.mouse.down(); await p.mouse.up(); };
    const texto = (s) => p.$eval(s, (e) => e.textContent);
    // sem ?semente, começa na garagem e grava
    const url = servidor.resolvedUrls.local[0];
    await p.goto(url, { waitUntil: 'load' });
    confere('o jogo começa na garagem', await entra() && (await le(() => greedlock.jogo.nome)) === 'garagem');
    await le(() => greedlock.fixarEscala(0));
    await espera(600); await foto('60-garagem');
    await vai(-3.4, -1.2, Math.PI / 2); await espera(500);
    confere('convite do depósito', (await texto('#acao')).includes('depósito')); await foto('61-deposito');
    await vai(1.7, -2.4, 0); await espera(500); await p.keyboard.press('KeyE');
    confere('a loja abre', await quando(() => document.querySelectorAll('.oferta').length === 12)); await espera(200); await foto('57-loja-perto');
    await clicaEm('[data-aba=distancia]'); confere('as abas trocam', await quando(() => document.querySelectorAll('.oferta').length === 16)); await foto('58-loja-distancia'); await clicaEm('[data-aba=equipamento]'); await quando(() => document.querySelectorAll('.oferta').length === 11);
    await clicaEm('[data-comprar=curativo]');
    confere('sem dinheiro, não compra', await quando(() => document.querySelector('#aviso').textContent === 'Falta dinheiro'));
    await foto('62-loja');
    confere('com a loja aberta, o mouse fica solto e o jogo segue', await quando(() => greedlock.entrada.ativa && !document.pointerLockElement));
    await p.mouse.move(400, 300); await p.mouse.move(420, 310);
    confere('o cursor segue o mouse', await quando(() => document.querySelector('#cursor').style.transform.includes('420px, 310px')));
    confere('a loja também diz', (await texto('#achados .fechar')).includes('Tab')); await p.keyboard.press('Tab');
    confere('Tab fecha a loja, sem pausar', await quando(() => !greedlock.jogo.painelAberto && greedlock.entrada.ativa && document.pointerLockElement?.id === 'tela'));
    confere('e a tela de pausa não apareceu', await le(() => document.querySelector('#capa').classList.contains('oculta')));
    // o Esc com o mouse preso é do navegador: aqui, só o efeito dele
    await le(() => document.exitPointerLock());
    confere('sem nada aberto, soltar o mouse pausa', await quando(() => !greedlock.entrada.ativa && !document.querySelector('#capa').classList.contains('oculta')));
    confere('na pausa toca a música da capa', await quando(() => greedlock.som.tocando === 'capa'));
    await espera(1500); await p.click('#capa main h1'); confere('um clique continua', await quando(() => greedlock.entrada.ativa));
    await p.keyboard.press('Tab'); await quando(() => greedlock.jogo.painelAberto && !document.pointerLockElement);
    // Esc nunca fecha: pausa, e a mochila continua aberta na volta (D-233)
    confere('a tela diz que Tab fecha', (await texto('#bolsa .fechar')).includes('Tab'));
    await p.keyboard.press('Escape'); confere('Esc com a mochila aberta só pausa', await quando(() => !greedlock.entrada.ativa && greedlock.jogo.painelAberto && !document.querySelector('#capa').classList.contains('oculta')));
    await espera(1500); await p.click('#capa main h1'); confere('e um clique volta à mochila aberta', await quando(() => greedlock.entrada.ativa && greedlock.jogo.painelAberto && !document.pointerLockElement));
    await le(() => dispatchEvent(new Event('blur')));
    confere('trocar de janela com a mochila aberta também pausa', await quando(() => !greedlock.entrada.ativa));
    await espera(500); await p.click('#capa main h1');
    confere('e volta com ela aberta', await quando(() => greedlock.entrada.ativa && greedlock.jogo.painelAberto && !document.pointerLockElement));
    await espera(300); await p.keyboard.press('Tab'); confere('Tab também fecha', await quando(() => !greedlock.jogo.painelAberto && !!document.pointerLockElement));
    await vai(0, 3.1, Math.PI); await espera(500); await foto('63-portao');
    confere('segurar E no portão leva ao hotel', await segurar(() => greedlock.jogo.nome === 'hotel'));
    await semInimigo(); await espera(700);
    confere('ao chegar, diz qual saída está aberta', (await texto('#regra')).includes('Saída aberta: porta giratória')); await foto('64-chegada');

    // vender
    const c = await le(() => { const j = greedlock.jogo; return { ...j.lugarDaFigura, guiche: j.cenario.guiches.map(([a]) => a.visible) }; });
    const [dx, dz] = c.area === 'corredor-100' ? [1, 0] : c.z > 5 ? [0, -1] : [0, 1];
    await vai(c.x + dx, c.z + dz, Math.atan2(dx, dz));
    await le(async () => { const { CATALOGO } = await import('/src/regras/itens.ts'); const { guardar } = await import('/src/regras/mochila.ts'); const m = greedlock.jogo.jogador.mochila; for (const n of ['S', 'A', 'B', 'C']) guardar(m, { item: CATALOGO.find((i) => i.nivel === n && i.largura * i.altura === 1), n: 2 }); });
    await espera(900); await foto('65-figura');
    confere('só os guichês das figuras estão abertos, um por andar', c.guiche.slice(0, 4).filter(Boolean).length === 1 && c.guiche.slice(4, 7).filter(Boolean).length === 1 && c.guiche.slice(7).filter(Boolean).length === 1);
    confere('convite para vender', (await texto('#acao')).includes('Vender'));
    await p.keyboard.press('KeyE'); await quando(() => greedlock.jogo.aberto?.tipo === 'comprador');
    confere('o curativo ela não compra', await le(() => { const j = greedlock.jogo; j.tirarDaMochila(j.jogador.mochila.pilhas.find((q) => q.item.uso)); return j.aberto.grade.pilhas.length === 0; }));
    await le(() => { const j = greedlock.jogo; for (const q of j.jogador.mochila.pilhas.filter((q) => !q.item.uso).slice(0, 3)) j.tirarDaMochila(q); });
    await espera(200); await foto('66-venda');
    confere('o aviso da saída espera o painel fechar', (await texto('#regra')) === '');
    const valor = await le(() => greedlock.jogo.aberto.grade.pilhas.reduce((s, q) => s + q.item.valor * q.n, 0));
    await clicaEm('[data-vender]');
    confere('vender põe o dinheiro na mochila', await quando((v) => greedlock.jogo.jogador.mochila.pilhas.filter((q) => q.item.uso === 'dinheiro').reduce((s, q) => s + q.n, 0) === v, 8000, valor), `$ ${valor}`);
    await espera(200); await foto('67-vendido');
    await p.keyboard.press('KeyE');

    // os três guichês, abertos um de cada vez
    const qual = await le(() => greedlock.jogo.cenario.guiches.findIndex(([a]) => a.visible));
    for (const [i, x, z, g] of [[0, 3.2, 3.6, -0.3], [1, -1.6, 6.8, Math.PI - 0.4], [2, 0.6, 1.8, 0.5]]) {
      await le((i) => greedlock.jogo.cenario.abrirGuiches([i]), i); await vai(x, z, g); await espera(700); await foto(`77-guiche-${i + 1}`);
    }
    await le((i) => greedlock.jogo.cenario.abrirGuiches([i]), qual);

    // fechar o jogo no meio: volta uma vez
    await vai(0, 2, 0); await le(() => { greedlock.jogo.quartos[2].visitas = 1; }); await espera(300);
    await p.reload({ waitUntil: 'load' });
    confere('fechar pausa a expedição, com aviso', (await texto('#convite')).includes('Expedição em andamento') && (await texto('#nota')).includes('única pausa')); await foto('68-pausa');
    await entra();
    confere('e continua de onde parou', await le((v) => { const j = greedlock.jogo; return j.nome === 'hotel' && Math.abs(j.corpo.z - 2) < 0.3 && j.quartos[2].visitas === 1 && j.jogador.mochila.pilhas.some((q) => q.item.uso === 'dinheiro' && q.n <= v); }, valor));

    // sair com pouca sanidade custa parte do loot
    await semInimigo(); await le(() => { greedlock.jogo.atencao.sanidade = 40; }); await vai(0, 8.2, Math.PI); await espera(600); await foto('69-saida');
    confere('a saída avisa que vai cobrar', (await texto('#acao')).includes('cobrar'));
    confere('segurar E sai do hotel', await segurar(() => !document.querySelector('#resumo').hidden));
    confere('o hotel ficou com parte do loot', await le(() => greedlock.jogo.fim.cobrado.length > 0 && document.querySelector('#resumo').textContent.includes('o hotel ficou com'))); await foto('70-resumo');
    const levado = await le(() => greedlock.jogo.fim.dinheiro);
    await espera(200); await p.mouse.down(); await p.mouse.up();
    confere('volta para a garagem com o dinheiro', await quando((d) => greedlock.jogo.nome === 'garagem' && greedlock.casa.dinheiro === d, 8000, levado), `$ ${levado}`);

    // comprar, guardar e melhorar
    await le(() => { greedlock.casa.dinheiro = 30000; });
    await vai(1.7, -2.4, 0); await espera(500); await p.keyboard.press('KeyE'); await quando(() => document.querySelector('.oferta')); await espera(200);
    await clicaEm('[data-aba=equipamento]'); await quando(() => document.querySelector('[data-comprar=mochila-C]')); await clicaEm('[data-comprar=mochila-C]');
    confere('comprar mochila já a põe em uso', await quando(() => greedlock.jogo.jogador.mochila.largura === 7 && greedlock.casa.dinheiro === 28700));
    await clicaEm('[data-aba=casa]'); await quando(() => document.querySelector('[data-comprar=deposito]')); await clicaEm('[data-comprar=deposito]'); await clicaEm('[data-aba=perto]'); await quando(() => document.querySelector('[data-comprar=corpo-B]')); await clicaEm('[data-comprar=corpo-B]');
    confere('o depósito cresce', await quando(() => greedlock.casa.nivel === 1 && greedlock.casa.dinheiro === 10700)); await foto('71-comprado');
    await p.keyboard.press('KeyE'); await vai(-3.4, -1.2, Math.PI / 2); await espera(400); await p.keyboard.press('KeyE'); await quando(() => greedlock.jogo.aberto);
    await le(() => { const j = greedlock.jogo; for (const q of [...j.jogador.mochila.pilhas]) j.tirarDaMochila(q); j.guardarEquipado('corpo'); }); await espera(300); await foto('72-guardado');
    confere('guarda os itens e a arma, e fica o kit', await le(() => greedlock.jogo.jogador.mochila.pilhas.length === 0 && greedlock.jogo.jogador.equipado.corpo.nivel === 'Kit' && greedlock.casa.deposito.grade.pilhas.some((q) => q.item.id === 'peca/corpo/B')));
    await p.keyboard.press('KeyE'); await vai(-1.8, -0.2, Math.PI / 2); await espera(500); await foto('73-garagem-melhor');

    // fechar duas vezes conta como morte, e a garagem não perde nada
    await vai(0, 3.1, Math.PI); await espera(400); await segurar(() => greedlock.jogo.nome === 'hotel');
    await semInimigo(); await le(() => { greedlock.jogo.saidas[1].falta = 25.5; });
    confere('a saída avisa antes de mudar', await quando(() => document.querySelector('#regra').textContent.includes('A saída vai mudar'))); await foto('74-saida-avisa');
    await le(() => { greedlock.jogo.saidas[1].falta = 0.1; });
    confere('e muda', await quando(() => document.querySelector('#regra').textContent.includes('Saída aberta')) && await le(() => !!document.querySelector('#regra.saida i')));
    await espera(300); await foto('76-saida-mudou');
    await le(() => { greedlock.jogo.saidas[1].ativa = 1; }); await vai(-12.2, -2.2, Math.PI / 2); await espera(900); await foto('75-entregas');
    await p.reload({ waitUntil: 'load' }); await entra(); await p.reload({ waitUntil: 'load' }); await p.waitForFunction('window.greedlock');
    confere('a segunda vez conta como morte', (await texto('#convite')).includes('perdeu tudo o que levava') && await le(() => greedlock.jogo.nome === 'garagem' && greedlock.casa.contas.mortes === 1 && greedlock.jogo.jogador.mochila.largura === 6));
    confere('o que estava na garagem continua', await le(() => greedlock.casa.dinheiro === 10700 && greedlock.casa.nivel === 1 && greedlock.casa.deposito.grade.pilhas.length > 1));
    await p.reload({ waitUntil: 'load' }); await p.waitForFunction('window.greedlock');
    confere('e a morte não se repete ao abrir de novo', await le(() => greedlock.casa.contas.mortes === 1 && greedlock.jogo.nome === 'garagem'));

    // várias idas e voltas não acumulam memória
    await entra();
    const memoria = [];
    for (let k = 0; k < 4; k++) {
      await le(() => { greedlock.jogo.partiu = true; }); await quando(() => greedlock.jogo.nome === 'hotel'); await semInimigo(); await espera(250);
      await le(() => { greedlock.jogo.deixarOLugar(); }); await quando(() => !document.querySelector('#resumo').hidden); await espera(60); await p.mouse.down(); await p.mouse.up(); await quando(() => greedlock.jogo.nome === 'garagem'); await espera(250);
      memoria.push(await le(() => greedlock.renderer.info.memory.geometries));
    }
    confere('ir e voltar não acumula memória', memoria.at(-1) <= memoria[0] + 2, memoria.join(', '));
  }

  if (roda('descer')) {
    const quando = (f, ms = 8000, ...a) => p.waitForFunction(f, { timeout: ms }, ...a).then(() => true, () => false);
    const le = (f, ...a) => p.evaluate(f, ...a);
    const vai = async (x, z, giro, inclinacao = -0.08, ms = 600) => { await le((x, z, g, i) => { const j = greedlock.jogo; Object.assign(j.corpo, { x, z, vx: 0, vz: 0 }); j.ombro.giro = g; j.ombro.inclinacao = i; }, x, z, giro, inclinacao); await espera(ms); };
    const segurar = async (f, ms = 6000) => { await p.keyboard.down('KeyE'); const ok = await quando(f, ms); await p.keyboard.up('KeyE'); return ok; };
    const texto = (s) => p.$eval(s, (e) => e.textContent);
    const longe = () => le(() => { for (const i of greedlock.jogo.inimigos) Object.assign(i, { espera: 9999, suspeita: 0, situacao: 'ronda' }); });
    await vai(3.2, 2.4, -Math.PI / 2); await foto('80-escada-interditada');
    await p.goto(`${servidor.resolvedUrls.local[0]}?semente=7&expedicao=2`, { waitUntil: 'load' });
    await p.waitForFunction('window.greedlock'); await espera(500); await p.click('#capa main h1'); await quando(() => greedlock.entrada.ativa);
    await le(() => greedlock.fixarEscala(0)); await longe();
    await vai(3, 2.4, -Math.PI / 2); await foto('81-escada-livre');
    await vai(5.2, 2.4, -Math.PI / 2); confere('convite para descer', (await texto('#acao')).includes('descer ao Corredor 200')); await foto('82-descer');
    confere('segurar E desce', await segurar(() => greedlock.jogo.andar === 2)); await espera(1200);
    confere('lá embaixo, diz onde é a saída', await le(async (t) => { const { SAIDAS } = await import('/src/regras/saidas.ts'); return t.includes(SAIDAS[greedlock.jogo.saidas[2].ativa].nome); }, await texto('#regra')), await texto('#regra')); await foto('83-patamar');
    await vai(0, -61.2, 0.9); await foto('84-corredor-sul');
    await vai(-6.5, -61.5, 0); await foto('85-corredor-oeste');
    await le(() => { greedlock.jogo.saidas[2].ativa = 2; }); await vai(4.6, -75.3, 0); confere('convite para sair pela escada de incêndio', (await texto('#acao')).includes('sair')); await foto('86-incendio');
    const casa = await le(() => greedlock.jogo.inimigos[2].casa);
    const q = await le((n) => { const { quarto: q } = greedlock.jogo.quartos.find((o) => o.quarto.numero === n); return { x: q.porta.x, z: q.porta.z, lado: q.lado }; }, casa);
    await vai(q.x - q.lado * 1.7, q.z - 0.9, Math.atan2(-q.lado * 1.4, -1.6) + 0.25, -0.35); await foto('87-sapatos');
    await le((n) => { const e = greedlock.jogo.quartos.find((o) => o.quarto.numero === n); e.aberta = true; }, casa);
    await vai(q.x - q.lado * 0.7, q.z, (-q.lado * Math.PI) / 2, -0.05, 900); await foto('88-hospede');
    await le(({ x, z, lado }) => { const i = greedlock.jogo.inimigos[2]; Object.assign(i, { x: x + lado * 2.4, z, espera: 0 }); greedlock.jogo.ruidos.push({ x, z, raio: 9 }); }, q);
    confere('o Hóspede ouve e percebe', await quando(() => ['percebeu', 'persegue', 'prepara', 'recupera'].includes(greedlock.jogo.inimigos[2].situacao))); await espera(350); await foto('89-hospede-vem');
    confere('o golpe dele tira 32', await quando(() => greedlock.jogo.jogador.saude === 68), `saúde ${await le(() => greedlock.jogo.jogador.saude)}`);
    await longe(); await le(() => { const j = greedlock.jogo; Object.assign(j.inimigos[2], { x: 50, z: -90 }); Object.assign(j.inimigos[1], { x: -6.5, z: -67.5, giro: Math.PI, espera: 9999 }); j.jogador.saude = 100; j.quartos.forEach((e) => { e.aberta = false; }); });
    await vai(-6.5, -63.6, 0, 0, 700); await foto('90-camareira');
    await le(() => { const j = greedlock.jogo; Object.assign(j.inimigos[1], { espera: 0, z: -69, situacao: 'persegue' }); });
    confere('a Camareira bate forte: sobram 20', await quando(() => greedlock.jogo.jogador.saude === 20, 12000)); await le(() => { greedlock.jogo.jogador.saude = 100; }); await foto('91-camareira-bate');
    await longe(); await le(() => { greedlock.jogo.inimigos[1].x = 50; for (const a of ['patamar-200', 'corredor-200-sul', 'corredor-200-oeste', 'corredor-200-norte', 'corredor-200-leste', 'quarto-201', 'quarto-202', 'quarto-203', 'quarto-210']) greedlock.jogo.vistas.add(a); });
    await vai(-6.5, -63.6, 0); await p.keyboard.press('KeyM'); await espera(300); await foto('92-mapa'); await p.keyboard.press('KeyM');
    const v = await le(() => greedlock.jogo.lugarDaFigura); await vai(v.x < 0 ? v.x + 0.6 : v.x - 1.7, v.x < 0 ? v.z + 1.7 : v.z + 0.6, v.x < 0 ? 0.35 : -Math.PI / 2 + 0.35); await foto('93-venda-do-meio');
    await vai(0, -57, Math.PI); confere('convite para subir', (await texto('#acao')).includes('subir ao Saguão')); await foto('94-subir');
    confere('e sobe', await segurar(() => greedlock.jogo.andar === 1)); await espera(900); await foto('95-de-volta');
    // a arrumação, e outro Mensageiro
    await le(() => { const j = greedlock.jogo; for (const i of j.inimigos) i.espera = 9999; const e = j.quartos.find((o) => o.quarto.numero === 101); Object.assign(e, { visitas: 1, revirado: true }); for (const r of j.recipientes) if (r.quarto === 101) r.aberto = true; });
    confere('na entrada, o hotel arruma o quarto fechado', await quando(() => { const j = greedlock.jogo; return j.quartos.find((o) => o.quarto.numero === 101).cama && !j.recipientes.some((r) => r.quarto === 101 && r.aberto); }));
    await vai(5, 8.6, 0); await le(() => { const i = greedlock.jogo.inimigos[0]; Object.assign(i, { situacao: 'morto', saude: 0, tempo: 119, x: 0, z: -12 }); });
    confere('outro Mensageiro chega', await quando(() => greedlock.jogo.inimigos[0].semMala && document.querySelector('#aviso').textContent.includes('Outro Mensageiro')));
    // os outros também voltam (D-230)
    await le(() => { for (const i of greedlock.jogo.inimigos.slice(1)) Object.assign(i, { situacao: 'morto', saude: 0, tempo: 119 }); });
    confere('e todos os outros voltam', await quando(() => greedlock.jogo.inimigos.every((i) => i.situacao !== 'morto' && i.saude > 0)));
    const g = await le(() => { const { estado } = greedlock.gravacao().expedicao; return estado.inimigos.length; }); confere('a gravação leva os nove inimigos', g === 9);
  }

  if (roda('tesouros')) {
    const quando = (f, ms = 8000, ...a) => p.waitForFunction(f, { timeout: ms }, ...a).then(() => true, () => false);
    const le = (f, ...a) => p.evaluate(f, ...a);
    const vai = async (x, z, giro, inclinacao = -0.08, ms = 600) => { await le((x, z, g, i) => { const j = greedlock.jogo; Object.assign(j.corpo, { x, z, vx: 0, vz: 0 }); j.ombro.giro = g; j.ombro.inclinacao = i; }, x, z, giro, inclinacao); await espera(ms); };
    const texto = (s) => p.$eval(s, (e) => e.textContent);
    await p.goto(`${servidor.resolvedUrls.local[0]}?semente=7`, { waitUntil: 'load' });
    await p.waitForFunction('window.greedlock'); await espera(500); await p.click('#capa main h1'); await quando(() => greedlock.entrada.ativa);
    await le(() => greedlock.fixarEscala(0));
    await semInimigo();
    const q = await le(() => { const { quarto: o } = greedlock.jogo.quartos.find((e) => e.tranca === 'A'); return { n: o.numero, x: o.porta.x, z: o.porta.z, lado: o.lado }; });
    const paraPorta = (-q.lado * Math.PI) / 2;
    await vai(q.x - q.lado * 1.2, q.z + 0.1, paraPorta);
    confere('a porta diz de que chave precisa', (await texto('#acao')).includes('precisa da chave 103'), await texto('#acao')); await foto('100-trancado');
    await p.keyboard.press('KeyE'); confere('sem chave, não abre', await quando(() => document.querySelector('#aviso').textContent.includes('Procure a chave 103')));
    // uma chave no balcão da recepção
    await le(async () => { const { chaveDo } = await import('/src/regras/tesouros.ts'); const r = greedlock.jogo.recipientes.find((o) => o.tipo === 'balcao'); r.grade.pilhas = [{ item: chaveDo(103), n: 1, x: 0, y: 0 }]; r.ocultos = [...r.grade.pilhas]; });
    await vai(-3.7, 4, Math.PI / 2); await p.keyboard.press('KeyE');
    confere('a chave aparece no móvel', await quando(() => greedlock.jogo.aberto?.conferido)); await espera(400); await foto('101-chave');
    confere('e se pega para a mochila', await le(async () => { const { chaveDo } = await import('/src/regras/tesouros.ts'); const j = greedlock.jogo; j.pegar(j.aberto.grade.pilhas[0]); for (const n of [204, 5]) j.jogador.mochila.pilhas.push({ item: chaveDo(n), n: 1, x: n === 5 ? 5 : 4, y: 4 }); j.versao++; return j.aberto.grade.pilhas.length === 0 && j.jogador.mochila.pilhas.some((o) => o.item === chaveDo(103)); })); await espera(300); await foto('101-chave-na-mochila');
    await p.keyboard.press('Tab'); await quando(() => !greedlock.jogo.painelAberto); await espera(300);
    confere('chave de outro quarto não serve', await le(async () => { const { chaveDo } = await import('/src/regras/tesouros.ts'); return greedlock.jogo.temChave(103) && !greedlock.jogo.temChave(107) && chaveDo(103) !== chaveDo(107); }));
    await vai(q.x - q.lado * 1.2, q.z + 0.1, paraPorta); await foto('102-destrancar');
    await p.keyboard.press('KeyE');
    confere('a chave abre e se gasta', await quando((n) => { const j = greedlock.jogo, e = j.quartos.find((o) => o.quarto.numero === n); return e.aberta && !e.tranca && !j.temChave(103) && j.temChave(204); }, 4000, q.n));
    await vai(q.x + q.lado * 1.0, q.z + 0.6, q.lado > 0 ? -0.35 : 0.35, -0.25, 900); await foto('103-cofre-longe');
    await vai(q.x + q.lado * 1.5, q.z - 1.45, 0, -0.35);
    confere('o cofre pede a broca', (await texto('#acao')).includes('broca'), await texto('#acao')); await foto('104-cofre');
    await p.keyboard.down('KeyE'); await espera(5500); await p.keyboard.up('KeyE');
    confere('sem a broca, segurar E não abre o cofre', await le(() => !greedlock.jogo.aberto && greedlock.jogo.recipientes.filter((r) => r.tipo === 'cofre').every((r) => r.lacrado)));
    await le(async () => { const { ITEM_BROCA } = await import('/src/regras/tesouros.ts'); greedlock.jogo.jogador.mochila.pilhas = [{ item: ITEM_BROCA, n: 1, x: 0, y: 0 }]; }); await espera(200);
    await p.keyboard.down('KeyE');
    confere('segurar E fura o cofre', await quando(() => greedlock.jogo.aberto?.tipo === 'cofre', 12000)); await p.keyboard.up('KeyE');
    confere('a broca se gasta', await le(() => greedlock.jogo.jogador.mochila.pilhas.length === 0));
    confere('o item do cofre aparece', await quando(() => greedlock.jogo.aberto?.conferido && greedlock.jogo.aberto.grade.pilhas.length === 1)); await espera(500); await foto('105-dentro-do-cofre');
    await p.keyboard.press('Tab'); await quando(() => !greedlock.jogo.painelAberto); await espera(700); await foto('106-cofre-aberto');
    await vai(q.x + q.lado * 1.9, q.z + 1.2, q.lado > 0 ? 2.75 : -2.75, -0.3); await foto('107-bagagem');
    // item fechado
    await le(async () => { const { CATALOGO } = await import('/src/regras/itens.ts'); const i = (id) => CATALOGO.find((c) => c.id === id); greedlock.jogo.jogador.mochila.pilhas = [{ item: i('Mala/De lona'), n: 1, x: 0, y: 0 }, { item: i('Mala/Rígida prateada'), n: 1, x: 2, y: 0 }]; greedlock.jogo.versao++; });
    await p.keyboard.press('Tab'); await quando(() => greedlock.jogo.painelAberto && !document.pointerLockElement);
    const emCima = async (fx) => { const [x, y] = await le((fx) => { const r = document.querySelector('#grade-mochila').getBoundingClientRect(); return [r.left + (r.width * fx) / 6, r.top + r.height / 5]; }, fx); await p.mouse.move(x, y); await espera(150); };
    const duplo = async () => { for (let i = 0; i < 2; i++) { await p.mouse.down(); await p.mouse.up(); } await espera(150); };
    await emCima(3); await duplo();
    confere('o canivete não abre uma mala A', await quando(() => document.querySelector('#aviso').textContent.includes('ferramenta de nível A')));
    await emCima(1); await duplo();
    confere('mas começa a abrir uma C', await le(() => greedlock.jogo.abrindo?.total === 12)); await espera(4000); await foto('108-abrindo');
    confere('e dentro há dinheiro', await quando(() => greedlock.jogo.jogador.mochila.pilhas.some((o) => o.item.uso === 'dinheiro' && o.n >= 65), 15000), await texto('#aviso'));
    await p.keyboard.press('Tab'); await quando(() => !greedlock.jogo.painelAberto);
    await le(() => { for (const a of ['saguao', 'corredor-100']) greedlock.jogo.vistas.add(a); for (const q of greedlock.jogo.quartos) if (q.quarto.numero === 107) q.tranca = 'A'; });
    await p.keyboard.press('KeyM'); await espera(400); await foto('109-mapa'); await p.keyboard.press('KeyM');
  }

  if (roda('coleta')) {
    await semInimigo();
    const estado = () => p.evaluate(() => { const j = greedlock.jogo; return { acao: j.acao, aviso: j.aviso.texto, n: j.coletas.map((c) => c.n), tem: j.jogador.mochila.pilhas.filter((o) => o.item.tema === 'Genérico').reduce((s, o) => s + o.n, 0) }; });
    const vaiAte = async (k) => {
      await p.evaluate(async (k) => {
        const { MOVEIS } = await import('/src/regras/mapa.ts'), j = greedlock.jogo, { caixa: c, tipo } = j.coletas[k], x = (c.x0 + c.x1) / 2, z = (c.z0 + c.z1) / 2;
        const m = MOVEIS.find((q) => q.tipo === tipo && Math.hypot(q.x - x, q.z - z) < 0.01), sai = Math.min(m.largura, m.profundidade) / 2 + 0.7;
        Object.assign(j.corpo, { x: x - Math.sin(m.frente) * sai, z: z - Math.cos(m.frente) * sai, vx: 0, vz: 0 }); j.ombro.giro = m.frente + Math.PI; j.ombro.inclinacao = -0.12; j.mudarDeAndar(); j.regra.ate = 0;
      }, k);
      await espera(700);
    };
    // um de cada tipo
    for (const [i, k] of [0, 4, 8, 12].entries()) {
      await vaiAte(k);
      const antes = await estado();
      await foto(`13${i}-coleta-cheia`);
      confere('o móvel de coleta oferece o que tem', antes.acao.startsWith('Pegar: ') && antes.acao.endsWith(`×${antes.n[k]}`), antes.acao);
      await p.keyboard.press('KeyE'); await espera(300);
      const depois = await estado();
      confere('e dá tudo na hora, sem abrir a mochila', depois.n[k] === 0 && depois.tem === antes.tem + antes.n[k] && !(await p.evaluate(() => greedlock.jogo.painelAberto)) && !depois.acao.startsWith('Pegar'), depois.aviso);
      await foto(`13${i}-coleta-vazia`);
    }
    // com a mochila cheia, nada se perde
    await vaiAte(1);
    await p.evaluate(async () => { const { CATALOGO } = await import('/src/regras/itens.ts'), m = greedlock.jogo.jogador.mochila; const i = CATALOGO.find((o) => o.largura * o.altura === 1); m.pilhas = Array.from({ length: m.largura * m.altura }, (_, k) => ({ item: i, n: 3, x: k % m.largura, y: Math.floor(k / m.largura) })); });
    const cheia = await estado(); await p.keyboard.press('KeyE'); await espera(200);
    const ficou = await estado();
    confere('com a mochila cheia, fica no móvel e avisa', ficou.n[1] === cheia.n[1] && ficou.n[1] > 0 && ficou.aviso === 'A mochila está cheia', ficou.aviso);
  }
  if (roda('aparencia')) {
    const quando = (f, ms = 8000, ...a) => p.waitForFunction(f, { timeout: ms }, ...a).then(() => true, () => false);
    const le = (f, ...a) => p.evaluate(f, ...a);
    const malhas = () => le(() => greedlock.jogo.personagem.corpo.vestido);
    const clica = async (s) => { const c = await p.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, s); await p.mouse.click(...c); await espera(350); };
    const tira = async (n, f) => { await le((f) => { const j = greedlock.jogo; j.corpo.vx = j.corpo.vz = 0; Object.assign(j.luta, { golpe: 0, recarga: 0, curativo: 0, calmante: 0 }, f); }, f); await espera(120); await foto(n); };
    // na expedição: vasculhar, curar-se e esconder-se têm movimento próprio
    await semInimigo();
    const curvado = () => le(() => greedlock.jogo.personagem.ocupado);
    await poe(0, -4, 0.4);
    await le(async () => { const { areaEm } = await import('/src/regras/mapa.ts'), j = greedlock.jogo, { x, z } = j.corpo; j.aberto = { ...j.recipientes.find((o) => o.tipo === 'balcao'), area: areaEm(j.corpo).id, caixa: { x0: x - 0.5, x1: x + 0.5, z0: z - 1.2, z1: z - 0.7, y0: 0, y1: 1 } }; j.painelAberto = true; });
    confere('ao vasculhar, o catador se curva e guarda a arma', await quando(() => greedlock.jogo.personagem.ocupado > 0.8 && greedlock.jogo.personagem.armado === '', 3000), String(await curvado())); await foto('140-vasculha');
    await le(() => greedlock.jogo.fechar()); await espera(500);
    confere('e se endireita, com a arma de volta', await le(() => greedlock.jogo.personagem.ocupado < 0.1 && greedlock.jogo.personagem.armado !== ''));
    await tira('141-curativo', { curativo: 0.8 }); await tira('142-calmante', { calmante: 0.7 });
    await le(() => { greedlock.jogo.luta.curativo = greedlock.jogo.luta.calmante = 0; });
    await le(async () => { const { ESCONDERIJOS } = await import('/src/regras/mapa.ts'); const j = greedlock.jogo, e = ESCONDERIJOS.find((o) => o.tipo === 'armario'); Object.assign(j.corpo, { x: e.ponto.x - Math.sin(e.frente) * 1.1, z: e.ponto.z - Math.cos(e.frente) * 1.1 }); j.ombro.giro = e.frente + Math.PI; });
    await espera(900); await le(async () => { const { ESCONDERIJOS } = await import('/src/regras/mapa.ts'); greedlock.jogo.esconder(ESCONDERIJOS.find((o) => o.tipo === 'armario')); }); await espera(160); await foto('143-entra-no-armario');
    confere('entra no armário e passa a ver de dentro', await quando(() => !greedlock.jogo.entrando && greedlock.jogo.escondido && !greedlock.jogo.personagem.grupo.visible, 3000)); await foto('144-no-armario');
    // achada no hotel: o resumo fala dela, e ela vai para o espelho
    await le(async () => { const { ITEM_ROUPA } = await import('/src/regras/roupas.ts'), { guardar } = await import('/src/regras/mochila.ts'); const j = greedlock.jogo; j.escondido = undefined; j.jogador.mochila.pilhas = []; guardar(j.jogador.mochila, { item: ITEM_ROUPA.farda, n: 1 }); j.painelAberto = true; });
    await espera(400); await foto('145-farda-na-mochila');
    await le(() => { greedlock.jogo.atencao.sanidade = 100; greedlock.jogo.deixarOLugar(); }); await quando(() => !document.querySelector('#resumo').hidden);
    confere('o resumo diz onde a farda está', (await p.$eval('#resumo', (e) => e.textContent)).includes('está no espelho da garagem')); await espera(200);
    await p.mouse.move(640, 360); await p.mouse.down(); await p.mouse.up(); await quando(() => greedlock.jogo.nome === 'garagem'); await espera(500);
    // o espelho
    await le(() => { greedlock.casa.dinheiro = 14000; }); await poe(2.6, 3, Math.PI);
    confere('o espelho convida', (await p.$eval('#acao', (e) => e.textContent)).includes('espelho')); await foto('146-espelho-fechado');
    await p.keyboard.press('KeyE'); confere('E abre o espelho', await quando(() => !document.querySelector('#provador').hidden)); await espera(500); await foto('147-espelho');
    await clica('[data-rosto="2"]'); confere('trocar o rosto vale na hora', (await malhas()).startsWith('rosto2,'));
    await clica('[data-roupa="moletom"]'); confere('experimentar não compra nem veste', (await malhas()).includes('Moletom') && await le(() => greedlock.casa.traje.roupa === 'jaqueta' && greedlock.casa.dinheiro === 14000)); await foto('148-experimenta');
    await clica('[data-compra]'); confere('comprar desconta e veste', await le(() => greedlock.casa.traje.roupa === 'moletom' && greedlock.casa.dinheiro === 2000));
    await clica('[data-roupa="sobretudo"]'); confere('sem dinheiro, diz quanto falta', (await p.$eval('[data-compra]', (e) => e.disabled && e.textContent)) === 'Faltam $ 28.000');
    await p.keyboard.press('Tab'); await espera(400); confere('Tab fecha, e volta a roupa que é dele', (await malhas()).includes('Moletom') && await le(() => document.querySelector('#provador').hidden && greedlock.entrada.ativa));
    await p.keyboard.press('KeyE'); await espera(300); await clica('[data-roupa="farda"]'); confere('a farda achada se veste de graça', await le(() => greedlock.casa.traje.roupa === 'farda' && greedlock.casa.dinheiro === 2000)); await foto('149-farda');
    confere('o roupão, que ninguém achou, não se clica', await p.$eval('[data-roupa="roupao"]', (e) => e.disabled)); await p.keyboard.press('Tab'); await espera(300);
    // a mochila nas costas é a que se usa
    await le(async () => { const { peca } = await import('/src/regras/itens.ts'); greedlock.casa.jogador.equipado.mochila = peca('mochila', 'A'); }); await espera(200);
    confere('a mochila muda com o nível', (await malhas()).endsWith('mochilaA')); await foto('150-de-costas');
  }
  if (roda('armas')) {
    const quando = (f, ms = 8000, ...a) => p.waitForFunction(f, { timeout: ms }, ...a).then(() => true, () => false);
    const le = (f, ...a) => p.evaluate(f, ...a);
    // o Mensageiro parado à frente, sem reagir, e o jogador com a arma
    const monta = (estilo, nivel, longe, tiros = 0) => le(async (estilo, nivel, longe, tiros) => {
      const { arma } = await import('/src/regras/itens.ts');
      const g = greedlock.jogo, j = g.jogador, a = arma(estilo, nivel), c = a.peca.classe;
      j.equipado[c] = a; j.naMao = c; j.tiros = tiros; j.municao = 0; j.saude = 100; j.mochila.pilhas = [];
      Object.assign(g.corpo, { x: 0, z: -4, vx: 0, vz: 0, folego: 1, exausto: false }); g.ombro.giro = 0; g.ombro.inclinacao = -0.08;
      for (let i = g.recipientes.length - 1; i >= 0; i--) if (['chao', 'malas'].includes(g.recipientes[i].tipo)) g.recipientes.splice(i, 1);
      Object.assign(g.inimigo, { x: 0, z: -4 - longe, giro: Math.PI, situacao: 'recupera', tempo: 999, saude: 1000, firme: 0, ex: 0, ez: 0, espera: 999 });
      g.atencao.pico = g.atencao.base = 0;
    }, estilo, nivel, longe, tiros);
    const perdeu = () => le(() => Math.round(1000 - greedlock.jogo.inimigo.saude));
    let k = 110;
    for (const [estilo, longe, dano] of [['equilibrada', 1.3, 14], ['rapida', 1, 8], ['pesada', 1.3, 31], ['longa', 2.2, 13]]) {
      await monta(estilo, 'C', longe); await p.keyboard.press('Digit1'); await espera(500); await foto(`${k++}-${estilo}`);
      await p.mouse.down(); await p.mouse.up();
      confere(`${estilo}: acerta`, await quando((d) => Math.abs(1000 - greedlock.jogo.inimigo.saude - d) < 1, 4000, dano), `dano ${await perdeu()}`);
      await foto(`${k++}-${estilo}-golpe`);
      if (estilo === 'pesada') confere('e derruba', await le(() => greedlock.jogo.inimigo.firme > 0));
    }
    await monta('equilibrada', 'C', 2.2); await espera(300); await p.mouse.down(); await p.mouse.up(); await espera(900);
    confere('o taco não alcança tão longe quanto a longa', (await perdeu()) === 0);
    for (const [estilo, longe, dano, tiros] of [['revolver', 4, 30, 6], ['espingarda', 2.5, 39, 2], ['pregos', 4, 10, 14], ['besta', 4, 39, 1]]) {
      await monta(estilo, 'C', longe, tiros); await p.keyboard.press('Digit2'); await p.mouse.down({ button: 'right' }); await espera(800);
      await le(() => { const j = greedlock.jogo, c = j.ombro.camera.position, i = j.inimigo; j.ombro.giro = Math.atan2(-(i.x - c.x), -(i.z - c.z)); j.ombro.inclinacao = -0.06; }); await espera(400); await foto(`${k++}-${estilo}`);
      await p.mouse.down(); if (estilo === 'pregos') await espera(700); await p.mouse.up();
      if (estilo === 'pregos') confere('segurar o botão dispara vários pregos', (await perdeu()) >= 30, `dano ${await perdeu()}`);
      else confere(`${estilo}: acerta`, await quando((d) => Math.abs(1000 - greedlock.jogo.inimigo.saude - d) < 1, 4000, dano), `dano ${await perdeu()}`);
      await foto(`${k++}-${estilo}-tiro`); await p.mouse.up({ button: 'right' });
    }
    confere('a flecha fica no chão', await le(() => greedlock.jogo.recipientes.some((o) => o.tipo === 'chao' && o.grade.pilhas[0]?.item.tipo === 'Flecha')));
    // levar um golpe interrompe a recarga: o Mensageiro sai de perto
    await le(async () => { const { MUNICAO } = await import('/src/regras/combate.ts'); Object.assign(greedlock.jogo.inimigo, { situacao: 'recupera', tempo: 999, z: -30 }); greedlock.jogo.jogador.mochila.pilhas = [{ item: MUNICAO.besta, n: 2, x: 0, y: 0 }]; });
    confere('a besta se arma sozinha', await quando(() => greedlock.jogo.jogador.tiros === 1)); await espera(200);
    confere('e gasta uma flecha', (await p.$eval('#arma', (e) => e.textContent)) === '1 / 1');
  }

  if (roda('hotel')) {
    const quando = (f, ms = 8000, ...a) => p.waitForFunction(f, { timeout: ms }, ...a).then(() => true, () => false);
    const le = (f, ...a) => p.evaluate(f, ...a);
    const texto = (s) => p.$eval(s, (e) => e.textContent);
    const vai = async (x, z, giro, inclinacao = -0.1, ms = 700) => { await le((x, z, g, i) => { const j = greedlock.jogo; Object.assign(j.corpo, { x, z, vx: 0, vz: 0 }); j.ombro.giro = g; j.ombro.inclinacao = i; }, x, z, giro, inclinacao); await espera(ms); };
    const segurar = async (f) => { await p.keyboard.down('KeyE'); const ok = await quando(f, 5000); await p.keyboard.up('KeyE'); return ok; };
    const O = Math.PI / 2, L = -Math.PI / 2, S = Math.PI;
    // primeira expedição: as cordas
    await semInimigo();
    await vai(0, -10.6, 0); await foto('130-corda-corredor'); await vai(-3.6, 7.1, O); await foto('131-corda-restaurante');
    await segura('KeyW', 1500); confere('a corda segura o jogador', (await corpo()).x > -5.8, `x ${(await corpo()).x.toFixed(2)}`);
    // com o hotel aberto
    await p.goto(`${servidor.resolvedUrls.local[0]}?semente=7&expedicao=2`, { waitUntil: 'load' });
    await p.waitForFunction('window.greedlock'); await espera(500); await p.click('#capa main h1'); await quando(() => greedlock.entrada.ativa);
    await le(() => greedlock.fixarEscala(0)); await semInimigo();
    await le(() => { for (const q of greedlock.jogo.quartos) delete q.tranca; });
    await vai(-3.6, 7.1, O); await segura('KeyW', 2200); confere('agora se entra no Restaurante', (await corpo()).x < -7, `x ${(await corpo()).x.toFixed(2)}`);
    for (const [n, x, z, g] of [['132-restaurante', -7, 5.3, O], ['133-restaurante-volta', -16.8, 6, L + 0.3], ['134-aparador', -13.8, 8.6, S], ['135-adega', -16.5, 9.2, O + 0.3], ['136-cozinha', -11, -0.8, 0], ['137-cozinha-volta', -8.3, -8.2, S + 0.6],
      ['138-entregas', -12.4, -2.6, O], ['139-escada-servico', -12.2, -6, O], ['140-passagem', -8.2, -9.6, 0], ['141-passagem-corredor', -6, -13.6, L], ['142-corredor-fim', 0, -15.5, 0], ['143-corredor-volta', 0, -25.5, S]]) { await vai(x, z, g); await foto(n); }
    // o aparador se abre
    await vai(-13.8, 8.9, S); confere('o aparador se vasculha', (await texto('#acao')).includes('Aparador'), await texto('#acao')); await p.keyboard.press('KeyE'); await quando(() => greedlock.jogo.painelAberto); await espera(1800); await foto('144-aparador-aberto'); await p.keyboard.press('Tab'); await quando(() => !greedlock.jogo.painelAberto);
    await le(() => { for (const a of ['saguao', 'corredor-100', 'restaurante', 'cozinha', 'passagem', 'passagem-oeste', 'quarto-101', 'quarto-102', 'quarto-105', 'quarto-108']) greedlock.jogo.vistas.add(a); });
    await p.keyboard.press('KeyM'); await espera(400); await foto('145-mapa-entrada'); await p.keyboard.press('KeyM');
    await vai(-12.6, -6, O); confere('convite para a Lavanderia', (await texto('#acao')).includes('descer à Lavanderia'), await texto('#acao'));
    confere('desce pela escada de serviço', await segurar(() => greedlock.jogo.andar === 2)); await espera(900); await foto('146-lavanderia-chegada');
    for (const [n, x, z, g] of [['147-lavanderia', -11.2, -82, O], ['148-lavanderia-roupas', -18.5, -84.6, L - 0.6], ['149-rampa', -18.6, -84.6, O], ['150-lavanderia-escada', -17, -80.4, S], ['151-salao', -9, -82, L], ['152-salao-varanda', -3.5, -79, 0], ['153-salao-porta', -2, -88, S + 0.3],
      ['154-vitrine', 1.4, -84, L], ['155-corredor-200-porta', 0, -74.9, 0], ['156-incendio', 4.2, -75.2, -0.2]]) { await vai(x, z, g); await foto(n); }
    await le(() => { for (const a of ['patamar-200', 'corredor-200-sul', 'corredor-200-oeste', 'corredor-200-norte', 'corredor-200-leste', 'salao', 'lavanderia', 'quarto-203']) greedlock.jogo.vistas.add(a); });
    await vai(-3.5, -79, 0); await p.keyboard.press('KeyM'); await espera(400); await foto('157-mapa-meio'); await p.keyboard.press('KeyM');
    // o Hóspede da pista
    await le(() => { const i = greedlock.jogo.inimigos.find((o) => o.posto); Object.assign(i, { situacao: 'ronda', saude: 140, x: i.posto.x, z: i.posto.z, tempo: 0, suspeita: 0, espera: 0, rota: [] }); greedlock.jogo.corpo.agachado = true; });
    const giro = await le(() => greedlock.jogo.inimigos.find((o) => o.posto).giro); await le(() => greedlock.jogo.mudarDeAndar()); await espera(600); await foto('158-dancarino');
    confere('ele gira na pista', (await le(() => greedlock.jogo.inimigos.find((o) => o.posto).giro)) !== giro); await semInimigo();
    // a troca de saída, lá embaixo
    await le(() => { const s = greedlock.jogo.saidas[2]; s.ativa = 2; s.proxima = 4; s.falta = 0.2; });
    confere('a varanda se abre, com aviso', await quando(() => greedlock.jogo.regra.titulo.includes('varanda'))); await vai(-3.5, -88.6, 0); await foto('159-varanda-aberta');
    confere('e dá para sair por ela', await segurar(() => !!greedlock.jogo.fim));
  }

  if (roda('fundo')) {
    const quando = (f, ms = 8000, ...a) => p.waitForFunction(f, { timeout: ms }, ...a).then(() => true, () => false);
    const le = (f, ...a) => p.evaluate(f, ...a);
    const texto = (s) => p.$eval(s, (e) => e.textContent);
    const vai = async (x, z, giro, inclinacao = -0.1, ms = 700) => { await le((x, z, g, i) => { const j = greedlock.jogo; Object.assign(j.corpo, { x, z, vx: 0, vz: 0 }); j.ombro.giro = g; j.ombro.inclinacao = i; }, x, z, giro, inclinacao); await espera(ms); };
    const segurar = async (f) => { await p.keyboard.down('KeyE'); const ok = await quando(f, 5000); await p.keyboard.up('KeyE'); return ok; };
    const O = Math.PI / 2, L = -Math.PI / 2, S = Math.PI;
    await p.goto(`${servidor.resolvedUrls.local[0]}?semente=7&expedicao=2`, { waitUntil: 'load' });
    await p.waitForFunction('window.greedlock'); await espera(500); await p.click('#capa main h1'); await quando(() => greedlock.entrada.ativa);
    await le(() => greedlock.fixarEscala(0)); await semInimigo();
    // descer pelo elevador e pela escada
    await vai(-3.5, -79, 0); await le(() => greedlock.jogo.mudarDeAndar()); await espera(700); await foto('160-salao-com-escada');
    await vai(-18.6, -79.2, O); await foto('161-elevador-lavanderia'); confere('convite para o elevador', (await texto('#acao')).includes('elevador de carga') || (await vai(-20, -79.2, O), (await texto('#acao')).includes('elevador de carga')), await texto('#acao'));
    confere('o elevador desce ao fundo', await segurar(() => greedlock.jogo.andar === 3)); confere('avisa que é o fundo, e a casa lembra', (await texto('#aviso')).includes('fundo') && await le(() => greedlock.casa.fundo)); await espera(1200); await foto('162-chegada-elevador');
    await vai(-6, -128.8, O); confere('convite para subir', (await texto('#acao')).includes('subir pelo elevador'), await texto('#acao')); await foto('163-elevador-fundo');
    await vai(1.1, -88.8, 0); await le(() => greedlock.jogo.mudarDeAndar()); await espera(700); await foto('164-escada-do-salao'); confere('a escada do Salão desce', await segurar(() => greedlock.jogo.andar === 3)); await espera(1200); await foto('165-patamar');
    await le(() => { for (const q of greedlock.jogo.quartos) if (q.quarto.numero !== 5) delete q.tranca; });
    for (const [n, x, z, g, i] of [['166-corredor', 0, -117, 0, -0.05], ['167-corredor-volta', 0, -126.6, S, -0.05], ['168-curva', 0, -128.8, L, -0.05], ['169-curva-oeste', 3, -128.8, O, -0.05], ['170-teto', 1, -128.9, O, 0.35], ['171-corredor-c', 11, -129, 0, -0.05],
      ['172-porta-do-elevador', 11, -137.4, -0.9, -0.05], ['173-gerencia', 11, -142.4, 0, -0.08], ['174-gerencia-cofre', 12.4, -144, -0.7, -0.1], ['175-gerencia-estantes', 12, -148, 0.5, -0.05], ['176-gerencia-volta', 9, -150.6, S - 0.3, -0.05], ['177-maquete', 11.9, -144.9, 0.75, -0.3]]) { await vai(x, z, g, i); await foto(n); }
    const v = await le(() => greedlock.jogo.lugarDaFigura); await vai(v.x < 0 ? v.x + 1.7 : v.x - 1.7, v.z + 0.5, v.x < 0 ? O - 0.3 : L + 0.3, 0); await foto('178-figura-sem-rosto');
    // o bilhete, em cada lugar
    await le(() => { greedlock.jogo.final.lido = false; });
    for (let k = 0; k < 6; k++) {
      const b = await le(async (k) => { const { BILHETES } = await import('/src/regras/mapa.ts'); const j = greedlock.jogo; j.final.bilhete = k; j.cenario.porBilhete(k); return BILHETES[k]; }, k);
      const d = b.y < 1 ? 1.1 : 1; await vai(b.x + Math.sin(b.giro) * d, b.z + Math.cos(b.giro) * d, b.giro, b.y < 1 ? -0.5 : 0, 600); confere(`bilhete ${k + 1} ao alcance`, (await texto('#acao')).includes('Ler o bilhete'), await texto('#acao')); await foto(`179-bilhete-${k + 1}`);
    }
    // antes de ler: o teclado, e um código errado
    const codigo = await le(() => greedlock.jogo.final.codigo), errado = codigo === '1234' ? '4321' : '1234';
    await vai(14.8, -147, L); confere('o cofre pede o código', (await texto('#acao')).includes('Digitar o código'), await texto('#acao'));
    await p.keyboard.press('KeyE'); confere('o teclado aparece, com o mouse solto', await quando(() => !document.querySelector('#teclado').hidden && !document.pointerLockElement)); await espera(300); await foto('180-teclado');
    const antes = await le(() => greedlock.jogo.atencao.pico), arma = await le(() => greedlock.jogo.jogador.naMao);
    await p.keyboard.type(errado.slice(0, 3)); await espera(150); confere('mostra o que se digita', (await texto('#teclado output')).startsWith(errado.slice(0, 3).split('').join(' ')));
    await p.keyboard.press('Backspace'); await espera(120); await p.keyboard.type(errado.slice(2)); await espera(200); await foto('181-codigo-errado');
    confere('errar avisa e chama a atenção', (await texto('#teclado output')) === 'ERRO' && await le((a) => greedlock.jogo.atencao.pico > a + 3, antes)); confere('os números não trocam de arma', arma === await le(() => greedlock.jogo.jogador.naMao));
    const onde = await corpo(); await segura('KeyW', 400); const fica = await corpo(); confere('com o teclado aberto, não se anda', Math.hypot(fica.x - onde.x, fica.z - onde.z) < 0.02);
    await p.keyboard.press('Tab'); confere('Tab fecha só o teclado', await quando(() => document.querySelector('#teclado').hidden && greedlock.entrada.ativa && !!document.pointerLockElement));
    // ler e acertar, pelo mouse
    const b = await le(async () => { const { BILHETES } = await import('/src/regras/mapa.ts'); return BILHETES[greedlock.jogo.final.bilhete]; });
    await vai(b.x + Math.sin(b.giro), b.z + Math.cos(b.giro), b.giro, 0); await p.keyboard.press('KeyE'); await espera(300); await foto('182-bilhete-lido');
    confere('lido, o código fica na tela', (await texto('#codigo')).includes(codigo), await texto('#codigo'));
    await vai(14.8, -147, L); await p.keyboard.press('KeyE'); await quando(() => !document.querySelector('#teclado').hidden); await espera(300);
    for (const d of codigo) { await p.click(`#teclado [data-d="${d}"]`); await espera(80); }
    confere('o código certo abre o cofre', await quando(() => greedlock.jogo.painelAberto && greedlock.jogo.aberto?.tipo === 'cofreFinal')); await espera(1500); await foto('183-cofre-aberto');
    confere('e o código some da tela', !(await texto('#codigo')).includes('CÓDIGO')); await p.keyboard.press('Tab'); await quando(() => !greedlock.jogo.painelAberto); await espera(500); await foto('184-cofre-porta');
    // a maquete
    await le(() => { greedlock.jogo.jogador.mochila.pilhas = []; }); await vai(11, -145.05, 0); confere('a maquete se vê e se pega', (await texto('#acao')).includes('maquete'), await texto('#acao')); await p.keyboard.press('KeyE'); await quando(() => greedlock.jogo.painelAberto); await espera(500); await foto('185-maquete-painel');
    await le(() => { const j = greedlock.jogo; j.pegar(j.aberto.grade.pilhas[0]); }); await p.keyboard.press('Tab'); await quando(() => !greedlock.jogo.painelAberto); await espera(500); await foto('186-pedestal-vazio');
    confere('sai do pedestal', await le(() => !greedlock.jogo.cenario.maquete.visible && greedlock.jogo.jogador.mochila.pilhas.length === 1));
    // o mapa e a passagem da estante
    await le(async () => { const { AREAS } = await import('/src/regras/mapa.ts'); for (const a of AREAS) if (a.z0 < -100) greedlock.jogo.vistas.add(a.id); }); await p.keyboard.press('KeyM'); await espera(400); await foto('187-mapa-fundo'); await p.keyboard.press('KeyM');
    await le(() => { const s = greedlock.jogo.saidas[3]; s.ativa = 5; s.proxima = 6; s.falta = 0.2; }); await vai(8.6, -149.4, 0.2); await foto('188-passagem'); confere('a estante corre e a passagem se abre', await quando(() => greedlock.jogo.regra.titulo.includes('passagem da estante')));
    // continuar uma expedição gravada, com a figura já de rosto
    confere('a gravação leva o código e a maquete', await le(async () => { const { paraTexto, deTexto } = await import('/src/regras/gravacao.ts'); const g = deTexto(paraTexto(greedlock.gravacao())); return g.expedicao.estado.final.lido && g.casa.jogador.mochila.pilhas[0].item.id === 'unico/maquete'; }));
    await vai(8, -151, 0); confere('sai pela passagem', await segurar(() => !!greedlock.jogo.fim)); await quando(() => !document.querySelector('#resumo').hidden); await foto('189-resumo'); confere('o resumo fala da maquete', (await texto('#resumo')).includes('maquete'));
    await espera(200); await p.mouse.move(640, 360); await p.mouse.down(); await p.mouse.up(); await quando(() => greedlock.jogo.nome === 'garagem'); await espera(500); await vai(-1.4, -1.4, 0.15, -0.15); await foto('190-garagem');
    confere('ela está na garagem', await le(() => greedlock.casa.maquete === true && greedlock.jogo.oficina.exposta.visible));
    await le(() => { greedlock.jogo.partiu = true; }); await quando(() => greedlock.jogo.nome === 'hotel'); await espera(600); const f = await le(() => greedlock.jogo.lugarDaFigura); await le(async () => { const { GUICHES } = await import('/src/regras/mapa.ts'); const { guicheDe } = await import('/src/regras/venda.ts'); const g = GUICHES[guicheDe(greedlock.jogo.comprador)]; Object.assign(greedlock.jogo.corpo, { x: g.x - Math.sin(g.giro) * 0.8, z: g.z - Math.cos(g.giro) * 0.8 }); Object.assign(greedlock.jogo.ombro, { giro: g.giro + Math.PI, inclinacao: 0 }); greedlock.jogo.jogador.naMao = 'corpo'; }); await espera(900); await foto('191-figura-com-rosto'); confere('a figura mostra o rosto', !!f);
  }

  if (roda('fundo')) {
    await p.goto(`${servidor.resolvedUrls.local[0]}?semente=7&expedicao=2&equipamento=A`, { waitUntil: 'load' }); await p.waitForFunction('window.greedlock');
    const e = await p.evaluate(() => ({ e: Object.values(greedlock.casa.jogador.equipado).map((i) => i?.nivel).join(), d: greedlock.casa.dinheiro })); confere('o atalho de teste já vem equipado', e.e === 'A,A,A,A,A' && e.d === 0, JSON.stringify(e));
  }

  // o hospital, em três partes: a entrada, as alas e o último andar
  for (const nome of ['hospital', 'alas', 'topo']) if (roda(nome)) {
    const quando = (f, ms = 8000, ...a) => p.waitForFunction(f, { timeout: ms }, ...a).then(() => true, () => false);
    const le = (f, ...a) => p.evaluate(f, ...a);
    const texto = (s) => p.$eval(s, (e) => e.textContent);
    const vai = async (x, z, giro, inclinacao = -0.1, ms = 700) => { await le((x, z, g, i) => { const j = greedlock.jogo; Object.assign(j.corpo, { x, z, vx: 0, vz: 0 }); j.ombro.giro = g; j.ombro.inclinacao = i; j.mudarDeAndar?.(); }, x, z, giro, inclinacao); await espera(ms); };
    const segurar = async (f, ms = 5000) => { await p.keyboard.down('KeyE'); const ok = await quando(f, ms); await p.keyboard.up('KeyE'); return ok; };
    const acaoTem = async (t) => confere(`convite: ${t}`, (await texto('#acao')).includes(t), await texto('#acao'));
    const longe = () => le(() => { for (const i of greedlock.jogo.inimigos) Object.assign(i, { situacao: 'morto', z: -900, tempo: -1e9, dorme: false }); });
    const calado = () => le(() => { const s = greedlock.jogo.chamada; Object.assign(s, { fase: 'espera', falta: 9999 }); if (greedlock.jogo.hora) Object.assign(greedlock.jogo.hora, { tocando: false, falta: 9999 }); });
    const O = Math.PI / 2, L = -Math.PI / 2, S = Math.PI;
    const abre = async (extra) => { await p.goto(`${servidor.resolvedUrls.local[0]}${extra}`, { waitUntil: 'load' }); await p.waitForFunction('window.greedlock'); await espera(500); await p.click('#capa main h1'); await quando(() => greedlock.entrada.ativa); await le(() => greedlock.fixarEscala(0)); };
    const andaPor = async (ms) => { await p.keyboard.down('KeyW'); await espera(ms); await p.keyboard.up('KeyW'); };

    if (nome === 'hospital') {
      // a mesa de mapas
      await abre(''); await vai(3.4, -1.3, L, -0.3); await acaoTem('mesa de mapas'); await foto('200-mesa-de-mapas');
      await p.keyboard.press('KeyE'); confere('a mesa abre, com o mouse solto', await quando(() => !document.querySelector('#escolha').hidden && !document.pointerLockElement)); await espera(300); await foto('201-mapas-sem-maquete');
      confere('sem a maquete, o hospital não se escolhe', await le(() => document.querySelectorAll('#escolha button')[1].disabled)); await p.keyboard.press('Tab'); confere('Tab fecha a mesa', await quando(() => document.querySelector('#escolha').hidden && !!document.pointerLockElement));
      await le(() => Object.assign(greedlock.casa, { maquete: true, dinheiro: 120000 })); await p.keyboard.press('KeyE'); await quando(() => !document.querySelector('#escolha').hidden); await espera(300); await foto('202-mapas-com-maquete');
      await p.click('#escolha [data-i="1"]'); confere('libera por 100.000, e a maquete fica', await quando(() => greedlock.casa.hospital && greedlock.casa.dinheiro === 20000 && greedlock.casa.maquete)); await quando(() => !!document.pointerLockElement);
      await vai(0, 3.1, S); await acaoTem('ir para o hospital'); await foto('203-portao-hospital');
      confere('o portão leva ao hospital', await segurar(() => greedlock.jogo.nome === 'hotel' && greedlock.jogo.lugar === 'hospital')); await espera(1200); await foto('204-recepcao');
      // a senha
      await abre('?semente=7&lugar=hospital'); await longe();
      await le(() => { Object.assign(greedlock.jogo.chamada, { numero: 127, falta: 0.1, fase: 'espera' }); }); await vai(0, -194, 0, -0.05, 300); confere('avisa que vão chamar', await quando(() => document.querySelector('#senha').className === 'aviso')); await foto('205-senha-aviso');
      confere('chama a 128', await quando(() => document.querySelector('#senha').textContent.includes('128'))); await espera(500); await foto('206-senha-parado');
      confere('parado, nada acontece', await quando(() => greedlock.jogo.chamada.fase === 'espera') && await le(() => greedlock.jogo.atencao.sanidade === 100));
      await le(() => { greedlock.jogo.chamada.falta = 0.1; }); await quando(() => greedlock.jogo.chamada.fase === 'parado'); await andaPor(900); confere('mexer-se quebra a regra', await le(() => greedlock.jogo.atencao.sanidade === 80 && greedlock.jogo.regra.titulo.includes('hospital'))); await foto('207-senha-quebrada');
      await calado();
      // o Maqueiro
      await le(() => { greedlock.jogo.atencao.sanidade = 100; Object.assign(greedlock.jogo.inimigos[0], { situacao: 'ronda', x: 0, z: -205, giro: Math.PI, saude: 90, volta: [{ x: 0, z: -198 }], espera: 0, suspeita: 0 }); }); await vai(1, -200.6, 0.15, -0.05, 400); await foto('208-maqueiro');
      const parou = await le(async () => { const j = greedlock.jogo, i = j.inimigos[0]; Object.assign(j.chamada, { fase: 'parado', tempo: 0 }); const z = i.z; await new Promise((r) => setTimeout(r, 1500)); return Math.abs(i.z - z); }); confere('na chamada, o Maqueiro também para', parou < 0.05, parou.toFixed(2)); await calado();
      await le(() => { const j = greedlock.jogo, i = j.inimigos[0]; Object.assign(i, { x: 0, z: -203, situacao: 'recupera', tempo: 5 }); j.acertar(i, 9999); }); confere('morto, deixa a carga', await le(() => greedlock.jogo.recipientes.some((r) => r.tipo === 'carga'))); await vai(0.6, -201.2, 0.1, -0.4, 1200); await foto('209-carga');
      await longe();
      // luz com movimento
      await vai(-3.6, -202.8, O, -0.1, 1000); await foto('210-quarto-301'); confere('a luz do quarto acende com o jogador', await le(() => greedlock.jogo.quartos.find((q) => q.quarto.numero === 301).luz === 40));
      await vai(-4.6, -201.3, S, -0.1); await acaoTem('esconder-se'); await p.keyboard.press('KeyE'); confere('o armário do paciente se vasculha', await quando(() => greedlock.jogo.aberto?.tipo === 'armarinho')); await espera(900); await foto('211-armario-do-paciente'); await p.keyboard.press('Tab'); await quando(() => !greedlock.jogo.painelAberto && !!document.pointerLockElement); await espera(300);
      confere('e também esconde', await segurar(() => !!greedlock.jogo.escondido)); await espera(300); await foto('212-dentro-do-armario'); await p.keyboard.press('KeyE'); await espera(300);
      for (const [n, x, z, g, i] of [['213-triagem', -8.6, -192.4, 1.1, -0.1], ['214-farmacia', 8.6, -192.2, -1, -0.1], ['215-raio-x', -5.4, -216, 0.9, -0.1], ['216-capela', 9.5, -215.4, 0, -0.05], ['217-corredor-oeste', -8.5, -200.8, 0, -0.05], ['218-guiche', 13, -212.8, L, -0.05]]) { await vai(x, z, g, i); await foto(n); }
      await le(async () => { const { AREAS } = await import('/src/regras/mapa.ts'); for (const a of AREAS) if (a.z0 < -180) greedlock.jogo.vistas.add(a.id); }); await p.keyboard.press('KeyM'); await espera(400); await foto('219-mapa-entrada'); await p.keyboard.press('KeyM');
      await le(() => { greedlock.jogo.atencao.base = 90; }); await vai(-8.5, -201, 0, -0.05, 2500); await foto('220-auge'); confere('no auge, portas que não estavam ali', await le(() => greedlock.jogo.cenario.intrusas.visible));
      // sair
      const e = await le(async () => { const { SAIDAS } = await import('/src/regras/saidas.ts'); const s = SAIDAS[greedlock.jogo.saidas[4].ativa]; return { ...s.ponto, frente: s.frente }; }); await vai(e.x, e.z, e.frente, 0); await acaoTem('sair do hospital'); await foto('221-saida'); confere('sai', await segurar(() => !!greedlock.jogo.fim)); await quando(() => !document.querySelector('#resumo').hidden); confere('o resumo fala do hospital', (await texto('#resumo')).includes('saiu do hospital')); await foto('222-resumo-hospital');
    }
    if (nome === 'alas') {
      await abre('?semente=7&lugar=hospital');
      // quem morre no hospital também volta, e o interno volta dormindo (D-230)
      await le(() => { for (const i of greedlock.jogo.inimigos) Object.assign(i, { situacao: 'morto', saude: 0, tempo: 119, dorme: false }); });
      confere('todos os do hospital voltam', await quando(() => greedlock.jogo.inimigos.every((i) => i.situacao !== 'morto' && i.saude > 0 && !!i.dorme === (i.tipo === 'interno'))), await le(() => greedlock.jogo.inimigos.filter((i) => i.situacao === 'morto').map((i) => i.tipo).join()));
      await longe(); await calado();
      await vai(0, -217.9, 0); await acaoTem('subir às alas'); confere('a escada sobe às alas', await segurar(() => greedlock.jogo.andar === 5)); await espera(1200); await foto('230-patamar');
      await le(() => { const a = greedlock.jogo.alas; a.aberta = 1; a.abertura = [0, 1, 0]; });
      await vai(0, -303.1, 0, -0.35); await acaoTem('painel das alas'); await foto('231-painel'); await p.keyboard.press('KeyE'); await quando(() => !document.querySelector('#escolha').hidden); await espera(300); await foto('232-escolher-ala');
      confere('a aberta não se escolhe', await le(() => document.querySelectorAll('#escolha button')[1].disabled)); await p.keyboard.press('Digit1'); confere('a tecla 1 abre a Ala A e tranca a B', await quando(() => greedlock.jogo.alas.aberta === 0 && greedlock.jogo.alas.abertura[0] === 1 && greedlock.jogo.alas.abertura[1] === 0)); confere('e não troca de arma', await le(() => greedlock.jogo.escolha === undefined));
      await vai(-4.4, -304.5, O); await foto('233-ala-a-aberta'); await andaPor(1500); confere('passa pela Ala A', (await corpo()).x < -6.5, JSON.stringify(await corpo()));
      await vai(5, -304.5, L); await acaoTem('Ala B: trancada'); await foto('234-ala-b-trancada'); await andaPor(1200); confere('a trancada segura', (await corpo()).x < 6);
      await vai(7, -304.5, O); await acaoTem('barra de pânico'); const pico = await le(() => greedlock.jogo.atencao.pico); confere('a barra abre por dentro', await segurar(() => greedlock.jogo.alas.abertura[1] === 1)); confere('e faz barulho', await le((v) => greedlock.jogo.atencao.pico > v + 3, pico)); await foto('235-barra'); confere('depois se fecha', await quando(() => greedlock.jogo.alas.abertura[1] === 0));
      // interno dormindo, meio acordado e acordado
      await le(() => { const i = greedlock.jogo.inimigos.at(-8); Object.assign(i, { situacao: 'ronda', dorme: true, sono: 0, saude: 100, tempo: 0, x: -11.9, z: -310.6, giro: Math.PI, posto: { x: -11.9, z: -310.6, giro: Math.PI }, suspeita: 0 }); window.interno = i; });
      await vai(-11.5, -307.2, 0, -0.05, 1500); await foto('236-interno-dormindo'); confere('ele não acorda com alguém parado', await le(() => interno.dorme && greedlock.jogo.atencao.sanidade === 100));
      await le(() => { interno.sono = 0.7; }); await espera(400); await foto('237-interno-murmura'); await le(() => { interno.sono = 0.99; greedlock.jogo.fazerRuido(12, true); }); confere('o barulho acorda, e quebra a regra', await quando(() => !interno.dorme && greedlock.jogo.atencao.sanidade === 75)); await foto('238-interno-acordou'); await espera(900); await foto('239-interno-persegue');
      await le(() => { greedlock.jogo.jogador.saude = 100; greedlock.jogo.atencao.sanidade = 100; }); await longe();
      // o Cirurgião
      await le(() => { const i = greedlock.jogo.inimigos.find((o) => o.tipo === 'cirurgiao'); Object.assign(i, { situacao: 'ronda', x: 0, z: -320, giro: Math.PI, saude: 900, tempo: 0, volta: [{ x: 0, z: -311 }], espera: 0, suspeita: 0 }); window.cirurgiao = i; }); await vai(0.9, -314.6, 0.15, 0, 700); await foto('240-cirurgiao'); await longe();
      for (const [n, x, z, g, i] of [['241-refeitorio', -9, -316, 0.9, -0.1], ['242-recreacao', 9, -316, -0.9, -0.1], ['243-ala-c', 0, -311, 0, -0.05], ['244-quarto-401', -14.4, -300.6, O, -0.1], ['245-ala-a-janela', -11.5, -304, S, -0.05]]) { await vai(x, z, g, i); await foto(n); }
      await le(async () => { const { AREAS } = await import('/src/regras/mapa.ts'); for (const a of AREAS) if (a.z0 < -180) greedlock.jogo.vistas.add(a.id); }); await p.keyboard.press('KeyM'); await espera(400); await foto('246-mapa-alas'); await p.keyboard.press('KeyM');
      await vai(-16.9, -320, O); await acaoTem('elevador de macas'); confere('o elevador volta ao Raio-X', await segurar(() => greedlock.jogo.andar === 4)); await espera(900); await foto('247-raio-x-elevador');
      confere('a gravação leva as alas, a senha e os internos', await le(async () => { const { paraTexto, deTexto } = await import('/src/regras/gravacao.ts'); const g = deTexto(paraTexto(greedlock.gravacao())).expedicao.estado; return g.lugar === 'hospital' && g.alas.aberta === 0 && g.chamada.numero === greedlock.jogo.chamada.numero && g.inimigos.length === greedlock.jogo.inimigos.length && g.quartos.length === 26; }));
    }
    if (nome === 'topo') {
      await abre('?semente=7&lugar=hospital&topo=1'); await longe(); await calado(); await le(() => { greedlock.casa.topo = false; greedlock.jogo.alas.aberta = 2; greedlock.jogo.alas.abertura = [0, 0, 1]; });
      await vai(0, -324.8, 0); await acaoTem('subir ao Corredor 500'); confere('a escada da Ala C sobe', await segurar(() => greedlock.jogo.andar === 6)); confere('avisa que é o último andar', (await texto('#aviso')).includes('último andar') && await le(() => greedlock.casa.topo)); await espera(1200); await foto('250-patamar-500');
      for (const [n, x, z, g, i] of [['251-corredor-500', 0, -401, 0, 0], ['252-corredor-b', 3, -412.8, O, 0], ['253-cirurgia', 0, -415.4, 0, -0.1], ['254-necroterio', -9.4, -415.8, 0.25, -0.05], ['255-arquivo', 11, -416, 0, -0.05], ['256-vestiario', 14, -409.6, 2.6, -0.1], ['257-monta-carga', -14, -403, S, -0.05]]) { await vai(x, z, g, i); await foto(n); }
      // a Gaveta 000
      await vai(-11, -423.2, 0, -0.05); await acaoTem('Gaveta 000: só abre'); await p.keyboard.press('KeyE'); confere('sem senha, não abre', await quando(() => greedlock.jogo.aviso.texto.includes('Pegue uma senha')));
      await vai(-8.6, -415.9, S, -0.2); await acaoTem('Pegar uma senha'); await foto('258-dispensador'); await p.keyboard.press('KeyE'); await espera(300); const minha = await le(() => greedlock.jogo.chamada.minha); confere('a senha fica na tela', (await texto('#senha')).includes(`Sua senha: ${String(minha).padStart(3, '0')}`), await texto('#senha')); await foto('259-minha-senha');
      await vai(-11, -423.2, 0, -0.05, 200); confere('chega a vez em menos de um minuto', await quando(() => greedlock.jogo.chamada.fase === 'vez', 60000) && await le((m) => greedlock.jogo.chamada.numero === m && greedlock.jogo.atencao.sanidade === 100, minha)); await espera(300); await foto('260-sua-vez'); await acaoTem('Abrir a Gaveta 000');
      await p.keyboard.press('KeyE'); confere('na vez, abre', await quando(() => greedlock.jogo.aberto?.tipo === 'gavetaFinal')); await espera(1600); await foto('261-gaveta-aberta'); await p.keyboard.press('Tab'); await quando(() => !greedlock.jogo.painelAberto && !!document.pointerLockElement); await calado();
      // o prontuário
      await le(() => { greedlock.jogo.jogador.mochila.pilhas = []; }); await vai(11, -422.2, 0, -0.35); await acaoTem('Ver o prontuário'); await foto('262-prontuario'); await p.keyboard.press('KeyE'); await quando(() => greedlock.jogo.painelAberto); await espera(500); await foto('263-prontuario-painel'); await le(() => { const j = greedlock.jogo; j.pegar(j.aberto.grade.pilhas[0]); }); await p.keyboard.press('Tab'); await quando(() => !greedlock.jogo.painelAberto && !!document.pointerLockElement); confere('sai do leitoril', await quando(() => !greedlock.jogo.cenario.decoracao.unico.visible));
      // a hora de dormir
      await le(() => { greedlock.jogo.hora.falta = 0.1; }); await vai(0.4, -405.6, L, -0.3, 300); confere('o sino toca', await quando(() => document.querySelector('#senha').className === 'sino')); await foto('264-hora-de-dormir'); await acaoTem('Deitar-se'); await p.keyboard.press('KeyE'); confere('deita-se', await quando(() => !!greedlock.jogo.deitado)); await espera(700); await foto('265-deitado');
      confere('ganha um presente', await quando(() => greedlock.jogo.regra.titulo === 'Bons sonhos') && await le(() => greedlock.jogo.recipientes.some((r) => r.tipo === 'chao' && ['A', 'S'].includes(r.grade.pilhas[0].item.nivel)))); await p.keyboard.press('KeyE'); confere('e se levanta', await quando(() => !greedlock.jogo.deitado)); await espera(600); await foto('266-presente');
      await le(async () => { const { AREAS } = await import('/src/regras/mapa.ts'); for (const a of AREAS) if (a.z0 < -380) greedlock.jogo.vistas.add(a.id); }); await p.keyboard.press('KeyM'); await espera(400); await foto('267-mapa-topo'); await p.keyboard.press('KeyM');
      // sair e ver o prontuário na garagem
      const e = await le(async () => { const { SAIDAS } = await import('/src/regras/saidas.ts'); const s = SAIDAS[greedlock.jogo.saidas[6].ativa]; return { ...s.ponto, frente: s.frente }; }); await vai(e.x, e.z, e.frente, 0); confere('sai pelo último andar', await segurar(() => !!greedlock.jogo.fim)); await quando(() => !document.querySelector('#resumo').hidden); confere('o resumo fala do prontuário', (await texto('#resumo')).includes('prontuário')); await foto('268-resumo');
      await espera(700); await p.mouse.move(640, 360); await p.mouse.down(); await p.mouse.up(); await quando(() => greedlock.jogo.nome === 'garagem'); await vai(-2.2, -1.6, 0.1, 0); await foto('269-prontuario-na-garagem'); confere('ele está na garagem', await le(() => greedlock.casa.prontuario === true && greedlock.jogo.oficina.quadro.visible));
    }
  }

  // as três mesas da garagem, a aba Casa, o equipamento S/S+ e as melhorias visuais (D-38 a D-48, D-212)
  if (roda('casa')) {
    const quando = (f, ms = 8000, ...a) => p.waitForFunction(f, { timeout: ms }, ...a).then(() => true, () => false), le = (f, ...a) => p.evaluate(f, ...a);
    const vai = async (x, z, giro, inclinacao = -0.08, ms = 600) => { await le((x, z, g, i) => { const j = greedlock.jogo; Object.assign(j.corpo, { x, z, vx: 0, vz: 0 }); j.ombro.giro = g; j.ombro.inclinacao = i; }, x, z, giro, inclinacao); await espera(ms); };
    const clicaEm = async (s) => { await p.waitForSelector(s, { timeout: 4000 }); await p.$eval(s, (e) => e.scrollIntoView({ block: 'center' })); const c = await p.$eval(s, (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await p.mouse.move(...c); await espera(150); await p.mouse.down(); await p.mouse.up(); await espera(150); };
    const texto = (s) => p.$eval(s, (e) => e.textContent);
    await le(() => localStorage.clear());
    await p.goto(servidor.resolvedUrls.local[0], { waitUntil: 'load' }); await p.waitForFunction('window.greedlock'); await espera(500); await p.click('#capa main h1'); await quando(() => greedlock.entrada.ativa);
    await le(() => greedlock.fixarEscala(0));
    await le(() => Object.assign(greedlock.casa, { dinheiro: 3e6, fundo: true })); await le(() => { greedlock.casa.contas.voltas = 1; });
    await vai(1.7, -2.4, 0); await p.keyboard.press('KeyE'); await clicaEm('[data-aba=casa]'); await espera(200); await foto('310-loja-casa');
    confere('as visuais esperam a casa completa', await le(() => { const b = document.querySelector('[data-comprar=neon]'); return !b || b.disabled || !!b.closest('.fechada, [disabled]') || b.classList.contains('fechada'); }));
    for (const id of ['deposito', 'deposito', 'deposito', 'bancada', 'abertura', 'colecao']) await clicaEm(`[data-comprar=${id}]`);
    confere('três depósitos e três mesas', await le(() => greedlock.casa.nivel === 3 && greedlock.casa.estacoes.length === 3 && greedlock.casa.dinheiro === 3e6 - 1010000 - 46000), String(await le(() => greedlock.casa.dinheiro)));
    await foto('311-loja-casa-completa');
    for (const id of ['paredes', 'piso', 'luzes', 'valsa', 'plantas', 'vitrine', 'sala', 'neon']) await clicaEm(`[data-comprar=${id}]`);
    confere('as oito melhorias somam um milhão', await le(() => greedlock.casa.melhorias.length === 8 && greedlock.casa.dinheiro === 3e6 - 2056000)); await foto('312-loja-tudo');
    await p.keyboard.press('Tab');
    await le(async () => { const { CATALOGO } = await import('/src/regras/itens.ts'); const { CAIXAS } = await import('/src/regras/caixas.ts'); const { fechado } = await import('/src/regras/tesouros.ts'); const { guardar } = await import('/src/regras/mochila.ts');
      const g = greedlock.casa.deposito.grade, poe = (i, n = 1) => guardar(g, { item: i, n });
      for (const n of ['S+', 'S', 'S', 'A', 'A', 'A']) poe(CATALOGO.filter((i) => i.nivel === n && !fechado(i) && !g.pilhas.some((q) => q.item === i))[0]);
      for (const n of ['C', 'A', 'S+']) poe(CATALOGO.find((i) => fechado(i) && i.nivel === n));
      for (const i of CAIXAS.sabores.itens) poe(i, 2); for (const i of CAIXAS.equipe.itens.slice(1)) poe(i); });
    await vai(3.9, 3, 0.95, -0.12, 900); await foto('313-garagem-a'); await vai(-3.9, 2.2, -0.75, -0.12, 900); await foto('314-garagem-b'); await vai(3.4, -2.2, 2.2, -0.12, 900); await foto('315-garagem-c'); await vai(-3.6, -2.4, 3.9, -0.12, 900); await foto('316-garagem-d');
    confere('com a rádio nova, toca a valsa', await quando(() => greedlock.som.tocando === 'valsa'));
    // depósito com 500 espaços, que rola
    await vai(-3.4, -1.2, Math.PI / 2); await p.keyboard.press('KeyE'); await quando(() => greedlock.jogo.aberto); await espera(300); await foto('317-deposito-500');
    confere('o depósito grande rola', await le(() => { const r = document.querySelector('.rola'); return !!r && r.scrollHeight > r.clientHeight + 100; })); await p.keyboard.press('Tab');
    // bancada
    await vai(-3.05, -2.5, 0); confere('convite da bancada', (await texto('#acao')).includes('bancada')); await p.keyboard.press('KeyE'); await espera(400); await foto('318-bancada');
    await clicaEm('#estacao [data-classe=protecao]'); await clicaEm('#estacao .niveis [data-nivel="S"]'); await foto('319-bancada-protecao');
    const antes = await le(() => greedlock.casa.dinheiro); await clicaEm('#estacao [data-fazer]');
    confere('a bancada faz a peça e cobra a taxa', await le((a) => greedlock.casa.dinheiro < a && greedlock.casa.deposito.grade.pilhas.some((q) => q.item.id === 'peca/protecao/S'), antes)); await foto('320-bancada-feita');
    await clicaEm('#estacao [data-classe=mochila]'); await clicaEm('#estacao .niveis [data-nivel="S+"]'); await foto('321-bancada-mochila'); await clicaEm('#estacao [data-fechar]');
    confere('o botão Fechar fecha', await quando(() => document.querySelector('#estacao').hidden && !!document.pointerLockElement));
    // abertura
    await vai(-2.85, 2.5, Math.PI); await p.keyboard.press('KeyE'); await espera(400); await foto('322-abertura-livre'); await clicaEm('#estacao [data-por="0"]'); await foto('323-abertura-serrando');
    confere('a mala vai para a mesa', await le(() => greedlock.casa.abertura?.faltam > 0)); await le(() => { greedlock.casa.abertura.faltam = 0; greedlock.jogo.versao++; }); await espera(300); await foto('324-abertura-pronta');
    const pagou = await le(() => greedlock.casa.abertura.valor), tinha = await le(() => greedlock.casa.dinheiro); await clicaEm('#estacao [data-recolher]');
    confere('recolher paga o que havia dentro', await le((v) => greedlock.casa.dinheiro === v && !greedlock.casa.abertura, pagou + tinha)); await p.keyboard.press('Tab');
    // coleção
    await vai(-1.95, 1.5, 0); await p.keyboard.press('KeyE'); await espera(400); await foto('325-colecao'); await clicaEm('#estacao [data-montar=sabores]'); await clicaEm('#estacao [data-levar=sabores]'); await espera(200); await foto('326-colecao-montada');
    confere('a caixa montada vai junto', await le(() => greedlock.casa.levar === 'sabores' && greedlock.casa.caixas.length === 1)); await p.keyboard.press('Tab');
    for (const [n, x, z, g] of [['bancada', -3.05, -1.9, 0], ['abertura', -2.6, 1.9, Math.PI], ['colecao', -1.2, 1.8, 0.4], ['vitrine', 2.6, 0.6, -0.9]]) { await vai(x, z, g, -0.25, 800); await foto(`327-mesa-${n}`); }
    await vai(0, 3.1, Math.PI); await espera(300); confere('o portão lembra a caixa', (await texto('#acao')).includes('Com a caixa'));
    await p.keyboard.down('KeyE'); await quando(() => greedlock.jogo.nome === 'hotel'); await p.keyboard.up('KeyE'); await semInimigo(); await espera(800); await foto('328-chega-com-a-caixa');
    confere('chega ao hotel com ela nos braços', await le(() => greedlock.jogo.carregando && greedlock.casa.caixas.length === 0 && !greedlock.casa.levar));
    // fechar no meio e voltar: a caixa continua com ele
    await p.reload({ waitUntil: 'load' }); await p.waitForFunction('window.greedlock'); await espera(500); await p.click('#capa main h1'); await quando(() => greedlock.entrada.ativa);
    confere('depois da pausa, a caixa continua nos braços', await le(() => greedlock.jogo.carregando && greedlock.casa.melhorias.length === 8));
    await semInimigo(); await vai(0, 8.2, Math.PI); await p.keyboard.down('KeyE'); const saiu = await quando(() => !document.querySelector('#resumo').hidden); await p.keyboard.up('KeyE'); await espera(300); await foto('329-resumo-caixa');
    confere('sair com ela nos braços a traz de volta', saiu && await le(() => greedlock.casa.caixas.includes('sabores')));
  }

  // depois do fundo (5E): o telefone, a encomenda e a caixa vendida à figura
  if (roda('telefone')) {
    const quando = (f, ms = 8000, ...a) => p.waitForFunction(f, { timeout: ms }, ...a).then(() => true, () => false), le = (f, ...a) => p.evaluate(f, ...a);
    const vai = async (x, z, giro, inclinacao = -0.08, ms = 600) => { await le((x, z, g, i) => { const j = greedlock.jogo; Object.assign(j.corpo, { x, z, vx: 0, vz: 0 }); j.ombro.giro = g; j.ombro.inclinacao = i; }, x, z, giro, inclinacao); await espera(ms); };
    const texto = (s) => p.$eval(s, (e) => e.textContent);
    const abre = async (extra) => { await p.goto(`${servidor.resolvedUrls.local[0]}?semente=7&expedicao=2${extra}`, { waitUntil: 'load' }); await p.waitForFunction('window.greedlock'); await espera(500); await p.click('#capa main h1'); await quando(() => greedlock.entrada.ativa); await le(() => greedlock.fixarEscala(0)); await semInimigo(); };
    await abre(''); confere('antes do fundo, nenhum telefone toca', await le(() => greedlock.jogo.telefone === undefined));
    await abre('&fundo=1');
    const lugares = await le(async () => (await import('/src/regras/telefone.ts')).TELEFONES);
    for (const [i, t] of lugares.entries()) { await vai(t.x + Math.sin(t.giro) * 1.9, t.z + Math.cos(t.giro) * 1.9, t.giro + 0.25, -0.05, 100); await le(() => greedlock.jogo.mudarDeAndar()); await espera(900); await foto(`340-telefone-${i}`); }
    await vai(0, 5, 0); await le(() => { greedlock.jogo.mudarDeAndar(); greedlock.jogo.telefone.falta = 0.05; });
    confere('o telefone toca', await quando(() => greedlock.jogo.telefone.fase === 'tocando')); await espera(300);
    confere('e a tela avisa', (await texto('#regra')).includes('telefone está tocando')); await foto('341-tocando');
    const t = lugares[await le(() => greedlock.jogo.telefone.qual)]; await vai(t.x + Math.sin(t.giro) * 0.8, t.z + Math.cos(t.giro) * 0.8, t.giro);
    confere('convite para atender', (await texto('#acao')).includes('Atender')); await foto('342-atender'); await p.keyboard.press('KeyE');
    confere('atender traz a encomenda', await quando(() => !!greedlock.jogo.pedido) && await quando(() => document.querySelector('#regra').textContent.includes('Encomenda'))); await espera(200); await foto('343-encomenda');
    // entrega: um item que serve vale o preço e o bônus
    const c = await le(() => greedlock.jogo.lugarDaFigura), [dx, dz] = c.area === 'corredor-100' ? [1, 0] : c.z > 5 ? [0, -1] : [0, 1];
    await le(async () => { const { CATALOGO } = await import('/src/regras/itens.ts'), { serve } = await import('/src/regras/telefone.ts'), { guardar } = await import('/src/regras/mochila.ts'); guardar(greedlock.jogo.jogador.mochila, { item: CATALOGO.find((i) => serve(greedlock.jogo.pedido, i)), n: 1 }); });
    await vai(c.x + dx, c.z + dz, Math.atan2(dx, dz)); await p.keyboard.press('KeyE'); await quando(() => greedlock.jogo.aberto?.tipo === 'comprador');
    const [valor, bonus] = await le(() => { const j = greedlock.jogo, q = j.jogador.mochila.pilhas.at(-1); const v = [q.item.valor, j.pedido.bonus]; j.tirarDaMochila(q); return v; }); await espera(300); await foto('344-venda-encomenda');
    const b = await p.$eval('[data-vender]', (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await p.mouse.move(...b); await espera(150); await p.mouse.down(); await p.mouse.up();
    confere('a venda paga o preço e o bônus', await quando((v) => greedlock.jogo.jogador.mochila.pilhas.filter((q) => q.item.uso === 'dinheiro').reduce((s, q) => s + q.n, 0) === v, 8000, valor + bonus), `$ ${valor} + $ ${bonus}`);
    confere('e a encomenda termina', await le(() => greedlock.jogo.pedido === undefined)); await p.keyboard.press('Tab');
    // sem resposta, quebra a regra
    await le(() => { const j = greedlock.jogo; Object.assign(j.telefone, { fase: 'tocando', falta: 0.2, qual: 0 }); delete j.telefone.encomenda; });
    confere('sem resposta, quebra a regra', await quando(() => greedlock.jogo.telefone.fase === 'perdido' && document.querySelector('#regra').textContent.includes('Quando o telefone tocar'))); await foto('345-perdeu');

    // a caixa nos braços
    await abre('&caixa=baile'); await vai(0, 3, 0.3, -0.12, 900); await foto('346-caixa-nos-bracos');
    confere('com a caixa, não ataca nem corre', await le(() => greedlock.jogo.carregando));
    const de = await le(() => greedlock.jogo.corpo.z); await p.keyboard.down('ShiftLeft'); await segura('KeyW', 900); await p.keyboard.up('ShiftLeft'); const ate = await le(() => greedlock.jogo.corpo.z);
    confere('anda devagar', de - ate > 0.5 && de - ate < 2, `${(de - ate).toFixed(2)} m`);
    await p.mouse.down(); await p.mouse.up(); await espera(500); confere('o clique larga a caixa no chão', await le(() => !greedlock.jogo.carregando && !!greedlock.jogo.caixa)); await le(() => { greedlock.jogo.ombro.inclinacao = -0.4; }); await espera(400); await foto('347-caixa-no-chao');
    confere('convite para pegar', (await texto('#acao')).includes('Pegar a caixa')); await p.keyboard.press('KeyE'); confere('e volta aos braços', await quando(() => greedlock.jogo.carregando));
    const f = await le(() => greedlock.jogo.lugarDaFigura), [fx, fz] = f.area === 'corredor-100' ? [1, 0] : f.z > 5 ? [0, -1] : [0, 1];
    await vai(f.x + fx, f.z + fz, Math.atan2(fx, fz)); confere('a figura quer a caixa', (await texto('#acao')).includes('Entregar a caixa')); await foto('348-entregar');
    await p.keyboard.press('KeyE'); confere('sem espaço para o dinheiro, ela espera', await quando(() => document.querySelector('#aviso').textContent.includes('30 espaços livres')) && await le(() => greedlock.jogo.carregando)); await le(() => { greedlock.jogo.jogador.mochila.pilhas = []; });
    await p.keyboard.press('KeyE'); confere('e paga por ela', await quando(() => !greedlock.jogo.caixa && greedlock.jogo.jogador.mochila.pilhas.filter((q) => q.item.uso === 'dinheiro').reduce((s, q) => s + q.n, 0) === 150000)); await espera(300); await foto('349-vendida');
    // equipamento S e S+ nas mãos e nas costas
    for (const [k, n] of ['S', 'S+'].entries()) for (const [e, e2] of [['equilibrada', 'revolver'], ['rapida', 'espingarda'], ['pesada', 'pregos'], ['longa', 'besta']]) {
      for (const mao of ['corpo', 'fogo']) { await le(async (n, e, mao) => { const { arma, peca } = await import('/src/regras/itens.ts'); const j = greedlock.jogo.jogador; j.equipado[mao] = arma(e, n); j.equipado.mochila = peca('mochila', n); j.naMao = mao; }, n, mao === 'corpo' ? e : e2, mao); await vai(0, 4, 0.4, -0.05, 350); await p.screenshot({ path: `${saida}/35${k}-${mao}-${mao === 'corpo' ? e : e2}.png`, clip: { x: 340, y: 160, width: 480, height: 540 } }); }
    }
  }

  if (roda('medir')) {
  const DO_HOTEL = [['saguão', 0, 6.5, 0], ['corredor', 0, -1, 0], ['corredor 200', -6.5, -61, 0], ['restaurante', -7, 5.3, 1.57], ['salão', -3.5, -78, 0], ['lavanderia', -11.2, -82, 1.57], ['corredor 000', 0, -117, 0], ['curva do 000', -5.8, -128.8, -1.57], ['gerência', 11, -142.6, 0]];
  const DO_HOSPITAL = [['recepção', 0, -194, 0], ['corredor 300', 0, -201, 0], ['farmácia', 8, -192, -0.8], ['posto', 0, -297, 0], ['refeitório', -9, -316, 0.9], ['corredor 500', 0, -401, 0], ['necrotério', -9.4, -415.8, 0.25]];
  for (const lugares of [DO_HOTEL, DO_HOSPITAL]) {
  if (lugares === DO_HOSPITAL) { await p.setViewport({ width: 1280, height: 720 }); await p.goto(`${servidor.resolvedUrls.local[0]}?semente=7&lugar=hospital`, { waitUntil: 'load' }); await p.waitForFunction('window.greedlock'); await espera(500); await p.click('#capa main h1'); await espera(1000); }
  for (const [w, h, e] of [[1280, 720, 0], [1920, 1080, 0], [1920, 1080, 2]]) {
    await p.evaluate((e) => greedlock.fixarEscala(e), e);
    await p.setViewport({ width: w, height: h });
    for (const [lugar, x, z, g] of lugares) {
      await poe(x, z, g); await p.evaluate(() => greedlock.jogo.mudarDeAndar()); await espera(500);
      const r = await p.evaluate(() => new Promise((fim) => {
        const t = []; let u = performance.now();
        const f = () => { const n = performance.now(); t.push(n - u); u = n; if (t.length < 120) requestAnimationFrame(f); else { t.sort((a, b) => a - b); fim({ media: t.reduce((a, b) => a + b) / t.length, p95: t[114], chamadas: greedlock.renderer.info.render.calls, triangulos: greedlock.renderer.info.render.triangles, buffer: greedlock.renderer.domElement.width }); } };
        requestAnimationFrame(f);
      }));
      console.log(`      ${w}x${h} ${lugar}: média ${r.media.toFixed(1)} ms, p95 ${r.p95.toFixed(1)} ms, ${r.chamadas} chamadas, ${r.triangulos} triângulos, largura desenhada ${r.buffer}`);
    }
  }
  }
  }
  console.log('      placa:', await p.evaluate(() => { const g = greedlock.renderer.getContext(); const e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER); }));
  confere('nenhum erro na página', erros.length === 0, erros.join(' | '));
} finally {
  await navegador.close();
  if (firefox) rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  await servidor.close();
}
if (ingles) for (const s of semTraducao) console.log(`SEM  ${JSON.stringify(s)}`);
process.exit(falhas ? 1 : 0);

// Abre o jogo no Chrome, ou no Firefox com NAVEGADOR=firefox, sem janela. Joga um roteiro curto, tira fotos e mede o tempo de quadro.
import { mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const saida = `${raiz}testes/saida`;
mkdirSync(saida, { recursive: true });
const servidor = await createServer({ root: raiz, server: { port: 5199, strictPort: false }, logLevel: 'error' });
await servidor.listen();
const firefox = process.env.NAVEGADOR === 'firefox';
// o Firefox do Ubuntu (snap) não enxerga /tmp: o perfil descartável fica aqui
const perfil = `${saida}/perfil-firefox`;
if (firefox) { rmSync(perfil, { recursive: true, force: true }); mkdirSync(perfil); }
const navegador = await puppeteer.launch(firefox ? { browser: 'firefox', executablePath: process.env.FIREFOX ?? '/bin/firefox', headless: true, userDataDir: perfil } : {
  executablePath: process.env.CHROME ?? '/bin/google-chrome', headless: true,
  ignoreDefaultArgs: ['--disable-gpu'],
  args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--no-first-run'],
});
// `medir` ou `roteiro` roda só uma das partes
const soMedir = process.argv[2] === 'medir';
const soRoteiro = process.argv[2] === 'roteiro';
let falhas = 0;
const confere = (nome, ok, extra = '') => { console.log(`${ok ? 'ok   ' : 'FALHA'} ${nome} ${extra}`); if (!ok) falhas++; };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  const p = await navegador.newPage();
  const erros = [];
  p.on('pageerror', (e) => erros.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warn') erros.push(m.text()); });
  await p.setViewport({ width: 1280, height: 720 });
  await p.goto(servidor.resolvedUrls.local[0], { waitUntil: 'load' });
  await p.waitForFunction('window.greedlock');
  await espera(500);
  await p.screenshot({ path: `${saida}/0-capa.png` });
  await p.click('#capa');
  await espera(500);
  const preso = await p.evaluate(() => greedlock.entrada.ativa);
  confere('clicar na capa prende o mouse e começa', preso);
  // o roteiro tira fotos, que atrasam os quadros: a escala fica fixa
  await p.evaluate(() => greedlock.fixarEscala(0));

  const foto = (n) => p.screenshot({ path: `${saida}/${n}.png` });
  const corpo = () => p.evaluate(() => ({ ...greedlock.jogo.corpo }));
  const quarto = (n) => p.evaluate((n) => { const { quarto, ...e } = greedlock.jogo.quartos.find((q) => q.quarto.numero === n); return e; }, n);
  const poe = async (x, z, giro, inclinacao = -0.08) => {
    await p.evaluate((x, z, g, i) => { const j = greedlock.jogo; j.corpo.x = x; j.corpo.z = z; j.ombro.giro = g; j.ombro.inclinacao = i; }, x, z, giro, inclinacao);
    await espera(900);
  };
  const segura = async (tecla, ms) => { await p.keyboard.down(tecla); await espera(ms); await p.keyboard.up(tecla); };

  if (!soMedir) {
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
  await segura('KeyW', 1300);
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

  if (!soRoteiro) {
  for (const [w, h, e] of [[1280, 720, 0], [1920, 1080, 0], [1920, 1080, 2]]) {
    await p.evaluate((e) => greedlock.fixarEscala(e), e);
    await p.setViewport({ width: w, height: h });
    for (const [lugar, x, z, g] of [['saguão', 0, 6.5, 0], ['corredor', 0, -1, 0]]) {
      await poe(x, z, g);
      const r = await p.evaluate(() => new Promise((fim) => {
        const t = []; let u = performance.now();
        const f = () => { const n = performance.now(); t.push(n - u); u = n; if (t.length < 120) requestAnimationFrame(f); else { t.sort((a, b) => a - b); fim({ media: t.reduce((a, b) => a + b) / t.length, p95: t[114], chamadas: greedlock.renderer.info.render.calls, triangulos: greedlock.renderer.info.render.triangles, buffer: greedlock.renderer.domElement.width }); } };
        requestAnimationFrame(f);
      }));
      console.log(`      ${w}x${h} ${lugar}: média ${r.media.toFixed(1)} ms, p95 ${r.p95.toFixed(1)} ms, ${r.chamadas} chamadas, ${r.triangulos} triângulos, largura desenhada ${r.buffer}`);
    }
  }
  }
  console.log('      placa:', await p.evaluate(() => { const g = greedlock.renderer.getContext(); const e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER); }));
  confere('nenhum erro na página', erros.length === 0, erros.join(' | '));
} finally {
  await navegador.close();
  await servidor.close();
}
process.exit(falhas ? 1 : 0);

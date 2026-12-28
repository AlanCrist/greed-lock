// Fotografa figuras e cantos do jogo no Chrome, sem jogar. `node testes/vitrine.mjs figuras` ou `node testes/vitrine.mjs cantos nome:x,z,giro[,inclinacao] …`. ENDERECO muda o endereço (?semente=7&lugar=hospital).
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';

const raiz = fileURLToPath(new URL('..', import.meta.url)), saida = `${raiz}testes/saida`;
mkdirSync(saida, { recursive: true });
const servidor = await createServer({ root: raiz, server: { port: Number(process.env.PORTA ?? 5299) }, logLevel: 'error' });
await servidor.listen();
const navegador = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/bin/google-chrome', headless: true, ignoreDefaultArgs: ['--disable-gpu'], args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--no-first-run'] });
try {
  const p = await navegador.newPage();
  p.on('pageerror', (e) => console.log('ERRO', e.message));
  p.on('console', (m) => { if (['error', 'warn'].includes(m.type())) console.log(m.type(), m.text()); });
  await p.setViewport({ width: 1280, height: 720 });
  await p.goto(`${servidor.resolvedUrls.local[0]}${process.env.ENDERECO ?? '?semente=7&expedicao=2'}`, { waitUntil: 'load' });
  await p.waitForFunction('window.greedlock');
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const [modo, ...resto] = process.argv.slice(2);
  if (modo === 'figuras') {
    await p.evaluate(async (nomes, perto, giro) => {
      const T = await import('/node_modules/.vite/deps/three.js').catch(() => import('three'));
      const { Corpo3D } = await import('/src/visual/corpo.ts');
      const r = greedlock.renderer; r.setAnimationLoop(null);
      for (const e of document.body.children) if (e.id !== 'tela') e.style.display = 'none';
      const cena = new T.Scene(); cena.background = new T.Color(0x6a7a78);
      cena.add(new T.HemisphereLight(0xffffff, 0x556666, 1.6));
      const sol = new T.DirectionalLight(0xffe8c8, 2.6); sol.position.set(-3, 5, -4); cena.add(sol);
      nomes.forEach((n, i) => { const c = new Corpo3D(...n.split('+')); c.grupo.position.x = (i - (nomes.length - 1) / 2) * (perto ? 0.55 : 1.15); c.grupo.rotation.y = giro; cena.add(c.grupo); });
      const cam = new T.PerspectiveCamera(30, 1280 / 720, 0.1, 50); if (perto) { cam.position.set(0, perto, -Math.max(1.6, nomes.length * 0.62)); cam.lookAt(0, perto, 0); } else { cam.position.set(0, 1.25, -Math.max(4.4, nomes.length * 1.3)); cam.lookAt(0, 1, 0); }
      r.setPixelRatio(1); r.setSize(1280, 720, false); r.render(cena, cam); r.render(cena, cam);
    }, resto.length ? resto : ['rosto1+roupaJaqueta+mochilaKit', 'mensageiro', 'camareira', 'hospede', 'casaco+sombra'], Number(process.env.PERTO ?? 0), Number(process.env.GIRO ?? 0.35));
    await p.screenshot({ path: `${saida}/vitrine-${process.env.NOME ?? 'figuras'}.png` });
  } else {
    await p.click('#capa'); await espera(400);
    await p.evaluate(() => { greedlock.fixarEscala(0); const j = greedlock.jogo; for (const i of j.inimigos ?? []) Object.assign(i, { situacao: 'morto', tempo: -1e9, z: -900 }); });
    for (const c of resto) {
      const [nome, em] = c.split(':'), [x, z, giro, inc = -0.08] = em.split(',').map(Number);
      await p.evaluate((x, z, g, i) => { const j = greedlock.jogo; j.corpo.x = x; j.corpo.z = z; j.ombro.giro = g; j.ombro.inclinacao = i; j.mudarDeAndar?.(); }, x, z, giro, inc);
      await espera(1100);
      await p.screenshot({ path: `${saida}/vitrine-${nome}.png` });
    }
  }
  console.log(await p.evaluate(() => { const { render, memory } = greedlock.renderer.info; return JSON.stringify({ ...render, ...memory }); }));
} finally { await navegador.close(); await servidor.close(); }

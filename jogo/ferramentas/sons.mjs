// Corta, limpa e nivela os sons de ferramentas/sons/receita.js, e grava tudo em src/dados/sons.bin. Anota a licença de cada arquivo.
// Pede o Chrome, que decodifica, e o gst-launch-1.0, que comprime em Ogg Vorbis (os dois já vêm no Ubuntu com Chrome).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { PACOTES, SONS } from './sons/receita.js';

const aqui = (c) => fileURLToPath(new URL(c, import.meta.url));
const arquivoDe = (de) => { const [p, nome] = de.split('/'), f = readdirSync(aqui(`sons/${p}`)).find((a) => a.replace(/\.\w+$/, '') === nome); if (!f) throw new Error(`Falta ${de}`); return `${p}/${f}`; };
const nomes = Object.keys(SONS), arquivos = nomes.map((n) => arquivoDe(SONS[n].de));

const servidor = createServer((q, r) => { const i = q.url.slice(1); if (!/^\d+$/.test(i)) { r.setHeader('content-type', 'text/html'); r.end('<p>'); return; } r.end(readFileSync(aqui(`sons/${arquivos[i]}`))); }).listen(0);
const raiz = `http://localhost:${servidor.address().port}/`;
const navegador = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', headless: true });
const p = await navegador.newPage();
await p.goto(raiz);
const pasta = mkdtempSync(join(tmpdir(), 'sons-')), indice = [], dados = [];
for (const [i, nome] of nomes.entries()) {
  const { de: _, ...o } = SONS[nome];
  const r = await p.evaluate(async (i, o) => {
    const T = 44100;
    const b = await new OfflineAudioContext(1, 1, T).decodeAudioData(await (await fetch(`/${i}`)).arrayBuffer());
    // um canal só: quem dá a direção é o jogo
    const mono = new Float32Array(b.length);
    for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let k = 0; k < d.length; k++) mono[k] += d[k] / b.numberOfChannels; }
    let a = 0, z = mono.length - 1;
    if (!o.laco) { let pico = 0; for (const v of mono) pico = Math.max(pico, Math.abs(v)); while (a < z && Math.abs(mono[a]) < pico * 0.03) a++; while (z > a && Math.abs(mono[z]) < pico * 0.012) z--; a = Math.max(0, a - 60); }
    if (o.dura) z = Math.min(z, a + Math.round(o.dura * T));
    const vel = o.vel ?? 1, n = Math.floor((z - a) / vel);
    const c = new OfflineAudioContext(1, n, T), trecho = c.createBuffer(1, z - a, T);
    trecho.copyToChannel(mono.subarray(a, z), 0);
    let no = new AudioBufferSourceNode(c, { buffer: trecho, playbackRate: vel });
    no.start();
    for (const [type, frequency] of [['highpass', 35], ...(o.grave ? [['lowpass', o.grave]] : [])]) no = no.connect(new BiquadFilterNode(c, { type, frequency }));
    no.connect(c.destination);
    let d = (await c.startRendering()).getChannelData(0);
    if (o.laco) {
      // o fim se mistura ao começo, e a emenda não estala
      const e = Math.round(o.laco * T), m = d.length - e, s = d.slice(0, m);
      for (let k = 0; k < e; k++) { const x = k / e; s[k] = d[k] * Math.sqrt(x) + d[m + k] * Math.sqrt(1 - x); }
      d = s;
    } else for (let k = 0, f = Math.min(d.length, Math.round(T * (o.dura ? 0.06 : 0.012))); k < f; k++) { d[d.length - 1 - k] *= k / f; if (k < 40) d[k] *= k / 40; }
    // o trecho de 50 ms mais forte fica igual em todos; um estalo curto para antes, no pico
    let maior = 0, pico = 0;
    const w = Math.min(2205, d.length);
    for (let k = 0; k + w <= d.length; k += 500) { let v = 0; for (let j = k; j < k + w; j++) v += d[j] * d[j]; maior = Math.max(maior, v / w); }
    for (const v of d) pico = Math.max(pico, Math.abs(v));
    const g = Math.min(0.2 / Math.sqrt(maior), 0.97 / pico);
    const s16 = Int16Array.from(d, (v) => Math.round(v * g * 32767));
    let t = ''; const u = new Uint8Array(s16.buffer); for (let k = 0; k < u.length; k += 8192) t += String.fromCharCode(...u.subarray(k, k + 8192));
    return { dados: btoa(t), segundos: d.length / T, falta: 20 * Math.log10((g * Math.sqrt(maior)) / 0.2) };
  }, i, o);
  const pcm = Buffer.from(r.dados, 'base64'), w = Buffer.alloc(44);
  w.write('RIFF', 0); w.writeUInt32LE(36 + pcm.length, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(1, 22); w.writeUInt32LE(44100, 24); w.writeUInt32LE(88200, 28); w.writeUInt16LE(2, 32); w.writeUInt16LE(16, 34); w.write('data', 36); w.writeUInt32LE(pcm.length, 40);
  const wav = join(pasta, `${nome}.wav`), ogg = join(pasta, `${nome}.ogg`);
  writeFileSync(wav, Buffer.concat([w, pcm]));
  execFileSync('gst-launch-1.0', ['-q', 'filesrc', `location=${wav}`, '!', 'wavparse', '!', 'audioconvert', '!', 'vorbisenc', 'quality=0.35', '!', 'oggmux', '!', 'filesink', `location=${ogg}`]);
  const f = readFileSync(ogg);
  indice.push({ nome, bytes: f.length, ...(o.laco && { laco: true }) });
  dados.push(f);
  if (process.argv.includes('-v')) console.log(nome.padEnd(20), r.segundos.toFixed(2), 's', `${f.length} B`, r.falta < -0.5 ? `${r.falta.toFixed(1)} dB` : '');
}
await navegador.close();
servidor.close();
rmSync(pasta, { recursive: true });
const cabeca = Buffer.from(JSON.stringify(indice)), n = Buffer.alloc(4);
n.writeUInt32LE(cabeca.length);
writeFileSync(aqui('../src/dados/sons.bin'), Buffer.concat([n, cabeca, ...dados]));

const usados = [...new Set(arquivos)].sort();
writeFileSync(aqui('sons/LICENCAS.md'), `# Licenças dos sons

Gerado por \`npm run sons\`. Todos os arquivos são CC0 1.0 (domínio público): valem para uso comercial, sem obrigação de citar o autor. Vieram do [OpenGameArt](https://opengameart.org), em dezembro de 2026. \`folego\`, \`gemidos\` e \`tiros\` guardam só o trecho usado de gravações longas. As músicas e os sons sintéticos são do próprio jogo.

| Pasta | Pacote | Autor | Licença |
|---|---|---|---|
${Object.entries(PACOTES).map(([k, v]) => `| \`${k}\` | [${v.titulo}](https://opengameart.org/content/${v.pagina}) | ${v.autor} | CC0 1.0 |`).join('\n')}

| Arquivo | Usado em |
|---|---|
${usados.map((a) => `| \`${a}\` | ${nomes.filter((_, i) => arquivos[i] === a).join(', ')} |`).join('\n')}
`);
console.log(`${nomes.length} sons, ${usados.length} arquivos, ${Math.round((dados.reduce((s, f) => s + f.length, 0) + cabeca.length) / 1024)} KB`);

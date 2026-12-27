import * as T from 'three';
import { Entrada } from './entrada';
import { Jogo } from './jogo';
import { Hud } from './interface/hud';
import { Minimapa } from './interface/minimapa';
import { estadoDoMapa } from './regras/atencao';
import { Som } from './som';

const el = <E extends HTMLElement>(id: string) => document.getElementById(id) as E;
const tela = el<HTMLCanvasElement>('tela');
const capa = el('capa');
const convite = el('convite');
const acao = el('acao');
const folego = el('folego');
const medidor = el('medidor');

const renderer = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;

const som = new Som();
const entrada = new Entrada(tela, (ativa) => {
  capa.classList.toggle('oculta', ativa);
  convite.textContent = jogo.vivo ? 'Pausado. Clique para continuar' : 'Clique para uma nova expedição';
  if (ativa) som.ligar(); else som.pausar();
});
// ?semente=7 repete a mesma expedição
const semente = Number(new URLSearchParams(location.search).get('semente')) || Date.now();
const jogo = new Jogo(entrada, som, semente);
const hud = new Hud();
const mapa = new Minimapa(el<HTMLCanvasElement>('mapa'));
const aviso = el('aviso');
capa.addEventListener('click', () => {
  // sem garagem ainda, morrer recomeça a expedição do zero (etapa 4)
  if (!jogo.vivo) { location.reload(); return; }
  void entrada.prender().then((ok) => {
  if (!ok) convite.textContent = 'O navegador pede um instante. Clique de novo';
  });
});

/** Em placas fracas, baixa a resolução antes de deixar o jogo lento. */
const ESCALAS = [1, 0.85, 0.7];
let escala = 0;
let lentos = 0;
let fixa = false;
function ajustar(): void {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1) * ESCALAS[escala]!);
  renderer.setSize(innerWidth, innerHeight, false);
  jogo.ombro.camera.aspect = innerWidth / innerHeight;
  jogo.ombro.camera.updateProjectionMatrix();
}
addEventListener('resize', ajustar);
ajustar();

const efeitos = el('efeitos');
const mira = el('mira');
let morreuEm = 0;
let efeitoAtual = '';
function telaDoCorpo(): void {
  const { luta: l, atencao: a, jogador: j } = jogo;
  const usando = l.curativo > 0 ? 1 - l.curativo / 1.5 : l.calmante > 0 ? 1 - l.calmante / 1.5 : l.recarga > 0 ? 1 - l.recarga / 2 : Math.min(1, jogo.segurando);
  const dor = Math.max(l.ferido, j.saude < 30 ? 0.35 : 0);
  const chave = [dor.toFixed(2), a.aviso.toFixed(2), a.sanidade, usando.toFixed(2), !!jogo.escondido].join();
  if (chave !== efeitoAtual) {
    efeitoAtual = chave;
    efeitos.style.setProperty('--dor', dor.toFixed(2));
    efeitos.style.setProperty('--delirio', Math.min(1, a.aviso * 0.8 + (1 - a.sanidade / 100) * 0.4).toFixed(2));
    efeitos.style.setProperty('--usando', usando.toFixed(2));
    efeitos.classList.toggle('escondido', !!jogo.escondido);
  }
  mira.hidden = j.naMao !== 'fogo' || jogo.painelAberto || !!jogo.escondido || !jogo.vivo;
  if (!jogo.vivo && !morreuEm) morreuEm = performance.now();
  if (morreuEm && performance.now() - morreuEm > 2200 && document.pointerLockElement) {
    el('titulo').textContent = 'Você morreu';
    el('nota').textContent = 'O hotel ficou com a mochila e com tudo o que você usava.';
    document.exitPointerLock();
  }
}

const batida = el('batida');
/** O TOC TOC aparece sobre a porta. Fora da vista, vai para a borda da tela, do lado em que ela está. */
function telaDaBatida(): void {
  const q = jogo.batendoAqui;
  batida.hidden = !q;
  if (!q) return;
  const { camera } = jogo.ombro;
  const p = new T.Vector3(q.quarto.porta.x, 1.9, q.quarto.porta.z).applyMatrix4(camera.matrixWorldInverse);
  const atras = p.z > -0.1;
  const lado = Math.sign(p.x) || 1;
  p.applyMatrix4(camera.projectionMatrix);
  const x = atras ? lado : Math.max(-1, Math.min(1, p.x));
  const y = atras ? 0 : Math.max(-0.4, Math.min(0.6, p.y));
  const fora = atras || Math.abs(p.x) > 0.8;
  batida.dataset.lado = fora ? (x < 0 ? 'esquerda' : 'direita') : '';
  batida.style.left = `${50 + x * (fora ? 38 : 50)}%`;
  batida.style.top = `${50 - y * 50}%`;
}

const regra = el('regra');
let regraAtual = '';
let textoAtual = '';
function painel(): void {
  const t = entrada.ativa ? jogo.acao : '';
  if (t !== textoAtual) {
    textoAtual = t;
    acao.innerHTML = t && `<kbd>E</kbd>${t}`;
  }
  hud.atualizar(jogo.jogador, jogo.atencao.sanidade);
  telaDoCorpo();
  jogo.painel.atualizar();
  el('mapa').dataset.estado = estadoDoMapa(jogo.atencao.sanidade);
  mapa.atualizar(jogo.corpo, jogo.ombro.giro, jogo.vistas, jogo.mapaGrande);
  const fala = performance.now() < jogo.aviso.ate ? jogo.aviso.texto : '';
  if (aviso.textContent !== fala) aviso.textContent = fala;
  const quebrada = performance.now() < jogo.regra.ate ? jogo.regra.texto : '';
  if (quebrada !== regraAtual) {
    regraAtual = quebrada;
    regra.innerHTML = quebrada && `<b>Você quebrou uma regra do hotel</b><span>${quebrada}</span>`;
  }
  telaDaBatida();
  const c = jogo.corpo;
  folego.classList.toggle('visivel', c.folego < 1);
  folego.classList.toggle('exausto', c.exausto);
  (folego.firstElementChild as HTMLElement).style.transform = `scaleX(${c.folego})`;
}

let anterior = performance.now();
let quadros = 0;
let desenhado = false;
let inicio = anterior;
renderer.setAnimationLoop(() => {
  const agora = performance.now();
  const dt = Math.min((agora - anterior) / 1000, 0.25);
  anterior = agora;
  if (entrada.tocou('medidor')) medidor.hidden = !medidor.hidden;
  if (entrada.ativa || !desenhado) jogo.quadro(entrada.ativa ? dt : 0);
  desenhado = true;
  painel();
  renderer.render(jogo.cena, jogo.ombro.camera);
  quadros++;
  if (!entrada.ativa) { inicio = agora; quadros = 0; }
  if (agora - inicio > 2000) {
    const fps = (quadros * 1000) / (agora - inicio);
    // dois períodos seguidos: um engasgo isolado não conta
    lentos = fps < 45 ? lentos + 1 : 0;
    if (!fixa && lentos >= 2 && escala < ESCALAS.length - 1) { escala++; lentos = 0; ajustar(); }
    medidor.textContent = `${Math.round(fps)} quadros/s\n${renderer.info.render.calls} chamadas\nresolução ${Math.round(ESCALAS[escala]! * 100)}%`;
    quadros = 0;
    inicio = agora;
  }
});

// acesso dos testes automáticos: não entra na versão publicada
if (import.meta.env.DEV) Object.assign(window, { greedlock: { jogo, entrada, renderer, fixarEscala: (n: number) => { escala = n; fixa = true; ajustar(); } } });

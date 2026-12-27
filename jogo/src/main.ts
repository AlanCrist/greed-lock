import * as T from 'three';
import { Entrada } from './entrada';
import { Jogo } from './jogo';
import { Hud } from './interface/hud';
import { Minimapa } from './interface/minimapa';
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
  convite.textContent = 'Pausado. Clique para continuar';
  if (ativa) som.ligar(); else som.pausar();
});
// ?semente=7 repete a mesma expedição
const semente = Number(new URLSearchParams(location.search).get('semente')) || Date.now();
const jogo = new Jogo(entrada, som, semente);
const hud = new Hud();
const mapa = new Minimapa(el<HTMLCanvasElement>('mapa'));
const aviso = el('aviso');
capa.addEventListener('click', () => void entrada.prender().then((ok) => {
  if (!ok) convite.textContent = 'O navegador pede um instante. Clique de novo';
}));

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

let textoAtual = '';
function painel(): void {
  const t = entrada.ativa ? jogo.acao : '';
  if (t !== textoAtual) {
    textoAtual = t;
    acao.innerHTML = t && `<kbd>E</kbd>${t}`;
  }
  hud.atualizar(jogo.jogador);
  jogo.painel.atualizar();
  mapa.atualizar(jogo.corpo, jogo.ombro.giro, jogo.vistas, jogo.mapaGrande);
  const fala = performance.now() < jogo.aviso.ate ? jogo.aviso.texto : '';
  if (aviso.textContent !== fala) aviso.textContent = fala;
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

import * as T from 'three';
import { Entrada } from './entrada';
import { Garagem } from './garagem';
import { abrir, apagar, baixar, escrever, ler } from './gravador';
import { Jogo } from './jogo';
import { Hud } from './interface/hud';
import { Minimapa } from './interface/minimapa';
import { DE_FOGO } from './regras/armas';
import { estiloDeFogo } from './regras/itens';
import { estadoDoMapa } from './regras/atencao';
import { morrer, novaCasa, voltar, type Resumo } from './regras/casa';
import type { Gravacao } from './regras/gravacao';
import { SAIDAS } from './regras/saidas';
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
  if (!ativa) { som.pausar(); gravar(); return; }
  som.ligar();
  el('nota').textContent = 'Use fones: o som tem direção.';
  // continuar gasta a única pausa da expedição (D-33)
  if (pausada) { pausada = false; retomadas = 1; gravar(); }
});

// ?semente=7 vai direto para uma expedição que se repete, sem tocar no progresso gravado
const semente = Number(new URLSearchParams(location.search).get('semente'));
const lido = semente ? undefined : ler();
const casa = lido?.casa ?? novaCasa();
let retomadas = lido?.expedicao?.retomadas ?? 0;
let pausada = !!lido?.expedicao;
if (lido?.expedicao && retomadas > 0) {
  // fechou pela segunda vez: conta como morte (D-136)
  morrer(casa);
  pausada = false;
  convite.textContent = 'Você fechou o jogo de novo no meio da expedição, e o hotel ficou com tudo. Clique para ir à garagem';
} else if (pausada) {
  convite.textContent = 'Expedição em andamento. Clique para continuar';
  el('nota').textContent = 'Esta é a única pausa: se fechar o jogo de novo antes de sair do hotel, conta como morte.';
}
// &expedicao=2 libera a escada
if (semente) casa.contas.expedicoes = Number(new URLSearchParams(location.search).get('expedicao')) || 1;
let local: Jogo | Garagem = semente ? new Jogo(entrada, som, casa, semente)
  : pausada ? new Jogo(entrada, som, casa, Date.now(), lido!.expedicao!.estado) : new Garagem(entrada, som, casa);

function gravacao(): Gravacao {
  return { versao: 1, casa, ...(local instanceof Jogo && !local.fim && { expedicao: { retomadas, estado: local.estado() } }) };
}
let semGravar = !!semente;
function gravar(): void {
  if (!semGravar && !escrever(gravacao())) el('nota').textContent = 'O navegador não deixou gravar o progresso. Baixe uma cópia.';
}
addEventListener('pagehide', gravar);
if (retomadas && !pausada) { retomadas = 0; gravar(); }

function irPara(novo: () => Jogo | Garagem): void {
  local.sair();
  local = novo();
  document.body.dataset.local = local.nome;
  ajustar();
  aplicado = false;
  resumo.hidden = true;
  gravar();
}
function partir(): void {
  casa.contas.expedicoes++;
  retomadas = 0;
  irPara(() => new Jogo(entrada, som, casa, Date.now()));
}

/** O que aconteceu na expedição já vale antes de a tela aparecer: fechar o jogo aqui não muda nada. */
const resumo = el('resumo');
let aplicado = false;
let acabouEm = 0;
const cifrao = (v: number) => `$ ${v.toLocaleString('pt-BR')}`;
function encerrar(fim: Resumo): void {
  if (!aplicado) {
    aplicado = true;
    acabouEm = performance.now();
    if (fim.como === 'saiu') voltar(casa, local.jogador); else morrer(casa);
    gravar();
  }
  if (!resumo.hidden || performance.now() - acabouEm < (fim.como === 'saiu' ? 500 : 2200)) return;
  const linha = (nome: string, valor: string) => `<dt>${nome}</dt><dd>${valor}</dd>`;
  const cobrado = fim.cobrado.reduce((s, p) => s + p.item.valor * p.n, 0);
  const minutos = `${Math.floor(fim.segundos / 60)} min ${Math.floor(fim.segundos % 60)} s`;
  resumo.innerHTML = `<section><h1>${fim.como === 'saiu' ? 'Você saiu do hotel' : 'Você morreu'}</h1>
    <p>${fim.como === 'saiu' ? (cobrado ? `Você saiu com pouca sanidade, e o hotel ficou com ${cifrao(cobrado)} do seu loot.` : 'O que está na mochila agora é seu.') : 'O hotel ficou com a mochila e com tudo o que você usava. O que está na garagem continua lá.'}</p>
    <dl>${linha(fim.como === 'saiu' ? 'Dinheiro' : 'Dinheiro perdido', cifrao(fim.dinheiro))}${linha(fim.como === 'saiu' ? 'Itens na mochila' : 'Itens perdidos', `${fim.itens}, que valem ${cifrao(fim.valor)}`)}${linha('Tempo', minutos)}</dl>
    <p class="segue">Clique para ir à garagem</p></section>`;
  resumo.hidden = false;
  entrada.aoClicar = (botao, apertou) => { if (botao === 0 && apertou) irPara(() => new Garagem(entrada, som, casa)); };
}
const hud = new Hud();
const breu = el('breu');
const mapa = new Minimapa(el<HTMLCanvasElement>('mapa'));
const aviso = el('aviso');
capa.addEventListener('click', () => {
  void entrada.prender().then((ok) => {
  if (!ok) convite.textContent = 'O navegador pede um instante. Clique de novo';
  });
});

// progresso: cópia em arquivo e recomeço, na tela de pausa
const copia = el<HTMLInputElement>('copia');
el('opcoes').addEventListener('click', (e) => {
  e.stopPropagation();
  const b = (e.target as HTMLElement).closest('button');
  if (b?.id === 'baixar') baixar(gravacao());
  if (b?.id === 'abrir') copia.click();
  if (b?.id !== 'zerar') return;
  if (b.dataset.certeza) { semGravar = true; apagar(); location.reload(); return; }
  b.dataset.certeza = '1';
  b.textContent = 'Apagar tudo? Clique de novo';
});
copia.addEventListener('change', () => {
  const f = copia.files?.[0];
  copia.value = '';
  if (f) void abrir(f).then((g) => { semGravar = true; escrever(g); location.reload(); }, () => { convite.textContent = 'Esse arquivo não é uma cópia do Greedlock'; });
});

/** Em placas fracas, baixa a resolução antes de deixar o jogo lento. */
const ESCALAS = [1, 0.85, 0.7];
let escala = 0;
let lentos = 0;
let fixa = false;
function ajustar(): void {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1) * ESCALAS[escala]!);
  renderer.setSize(innerWidth, innerHeight, false);
  local.ombro.camera.aspect = innerWidth / innerHeight;
  local.ombro.camera.updateProjectionMatrix();
}
addEventListener('resize', ajustar);
document.body.dataset.local = local.nome;
ajustar();

const efeitos = el('efeitos');
const mira = el('mira');
let efeitoAtual = '';
function telaDoCorpo(jogo: Jogo): void {
  const { luta: l, atencao: a, jogador: j } = jogo;
  const usando = l.curativo > 0 ? 1 - l.curativo / 1.5 : l.calmante > 0 ? 1 - l.calmante / 1.5 : l.recarga > 0 ? 1 - l.recarga / DE_FOGO[estiloDeFogo(j.equipado.fogo)].recarga : Math.min(1, jogo.segurando);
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
}

const batida = el('batida');
/** O TOC TOC aparece sobre a porta. Fora da vista, vai para a borda da tela, do lado em que ela está. */
function telaDaBatida(jogo: Jogo): void {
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
  const t = entrada.ativa && resumo.hidden ? local.acao : '';
  if (t !== textoAtual) {
    textoAtual = t;
    acao.innerHTML = t && `<kbd>E</kbd>${t}`;
  }
  local.painel.atualizar();
  entrada.soltarMouse(local.painelAberto);
  const fala = performance.now() < local.aviso.ate ? local.aviso.texto : '';
  if (aviso.textContent !== fala) aviso.textContent = fala;
  const c = local.corpo;
  folego.classList.toggle('visivel', c.folego < 1);
  folego.classList.toggle('exausto', c.exausto);
  (folego.firstElementChild as HTMLElement).style.transform = `scaleX(${c.folego})`;
  if (local instanceof Jogo) telaDoHotel(local); else telaDaGaragem(local);
}
let saldo = '';
function telaDaGaragem(g: Garagem): void {
  const t = cifrao(casa.dinheiro);
  if (t !== saldo) el('saldo').textContent = saldo = t;
  mira.hidden = batida.hidden = true;
  breu.style.opacity = '0';
  if (regraAtual) regra.innerHTML = regraAtual = '';
  const usando = g.segurando.toFixed(2);
  if (efeitoAtual === usando) return;
  efeitoAtual = usando;
  for (const [nome, valor] of [['--dor', '0'], ['--delirio', '0'], ['--usando', usando]] as const) efeitos.style.setProperty(nome, valor);
  efeitos.classList.remove('escondido');
}
function telaDoHotel(jogo: Jogo): void {
  hud.atualizar(jogo.jogador, jogo.atencao.sanidade, jogo.chaves);
  telaDoCorpo(jogo);
  el('mapa').dataset.estado = estadoDoMapa(jogo.atencao.sanidade);
  mapa.atualizar(jogo.corpo, jogo.ombro.giro, jogo.vistas, jogo.mapaGrande, jogo.saidas, jogo.lugarDaFigura, jogo.escadaLivre, jogo.quartos);
  if (breu.style.opacity !== String(jogo.breu)) breu.style.opacity = String(jogo.breu);
  const quebrada = performance.now() < jogo.regra.ate && !(jogo.regra.espera && jogo.painelAberto) ? jogo.regra.texto : '';
  if (quebrada !== regraAtual) {
    regraAtual = quebrada;
    regra.classList.toggle('saida', jogo.regra.saida !== undefined);
    regra.innerHTML = quebrada && `<b>${jogo.regra.titulo}</b><span>${jogo.regra.saida === undefined ? '' : '<i>▲</i>'}${quebrada}</span>`;
  }
  // a seta aponta para a saída enquanto o aviso está na tela
  if (quebrada && jogo.regra.saida !== undefined) {
    const { ponto } = SAIDAS[jogo.regra.saida]!;
    const dx = ponto.x - jogo.corpo.x, dz = ponto.z - jogo.corpo.z, g = jogo.ombro.giro;
    regra.style.setProperty('--seta', `${Math.atan2(dx * Math.cos(g) - dz * Math.sin(g), -dx * Math.sin(g) - dz * Math.cos(g)).toFixed(2)}rad`);
  }
  telaDaBatida(jogo);
  if (jogo.fim) encerrar(jogo.fim);
}

let anterior = performance.now();
let quadros = 0;
let desenhado = false;
/** De tempos em tempos também, para o caso de o navegador cair. */
let gravouEm = anterior;
let inicio = anterior;
renderer.setAnimationLoop(() => {
  const agora = performance.now();
  const dt = Math.min((agora - anterior) / 1000, 0.25);
  anterior = agora;
  if (entrada.tocou('medidor')) medidor.hidden = !medidor.hidden;
  if (entrada.ativa || !desenhado) local.quadro(entrada.ativa ? dt : 0);
  if (local instanceof Garagem && local.partiu) { partir(); local.quadro(0); }
  if (entrada.ativa && agora - gravouEm > 5000) { gravouEm = agora; gravar(); }
  desenhado = true;
  painel();
  renderer.render(local.cena, local.ombro.camera);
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
if (import.meta.env.DEV) Object.assign(window, { greedlock: { get jogo() { return local; }, get casa() { return casa; }, gravacao, entrada, renderer, fixarEscala: (n: number) => { escala = n; fixa = true; ajustar(); } } });

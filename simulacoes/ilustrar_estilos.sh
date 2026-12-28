#!/bin/sh
# Uso: ilustrar_estilos.sh [estilo:luz[:cena] ...]. Sem argumentos, gera todas.
# Com NOME=prefixo-, a cena é gravada com esse prefixo, e as imagens não são montadas.
# tela:nome desenha uma tela de ilustrar_telas.html.
# Renderiza ilustrar_estilos.html no Chrome, sem abrir janela. Precisa de internet (three.js).
cd "$(dirname "$0")" || exit 1
mkdir -p saida
# Servidor local: o navegador não importa módulos de arquivos
porta=${PORTA:-8123}
python3 -m http.server $porta --bind 127.0.0.1 >/dev/null 2>&1 & servidor=$!
trap 'kill $servidor' EXIT
sleep 1
lotes=0
[ $# -eq 0 ] && set -- low:quente retro:quente real:quente toon:quente low:fria low:escura low:fundo \
  low:quente:camera-ombro low:quente:camera-alta low:quente:camera-fixa \
  low:quente:evitar-agachar low:quente:evitar-esconder low:quente:evitar-correr \
  low:quente:arma-corpo low:quente:arma-arremesso low:quente:arma-fogo \
  low:quente:combate-esquiva low:quente:combate-bloqueio low:quente:combate-simples \
  low:quente:casa-andar low:quente:casa-comodo low:quente:casa-menu \
  low:quente:lugar-oficina low:quente:lugar-apartamento low:quente:lugar-trailer \
  low:quente:evolucao-inicio low:quente:evolucao-completa \
  low:quente:sinal-calmo low:quente:sinal-luz low:quente:sinal-espaco low:quente:sinal-auge \
  low:quente:som-direcional low:quente:som-ambiente low:quente:som-indicador \
  low:quente:proporcao-a low:quente:proporcao-b low:quente:proporcao-c low:quente:rosto-a low:quente:rosto-b low:quente:rosto-c low:quente:catador-fixo low:quente:catador-escolha low:quente:catador-editor low:quente:inimigo-a low:quente:inimigo-b low:quente:inimigo-c low:quente:figura-a low:quente:figura-b low:quente:figura-c low:quente:epoca-a low:quente:epoca-b low:quente:epoca-c low:quente:estado-a low:quente:estado-b low:quente:estado-c \
  suave:quente:novo-epoca-a suave:quente:novo-epoca-b low:quente:figura-d \
  tela:hud-a tela:hud-b tela:hud-c tela:mapa-a tela:mapa-b tela:mapa-c \
  tela:marcas-a tela:marcas-b tela:marcas-c tela:mochila-a tela:mochila-b tela:tela-a tela:tela-b tela:tela-c tela:hud-final tela:mochila-final tela:tela-bancada tela:tela-colecao tela:tela-abertura tela:tela-opcoes
for par in "$@"; do
  e=${par%%:*}; l=${par#*:}; c=; case $l in *:*) c=${l#*:}; l=${l%%:*};; esac; n=${c:-$e-$l}; pagina=ilustrar_estilos.html; [ "$e" = tela ] && { pagina=ilustrar_telas.html; n=$l; }; perfil=$(mktemp -d)
  ( timeout 55 google-chrome --headless=new --user-data-dir="$perfil" --no-first-run ${ANGLE:---use-angle=swiftshader --enable-unsafe-swiftshader} \
    --hide-scrollbars --window-size=1280,720 --virtual-time-budget=15000 \
    --screenshot="saida/${NOME:-}$n.png" "http://127.0.0.1:$porta/$pagina?estilo=$e&luz=$l&cena=$c" >"saida/$n.log" 2>&1
    rm -rf "$perfil" ) & pids="$pids $!"
  lotes=$((lotes+1)); [ $((lotes%7)) -eq 0 ] && { wait $pids; pids=; }
done
[ -n "$pids" ] && wait $pids
[ -n "$NOME" ] || python3 montar_estilos.py

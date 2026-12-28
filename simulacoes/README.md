# Simulações

Programas usados para estimar os números do jogo. Não fazem parte do jogo: servem para recalcular a economia e o combate quando os valores mudarem.

As simulações precisam só do Python 3, sem instalar nada. Leem os itens direto do [catálogo do hotel](../docs/catalogo/hotel.md):

```sh
python3 simulacoes/economia.py
```

## Programas

| Arquivo | O que calcula | Estudo |
|---|---|---|
| `economia.py` | Progresso completo: casa, 1 milhão, caixas e encomendas, sem e com a mesa de abertura | [segunda revisão](../docs/revisao-geral.md) |
| `economia_quartos.py` | Renda por equipamento e ritmo, antes dos quartos por profundidade | [economia](../docs/avaliacoes/economia.md) |
| `caixas.py` | Expedições para completar cada caixa | [valor das caixas](../docs/avaliacoes/valor-das-caixas.md) |
| `calibrar_combate.py` | Chance de morrer por área, comparada à suposta na economia | [combate e encomendas](../docs/avaliacoes/combate-e-encomendas.md) |
| `combate.py` | Golpes para vencer e aguentar; chance de achar uma encomenda | [combate e encomendas](../docs/avaliacoes/combate-e-encomendas.md) |
| `armas_de_fogo.py` | Efeito da arma de fogo no risco e no ritmo da economia | [armas de fogo](../docs/avaliacoes/armas-de-fogo.md) |
| `equipamento_achado.py` | Efeito de achar equipamento no hotel e vendê-lo | [equipamento achado](../docs/avaliacoes/equipamento-achado.md) |
| `mochila.py` | Quantos itens cabem em cada mochila | [tamanho da mochila](../docs/avaliacoes/tamanho-da-mochila.md) |
| `ilustrar_mochilas.py`, `ilustrar_mapa.py` | Ilustrações em SVG, gravadas em `simulacoes/saida/` | [imagens](../docs/imagens/) |
| `ilustrar_estilos.sh` | Cenas 3D das alternativas de estilo, luz, câmera, movimento, combate, casa, sinais, som, personagens e ambientação (`cenas.js`), e telas (`ilustrar_telas.html`), gravadas em `docs/imagens/`. Precisa do Chrome, de internet e do Pillow | entrevistas [26](../docs/entrevistas/26-plataforma-visual-salvamento.md), [27](../docs/entrevistas/27-movimento-camera-combate.md), [28](../docs/entrevistas/28-casa-som-sinais.md), [29](../docs/entrevistas/29-personagens-e-ambientacao.md), [30](../docs/entrevistas/30-revisao-do-estilo.md) , [31](../docs/entrevistas/31-hud-mapa-e-telas.md) e [32](../docs/entrevistas/32-questoes-restantes.md) |

`base.py`, `quartos.py`, `profundidade.py` e `caminhos.py` são peças usadas pelos outros.

Estes programas usam os números da concepção. Para o protótipo como está hoje, use `npm run economia`, na pasta [jogo](../jogo/README.md), que lê as regras do próprio jogo.

## Onde mudar os números

| Número | Onde |
|---|---|
| Valor e nível dos itens | Catálogo do hotel |
| Chance de morrer | `risk`, em `base.py` |
| Chance de cada raridade e dos cofres | `ZW`, `SAFE` e `FIN`, em `base.py` |
| Itens dos quartos com chave | Chances: `ROOM`, em `quartos.py`. Quantidade: `k.CC`, em `economia.py`, e `CC`, em `economia_quartos.py` |
| Chance das chaves | `KK`, em `profundidade.py` e em `economia_quartos.py` |
| Preços dos equipamentos | `GS`, em `quartos.py` |
| Preços da casa | `H`, em `quartos.py`, e `jb`, em `economia.py` |
| Valor das caixas, em milhares | `BASE`, em `economia.py` |

## Limites

- As chances de morrer são suposições. Nada foi medido com o jogo.
- `combate.py` usa uma versão simples para a chance de morrer; a calibrada, citada nos estudos, é a de `calibrar_combate.py`.
- As regras D-134 (ferramenta por nível) e D-135 (terceira regra só no fundo) são posteriores e não estão simuladas.
- São programas de estudo, com nomes curtos e poucos comentários.

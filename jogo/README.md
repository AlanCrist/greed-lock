# Greedlock: o jogo

Protótipo da primeira versão, em Three.js com TypeScript (D-176). As regras do jogo estão em [docs/](../docs/).

## Jogar

```bash
./jogar.sh
```

O navegador abre sozinho. As teclas aparecem na tela inicial. **F3** mostra a velocidade do jogo. O loot muda a cada vez; com `?semente=7` no endereço, ele se repete.

## Etapas

| Etapa | O que entra | Situação |
|---|---|---|
| 1. Base | Saguão, quatro quartos, andar, câmera, portas, luz sob a porta | Aprovada (D-178) |
| 2. Loot | Recipientes, mochila, equipamento achado, minimapa, HUD | Aprovada (D-179 a D-186) |
| 3. Perigo | Mensageiro, combate com esquiva, atenção do lugar, duas regras do hotel, sanidade | Aprovada (D-187 a D-198) |
| 4. Ciclo completo | Ponto de venda, saída, morte, garagem, loja, gravação | A fazer |
| 5. Melhorias | Móveis de coleta, itens que empilham até 99, imagens dos itens, animações e sons (D-191) | A fazer |

Os modelos são provisórios até a etapa 4 responder se a escolha entre continuar e voltar é divertida.

## Como o código se divide (D-177)

- `src/regras/`: o jogo em si. Não conhece Three.js nem o navegador, e por isso se testa sozinho.
- `src/dados/catalogo.json`: os itens, gerados de [docs/catalogo/hotel.md](../docs/catalogo/hotel.md) com `npm run catalogo`. Para mudar um item, altere o documento.
- `src/interface/`: HUD, mochila e minimapa, em HTML sobre o jogo.
- `src/visual/`: desenha o estado das regras, sem alterá-lo.
- `src/entrada.ts` e `src/som.ts`: teclado, mouse e som.
- `src/jogo.ts`: liga as partes. As regras andam em passo fixo de 1/60 s.
- `src/main.ts`: página, pausa e resolução.

`regras/mapa.ts` é a única descrição do lugar: as colisões e o desenho saem dela.

## Conferir

```bash
npm run build             # tipos e versão publicável
npm test                  # regras
npm run test:navegador    # roteiros no Chrome, fotos em testes/saida/ e tempo de quadro
npm run test:navegador loot    # só uma parte: roteiro, loot, perigo ou medir
NAVEGADOR=firefox npm run test:navegador    # o mesmo, no Firefox
```

É preciso o Node 24 (`nvm use`).

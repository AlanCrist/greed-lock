# Greedlock: o jogo

Protótipo da primeira versão, em Three.js com TypeScript (D-176). As regras do jogo estão em [docs/](../docs/).

## Jogar

```bash
./jogar.sh
```

O navegador abre sozinho. As teclas aparecem na tela inicial. **F3** mostra a velocidade do jogo.

## Etapas

| Etapa | O que entra | Situação |
|---|---|---|
| 1. Base | Saguão, quatro quartos, andar, câmera, portas, luz sob a porta | Em avaliação |
| 2. Loot | Recipientes, mochila, minimapa, HUD | A fazer |
| 3. Perigo | Mensageiro, combate com esquiva, atenção do lugar, duas regras do hotel | A fazer |
| 4. Ciclo completo | Ponto de venda, saída, morte, garagem, loja, gravação | A fazer |

Os modelos são provisórios até a etapa 4 responder se a escolha entre continuar e voltar é divertida.

## Como o código se divide (D-177)

- `src/regras/`: o jogo em si. Não conhece Three.js nem o navegador, e por isso se testa sozinho.
- `src/visual/`: desenha o estado das regras, sem alterá-lo.
- `src/entrada.ts` e `src/som.ts`: teclado, mouse e som.
- `src/jogo.ts`: liga as partes. As regras andam em passo fixo de 1/60 s.
- `src/main.ts`: página, pausa e resolução.

`regras/mapa.ts` é a única descrição do lugar: as colisões e o desenho saem dela.

## Conferir

```bash
npm run build             # tipos e versão publicável
npm test                  # regras
npm run test:navegador    # roteiro no Chrome, fotos em testes/saida/ e tempo de quadro
NAVEGADOR=firefox npm run test:navegador    # o mesmo, no Firefox
```

É preciso o Node 24 (`nvm use`).

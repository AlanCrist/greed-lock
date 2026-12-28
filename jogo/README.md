# Greedlock: o jogo

Protótipo da primeira versão, em Three.js com TypeScript (D-176). As regras do jogo estão em [docs/](../docs/).

## Jogar

```bash
./jogar.sh
```

O navegador abre sozinho. As teclas aparecem na tela inicial. **F3** mostra a velocidade do jogo. O jogo começa na garagem, e o progresso fica gravado no navegador. Com `?semente=7` no endereço, ele vai direto para uma expedição que sempre se repete, sem mexer no progresso. Com `&expedicao=2`, a escada já vem liberada, e com `&equipamento=A` (ou `B`, `C`), o conjunto daquele nível já vem em uso. Com `&lugar=hospital`, a expedição é no hospital, e com `&topo=1`, a terceira regra dele já vale. Com `&fundo=1`, o telefone do hotel toca, e com `&caixa=baile` (ou `sabores`, `banho`…), a expedição começa com essa caixa nos braços. Exemplo: `?semente=7&lugar=hospital&equipamento=A`.

## Etapas

| Etapa | O que entra | Situação |
|---|---|---|
| 1. Base | Saguão, quatro quartos, andar, câmera, portas, luz sob a porta | Aprovada (D-178) |
| 2. Loot | Recipientes, mochila, equipamento achado, minimapa, HUD | Aprovada (D-179 a D-186) |
| 3. Perigo | Mensageiro, combate com esquiva, atenção do lugar, duas regras do hotel, sanidade | Aprovada (D-187 a D-198) |
| 4. Ciclo completo | Ponto de venda, saída, morte, garagem, loja, gravação | Ajustada (D-200 a D-204) |
| 5A. Descer no hotel | Escada, Corredor 200 com 10 quartos, Camareira, Hóspede, loot, venda e saída do meio (D-199) | Aprovada (D-205 a D-207) |
| 5B. Tesouros | Chaves, quartos trancados, cofres, itens fechados, oito tipos de arma (D-208) | Aprovada (D-221) |
| 5C. O resto da entrada e do meio | Restaurante e cozinha, lavanderia, salão de baile, mais 4 quartos no Corredor 100, escada de serviço e três saídas no meio (D-117, D-119) | Aprovada (D-221) |
| 5D. O fundo | Corredor 000 com 6 quartos, Gerência, cofre final com código e bilhete, maquete, quarto de chave S+, duas saídas, elevador de carga (D-70, D-77, D-117, D-122) | Aprovada (D-231) |
| 5E. Depois do fundo | Telefone, encomendas e a terceira regra (D-72, D-79, D-90), inimigos mais fortes (D-135), e as mesas da garagem: bancada, abertura e coleção, com a caixa nos braços (D-38, D-43, D-128) | Feita, à espera de avaliação |
| 6A. Figuras e ambientes | Personagens esculpidos, com traço de quadrinho, e móveis redesenhados (D-222) | Aprovada (D-231) |
| 6B. Melhorias | Imagens dos itens, animações que faltam, músicas, móveis de coleta, acessibilidade e inglês (D-191, D-211 a D-216, D-234) | Feita, à espera de avaliação, com as oito melhorias visuais da garagem (D-212) |
| 7A. Hospital: o lugar | Mesa de mapas, plantas dos três andares, catálogo próprio, térreo (D-218, D-223, D-226) | Aprovada (D-231) |
| 7B. Hospital: a senha | Regra da senha, Maqueiro, luz dos quartos, esconderijos (D-61, D-225) | Aprovada (D-231) |
| 7C. Hospital: as alas | Painel, três alas trancadas, barra de pânico, atalhos (D-54, D-224) | Aprovada (D-231) |
| 7D. Hospital: quem não dorme | Internos e Cirurgião (D-64, D-217) | Aprovada (D-231) |
| 7E. Hospital: o fundo | Último andar, Gaveta 000, prontuário e a hora de dormir (D-227, D-228) | Aprovada (D-231) |

## Como o código se divide (D-177)

- `src/regras/`: o jogo em si. Não conhece Three.js nem o navegador, e por isso se testa sozinho.
- `src/dados/catalogo.json`: os itens, gerados de [docs/catalogo/](../docs/catalogo/) com `npm run catalogo`. Para mudar um item, altere o documento.
- `src/dados/figuras.bin`: as formas dos personagens, esculpidas por `ferramentas/figuras/` com `npm run figuras`. O catador se monta de três peças com o mesmo esqueleto, em `guarda-roupa.js`: rosto, roupa e mochila.
- `src/interface/`: HUD, mochila e minimapa, em HTML sobre o jogo.
- `src/interface/desenhos/`: as imagens dos itens (D-234), escritas em código como SVG. Cada tipo tem uma figura, e cada item, as próprias cores e detalhes. Um item novo no catálogo precisa de um desenho aqui, e um teste avisa se faltar.
- `src/visual/`: desenha o estado das regras, sem alterá-lo.
- `src/entrada.ts`: teclado e mouse.
- `src/som.ts` e `src/musica.ts`: os efeitos, com direção, e as músicas, escritas em notas.
- `src/dados/sons.bin`: os efeitos gravados. `npm run sons` os refaz a partir de `ferramentas/sons/`, onde está a licença de cada um.
- `src/local.ts`: o que a expedição e a garagem têm em comum: corpo, câmera, mochila e painel.
- `src/jogo.ts`: a expedição, que liga as partes. As regras andam em passo fixo de 1/60 s.
- `src/garagem.ts`: a garagem, com depósito, loja, mesa de mapas, espelho e as três mesas, cujas regras estão em `regras/oficio.ts` e `regras/caixas.ts`.
- `src/opcoes.ts`: o que o jogador ajusta, gravado fora do progresso.
- `src/idioma.ts`: a tradução. O jogo é escrito em português; `src/dados/ingles.ts` e `ingles-itens.ts` trazem o inglês. Um texto novo na tela precisa de uma entrada lá.
- `src/gravador.ts`: a gravação no navegador e a cópia em arquivo.
- `src/main.ts`: página, troca entre garagem e expedição, pausa e resolução.

`regras/armas.ts` traz todos os números das armas, por tipo e por nível.

Os números escolhidos durante a construção estão em [números do protótipo](../docs/avaliacoes/numeros-do-prototipo.md) (D-219).

`regras/mapa.ts` e `regras/hospital.ts` são a única descrição dos lugares: as colisões e o desenho saem delas. Os andares ficam no mesmo plano, longe um do outro, e só o andar do jogador é desenhado e tem inimigos em movimento. `FORA_DO_COMECO` diz o que a primeira expedição deixa atrás das cordas.

## Conferir

```bash
npm run build             # tipos e versão publicável
npm test                  # regras
npm run economia          # simula o progresso com as regras do jogo
npm run test:navegador    # roteiros no Chrome, fotos em testes/saida/ e tempo de quadro
npm run test:navegador loot    # só uma parte: roteiro, loot, coleta, aparencia, perigo, ciclo, descer, tesouros, armas, hotel, fundo, hospital, alas, topo, opcoes, casa, telefone ou medir
node testes/vitrine.mjs figuras    # fotografa as figuras de perto; `rosto2+roupaFarda+mochilaA` escolhe as peças
IDIOMA=en npm run test:navegador casa    # joga em inglês e lista o que ficou sem tradução; as conferências de texto falham
NAVEGADOR=firefox npm run test:navegador    # o mesmo, no Firefox
```

Para ouvir cada som e cada música sem jogar, rode `npm run dev` e abra <http://localhost:5173/testes/ouvir.html>.

É preciso o Node 24 (`nvm use`).

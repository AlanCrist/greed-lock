# Avaliação: engine

**Situação:** aprovada (D-176).

O autor não vai programar nem montar cenas. O critério principal é: com qual ferramenta o Claude consegue construir, testar e corrigir o jogo sozinho, com bom desempenho no navegador?

## Escolha (D-176)

**Three.js com TypeScript, e tudo feito por código.**

1. O jogo inteiro fica em arquivos de texto, sem editor visual no meio.
2. O Claude abre o jogo em um navegador, joga por script, mede e fotografa o resultado. Foi assim que testou o corredor abaixo.
3. O visual de quadrinho já funciona nela.
4. As regras do jogo podem ser testadas sem abrir a parte visual.

**O que pesa contra:** o Three.js só desenha. Física, colisão, som e interface vêm de outras bibliotecas ou são escritos para o jogo. Como o jogo é solo, em corredores e quartos simples, isso é administrável.

## Teste com o próprio jogo

![O corredor na entrada, em um quarto, no meio e no fundo](../imagens/teste-corredor.jpg)

O [corredor jogável](../../prototipos/corredor/index.html) abre no Chrome com dois cliques e precisa de internet. Tem o estilo de quadrinho, 8 quartos com portas, câmera sobre o ombro, passos com direção, as três luzes e a Camareira, que entra em toda porta aberta e a fecha.

É um teste descartável, com modelos provisórios. Não é o começo do jogo.

| Tela | Tempo por quadro | Quadros por segundo |
|---|---|---|
| 1280×720 | 19,7 ms | cerca de 50 |
| 1920×1080 | 29,6 ms | cerca de 34 |

Medido em uma placa integrada Intel UHD, fraca para jogos, e sem otimização. A meta de 60 em 1280×720 parece alcançável, mas o jogo completo terá mais objetos.

## Comparação

| | Three.js | Babylon.js | PlayCanvas | Godot | Unity |
|---|---|---|---|---|---|
| Feita para o navegador | Sim | Sim | Sim | Não, exporta | Não, exporta |
| O Claude trabalha só por texto | Sim | Sim | Sim, sem o editor | Sim, em boa parte | Pouco: depende do editor |
| Já traz física, som e interface | Não | Em boa parte | Em boa parte | Sim | Sim |
| Limite importante | Montar o que falta | Pacote maior e comunidade menor | O melhor dela está no editor visual | Na web, só o modo gráfico mais simples | Editor pesado para o disco desta máquina |

**Segunda opção:** Babylon.js. É a troca natural se o que falta no Three.js der trabalho demais. As outras engines não foram testadas com o corredor; a comparação delas vem da documentação e de conhecimento geral.

## Exemplos para ver funcionando

| Engine | Exemplo | O que observar |
|---|---|---|
| Three.js | [Bruno Simon](https://bruno-simon.com) | Mundo 3D completo, com carro, física e som |
| Three.js | [Tiro em primeira pessoa](https://threejs.org/examples/games_fps.html) | Movimento e colisão |
| Three.js | [Mistura de animações](https://threejs.org/examples/webgl_animation_skinning_blending.html) | Personagem que passa de andar a correr |
| Three.js | [Cinderwake](https://discourse.threejs.org/t/cinderwake-a-survivors-style-arpg-in-the-browser-three-js-webgpu-tsl/96133) e [Highvale](https://discourse.threejs.org/t/highvale-a-voxel-survival-game-on-three-js-webgpu-playable-in-the-browser/95701) | Jogos de 2026, apresentados pelos autores |
| Babylon.js | [Página de jogos](https://www.babylonjs.com/games/) | Jogos feitos com ela |
| PlayCanvas | [Venge](https://venge.io) | Jogo de tiro no navegador |
| PlayCanvas | [After the Flood](https://playcanv.as/e/p/44MRmJRU/) | Luz e água |
| Godot | [Demonstrações na web](https://godotengine.github.io/godot-demo-projects/) | Tempo de abertura e qualidade no navegador |

## O que instalar

| Ferramenta | Para quê | Situação |
|---|---|---|
| Node.js 24 | Montar e testar o projeto | Já instalado pelo nvm (24.15); a versão ativa no terminal é a 18 |
| Blender 5.2 LTS | Adaptar corpos e animações prontos (D-162), por script | Quando chegarem os personagens. Funciona no Ubuntu 24.04 e ocupa cerca de 1,5 GB |

O projeto completo deve ocupar de 3 a 6 GB, com ferramentas, modelos e versões.

## Fontes

- [Godot: exportar para a web](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html)
- [Babylon.js 9.0](https://blogs.windows.com/windowsdeveloper/2026/03/26/announcing-babylon-js-9-0)
- [PlayCanvas Engine](https://playcanvas.com/products/engine)
- [Unity: otimização para a web](https://docs.unity3d.com/Manual/web-optimization.html)

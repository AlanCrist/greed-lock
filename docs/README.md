# Greedlock: documentação do jogo

Jogo solo de extração em 3D para browser: entre em lugares que sumiram do mapa, pegue o que vale dinheiro e saia antes que o lugar perceba. A pasta do projeto se chama `game-exploration`.

**Etapa atual:** a primeira versão está definida em regras (D-139) e em visual, som, controles e interface (D-141 a D-174, D-209 a D-229). O jogo será feito em Three.js com TypeScript ([avaliação](avaliacoes/engine.md), D-176). O protótipo está em construção, com o hotel e o hospital completos, em avaliação ([plano](../jogo/README.md), D-177, D-229).

**Por onde começar:** [visão geral](gdd/01-visao-geral.md), [ciclo principal](gdd/04-ciclo-principal.md), [escopo inicial](gdd/15-escopo-inicial.md) e [mapa do hotel](mapas/hotel.md).

## Onde está cada coisa

| Documento | Conteúdo |
|---|---|
| [conceito-inicial.md](conceito-inicial.md) | A ideia original e a filosofia de design. Não muda: é o ponto de partida. |
| [analise-inicial.md](analise-inicial.md) | Oportunidades e riscos de design vistos no conceito. |
| [decisoes.md](decisoes.md) | Todas as decisões tomadas, numeradas. **Em caso de divergência, vale este arquivo.** |
| [questoes-abertas.md](questoes-abertas.md) | O que falta decidir, e as sugestões ainda não aprovadas. |
| [avaliacoes/](avaliacoes/) | Estudos de ideias que precisam de análise antes da decisão. |
| [catalogo/](catalogo/) | Os itens específicos de cada lugar. |
| [mapas/](mapas/) | O mapa de cada lugar, área por área. |
| [revisao-geral.md](revisao-geral.md) | Conflitos, lacunas e riscos encontrados na leitura cruzada do GDD. |
| [entrevistas/](entrevistas/) | Um arquivo por rodada: perguntas, opções e respostas. |
| [simulacoes/](../simulacoes/README.md) | Os programas que calculam a economia e o combate. |
| [jogo/](../jogo/) | O jogo, com o plano das etapas. |
| [prototipos/](../prototipos/) | Testes técnicos descartáveis. |
| [gdd/](gdd/) | O documento de Game Design, um arquivo por capítulo. |

## Capítulos do GDD

Um capítulo só é criado quando tem decisões que o sustentem.

| # | Capítulo | Situação |
|---|---|---|
| 01 | [Visão geral e identidade](gdd/01-visao-geral.md) | definido |
| 02 | [Ambientação e universo](gdd/02-ambientacao.md) | definido |
| 03 | [Perfil da experiência do jogador](gdd/03-perfil-da-experiencia.md) | definido |
| 04 | [Ciclo principal de gameplay](gdd/04-ciclo-principal.md) | definido |
| 05 | [Mecânicas de exploração](gdd/05-exploracao.md) | definido |
| 06 | [Loot e raridade](gdd/06-loot-e-raridade.md) | definido |
| 07 | [Inventário e armazenamento](gdd/07-inventario.md) | definido |
| 08 | [Morte e penalidades](gdd/08-morte-e-penalidades.md) | definido |
| 09 | [Economia e comércio](gdd/09-economia.md) | definido |
| 10 | [Equipamentos e progressão](gdd/10-equipamentos-e-progressao.md) | definido |
| 11 | [Casa e fabricação](gdd/11-casa-e-fabricacao.md) | definido |
| 12 | [Mapas e desafios](gdd/12-mapas-e-desafios.md) | definido |
| 13 | [Sistemas complementares](gdd/13-sistemas-complementares.md) | definido |
| 14 | [Diferenciais](gdd/14-diferenciais.md) | definido |
| 15 | [Escopo inicial](gdd/15-escopo-inicial.md) | definido |
| 16 | [Apresentação: visual, controles e salvamento](gdd/16-apresentacao.md) | definido |

## Como a documentação evolui

1. Cada rodada de entrevista é registrada em `entrevistas/NN-tema.md`.
2. As respostas viram decisões (`D-NN`) em `decisoes.md`.
3. Questões resolvidas saem de `questoes-abertas.md`; as novas entram.
4. Os capítulos afetados do GDD são criados ou atualizados, citando as decisões.

Alternativas visuais ou de design vêm com ilustração, para o autor comparar antes de escolher.

Uma decisão revista não é apagada: é marcada como substituída, com o número da nova.

**Marcação usada:** `D-NN` decisão do autor · `S-NN` sugestão do game designer, sem aprovação · `Q-NN` questão em aberto.

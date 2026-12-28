# Questões em aberto

As regras da primeira versão estão encerradas (D-139). O visual, o som, os controles e a interface também estão definidos (D-141 a D-174). Nenhuma questão impede a parte técnica.

## Em paralelo ao protótipo

- **Q-74** Quais são os detalhes finos dos personagens: visual de cada nível de roupa, animações e sons?
- **Q-83** Como são as telas da bancada, das mesas de coleção e de abertura, das opções e dos avisos? Seguem o estilo da D-171.
- **Q-68** Quais são as melhorias visuais da casa, e quanto custam? (D-116)
- **Q-69** Qual é a lista de músicas e efeitos sonoros? Os sons da etapa 1 do protótipo são sintéticos e básicos: a direção foi aprovada, e trocá-los por sons melhores é melhoria futura.
- **Q-70** Quais recursos de acessibilidade e idiomas haverá? Na mochila, a letra do nível já acompanha a cor (D-169).

## Exploração e perigo

- **Q-10** Quais são os inimigos concretos do hospital? (Depois da primeira versão.)
- **Q-13** O que a mesa de mapas pede para liberar cada lugar? (Depois da primeira versão.)

## Itens, economia e casa

- **Q-37** O que a figura que compra quer, o que aconteceu quando o jogador esteve lá, e de onde vêm os lugares? (Em mistério por enquanto, D-103. Já se sabe que a figura é o catador mais velho, D-160.)

## Antes de publicar

- **Q-54** O nome Greedlock está livre? Consultar lojas de jogos, domínios e registro de marcas (INPI). A busca feita foi simples.

## Melhorias pedidas, ainda por definir

Pedidos do autor durante o protótipo. Ficam para a etapa 6 (D-191, D-199), e nada disto está no jogo.

- **Itens genéricos:** empilham até 99 no mesmo espaço. Uma unidade vale pouco, e 99 valem bastante. Vêm só dos móveis de coleta (D-192).
- **Móveis de coleta:** estantes, roupeiros e outros. O jogador interage e recebe na hora um loot aleatório, sem abrir a tela do recipiente.

- **Imagens dos itens:** os nomes na mochila e nos recipientes serão trocados por desenhos no estilo do jogo. O autor escolhe a partir de amostras.
- **Animações:** as atuais são básicas. Faltam versões mais completas do andar, da luta e do dano (Q-74).
- **Sons:** gravações no lugar dos sons sintéticos (Q-69).

- **Visual** (D-199): personagens, ambientes e imagens dos 199 itens. Antes, uma amostra com um personagem, um quarto e alguns itens.

Perguntas a responder:

- **Q-84** Quais são os itens genéricos, e quanto vale a pilha cheia? A comparação é o valor por espaço dos itens atuais.
- **Q-85** Quantas unidades vêm por coleta, e a pilha se completa em uma expedição ou em várias, juntando no depósito?
- **Q-86** Os móveis de coleta dão também itens do catálogo, além dos genéricos? O que acontece quando a mochila está cheia?
- **Q-87** Quais móveis são de coleta e quais continuam abrindo a tela? O roupeiro de coleta precisa parecer diferente do guarda-roupa atual, que se vasculha (D-115) e servirá de esconderijo (D-145).

## A medir com o jogo em mãos

- Economia inteira: a D-200 e a D-201 mudaram valores e preços, e as simulações de [economia](avaliacoes/economia.md) são anteriores. Refazer quando o meio do hotel existir.
- Chances de morrer, dano, preços e probabilidades: tudo foi estimado ou simulado, e nada foi jogado.
- Clareza dos sinais da atenção do lugar, sem indicador na tela (D-20).

## Sugestões aguardando aprovação

Já estão no protótipo, para avaliar jogando:

- **S-98** O nível C é marrom apagado, com letra branca (D-186).
- **S-100** Quantidades (D-182, D-183): um item C vem com 1, 2 ou 3 unidades em 25%, 35% e 40% das vezes; um B, em 75%, 20% e 5%. Além dos 18 sorteios da entrada, há 24 só de nível C, e 60% dos C e B repetem algo que já saiu. O loot todo ocupa cerca de 59 espaços, para 30 da mochila inicial. Itens fechados vêm sozinhos.
- **S-101** Grades (D-180): frigobar e criado-mudo 4×3, balcão 5×4, guarda-roupa 6×4 e carrinho 6×5.
- **S-103** A arma de fogo achada vem com uma caixa de 6 munições. A recarga leva 2 segundos.
- **S-104** No guarda-roupa, um toque em E vasculha e segurar E esconde. Nos armários de serviço, que não têm loot, um toque esconde.
- **S-105** Atenção do lugar, de 0 a 100: atento a partir de 35, auge a partir de 70. Sobe cerca de 15 em 5 minutos, mais rápido com itens A, S e S+ na mochila. Barulho causa picos que passam.
- **S-106** Quebrar uma regra: repetir um quarto soma 25 de atenção e tira 34 de sanidade; esquecer uma porta aberta soma 18 e tira 20. A primeira quebra leva a atenção a pelo menos 40 (D-189). A porta conta como esquecida depois de 1,5 segundo a mais de 4,5 metros dela, uma vez por abertura.
- **S-107** Mensageiro: a cada volta, confere os quatro quartos em ordem variável e passa pelo Saguão. Na ronda, bate e espera 2,6 segundos antes de abrir, e fica de 4 a 7 segundos no quarto. A 8 metros, leva mais de 3 segundos para perceber o jogador; a 2 metros, menos de 1. Persegue mais rápido que o andar e mais devagar que o correr do jogador, e avisa o golpe por 0,65 segundo. Só abre esconderijos depois de perseguir alguém ou no auge, com 35% de chance de achar o jogador (42% com o lugar atento, 49% no auge). No auge, tenta adivinhar onde ele está a cada 12 segundos.
- **S-108** O Mensageiro derrotado deixa a mala, com 4 sorteios de loot.
- **S-109** Calmante: recupera 35 de sanidade em 1,5 segundo, na tecla 4, ocupa 1 espaço e não acalma o lugar. Há sempre 2 por expedição, em criados-mudos diferentes: bastam para ir de zero a 70.
- **S-110** O Blender entra na etapa 6, primeiro nos personagens e nas animações, depois nos móveis e objetos.
- **S-111** Saída com 50% de sanidade ou menos (D-198): o hotel fica com metade das pilhas de valor, sorteadas, inclusive as de dinheiro. O equipamento em uso não entra.
- **S-112** Saídas da entrada (D-119, D-121): na primeira expedição, só a porta giratória, sempre aberta. Depois, ela e a porta de entregas se alternam a cada 3 a 5 minutos, com aviso de 25 segundos. Sair leva 1,6 segundo segurando E.
- **S-113** Venda: os itens vão para a mesa da figura, e um botão vende todos. Se o dinheiro não couber na mochila, ela não compra. Há três guichês: dois no Saguão e um no começo do corredor (D-203).
- **S-114** Na loja, a peça comprada já vai para o uso se no lugar houver só o kit. A ferramenta fica fora da loja até existirem itens fechados para abrir.
- **S-115** O kit grátis inclui um curativo. Substitui a S-102.
- **S-116** Números da D-200: na entrada, C 65%, B 30% e A 5%. Cada item C vale o dobro de antes, até 65, para nunca passar de um B.
- **S-117** Números da D-201: mochila por 1.300, 7.500 e 28.000; ferramenta por 650, 3.300 e 11.500. O valor de venda das peças achadas não subiu, e deixa de ser um terço do preço (D-170). Em uma simulação só com a entrada, o conjunto C sai em 3 a 5 expedições, o B em 14 a 23 e o A em 47 a 79 (medianas de quem vasculha bem e de quem vasculha pouco e morre mais).
- **S-118** A Garrucha tira 30 por tiro, no lugar de 42 (D-202). O Revólver e a Pistola não mudaram, e derrubam o Mensageiro com um tiro.
- **S-119** Corredor 200 (D-117): um anel com 10 quartos, 201 a 210, e um patamar com a escada. A escada abre na segunda expedição (D-121). Descer ou subir leva 0,8 segundo segurando E, e ninguém segue o jogador. Quem o perseguia desiste.
- **S-120** Loot do Corredor 200: 16 sorteios com as chances da D-85 e mais 16 só de nível C, com 1 calmante. Em uma simulação, quem abre 60% dos lugares com a mochila inicial leva cerca de 5.650 (mediana), contra 2.000 a 2.500 na entrada.
- **S-121** Camareira: 600 de saúde e 80 de dano no Corredor 200 (D-130). Anda em volta do corredor, a 2,1 m/s quando persegue: mais devagar que o andar do jogador. Entra em todo quarto de porta aberta a até 7 metros e fecha a porta ao sair. Quase não recua com golpes.
- **S-122** Hóspede: 140 de saúde e 32 de dano. São dois por expedição, em quartos sorteados do Corredor 200, e um par de sapatos do lado de fora marca a porta. Calmo, só vê o que está às costas do corpo, porque a cabeça é virada para trás (D-159). Sai quando ouve barulho, e depois volta e fecha a porta.
- **S-123** A saída do Corredor 200 é a escada de incêndio, do lado oposto ao da escada principal. Fica sempre aberta até existirem as outras duas do meio (D-119).
- **S-124** A luz do meio é esverdeada e fria. A atenção do lugar sobe 60% mais rápido lá embaixo.
- **S-125** O Mensageiro que chega no lugar do morto (D-207) não traz mala, para não valer a pena esperar por ele e matá-lo de novo (D-107). A sineta e um aviso na tela anunciam a chegada, e ele nunca aparece à vista do jogador. A Camareira e o Hóspede não voltam.
- **S-126** A Camareira entra no quarto já visitado e fechado quando passa a até 3 metros da porta, e não entra onde há um Hóspede vivo (D-205).
- **S-127** Por expedição, há um quarto trancado de chave A no Corredor 100 e dois de chave S no Corredor 200. Nunca saem mais chaves que quartos, nem chave de um quarto a que ainda não se chega: por isso a S+ não existe até o fundo ser feito. A chave serve em qualquer quarto do nível dela.
- **S-128** Ao aparecer em um móvel, a chave vai direto para o bolso, e a tela mostra as que o jogador tem. A porta trancada tem uma placa com o nível, que também aparece no mapa. O Mensageiro confere a maçaneta do quarto trancado e segue.
- **S-129** A ferramenta de cofre é a "Broca de cofre", a 1.500 na loja. Furar leva 4 segundos segurando E e faz barulho o tempo todo. O cofre não dá itens fechados nem maiores que 2 × 2.
- **S-130** O quarto trancado tem a mais duas pilhas de bagagem e o cofre. Não tem equipamento nem calmante.
- **S-131** Item fechado se abre com duplo clique, só no hotel e com a mochila aberta: 12 segundos com o canivete e 6 com a melhor ferramenta. Fechar a mochila ou levar um golpe interrompe. O que há dentro é dinheiro. Itens S e S+ não se abrem até existir a mesa de abertura (D-128).
- **S-132** As ferramentas entram na loja, por 650, 3.300 e 11.500 (D-201). Substitui parte da S-114.
- **S-133** De perto, em relação à equilibrada: a rápida dá 55% do dano na metade do tempo, quase sem barulho; a pesada dá 2,2 vezes o dano, demora o dobro e derruba o inimigo por 1 s; a longa alcança 2,45 m em vez de 1,55 m, só à frente, e bate na parede em lugar apertado (D-208).
- **S-134** Depois de derrubado, o inimigo não cai de novo por 4 s. Sem isso, a arma pesada não o deixaria levantar.
- **S-135** À distância: o revólver tem 6 tiros e faz muito barulho; a espingarda tem 2, é a mais forte de perto e a mais barulhenta, e perde força depois de 3 m; a de pregos tem 14 tiros fracos, com pouco barulho, e atira enquanto o botão estiver apertado; a besta atira 1 flecha, quase em silêncio. Nenhuma de nível C mata o Mensageiro com um tiro só (D-202).
- **S-136** Cada tipo à distância usa a própria munição: caixa com 6 tiros por 1.500, 4 cartuchos por 1.500, 28 pregos por 900 e flecha por 400 cada uma.
- **S-137** A flecha fica no chão e pode ser recolhida. A besta se arma sozinha enquanto houver flechas, e levar um golpe interrompe isso, como em qualquer recarga.
- **S-138** Armas do mesmo nível custam o mesmo, seja qual for o tipo. A loja passa a ter três abas: De perto, À distância e Equipamento.

Já aprovadas: S-01 (D-12), S-02 (D-14), S-03 (D-15), S-04 (D-20), S-05 e S-07 (D-34), S-08 (D-48), S-09 (D-49, D-50), S-10 (D-67), S-12 (D-63), S-13 (D-69), S-14 (D-74), S-15 e S-16 (D-85), S-17 (D-87), S-18 (D-86), S-19 (D-91), S-20 (D-95, menos o giro), S-21 (D-92), S-22 (D-93), S-23 e S-24 (D-100), S-25 a S-32 (D-104 a D-106), S-33 e S-36 (D-113), S-34 (D-115), S-35 (D-116), S-37 (D-114), S-38 a S-43 (D-117 a D-122), S-44 a S-46 (D-123 a D-125), S-47 a S-51 (D-128 a D-132), S-53 (D-133), S-54 a S-58 (D-134 a D-138), S-59 (D-140, depois substituída), S-60 a S-62 (D-141 a D-143), S-63 e S-64 (D-144 e D-145), S-66 e S-67 (D-147 e D-148), S-68 (D-150), S-70 a S-72 (D-152 a D-154), S-73 (D-155), S-74 (D-156), S-77 (D-159), S-80 e S-81 (D-161 e D-162), S-83 e S-84 (D-164 e D-165), S-86 (D-167), S-88 (D-168), S-89 a S-91 (D-169, D-171 e D-172), S-92 (D-173), S-93 (D-176).

Não aprovadas: S-65, arremessar itens para distrair (o autor preferiu armas de fogo, D-146), e S-69, casa vista de fora com cliques (o autor preferiu andar por ela, D-151). Também S-75, S-76, S-78 e S-79, da entrevista 29, S-82, da 30, e S-87, da 31. A S-85 foi substituída pela D-166.

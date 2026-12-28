# Números do protótipo

**Situação:** S-98 a S-146 aprovados como base para os testes (D-219). S-147 a S-154, do fundo do hotel, aguardam a avaliação da etapa 5D, S-155 a S-168, a do visual e do hospital, S-171 a S-183, a da etapa 6B, e S-184 a S-196, a da 5E e das mesas da garagem. Todos continuam ajustáveis depois de jogar.

São as escolhas feitas durante a construção que o GDD não definia. Todas já estão no jogo. Onde uma substitui outra, vale a de número maior.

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
- **S-125** O Mensageiro que chega no lugar do morto (D-207) não traz mala, para não valer a pena esperar por ele e matá-lo de novo (D-107). A sineta e um aviso na tela anunciam a chegada, e ele nunca aparece à vista do jogador. Os outros inimigos também voltam (D-230, S-169).
- **S-126** A Camareira entra no quarto já visitado e fechado quando passa a até 3 metros da porta, e não entra onde há um Hóspede vivo (D-205).
- **S-127** Por expedição, há um quarto trancado de chave A no Corredor 100 e dois de chave S no Corredor 200. Nunca saem mais chaves que quartos, nem chave de um quarto a que ainda não se chega: por isso a S+ não existe até o fundo ser feito. Os quartos e as chaves mudaram na S-170.
- **S-128** A chave se pega como qualquer item (S-170). A porta trancada tem uma placa com o número da chave, na cor do nível, que também aparece no mapa. O Mensageiro confere a maçaneta do quarto trancado e segue.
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
- **S-139** Hotel da etapa 5C (D-117): dois circuitos. Na entrada, Saguão, Restaurante, Cozinha, passagem de serviço e Corredor 100, agora com 8 quartos. No meio, Corredor 200, Salão de baile e Lavanderia. A escada de serviço liga a Cozinha à Lavanderia. Na primeira expedição, cordas fecham tudo isso, e restam o Saguão e 4 quartos (D-121).
- **S-140** Saídas (D-119): a porta de entregas passa para a Cozinha. No meio, a escada de incêndio, a rampa da lavanderia e a varanda do salão se alternam como as da entrada, e o aviso já diz qual será a próxima. Substitui a S-123 e parte da S-112.
- **S-141** Guichês de venda: quatro na entrada (um no Restaurante) e três no meio (patamar, Salão e Lavanderia). Um funciona por andar.
- **S-142** Loot: 28 sorteios e mais 48 só de nível C na entrada; 26 e mais 26 no meio. A primeira expedição continua com 18 e 24. Valor médio de tudo o que há: cerca de 4.100 na primeira, 7.300 na entrada inteira e 29.400 no meio, sem os quartos trancados. Móveis novos: aparador, adega, geladeira, vitrine, cesto e arara. Substitui os números da S-120.
- **S-143** O Corredor 100 passa a ter dois quartos de chave A, e um só na primeira expedição. Em média, saem 1,7 chave A e 1,1 chave S por expedição. Altera a S-127.
- **S-144** O Mensageiro confere seis dos oito quartos por volta e passa pelo Restaurante e pela Cozinha. Um Hóspede mora em um dos quartos 105 a 108, com os sapatos na porta.
- **S-145** No Salão, um Hóspede dança sozinho e gira devagar no meio da pista. Como a cabeça é virada para trás, dá para passar quando o corpo está de frente para o jogador.
- **S-146** Na Lavanderia, as máquinas abafam metade do barulho do jogador, mas também os passos de quem chega. A Camareira vai até lá em metade das voltas.

## O fundo do hotel (etapa 5D)

- **S-147** Mapa do fundo (D-117): um patamar, o Corredor 000, que vira duas vezes e não dá a volta, e a Gerência no fim. São 6 quartos, 001 a 006, com os números fora de ordem. A escada do Salão de baile chega ao patamar, e o elevador de carga da Lavanderia, à outra ponta do corredor.
- **S-148** Ambiente do fundo: paredes vinho e luz vermelha (D-141), quadros e avisos de cabeça para baixo, poltronas e uma mesa posta presas ao teto.
- **S-149** Bilhete com o código (D-87): em um de 6 lugares, 3 no corredor e 3 na Gerência. Depois de lido, o código fica na tela até o cofre se abrir. São quatro números, digitados no teclado ou com o mouse, e o tempo continua a correr. Errar faz barulho até 9 metros e soma 3 à atenção do lugar, além de um pico de 8. Não há limite de tentativas.
- **S-150** Na Gerência, o lugar age como no auge o tempo todo, mas a atenção não sobe por isso: quem sai volta ao estado em que estava. A luz sobre a maquete e a do abajur nunca falham.
- **S-151** Inimigos do fundo: um Mensageiro, uma Camareira e um Hóspede, com 3,5 vezes a saúde e 2,4 vezes o dano da entrada (D-130). Todos voltam depois de mortos (D-230). Os números maiores que a D-130 dá à Gerência ainda não valem.
- **S-152** Loot do fundo: 12 sorteios (C 20%, B 27%, A 25%, S 18%, S+ 10%), mais 10 só de nível C e 1 calmante. A atenção sobe 50% mais rápido que no meio. Há 1 quarto de chave S+, que rende em média 132.000 com o cofre, e 0,4% de chance por sorteio de sair a chave: uma a cada 4 ou 5 expedições.
- **S-153** Saídas do fundo: a porta do elevador, no fim do corredor, e a passagem atrás de uma estante da Gerência, que corre para o lado quando é a vez dela.
- **S-154** A maquete ocupa 3×3 espaços e não vale dinheiro. Ao sair do hotel com ela, aparece exposta na garagem. Destruída ou perdida na morte, volta ao pedestal. O rosto da figura que compra aparece a partir da expedição seguinte à primeira chegada ao fundo (D-165).

### A renda com o fundo

Medida com `npm run economia`: valor levado por quem volta vivo, abrindo 55% dos lugares e vendendo uma vez por andar.

| Percurso | Mediana | 10% melhores |
|---|---|---|
| Entrada e meio, equipamento A | 28.500 | 66.400 |
| Até o fundo, equipamento A | 67.200 | 171.700 |

O [estudo da economia](economia.md) previa 45.800 para o percurso até o fundo. A diferença fica para a avaliação: na mesma simulação, o jogador médio só volta vivo do fundo na 26ª expedição, e o ousado, na 14ª, bem depois do previsto.

## Visual (etapa 6A)

- **S-155** As seis figuras de inimigos, o catador e a figura que compra são esculpidos por `npm run figuras`, que grava as formas prontas. O jogo só as desenha. Medido em 1280×720, o jogo se mantém em 60 quadros por segundo nos lugares mais cheios do hotel e do hospital.

## O hospital (etapas 7A a 7E)

- **S-156** Mapa (D-223): 26 quartos. Térreo com Recepção, Triagem, Farmácia, Corredor 300, Raio-X e Capela; meio com o Posto e três alas; último andar com Corredor 500, Vestiário, Centro cirúrgico, Necrotério e Arquivo. São 8 saídas e 10 guichês possíveis; funcionam uma saída e um guichê por andar.
- **S-157** Senha (D-61): a primeira vem entre 25 e 45 segundos, e as outras, a cada 45 a 85. Um aviso dura 2,2 segundos, e a espera parado, 4. Mexer a câmera é permitido; andar, atacar e esquivar, não. Os inimigos também param, menos o Cirurgião. Quebrar soma 18 à atenção e tira 20 de sanidade.
- **S-158** Painel das alas (D-224): a ala leva 3 segundos para se abrir. A barra de pânico segura a porta por 4 segundos e se ouve a 10 metros. Uma ala, sorteada, já começa aberta.
- **S-159** Ala A: elevador de macas para o Raio-X e a passarela. Ala B: monta-carga para o último andar e a escada externa. Ala C: escada principal para o último andar e a saída dos funcionários.
- **S-160** Inimigos: no térreo, um Maqueiro e 3 internos; no meio, um Cirurgião, um Maqueiro e 7 internos; no fundo, um Cirurgião, um Maqueiro e 6 internos. Todos voltam depois de mortos (D-230). A saúde é 2, 3 e 4,5 vezes a base, e o dano, 1,6, 2,1 e 2,7.
- **S-161** Sono dos internos: passos e golpes deixam o sono mais leve, e o silêncio o aprofunda. Com quase metade do sono perdida, ele murmura, e isso é o aviso. Acordado, grita e pode acordar os vizinhos. Se perder o jogador, volta para o lugar e dorme. Acordar um deles soma 20 à atenção e tira 25 de sanidade.
- **S-162** Loot: 30, 32 e 16 sorteios, com mais 40, 28 e 12 só de nível C. Chances de A, S e S+: 13%, 0 e 0 no térreo; 21%, 11% e 4% no meio; 27%, 21% e 12% no fundo.
- **S-163** Quartos com chave, como no hotel: 2 de chave A no térreo, 2 de S nas alas e 1 de S+ no último andar.
- **S-164** Gaveta 000 (D-227): a senha do jogador é a terceira a ser chamada, o que leva menos de 40 segundos. Quem perde a vez pega outra senha. A gaveta traz um item A em 5% das vezes, S em 25% e S+ em 70%, como o cofre final do hotel. No Necrotério, o lugar age sempre como no auge.
- **S-165** O prontuário ocupa espaço na mochila, não vale dinheiro e, trazido para casa, fica em uma moldura na parede. Se for perdido, volta ao Arquivo.
- **S-166** Hora de dormir (D-228): vale a partir da expedição seguinte à primeira chegada ao último andar. O sino toca a cada 150 a 240 segundos e dá 24 para se deitar e ficar 4 deitado. O presente é A em 72% das vezes e S em 28%. Ignorar soma 22 à atenção e tira 30 de sanidade.
- **S-167** Os armários dos pacientes guardam loot e servem de esconderijo, como os guarda-roupas do hotel.
- **S-168** O hospital começa sem uma expedição reduzida de aprendizado: quem o libera já chegou ao fundo do hotel.

### A renda do hospital

Medida com `npm run economia`, como a do hotel:

| Percurso | Hospital, mediana | Hotel, mediana |
|---|---|---|
| Só a entrada, equipamento B no hospital e C no hotel | 4.000 | 3.500 |
| Entrada e meio, equipamento A | 39.300 | 28.500 |
| Até o fundo, equipamento A | 88.300 | 67.200 |

O hospital rende cerca de um terço a mais que o hotel, com inimigos de 1,1 a 2 vezes mais fortes no mesmo ponto. Com essa renda, a taxa de 100.000 (D-218) se paga na diferença em cerca de cinco idas ao fundo. O risco de morrer no hospital não foi simulado: só jogando se mede.

## A volta dos inimigos

- **S-169** Dois minutos depois de morrer, qualquer inimigo dá lugar a outro do mesmo tipo, no mesmo andar e com a mesma força (D-230). O Hóspede volta ao quarto dele, o que dança volta ao Salão, e o interno volta ao lugar dele, dormindo. Os outros chegam por um ponto da ronda. O tempo corre também com o jogador em outro andar. Ninguém aparece à vista do jogador nem a menos de 6 metros, e o corpo só some longe dos olhos dele. Quem volta não traz loot, como na S-125.

## As chaves de cada quarto

- **S-170** Quartos sempre trancados (D-232): no hotel, 103 e 107 (A), 204 e 209 (S) e 005 (S+); no hospital, 304 e 307 (A), 404 e 410 (S) e 504 (S+). Na primeira expedição, só o 103. Ninguém mora neles. As chances de sair uma chave de cada nível não mudaram (S-143, S-152), e uma chave não sai duas vezes. A chave ocupa 1 espaço, some ao destrancar a porta e, se sobrar, fica para trás ao sair do lugar (D-82). Uma expedição pausada antes desta mudança é encerrada: o jogador volta à garagem com o que levava.

## Os desenhos dos itens

- **S-171** Todo item do catálogo, a maquete e o prontuário têm um desenho próprio (D-234). O fundo do espaço continua na cor do nível, com a letra no canto, e o nome completo aparece na descrição ao passar o mouse. Os itens estranhos mostram o que têm de estranho: a boneca fecha os olhos, a radiografia acena, e a balança já pende para o que ainda não foi posto. O hotel tem um brasão, um escudo com uma chave, que se repete nos objetos dele. A cruz do hospital é verde, porque a vermelha é um emblema protegido por lei. As peças de equipamento, as chaves e o dinheiro continuam com os ícones de antes.

## Os móveis de coleta

- **S-172** Na entrada, 4 escaninhos (três no Saguão, um no fim do Corredor 100) e 4 roupeiros (três na Cozinha, um na passagem de serviço). No meio, 4 estantes baixas, iguais em cada trecho do Corredor 200, sob os quadros, e 4 cristaleiras no Salão de baile. O fundo não tem. Um toque em E leva tudo para a mochila, sem abri-la e sem fazer barulho. O que se vê no móvel é o item que ele dá, e some ao ser levado; os livros, os uniformes e as taças ficam. Na primeira expedição, três escaninhos estão ao alcance. Na média de 400 sorteios, os da entrada somam de 300 a 380 e os do meio, de 720 a 840, como previsto na entrevista 32. No resumo da expedição, uma pilha de genéricos conta como um item.

## A aparência do catador e os movimentos

![Os quatro rostos e as sete roupas](../imagens/catador-roupas.jpg)

![Uma mochila por nível](../imagens/catador-mochilas.jpg)

- **S-173** O espelho da garagem troca o rosto, de graça e a qualquer hora, e a roupa (D-158, D-211). Todos começam com a jaqueta de brim. À venda: camisa xadrez ($ 2.000), macacão ($ 5.000), moletom ($ 12.000) e sobretudo ($ 30.000). Dá para experimentar antes de comprar. A farda antiga e o roupão da suíte só se acham no hotel (D-166): enquanto o jogador não tiver cada um, há 20% de chance por expedição de ele estar em um andar abaixo da entrada, a farda em uma arara e o roupão em um guarda-roupa. Ocupam 2 × 2 espaços, não se vendem e, ao sair com eles, vão para o espelho. Quem morre os perde, e eles podem aparecer de novo; o que já está na garagem não se perde.
- **S-174** A mochila nas costas é a que se usa: saco de pano no kit, escolar no C, de lona e couro no B e de trilha no A. Nos níveis S e S+, que só saem da bancada (D-43), é a mala de couro com cantos dourados e a do primeiro hóspede, preta e vermelha. Quando o rosto da figura que compra aparece (D-165), é o do jogador, envelhecido: há um para cada um dos quatro.
- **S-175** Movimentos novos do catador: correr com o corpo inclinado, talho de lado com as armas rápidas, as duas mãos nas longas e nas pesadas, o coice do tiro, uma recarga para cada tipo de arma, vasculhar, furar o cofre, abrir a porta, usar o curativo e o calmante, entrar no armário, e cair com os joelhos cedendo. Dos inimigos: o Mensageiro bate na porta com o punho, a Camareira se vira para a cama e a arruma, e o Hóspede do Salão valsa com ninguém. Enquanto faz a cama, a Camareira olha para ela, e dá para passar por trás. O de levar a caixa nos braços veio com a mesa de coleção (S-192).
- **S-176** As músicas (D-213) são compostas pelo próprio projeto: a capa, que toca na pausa; o rádio da garagem, que agora existe sobre as caixas do canto; a valsa da entrada; a mesma valsa, mais grave e lenta, no meio; e o tema do fundo. As valsas se ouvem de longe e ficam altas no Salão. Com o lugar atento, falham e desafinam; no auge, param (D-153). O hospital não tem música, só o zumbido das lâmpadas e o monitor. Há três trechos curtos: saiu com vida, morreu e quebrou uma regra. O da caixa montada toca na mesa de coleção.
- **S-177** Os efeitos são 151 gravações CC0, com a origem de cada uma em [LICENCAS.md](../../jogo/ferramentas/sons/LICENCAS.md). O passo muda com o piso: tapete, madeira e ladrilho. Os móveis soam em nove famílias, pelo material, ao abrir, vasculhar e fechar. Cada inimigo tem o próprio passo, a voz de quem percebe, a de quem apanha e a queda. O jogador ofega sem fôlego, respira baixo escondido e grita de dor. Continuam sintéticos os sons por nível (D-186), os avisos dos inimigos e a chamada do hospital.
- **S-178** Equilíbrio do volume: o passo do inimigo a dois metros é mais alto que o do jogador correndo, e o ar de cada área fica abaixo dos dois. Assim, o que o jogador faz não encobre o perigo.

## Acessibilidade e inglês

- **S-179** O jogo abre no idioma do navegador: português, ou inglês para todos os outros. O jogador troca nas opções, menos durante uma expedição. As placas do cenário também mudam; o que está desenhado em um item, como um rótulo, continua em português.
- **S-180** As opções ficam na capa e na pausa, valem na hora e se gravam no navegador, fora do progresso. São três volumes, resolução (automática, 100%, 85% ou 70%), brilho, sensibilidade do mouse e todas as teclas. Uma tecla ocupada troca de lugar com a outra. Esc, Ctrl, Alt e a tecla do sistema não servem, porque o navegador as usa.
- **S-181** Os textos têm três tamanhos: normal, grande (20% maior), que é o padrão, e muito grande (40%).
- **S-182** As legendas dos sons começam desligadas. Cabem quatro na tela, cada uma por 2,6 segundos, com uma seta que aponta para o som. Só aparece o que dá para ouvir de onde o jogador está.
- **S-183** Também começam desligados: menos luzes piscando, menos tremor, letra e padrão em cada nível além da cor, e correr e segurar E com um toque.

## Depois do fundo (etapa 5E)

![O telefone do hotel e a caixa nos braços](../imagens/telefone-e-caixa.jpg)

- **S-184** O telefone (D-79) toca uma vez por expedição ao hotel, depois da primeira chegada ao fundo, entre 50 e 140 segundos após a entrada. Toca por 35 segundos, no andar em que o jogador está, e um sinal vermelho o mostra no mapa. Se o jogador mudar de andar, passa a tocar lá. São dez aparelhos de parede, três ou quatro por andar.
- **S-185** Não atender soma 32 de atenção e tira 25 de sanidade, mais que esquecer uma porta (D-98).
- **S-186** A encomenda (D-90, D-132) pede um tipo de item com nível mínimo: C em 40% das vezes, B em 30%, A em 20% e S em 10%. Em 80% das vezes, pede algo que existe naquela expedição. O pedido fica na tela até a entrega, e o item que serve diz quanto rende a mais. O bônus vale para uma unidade, em qualquer guichê.
- **S-187** Depois do fundo, só o último andar do hotel muda (D-135): os inimigos têm 7 vezes a saúde e 3,8 vezes o dano da entrada, e o loot sai com C 10%, B 20%, A 29%, S 26% e S+ 15%.

## As mesas da garagem

![A garagem no começo e completa](../imagens/garagem-no-jogo.jpg)

![A bancada, a mesa de abertura, a de coleção e a loja](../imagens/mesas-no-jogo.jpg)

- **S-188** A loja tem uma quarta aba, Casa, com o depósito, as três mesas e as oito melhorias. Cada mesa tem um lugar fixo na garagem e abre uma tela inteira. O depósito com 500 espaços não cabe na tela: a roda do mouse mostra o resto.
- **S-189** Equipamento S e S+ (D-43, D-130), só da bancada:

| | S | S+ |
|---|---|---|
| Dano de perto, arma equilibrada | 52 | 75 |
| Dano por tiro, revólver | 156 | 225 |
| Proteção | 62% | 70% |
| Abrir um item | 4,5 s | 3 s |
| Mochila | 9 × 6 | 10 × 7 |
| Venda | 4.000 | 10.000 |
| Itens que a bancada pede | 1 S e 2 A | 1 S+ e 1 S |
| Taxa | 13.200 | 14.800 |

- **S-190** A vitrine mostra os seis itens mais valiosos do depósito, sem repetir e sem contar equipamento.
- **S-191** A bancada gasta os itens mais baratos que servem, e um clique troca por outro. A peça vai para o depósito, e a antiga não se perde. Cada um dos oito tipos de arma tem um modelo e um nome próprio em S e em S+.
- **S-192** Com a caixa nos braços (D-48), anda-se a 78% da velocidade. O botão esquerdo a larga, e ela também cai quando o jogador se esconde ou se deita. Dá para abrir portas, usar escadas e sair. O dinheiro da venda precisa caber na mochila: 5.000 por espaço, até 30 espaços para O último baile.
- **S-193** Só leva a caixa de volta para casa quem sai com ela nos braços. Uma expedição pausada continua com ela.
- **S-194** O que há dentro de um item se decide ao pô-lo na mesa de abertura: recarregar a página não muda a sorte. A ida conta quando o jogador volta vivo depois de mudar de andar ou de vender algo (D-53).
- **S-195** Quem já tinha chegado ao fundo antes desta versão pode comprar a mesa de coleção sem voltar ao meio.
- **S-196** As melhorias visuais (D-212) aparecem na loja desde o começo, com o preço, mas só se compram com a casa completa: o maior depósito e as três mesas. São paredes pintadas (25.000), piso de madeira (40.000), luzes quentes (60.000), rádio que toca a valsa (75.000), plantas e janela limpa (100.000), vitrine (150.000), tapete e poltrona (200.000) e letreiro de neon (350.000).

### Velocidade

Medida em 1280×720 no computador do autor, com a resolução cheia: de 53 a 60 quadros por segundo no hospital e de 44 a 60 no hotel, com outros programas abertos. Lado a lado com a versão anterior, o Saguão e o Corredor 100 não ficaram mais lentos. No jogo, a resolução automática baixa quando os quadros caem.

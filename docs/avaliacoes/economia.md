# Avaliação: economia da primeira versão

**Situação:** segunda versão, refeita com a D-109 a D-112. Aprovada como base para os testes (D-113). Depois, o quarto S passou a 10 itens e o S+ a 20, com quartos por profundidade (D-118); o efeito está no [mapa do hotel](../mapas/hotel.md). **Preços, chances da entrada e valores do nível C mudaram depois (D-200, D-201). A seção a seguir já os inclui; as outras são anteriores.**

Toda a renda vem da venda de itens (D-107). As contagens são de **expedições**, cada uma de 10 a 20 minutos.

## Simulação do protótipo (27/12/2026)

Feita com as regras, o loot e os preços do próprio jogo, sem o fundo, que ainda não existe (`npm run economia`, na pasta `jogo`).

| Expedição | Renda mediana de quem volta |
|---|---|
| Primeira | 2.208 |
| Só a entrada, com o kit | 3.543 |
| Só a entrada, com C e uma ferramenta de cofre | 3.488 |
| Entrada e meio, com C | 28.397 |
| Entrada e meio, com B | 29.213 |
| Entrada e meio, com A | 29.645 |

Expedição em que metade dos jogadores completa cada conjunto, sem a arma de fogo:

| Perfil | C (4.950) | B (26.800) | A (99.500) | Mortes |
|---|---|---|---|---|
| Cuidadoso | 2 | 8 | 13 | 10% |
| Médio | 2 | 10 | 17 | 15% |
| Ousado | 2 | 5 | 9 | 24% |

- A renda com B fica perto dos 27.000 previstos abaixo. **Os preços foram mantidos** (D-220).
- Descer ao meio rende cerca de oito vezes a entrada. É o que se quer (D-200), mas depende de o meio ser mesmo mais perigoso, e isso só se mede jogando.
- No meio, o equipamento quase não muda a renda. Ele serve para sobreviver, e o ganho de renda só deve aparecer no fundo.
- As chances de morrer são as mesmas suposições do fim desta página.

## Metas e resultado

| Meta | Resultado simulado |
|---|---|
| Perto de metade dos jogadores ousados junta 1 milhão em 20 expedições (D-110) | 47% |
| Casa completa por volta de 35 expedições (D-112) | 36, para o jogador médio |
| Quartos com chave como maior fonte (D-109) | 48% a 79% da renda |

O 1 milhão é o total recebido com as vendas, sem descontar os gastos. Em 5 expedições, nenhum jogador simulado chegou lá.

## Quartos com chave

Chance de um item encontrado ser uma chave (D-113), no lugar de 4%, 1,5% e 0,5%:

| Chave A | Chave S | Chave S+ |
|---|---|---|
| 5% | 2,5% | 1% |

Em 25 itens, são cerca de 2 chaves por expedição, e uma chave S+ a cada 4 ou 5 expedições completas.

Caixas e itens espalhados no quarto, com chances menores que as do cofre (D-111, D-113):

| Quarto | Itens | C | B | A | S | S+ | Valor médio, com o cofre |
|---|---|---|---|---|---|---|---|
| Chave A | 5 | 25% | 35% | 30% | 8,5% | 1,5% | 5.200 |
| Chave S | 7 | 10% | 25% | 33% | 28% | 4% | 16.700 |
| Chave S+ | 12 | 0% | 12% | 30% | 33% | 25% | 84.000 |

## Preços (D-113)

| Nível | Arma | Roupa | Mochila | Ferramenta | Conjunto |
|---|---|---|---|---|---|
| C | 450 | 450 | 400 | 200 | 1.500 |
| B | 2.400 | 2.400 | 2.200 | 1.000 | 8.000 |
| A | 9.000 | 9.000 | 8.500 | 3.500 | 30.000 |

| Fabricação, por peça | Itens pedidos | Taxa | Custo total aproximado |
|---|---|---|---|
| S | 1 item S e 2 itens A | 13.200 | 17.500 (conjunto: 70.000) |
| S+ | 1 item S+ e 1 item S | 14.800 | 37.500 (conjunto: 150.000) |

O custo total soma a taxa ao valor de venda dos itens usados.

| Casa e consumo | Preço |
|---|---|
| Ferramenta de cofre | 1.500 |
| Bancada | 6.000 |
| Depósito, 2ª melhoria | 10.000 |
| Mesa de coleção | 25.000 |
| Depósito, 3ª melhoria | 200.000 |
| Depósito, 4ª melhoria | 800.000 (era 600.000 na simulação abaixo; alterada pela D-123) |

**Dinheiro por espaço da mochila:** com esta renda, o limite de 2.000 (D-100) tomaria a mochila inteira. O limite passou a **5.000** (D-114).

**Caixas da mesa:** os valores estão em [valor das caixas](valor-das-caixas.md). Elas ficaram fora desta simulação.

## Renda por expedição

O jogador vai até o alcance do seu equipamento (D-106), com duas ferramentas de cofre.

| Equipamento | Volta vivo | Mediana ao voltar | 10% melhores | Parte vinda dos quartos |
|---|---|---|---|---|
| Kit | 88% | 8.500 | 54.000 ou mais | 78% |
| C | 92% | 8.800 | 59.000 ou mais | 79% |
| B | 84% | 27.000 | 98.000 ou mais | 71% |
| A | 80% | 45.800 | 127.000 ou mais | 59% |
| S | 78% | 60.700 | 139.000 ou mais | 48% |
| S+ | 82% | 61.400 | 147.000 ou mais | 49% |

## Ritmo de progresso

Expedição em que metade dos jogadores já alcançou cada marco:

| Marco | Iniciante | Médio | Experiente | Ousado |
|---|---|---|---|---|
| Mesa de coleção | 5 | 4 | 4 | 4 |
| Conjunto A | 8 | 7 | 7 | 7 |
| Fundo do hotel | 8 | 7 | 7 | 4 |
| Cofre final | 13 | 11 | 10 | 6 |
| Conjunto S+ | 27 | 23 | 19 | 18 |
| Casa completa | 47 | 36 | 30 | 28 |
| 1 milhão em vendas | 26 | 24 | 22 | 21 |
| Juntou 1 milhão até a 20ª | 15% | 26% | 42% | 47% |
| Mortes | 27% | 20% | 13% | 14% |

## O que a simulação mostrou

1. **A ferramenta de cofre segue como aposta.** O retorno médio é de cerca de 2.800 na primeira ferramenta, 2.000 na segunda e 1.100 na terceira. A 1.500 cada, duas compensam e a terceira é ganância.
2. **A sorte acelera o começo.** Uma única chave S+ rende em média 84.000, mais que o conjunto A inteiro. O começo é mais rápido e irregular que no primeiro estudo: o cofre final passou da expedição 28 para a 11.
3. **Caixas com variações exatas demoram demais.** No primeiro estudo, reunir as quatro latas comuns levava cerca de 13 expedições se qualquer recipiente desse qualquer item. Se o frigobar só der itens de frigobar, e metade das buscas for neles, cai para 6. Por isso cada recipiente dá itens do seu tema (D-115).
4. **O dinheiro perde destino depois da casa completa.** É o risco R-04 da [análise inicial](../analise-inicial.md). Por isso haverá melhorias visuais, caras e sem vantagem no jogo (D-116).

## Limites deste estudo

- As chances de morrer são **suposições**, não medidas: 12% em uma área no alcance do equipamento, 35% um nível acima e 65% dois acima, ajustadas pela habilidade. Só jogando se descobre o valor real.
- Supõe que o jogador vende tudo antes de sair e que a fabricação custa o equivalente em dinheiro.
- Supõe que toda chave achada é usada, sem o tempo e o risco de procurar o quarto.
- Não representa a atenção do lugar, as regras do hotel, as encomendas, as caixas nem o loot melhor após o fundo.

Foram simulados 700 jogadores de cada perfil. Os números servem de ponto de partida para os testes, e não de promessa.

# Avaliação: equipamento achado no hotel

**Situação:** aprovado como base para os testes (D-173). Depois, os preços da loja subiram e os de venda não (D-201).

Pela D-170, o jogador pode achar equipamento, equipá-lo, levá-lo para casa ou vendê-lo por um terço do preço de compra.

## Regras

- **Chance:** 6% dos itens espalhados são equipamento, cerca de 1 ou 2 peças em uma expedição completa. Não aparece em cofres nem em quartos com chave.
- **Níveis:** só C, B e A. S e S+ continuam só na bancada (D-43).
- **Trocar na hora:** ao equipar uma peça achada, a antiga vai para a mochila, se houver espaço, ou fica no chão.
- **Mochila achada:** só pode ser guardada vazia. Para trocar por uma menor, os itens precisam caber.
- **Peças S e S+ feitas na bancada:** se vendidas, valem um terço do custo total de fabricação.
- **Kit grátis:** continua sem valor de venda (D-104).

| Profundidade | C | B | A |
|---|---|---|---|
| Entrada | 75% | 22% | 3% |
| Meio | 45% | 45% | 10% |
| Fundo | 20% | 50% | 30% |

| Peça | Espaço | Venda em C | Venda em B | Venda em A |
|---|---|---|---|---|
| Arma corpo a corpo | 1×3 | 150 | 800 | 3.000 |
| Arma de fogo | 2×1 | 150 | 800 | 3.000 |
| Proteção | 2×2 | 150 | 800 | 3.000 |
| Mochila | 2×2 | 133 | 733 | 2.833 |
| Ferramenta | 1×2 | 67 | 333 | 1.167 |

## Efeito na economia

400 jogadores simulados de cada perfil, já com a arma de fogo, supondo que toda peça achada é vendida:

| Perfil | Casa completa, sem e com | 1 milhão até a 20ª, sem e com |
|---|---|---|
| Iniciante | 46 e 45 | 9% e 10% |
| Médio | 37 e 37 | 21% e 18% |
| Experiente | 31 e 31 | 33% e 34% |
| Ousado | 28 e 29 | 56% e 51% |

As diferenças estão dentro da variação normal da simulação: nenhum preço precisa mudar.

## Limite

A simulação não mede o ganho de quem **usa** a peça achada. Esse jogador economiza na loja e pode descer antes, sobretudo no começo.

O programa é [equipamento_achado.py](../../simulacoes/equipamento_achado.py).

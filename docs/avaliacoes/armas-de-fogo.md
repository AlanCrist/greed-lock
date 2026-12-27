# Avaliação: armas de fogo

**Situação:** aprovada como base para os testes (D-155). Depois, os preços subiram (D-201) e o tiro C passou de 42 para 30 (D-202).

A D-150 deu ao personagem uma segunda arma. Ela precisa ser uma saída de emergência, sem substituir a luta de perto nem tornar a Camareira fácil.

## Proposta

| Regra | Valor |
|---|---|
| Níveis | C, B e A na loja; S e S+ na bancada. O kit grátis não tem arma de fogo |
| Preço | Igual ao da arma corpo a corpo do mesmo nível: 450 (C), 2.400 (B) e 9.000 (A) |
| Dano do tiro | 3 golpes da arma corpo a corpo do mesmo nível: 42 (C), 66 (B), 105 (A), 156 (S) e 225 (S+) |
| Carregador | 6 tiros. Recarregar leva 2 segundos |
| Munição | Caixa de 6 tiros por 1.500. Ocupa 1 espaço e serve em todas as armas |
| Barulho | Cada tiro eleva muito a atenção e pode atrair mais inimigos |
| Morte | Arma e munição se perdem, como o resto (D-16) |

## Tiros para vencer, se todos acertarem

| Situação | Mensageiro | Hóspede | Camareira |
|---|---|---|---|
| C na entrada | 1 | 2 | não aparece |
| B no meio | 2 | 3 | 10 |
| A no fundo | 2 | 3 | 10 |
| S na Gerência | 2 | 3 | 10 |

A Camareira continua sendo melhor evitar: exige quase duas caixas, 3.000 em munição e muito barulho.

## Efeito no risco

Chance de morrer por área, conforme os tiros disponíveis nela:

| Situação | Sem arma de fogo | 2 tiros | 6 tiros |
|---|---|---|---|
| B no meio | 17% | 16% | 15% |
| A no fundo | 17% | 15% | 13% |
| C no meio, acima do alcance | 30% | 26% | 20% |
| A na Gerência, acima do alcance | 36% | 32% | 25% |

No alcance certo, ela ajuda pouco. Acima dele, ajuda mais: é um convite à ganância.

## Efeito na economia

400 jogadores simulados de cada perfil, com uma caixa de munição por expedição:

| Perfil | Casa completa, sem e com a arma | 1 milhão até a 20ª, sem e com a arma |
|---|---|---|
| Iniciante | 42 e 49 | 9% e 8% |
| Médio | 33 e 36 | 27% e 20% |
| Experiente | 28 e 32 | 44% e 32% |
| Ousado | 27 e 28 | 50% e 56% |

- A casa do jogador médio fica perto da meta de 35 expedições (D-112).
- O ousado continua perto da meta de metade com 1 milhão (D-110).
- O experiente perde ritmo: paga por uma proteção de que precisa pouco. Na prática, ele pode deixar a arma em casa.

## Limites

- Supõe 75% de acerto, 10% de chance de cada tiro atrair outro inimigo e um terço do risco de um golpe. São suposições, não medidas.
- Todos compram a arma e uma caixa por expedição. A caixa perdida na morte não é cobrada, o que favorece um pouco a arma.
- A atenção do lugar, a esquiva, o fôlego e o esconderijo não entram.

O programa é [armas_de_fogo.py](../../simulacoes/armas_de_fogo.py).

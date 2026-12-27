# Revisão geral do GDD

**Data:** 26/12/2026. Leitura cruzada das decisões D-01 a D-103. Todas as soluções foram aprovadas (D-104 a D-106).

## Conflitos entre decisões

| # | Conflito | Solução sugerida |
|---|---|---|
| S-25 | O telefone precisa ser atendido (D-79), mas pode tocar em um quarto já visitado, onde não se pode entrar (D-60) | O telefone só toca em corredores e áreas comuns |
| S-26 | Um ponto de venda ou uma saída dentro de um quarto ficaria inacessível após a primeira visita (D-17, D-35, D-60) | Saídas e pontos de venda ficam só em áreas comuns |
| S-27 | Com a caixa nos braços (D-48), não está dito se o jogador consegue abrir e fechar portas, como a regra exige (D-60) | Pode abrir e fechar portas com a caixa |
| S-28 | A mesa de coleção só é liberada no fundo (D-101). Até lá, itens comuns servem só para vender, e a melhor função deles aparece no fim da primeira versão | Bancada liberada na primeira saída com vida; mesa, ao chegar ao meio. A ordem da D-92 se mantém |

## Regras que faltam

| # | Lacuna | Solução sugerida |
|---|---|---|
| S-29 | A maquete é única (D-81), mas o jogador pode morrer com ela | Ela volta ao fundo até ser levada para casa. Fica exposta lá e não pode ser vendida |
| S-30 | O kit é grátis e ilimitado (D-16). Se puder ser vendido, vira dinheiro infinito | A figura não compra o kit |
| S-31 (ajustada: sem bloqueio) | Não se sabe até onde cada nível de equipamento alcança (D-31) | Kit e C: entrada. B: meio. A: fundo. S: cofre final. S+: hotel com a terceira regra |
| S-32 | A ferramenta "abre itens e portas" (D-44), mas os quartos trancados usam chave (D-75) | A ferramenta abre itens fechados e recipientes trancados; quartos trancados só abrem com chave |

## Riscos a acompanhar nos testes

- **Leitura da atenção:** sem indicador na tela, os sinais precisam ser claros (D-20).
- **Memória no hotel:** corredores repetidos e portas fechadas podem frustrar. Números de quarto legíveis são indispensáveis (D-54, D-60).
- **Equipamento S e S+:** custa caro e se perde; pode acabar guardado por medo (D-16, D-51).
- **Pilhas de itens grandes** e o preço da ferramenta de cofre (D-83, D-89).

---

# Segunda revisão

**Data:** 26/12/2026. Leitura cruzada das decisões D-01 a D-132. Todas as soluções foram aprovadas (D-134 a D-138).

## Conflitos

| # | Conflito | Solução sugerida |
|---|---|---|
| S-54 | A ferramenta abre itens fechados em segundos no hotel (D-130), e a mesa de abertura leva até 4 idas para dar o mesmo resultado (D-128, D-129). Como até o kit tem ferramenta, ninguém usaria a mesa | A ferramenta só abre itens do seu nível ou menores; o kit abre só os C. Acima disso, só a mesa, em casa. Assim, um baú S achado com ferramenta B precisa sair vivo do hotel |
| S-55 | Chegar ao fundo muda o hotel (D-72), e a força ×7 dos inimigos vale para o "hotel com a terceira regra" (D-130). Se valer para tudo, o jogador que chegou lá com equipamento A volta e não passa mais da entrada | A força ×7 e o loot melhor valem só no fundo. Entrada e meio continuam iguais; neles muda apenas o telefone |

## Regras que faltam

| # | Lacuna | Solução sugerida |
|---|---|---|
| S-56 | A expedição pausa "uma única vez" (D-33), mas não se sabe o que acontece na segunda vez | Conta como morte, com aviso claro ao retomar a primeira pausa |
| S-57 | O depósito tem 4 níveis e preços (D-113, D-123), mas não tem tamanho | 60, 120, 250 e 500 espaços. O primeiro equivale a duas mochilas do kit |
| S-58 | Não se sabe se as chaves ocupam espaço (D-82) | Não ocupam: já perdem o valor ao fim da expedição |

## Mesa de abertura na economia

Simulação com 400 jogadores de cada perfil, guardando os itens fechados de nível A ou maior para abrir em casa:

| Perfil | Casa completa, sem e com a mesa | 1 milhão até a 20ª, sem e com a mesa |
|---|---|---|
| Iniciante | 44 e 42 | 11% e 9% |
| Médio | 34 e 33 | 28% e 27% |
| Experiente | 29 e 28 | 48% e 44% |
| Ousado | 27 e 27 | 54% e 50% |

As diferenças são pequenas, dentro da variação normal da simulação. A mesa acrescenta expectativa sem desequilibrar a economia. Nada precisa mudar nos preços. O estudo não inclui itens abertos no próprio hotel.

## O que funciona bem

- **Quarto de chave S+:** seus 20 itens ocupam, em média, mais que a mochila do kit, e não dá para voltar ao quarto (D-60, D-118). O jogador precisa escolher ali mesmo.
- **A figura que compra, o telefone e a maquete** contam a mesma história sem textos longos (D-81, D-90, D-94).

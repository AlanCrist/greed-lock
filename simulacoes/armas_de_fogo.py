"""Efeito da arma de fogo (D-150) no combate e na economia. Compara sem e com a arma."""
import math, random, sys
from multiprocessing import Pool

import calibrar_combate as c
import economia as eco
import quartos as f
from combate import D, HP, PR
from profundidade import pct

VEZES = 3            # dano do tiro, em golpes da arma corpo a corpo do mesmo nível
ACERTO = .75         # chance de o tiro acertar
EXPOSTO = .35        # risco de apanhar durante um tiro, comparado ao de um golpe
CHAMA = .10          # chance de cada tiro atrair mais um encontro
PRECO = 1500         # caixa de 6 tiros, uma por expedição; ocupa 1 espaço
P, FUGA, DM = .25, 10, (1, 1.6, 2.4, 3.1)   # calibração já usada na D-130


def area(r, g, z, balas):
    """Uma área. Atira no Hóspede e, com pouca saúde, em qualquer inimigo."""
    hp, cura, faltam, usados = 100, 1, r.choice((3, 4, 5)), 0
    while faltam > 0:
        faltam -= 1
        e = r.choices(list(c.BE), (4, 3, 0) if z == 0 else (2, 3, 2))[0]
        if r.random() < {'Mensageiro': .3, 'Hóspede': .5, 'Camareira': .8}[e]:
            continue
        vida, dano = c.BE[e][0] * HP[z], c.BE[e][1] * DM[z] * (1 - PR[g])
        turnos = 0
        while vida > 0:
            atira = balas > usados and e != 'Camareira' and (e == 'Hóspede' or hp < 50)
            if atira:
                usados += 1
                if r.random() < ACERTO: vida -= VEZES * D[g]
                if r.random() < CHAMA: faltam += 1
            else:
                turnos += 1
                if r.random() < .85: vida -= D[g]
                if turnos > FUGA or (e == 'Camareira' and turnos >= FUGA): break
            if r.random() < P * (EXPOSTO if atira else 1): hp -= dano
            if hp <= 0: return False, usados
            if hp < 45 and cura: cura -= 1; hp = min(100, hp + 50)
    return True, usados


def morte(g, z, balas, n=12000):
    r = random.Random(1)
    x = [area(r, g, z, balas) for _ in range(n)]
    return sum(not a for a, _ in x) / n, sum(b for _, b in x) / n


GS0, BAG0, RISCO0 = list(f.GS), list(eco.k.BAG), eco.k.risk


def progresso(a):
    preco, fator, (nome, sk, b) = a
    com = preco > 0
    eco.AB = 1
    f.GS = [v if not i or not com else round(v * 1.3 if i < 4 else v * 1.25) for i, v in enumerate(GS0)]
    eco.k.BAG = [v - (1 if i and com else 0) for i, v in enumerate(BAG0)]
    eco.k.risk = (lambda gap: RISCO0(gap) * fator) if com else RISCO0
    orig = eco.k.run4

    def run4(r, g, *resto):
        m, z, abertos, kv = orig(r, g, *resto)
        # play2 cobra 1.500 por ferramenta aberta: a caixa de tiros entra na mesma conta, sem mexer no total vendido.
        # Na morte, a caixa perdida não é cobrada.
        return m, z, abertos + (preco / 1500 if m is not None and g else 0), kv
    eco.k.run4 = run4
    r = random.Random(9)
    R = [eco.play2(r, sk, b, f.H(200000, 8e5) + [('abre', 15000, 'saída')], 60, 1, 1)[0] for _ in range(400)]
    eco.k.run4 = orig
    q = lambda k: pct([x.get(k, 999) for x in R], .5)
    return f"{f'arma, caixa a {preco}' if com else 'sem arma'} | {nome}: fundo {q('fundo')}, casa {q('casa')}, 1 milhão até a 20ª {100*sum(x.get('1M', 999) <= 20 for x in R)/400:.0f}%"


if __name__ == '__main__':
    print('tiros para vencer (Mensageiro/Hóspede/Camareira)')
    for g, z in (('C', 0), ('B', 1), ('A', 2), ('S', 3)):
        print('  ', g, 'área', z, [math.ceil(c.BE[e][0] * HP[z] / (VEZES * D[g])) for e in c.BE])
    print('morte por área: sem balas, 2 e 6 balas na área; tiros usados')
    razoes = []
    for g, z in (('C', 0), ('C', 1), ('B', 1), ('B', 2), ('A', 2), ('A', 3), ('S', 3), ('S+', 3)):
        x = [morte(g, z, b) for b in (0, 2, 6)]
        razoes.append(x[1][0] / x[0][0] if x[0][0] > .03 else 1)
        print('  ', g, 'área', z, [f'{100*m:.0f}%' for m, _ in x], [round(u, 1) for _, u in x])
    fator = sum(razoes) / len(razoes)
    print('risco médio com 2 balas por área:', round(fator, 2), 'do original')
    with Pool(4) as p:
        for l in p.map(progresso, [(a, fator, w) for a in (0, 900, PRECO) for w in f.WHO], chunksize=1): print(l)

import sys,random,math
import caixas as box
from caixas import *
D=dict(kit=10,C=14,B=22,A=35,S=52,**{'S+':75});PR=dict(kit=0,C=.15,B=.35,A=.5,S=.62,**{'S+':.7})
HP=[1,2,3.5,5,7];DM=[1,1.6,2.4,3.1,3.8];AR=['entrada','meio','fundo','cofre','3ª regra']
E={'Mensageiro':(40,12),'Hóspede':(70,20),'Camareira':(300,50)}
def hits(g,z,e):return math.ceil(E[e][0]*HP[z]/D[g]),math.ceil(100/(E[e][1]*DM[z]*(1-PR[g])))
def area(r,g,z,skill,heal):
    """2 a 4 encontros; o jogador evita parte deles; saúde não volta sozinha dentro da área"""
    hp=100;cura=heal
    for _ in range(r.choice((2,3,4))):
        e=r.choices(['Mensageiro','Hóspede','Camareira'],(4,3,0) if z==0 else (2,3,2))[0]
        ev={'Mensageiro':.3,'Hóspede':.5,'Camareira':.8}[e]
        if r.random()<ev:continue
        k,_=hits(g,z,e);d=E[e][1]*DM[z]*(1-PR[g])
        n=k/.85
        if e=='Camareira' or n>14:n=5      # foge: fica exposto por alguns golpes
        for _ in range(round(n)):
            if r.random()<.22*skill:hp-=d
            if hp<=0:return False
            if hp<45 and cura:cura-=1;hp=min(100,hp+50)
    return True
def order(a):
    lv,z=a;r=random.Random(8);ok=0;T={}
    for i,t in tier.items():T.setdefault(i[0],[]).append(i)
    ts=[t for t,v in T.items() if any(K.index(tier[i])>=K.index(lv) for i in v) and CAT[v[0]]!='Itens fechados']
    ts=[t for t in ts if any(tier[i]==lv for i in T[t])]
    for _ in range(3000):
        t=r.choice(ts);need={i for i in T[t] if K.index(tier[i])>=K.index(lv)};c=CAT[T[t][0]];hit=False
        for n,w in((4,Z[0][1]),(7,Z[1][1]),(5,Z[2][1]))[:z+1]:
            for _ in range(n):
                cc=c if r.random()<.6 else r.choice(list(cat))
                while 1:
                    k=r.choices(K,w)[0]
                    if k in cat[cc]:break
                if r.choice(cat[cc][k]) in need:hit=True
        ok+=hit
    return ok/3000
if __name__=='__main__':
    G=list(D)
    for e in E:
        print(e)
        for g in G:print('  ',g,[f'{a}/{b}' for a,b in(hits(g,z,e) for z in range(5))])
    r=random.Random(3)
    print('morte por área, jogador médio, 1 curativo')
    for g in G:print('  ',g,[f"{100*sum(not area(r,g,z,1,1) for _ in range(4000))/4000:.0f}%" for z in range(4)])
    for lv in('C','B','A','S'):print('encomenda',lv,'chance até meio/fundo',[round(order((lv,z)),2) for z in(1,2)])

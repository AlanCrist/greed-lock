import sys,random,statistics as st
from mochila import items
K=['C','B','A','S','S+']
ZW=[(55,28,12,4,1),(40,30,18,9,3),(20,27,25,18,10),(20,27,25,18,10)]; ZN=[12,8,5,0]
SAFE={'A':(5,25,50,17,3),'S':(0,12,30,50,8),'S+':(0,0,15,35,50)}; FIN=(0,0,5,25,70)
GEAR=['kit','C','B','A','S','S+']; G0=[0,.6,1.2,2.2,3.2,4.2]   # força; áreas exigem 0,1,2,3,4
BAG=[30,35,42,48,54,70]
def pick(r,w):return r.choice(items[r.choices(K,w)[0]])
def risk(gap): # chance de morrer em uma área, conforme quanto falta de equipamento
    pts=[(-9,.03),(-1,.05),(0,.12),(1,.35),(2,.65),(3,.88),(9,.98)]
    for (a,p),(b,q) in zip(pts,pts[1:]):
        if a<=gap<=b:return p+(q-p)*(gap-a)/(b-a)
def run(r,g,skill,bold,tools):
    money=0;prof=0;opened=0;deep=0
    for z in range(4):
        if z>0 and G0[g]<z-.05 and r.random()>bold:break
        gap=z-G0[g]
        if r.random()<min(.99,risk(gap)*skill):return None,z,opened
        deep=z;L=[pick(r,ZW[z]) for _ in range(ZN[z])];keys=[]
        for i in range(len(L)):
            k=r.choices(['A','S','S+',None],(4,1.5,.5,94))[0]
            if k:L[i]=None;keys.append(k)
        for k in sorted(keys,key=['S+','S','A'].index):
            if opened<tools:opened+=1;L.append(pick(r,SAFE[k]))
        if z==3:L.append(pick(r,FIN))
        cap=(BAG[g]-(tools-opened)-max(1,-(-money//2000)))*.92
        for it in sorted([i for i in L if i],key=lambda i:-i[4]/(i[3][0]*i[3][1])):
            a=it[3][0]*it[3][1]
            if a<=cap:cap-=a;money+=it[4]
    return money,deep,opened
def pct(v,p):v=sorted(v);return v[int(p*(len(v)-1))]
if __name__=='__main__':
    r=random.Random(7)
    print('renda por expedição, sem mortes consideradas à parte')
    for g in range(6):
        R=[run(r,g,1,0,1) for _ in range(6000)];ok=[x[0] for x in R if x[0] is not None]
        print(GEAR[g],'volta',f'{len(ok)/60:.0f}%','mediana ao voltar',pct(ok,.5),'média ao voltar',round(st.mean(ok)),'média geral',round(sum(ok)/6000))
    print('sempre avançar até o fim com o kit: volta',sum(run(r,0,1,1,1)[0] is not None for _ in range(20000))/200,'%')
    from math import comb
    V=(4*sum(w*st.mean(i[4] for i in items[k]) for w,k in zip(SAFE['A'],K))+1.5*sum(w*st.mean(i[4] for i in items[k]) for w,k in zip(SAFE['S'],K))+.5*sum(w*st.mean(i[4] for i in items[k]) for w,k in zip(SAFE['S+'],K)))/600
    P=[comb(25,k)*.06**k*.94**(25-k) for k in range(26)]
    print('valor médio de um cofre',round(V),'valor esperado da 1ª,2ª,3ª ferramenta',[round(V*sum(P[n:])) for n in(1,2,3)])
    # caixas: 4 variações C exatas
    def exp4(p):
        o=[]
        for _ in range(4000):
            n=0;h=set()
            while len(h)<4:
                n+=1
                for _ in range(25):
                    x=r.random()
                    if x<4*p:h.add(int(x/p))
            o.append(n)
        return st.median(o)
    print('expedições até 4 latas exatas: sorteio geral',exp4(.432/72),'| frigobar temático, metade das buscas nele',exp4(.432*.5/15))

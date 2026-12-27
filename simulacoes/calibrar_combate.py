import sys
import combate as fight,random,math,itertools
from combate import D,PR,HP
from multiprocessing import Pool
G=list(D);BE={'Mensageiro':(40,12),'Hóspede':(70,20),'Camareira':(300,50)}
TG={('kit',0):.12,('C',0):.08,('kit',1):.35,('C',1):.22,('B',1):.11,('B',2):.30,('kit',2):.65,('C',2):.50,('A',2):.11,('A',3):.29,('S',3):.11,('B',3):.60,('S',2):.05,('S+',3):.05,('A',1):.05}
def area(r,g,z,p,m,fl,dm):
    hp=100;cura=1
    for _ in range(r.choice((3,4,5))):
        e=r.choices(list(BE),(4,3,0) if z==0 else (2,3,2))[0]
        if r.random()<{'Mensageiro':.3,'Hóspede':.5,'Camareira':.8}[e]:continue
        n=math.ceil(BE[e][0]*HP[z]/D[g])/.85;d=BE[e][1]*m*dm[z]*(1-PR[g])
        if e=='Camareira' or n>fl:n=fl
        for _ in range(round(n)):
            if r.random()<p:hp-=d
            if hp<=0:return False
            if hp<45 and cura:cura-=1;hp=min(100,hp+50)
    return True
def ev(a,N=500):
    r=random.Random(1);R={k:sum(not area(r,*k,*a) for _ in range(N))/N for k in TG}
    return sum((R[k]-TG[k])**2 for k in TG),a,R
DMS=[(1,1.6,2.4,3.1),(1,1.8,3,4.2),(1,2,3.5,5)]
if __name__=='__main__':
    P=list(itertools.product((.2,.25,.3,.35),(1,1.25,1.5),(6,8,10,12),DMS))
    with Pool(4) as p:R=sorted(p.map(ev,P,chunksize=4),key=lambda x:x[0])
    for s,a,_ in R[:4]:print(round(s,3),a)
    s,a,x=ev(R[0][1],5000);print(a);print({f'{k[0]}/{k[1]}':(round(v*100),round(TG[k]*100)) for k,v in x.items()})

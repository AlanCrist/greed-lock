import sys
import profundidade as k,quartos as f
from profundidade import *
import caixas as box
k.CC.update({'A':5,'S':10,'S+':20})
BASE={'Equipe do hotel':20,'Lembranças da estadia':20,'Um de cada sabor':25,'Enxoval branco':25,'Banho completo':30,'Reserva especial':35,'Jantar de gala':40,'Tudo vermelho':60,'Quarto sem hora':80,'O último baile':150}
f.KEY=KK
AB=0
def play2(r,sk,bold,h,N,scale,rep):
    SET=f.GS;cash=gross=0;g=0;own=[];M={};stock=set();done=set();bi=0;nd=0;q5=[];left=0;ab=0
    for n in range(1,N+1):
        for q in range(5,g,-1):
            if q>=4 and 'bancada' not in own:continue
            if SET[q]<=cash*.5:cash-=SET[q];g=q;break
        car=None
        if 'mesa' in own and scale:
            rd=[b for b in BASE if (rep or b not in done) and set(box.B[b])<=stock]
            if rd:car=max(rd,key=BASE.get);stock-=set(box.B[car])
        t=2 if cash>7500 else 1 if cash>=1500 else 0
        m,z,op,kv=k.run4(r,g,sk,bold,t);cash-=1500*op
        if m is None:cash-=1500*(t-op);g=0
        else:
            if car:
                p=BASE[car]*1000*scale;m=m*.8+p;bi+=p;nd+=1;done.add(car);M.setdefault('1ª caixa',n)
                if len(done)==len(BASE):M.setdefault('todas',n)
            if z>=2 and 'fundo' in M:
                b,q=r.choices(((5000,.79),(10000,.6),(20000,.49),(40000,.45)),(40,30,20,10))[0]
                if r.random()<q:m+=b
            if AB and 'abre' in own:
                if left>0:
                    left-=1
                    if left==0:
                        v=q5.pop(0);x=r.random();v*=r.uniform(1,1.2) if x<.6 else 2 if x<.9 else 5;m+=v;ab+=v
                for v in sorted(k.CL,reverse=True):
                    if v>=330 and len(q5)<4:q5.append(v);m-=v
                if left==0 and q5:
                    q5.sort(reverse=True);left=4 if q5[0]>=15000 else 3 if q5[0]>=2400 else 2
            cash+=m;gross+=m;M.setdefault('saída',n)
            if scale:
                need={i for b in BASE if rep or b not in done for i in box.B[b]}-stock
                stock|=box.find(r,z,need)&need
            for i,nm in((1,'meio'),(2,'fundo'),(3,'cofre')):
                if z>=i:M.setdefault(nm,n)
            if gross>=1e6:M.setdefault('1M',n)
        cash=max(0,cash)
        for nm,p,c in h:
            if nm not in own and c in M and cash>=p+SET[g]*.5:cash-=p;own.append(nm);M[nm]=n
        if len(own)==len(h):M.setdefault('casa',n)
        if n==20:g20=bi/max(1,gross)
    return M,g20,nd
def jb(a):
    global AB
    ab,(nm,sk,b)=a;AB=ab;sc,rep,d4=1,1,8e5;r=random.Random(9);P=400;R=[play2(r,sk,b,H(200000,d4)+[('abre',15000,'saída')],60,sc,rep) for _ in range(P)]
    q=lambda x:pct([y[0].get(x,999) for y in R],.5)
    return f"abertura={AB} escala {sc} {'repete' if rep else 'uma vez'} dep4={d4} {nm}: 1ª caixa {q('1ª caixa')} todas {q('todas')} casa {q('casa')} 1M {q('1M')} | 1M até 10/20: {[round(100*sum(y[0].get('1M',999)<=n for y in R)/P) for n in(10,20)]} | caixas até a 20ª: {100*st.mean(y[1] for y in R):.0f}% da renda, entregas em 60: {st.mean(y[2] for y in R):.1f}"
if __name__=='__main__':
    with Pool(4) as p:
        for x in p.map(jb,[(a,w) for a in(0,1) for w in WHO],chunksize=1):print(x)

import sys
from base import *
from multiprocessing import Pool
ROOM={'A':(25,35,30,8.5,1.5),'S':(10,25,33,28,4),'S+':(0,12,30,33,25)}
CNT={'A':5,'S':7,'S+':12}; SLOT=5000; KEY=(4,1.5,.5,94); TOOL=1500
def run3(r,g,skill,bold,tools,slot=SLOT):
    money=0;op=0;kv=0;dz=0
    for z in range(4):
        if z>0 and G0[g]<z-.05 and r.random()>bold:break
        if r.random()<min(.99,risk(z-G0[g])*skill):return None,z,op,0
        dz=z;L=[];keys=[]
        for _ in range(ZN[z]):
            k=r.choices(['A','S','S+',None],KEY)[0]
            if k:keys.append(k)
            else:L.append((pick(r,ZW[z]),0))
        for k in sorted(keys,key=['S+','S','A'].index):
            L+=[(pick(r,ROOM[k]),1) for _ in range(CNT[k])]
            if op<tools:op+=1;L.append((pick(r,SAFE[k]),1))
        if z==3:L.append((pick(r,FIN),0))
        cap=(BAG[g]-(tools-op)-max(1,-(-money//slot)))*.92
        for it,k in sorted(L,key=lambda x:-x[0][4]/(x[0][3][0]*x[0][3][1])):
            a=it[3][0]*it[3][1]
            if a<=cap:cap-=a;money+=it[4];kv+=it[4]*k
    return money,dz,op,kv
def play(r,sk,bold,SET,HOUSE,N):
    cash=gross=0;g=0;own=[];M={};d=0
    for n in range(1,N+1):
        for k in range(5,g,-1):
            if k>=4 and 'bancada' not in own:continue
            if SET[k]<=cash*.5:cash-=SET[k];g=k;M.setdefault('conj '+GEAR[k],n);break
        t=2 if cash>5*TOOL else 1 if cash>=TOOL else 0
        m,z,op,kv=run3(r,g,sk,bold,t);cash-=TOOL*op
        if m is None:cash-=TOOL*(t-op);g=0;d+=1
        else:
            cash+=m;gross+=m;M.setdefault('saída',n)
            for i,nm in((1,'meio'),(2,'fundo'),(3,'cofre')):
                if z>=i:M.setdefault(nm,n)
            if gross>=1e6:M.setdefault('1M',n)
        cash=max(0,cash)
        for nm,p,c in HOUSE:
            if nm not in own and c in M and cash>=p+SET[g]*.5:cash-=p;own.append(nm);M[nm]=n
        if len(own)==len(HOUSE):M.setdefault('casa',n)
    return M,d/N,gross
PR={}
WHO=[('iniciante',1.4,.15),('médio',1,.15),('experiente',.7,.15),('ousado',.6,.6)]
GS=[0,1500,8000,30000,70000,150000]
def H(d3,d4):return [('bancada',6000,'saída'),('dep2',10000,'saída'),('mesa',25000,'meio'),('dep3',d3,'meio'),('dep4',d4,'fundo')]
def job(a):
    global KEY,CNT
    lab,KEY,CNT,h,(nm,sk,b),P,N=a
    r=random.Random(11);R=[play(r,sk,b,GS,h,N) for _ in range(P)]
    f=lambda k:pct([x[0].get(k,999) for x in R],.5)
    q=lambda n:round(100*sum(x[0].get('1M',999)<=n for x in R)/P)
    return f"{lab} {nm}: mortes {100*st.mean(x[1] for x in R):.0f}% | "+' '.join(f'{k}={f(k)}' for k in('bancada','meio','mesa','conj B','conj A','fundo','cofre','conj S','conj S+','casa','1M'))+f' | 1M até 5/10/20: {q(5)}/{q(10)}/{q(20)}%'
def inc(g):
    r=random.Random(2);R=[run3(r,g,1,0,2) for _ in range(4000)];ok=[x for x in R if x[0] is not None];t=sum(x[0] for x in ok)
    return f"{GEAR[g]}: volta {len(ok)/40:.0f}% mediana {pct([x[0] for x in ok],.5)} 10% melhores {pct([x[0] for x in ok],.9)} media c/ mortes {t/4000:.0f} chave {100*sum(x[3] for x in ok)/t:.0f}% >200mil {100*sum(x[0]>2e5 for x in ok)/4000:.1f}% max {max(x[0] for x in ok)}"

import sys
import quartos as f
from quartos import *
from math import comb
KK=(5,2.5,1,91.5);CC={'A':5,'S':7,'S+':12}
def inc2(g):f.KEY=KK;f.CNT=CC;return inc(g)
if __name__=='__main__':
    mean={k:st.mean(i[4] for i in items[k]) for k in K};e=lambda w:sum(a*mean[k] for a,k in zip(w,K))/100
    V=(5*e(SAFE['A'])+2.5*e(SAFE['S'])+1*e(SAFE['S+']))/8.5;p=.085
    P=[comb(25,k)*p**k*(1-p)**(25-k) for k in range(26)]
    print('ferramentas',[round(V*sum(P[n:])) for n in(1,2,3,4)],'chaves/25',25*p,'S+ a cada',round(1/(1-.99**25),1),'exp','quartos',[round(CC[k]*e(ROOM[k])+e(SAFE[k])) for k in('A','S','S+')])
    with Pool(4) as p:
        a=p.map_async(job,[('final',KK,CC,H(200000,600000),w,700,60) for w in WHO],chunksize=1)
        for x in p.map(inc2,range(6)):print(x)
        for x in a.get():print(x)

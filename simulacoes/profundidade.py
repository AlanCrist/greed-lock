import sys
import quartos as f
from quartos import *
KK=(5,2.5,1,91.5);CC={'A':5,'S':7,'S+':12};REQ={'A':0,'S':1,'S+':2}
CL=[];FE={'Mala','Frasqueira','Carta','Bolsa','Embrulho de presente','Baú de viagem'}
def run4(r,g,skill,bold,tools,slot=5000):
    money=0;op=0;kv=0;dz=0;keys=[];CL.clear()
    for z in range(4):
        pull=.5 if any(REQ[k]>=z for k in keys) else 0   # chave na mão puxa para o fundo
        if z>0 and G0[g]<z-.05 and r.random()>max(bold,pull):break
        if r.random()<min(.99,risk(z-G0[g])*skill):return None,z,op,0
        dz=z;L=[]
        for _ in range(ZN[z]):
            k=r.choices(['A','S','S+',None],KK)[0]
            if k:keys.append(k)
            else:L.append((pick(r,ZW[z]),0))
        for k in sorted([k for k in keys if REQ[k]<=z],key=['S+','S','A'].index):
            keys.remove(k);L+=[(pick(r,ROOM[k]),1) for _ in range(CC[k])]
            if op<tools:op+=1;L.append((pick(r,SAFE[k]),1))
        if z==3:L.append((pick(r,FIN),0))
        cap=(BAG[g]-(tools-op)-max(1,-(-money//slot)))*.92
        for it,k in sorted(L,key=lambda x:-x[0][4]/(x[0][3][0]*x[0][3][1])):
            a=it[3][0]*it[3][1]
            if a<=cap:cap-=a;money+=it[4];kv+=it[4]*k;(CL.append(it[4]) if it[0] in FE else None)
    return money,dz,op,kv
f.run3=run4
if __name__=='__main__':
    with Pool(4) as p:
        for x in p.map(job,[('chaves por área',KK,CC,H(200000,600000),w,500,60) for w in WHO],chunksize=1):print(x)
        for x in p.map(inc,range(4)):print(x)

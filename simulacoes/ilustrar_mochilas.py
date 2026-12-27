from caminhos import SAIDA
import sys,random,html
from mochila import *
C={'C':'#6b7280','B':'#2e7d4f','A':'#2f62b5','S':'#7a3fb0','S+':'#b8860b'}
N={"Refrigerante em lata":"Lata","Água mineral":"Água","Chocolate":"Choco-\nlate","Miniatura de bebida":"Mini\nbebida","Garrafa de vinho":"Vinho","Travesseiro":"Traves-\nseiro","Sabonete":"Sabo-\nnete","Chinelos":"Chi-\nnelos","Joia esquecida":"Joia","Relógio de bolso":"Relógio\nbolso","Placa de porta":"Placa","Televisor portátil":"TV\nportátil","Despertador":"Desper-\ntador","Cinzeiro":"Cin-\nzeiro","Chaveiro sem chave":"Cha-\nveiro","Cartão-postal":"Cartão\npostal","Relógio de parede":"Relógio\nde parede","Embrulho de presente":"Presente","Baú de viagem":"Baú","Telefone":"Telefone"}
K=46
def tx(x,y,s,z=11,a='middle',f='#fff',w='600'):
    ls=s.split('\n');y-=(len(ls)-1)*z*.55
    return ''.join(f'<text x="{x}" y="{y+i*z*1.1+z*.35}" font-size="{z}" text-anchor="{a}" fill="{f}" font-weight="{w}">{html.escape(l)}</text>' for i,l in enumerate(ls))
def cell(x,y,c,d,col,lab,n=1):
    s=f'<rect x="{x+2}" y="{y+2}" width="{c*K-4}" height="{d*K-4}" rx="5" fill="{col}"/>'
    s+=tx(x+c*K/2,y+d*K/2,lab,13 if min(c,d)>1 else 10)
    if n>1:s+=f'<circle cx="{x+c*K-9}" cy="{y+9}" r="8" fill="#fff"/>'+tx(x+c*K-9,y+9,f'{n}×',9,f='#111')
    return s
def bag(x,y,d,L):
    n,_,s,pos=fill(*d,L);o=''
    for j in range(d[1]):
        for i in range(d[0]):o+=f'<rect x="{x+i*K}" y="{y+j*K}" width="{K}" height="{K}" fill="#1c2128" stroke="#3d444d"/>'
    for e,p in zip(s,pos):
        it=e[3]
        lab,col=('Dinheiro','#8a5a2b') if e[0]=='$' else ('Ferra-\nmenta','#8a5a2b') if e[0]=='tool' else (N.get(it[0],it[0]),C[it[2]])
        if e[0]=='$':lab='Di-\nnheiro'
        o+=cell(x+p[0]*K,y+p[1]*K,p[2],p[3],col,lab,e[1])
    return o,n
# mesma expedição para todas: a mais próxima das médias simuladas
r=random.Random(1);LL=[loot(r) for _ in range(300)]
tgt=[13,17,19,24]
def dist(L):return sum(abs(fill(*d,L)[0]-t) for d,t in zip([(6,5),(7,6),(8,6),(10,7)],tgt))
L=min((l for l in LL if any(i[0]=='Lustre' for i in l) and len({i[2] for i in l})>=4),key=dist)
W=1090;o=tx(30,34,'Mochila média: a mesma expedição, com 25 itens achados, sem girar',22,'start');y=62
o+=tx(30,y+6,'Tamanho dos itens',15,'start')
x=30
for lab,(c,d),k in(('Lata',(1,1),'C'),('Água',(1,2),'C'),('Vinho',(1,3),'A'),('Rádio',(2,1),'B'),('Telefone',(2,2),'B'),('Quadro',(3,2),'A'),('Lustre',(3,3),'S')):
    o+=cell(x,y+22,c,d,C[k],lab)+tx(x+c*K/2,y+22+d*K+12,f'{c}×{d}',12,f='#c9d1d9');x+=c*K+26
for i,(k,lab) in enumerate((('C','C'),('B','B'),('A','A'),('S','S'),('S+','S+'))):
    o+=f'<rect x="{810+i*52}" y="{y+24}" width="44" height="30" rx="5" fill="{C[k]}"/>'+tx(832+i*52,y+39,lab,13)
o+=tx(810,y+76,'Cor = nível.  3× = itens iguais empilhados',12,'start','#c9d1d9')
y+=205;res=[]
for q,nm,a,b in OPT:
    o+=f'<line x1="30" x2="{W-30}" y1="{y-10}" y2="{y-10}" stroke="#3d444d"/>'+tx(30,y+12,'Começo do jogo' if q=='Kit grátis' else 'Mais adiante',18,'start')
    A,na=bag(30,y+52,a,L);B,nb=bag(470,y+52,b,L);res.append((q,na,nb))
    o+=tx(30,y+38,f'{"Kit grátis" if a==(6,5) else "Mochila A"} {a[0]}×{a[1]}: levou {na} de 25',13,'start','#c9d1d9')+tx(470,y+38,f'{"Mochila B" if b==(7,6) else "Mochila S+"} {b[0]}×{b[1]}: levou {nb} de 25',13,'start','#c9d1d9')
    o+=A+B;y+=52+max(a[1],b[1])*K+34
svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{y}" viewBox="0 0 {W} {y}" font-family="Arial, Helvetica, sans-serif"><rect width="100%" height="100%" fill="#0d1117"/>{o}</svg>'
open(SAIDA/'m.svg','w').write(svg);print(res,W,y,len(L))

from caminhos import CATALOGO
import re,random,statistics as st
from multiprocessing import Pool
K=['C','B','A','S','S+'];cat={};val={};tier={};c=t=None
for l in open(CATALOGO):
    if l.startswith('## '):c=l[3:].strip()
    m=re.match(r'\| (?:\*\*(.+?)\*\*)? *\| *(\d×\d)? *\| (.+?) \| (C|B|A|S\+|S) \| (\d+) \|',l)
    if m:
        t=m[1] or t;i=(t,m[3]);cat.setdefault(c,{}).setdefault(m[4],[]).append(i);val[i]=int(m[5]);tier[i]=m[4]
CAT={i:c for c,d in cat.items() for v in d.values() for i in v};assert len(CAT)==199
B={'Um de cada sabor':[('Refrigerante em lata',x) for x in('Cola Andorinha','Laranjada Solar','Guaraná Boreal','Limão Vértice')],
'Enxoval branco':[('Fronha','Branca'),('Lençol','Branco'),('Toalha','Branca'),('Roupão','Branco')],
'Banho completo':[('Sabonete',x) for x in('Lavanda','Glicerina','Carvão','Rosas')]+[('Toalha','Com o brasão do hotel')],
'Lembranças da estadia':[('Cartão-postal',x) for x in('Fachada','Piscina','Salão','Hotel à noite')]+[('Chaveiro sem chave','De latão')],
'Tudo vermelho':[('Telefone','Vermelho'),('Taça','Vermelha'),('Rádio','De baquelite vermelha'),('Chaveiro sem chave','De acrílico vermelho')],
'Equipe do hotel':[('Uniforme','De camareira'),('Uniforme','De cozinheiro'),('Uniforme','De mensageiro'),('Quepe','De porteiro')],
'Jantar de gala':[('Talher','De prata'),('Taça','De cristal'),('Castiçal','De prata'),('Garrafa de vinho','Espumante Aurora')],
'Reserva especial':[('Refrigerante em lata','Cola Andorinha, lata de inauguração'),('Refrigerante em lata','Uva Meia-Noite, fabricada daqui a nove anos'),('Chocolate','Dona Alba, lata comemorativa'),('Miniatura de bebida','Conhaque Reserva do Gerente')],
'Quarto sem hora':[('Rádio','Que só toca o fim das músicas'),('Despertador','Sem ponteiros'),('Televisor portátil','Branco, que só mostra a recepção'),('Telefone','Branco, com um número a mais')],
'O último baile':[('Lustre','De cristal'),('Tapeçaria','Do baile, os convidados mudam de lugar'),('Joia esquecida','Colar de safiras'),('Garrafa de vinho','Espumante da noite de inauguração')]}
for v in B.values():
    for i in v:assert i in CAT,i
Z=[(12,(55,28,12,4,1)),(8,(40,30,18,9,3)),(5,(20,27,25,18,10))]
def find(r,z,miss):
    """itens achados numa expedição até a área z; metade das buscas nos temas que faltam"""
    out=set();want=sorted({CAT[i] for i in miss});allc=sorted(cat)
    for n,w in Z[:min(z,2)+1]:
        for _ in range(n):
            c=r.choice(want) if want and r.random()<.5 else r.choice(allc)
            for _ in range(20):
                k=r.choices(K,w)[0]
                if k in cat[c]:out.add(r.choice(cat[c][k]));break
    return out
def med(a):
    nm,z=a;r=random.Random(4);o=[]
    for _ in range(600):
        miss=set(B[nm]);n=0
        while miss and n<150:n+=1;miss-=find(r,z,miss)
        o.append(n)
    return nm,z,sorted(o)[300]
if __name__=='__main__':
    with Pool(4) as p:R={(a,z):m for a,z,m in p.map(med,[(n,z) for n in B for z in(0,1,2)],chunksize=1)}
    for n in B:print(n,'soma',sum(val[i] for i in B[n]),'níveis',[tier[i] for i in B[n]],'expedições até entrada/meio/fundo',[R[n,z] for z in(0,1,2)])

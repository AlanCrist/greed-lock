from caminhos import CATALOGO
import re,random,statistics as st
items={k:[] for k in('C','B','A','S','S+')};t=sz=None
for l in open(CATALOGO):
    m=re.match(r'\| (?:\*\*(.+?)\*\*)? *\| *(\d×\d)? *\| (.+?) \| (C|B|A|S\+|S) \| (\d+) \|',l)
    if m:
        if m[1]: t=m[1]; sz=tuple(map(int,m[2].split('×')))
        items[m[4]].append((t,m[3],m[4],sz,int(m[5])))
assert sum(map(len,items.values()))==199
P=[(12,(55,28,12,4,1)),(8,(40,30,18,9,3)),(5,(20,27,25,18,10))]
def loot(r): return [r.choice(items[r.choices(list(items),w)[0]]) for n,w in P for _ in range(n)]
def pack(w,h,sizes):
    g=[[0]*w for _ in range(h)];out=[None]*len(sizes)
    for i in sorted(range(len(sizes)),key=lambda i:(-sizes[i][0]*sizes[i][1],-max(sizes[i]))):
        a,b=sizes[i];ok=False
        for y in range(h):
            for x in range(w):
                for c,d in [(a,b)]:
                    if x+c<=w and y+d<=h and not any(g[v][u] for v in range(y,y+d) for u in range(x,x+c)):
                        for v in range(y,y+d):
                            for u in range(x,x+c): g[v][u]=1
                        out[i]=(x,y,c,d);ok=True;break
                if ok:break
            if ok:break
        if not ok:return None
    return out
def fill(w,h,L):
    # dinheiro e uma ferramenta de cofre já ocupam 1 espaço cada
    st_=[['$',1,(1,1),None],['tool',1,(1,1),None]];first=None;n=0
    pos=pack(w,h,[s[2] for s in st_])
    for k,it in enumerate(L):
        e=next((s for s in st_ if s[0]==it[:2] and s[1]<3),None)
        if e: e[1]+=1;n+=1;continue
        q=pack(w,h,[s[2] for s in st_]+[it[3]])
        if q: st_.append([it[:2],1,it[3],it]);pos=q;n+=1
        elif first is None:first=k
    return n,(len(L) if first is None else first),st_,pos
OPT=[('Kit grátis','',(6,5),(7,6)),('Níveis A e S+','',(8,6),(10,7))]
if __name__=='__main__':
    r=random.Random(1);LL=[loot(r) for _ in range(300)]
    print('area média',st.mean(i[3][0]*i[3][1] for L in LL for i in L))
    for o in OPT:
        for d in o[2:]:
            R=[fill(*d,L)[:2] for L in LL];print(o[1],d,'carrega',round(st.mean(x[0] for x in R),1),'enche no item',round(st.mean(x[1] for x in R),1))

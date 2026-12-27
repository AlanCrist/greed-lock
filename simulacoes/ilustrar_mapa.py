from caminhos import SAIDA
import html
C={'e':'#2e7d4f','m':'#2f62b5','f':'#7a3fb0'}
W,HH=1180,900;o=[]
def t(x,y,s,z=13,a='start',c='#fff',w='400'):o.append(f'<text x="{x}" y="{y}" font-size="{z}" text-anchor="{a}" fill="{c}" font-weight="{w}">{html.escape(s)}</text>')
A={ # x,y,largura,altura,área,título,linhas,marcas
'sag':(40,120,300,150,'e','1. Saguão e recepção',['Malas, sinetas, postais, relógios','Mensageiro'],'SV'),
'res':(440,120,300,150,'e','2. Restaurante e cozinha',['Talheres, taças, vinhos, bules','Mensageiro'],'SV'),
'c1':(840,120,300,150,'e','3. Corredor 100',['8 quartos; até 2 de chave A','Mensageiro, Hóspede'],'T'),
'lav':(40,390,300,150,'m','5. Lavanderia e rouparia',['Lençóis, toalhas, uniformes','Camareira (sai daqui)'],'SV'),
'sal':(440,390,300,150,'m','6. Salão de baile',['Lustres, estatuetas, tapeçarias','Hóspede'],'SV'),
'c2':(840,390,300,150,'m','4. Corredor 200',['10 quartos; até 2 de chave S','Camareira, Hóspede'],'ST'),
'c0':(240,660,300,150,'f','7. Corredor 000',['6 quartos; 1 de chave S+','Camareira, Hóspede, Mensageiro'],'SVT'),
'esc':(660,660,300,150,'f','8. Gerência',['Cofre final e maquete','O bilhete está na área 7 ou 8'],'S'),}
M={'S':('#d64545','Saída'),'V':('#b8860b','Venda'),'T':('#0e8a8a','Telefone')}
o.append(f'<rect width="{W}" height="{HH}" fill="#0d1117"/>')
t(40,42,'Mapa do hotel: ligações entre as áreas ',24,w='700')
t(40,68,'Saídas e pontos de venda são locais possíveis: só alguns funcionam em cada expedição.',14,c='#c9d1d9')
for y,k,n in((92,'e','ENTRADA'),(362,'m','MEIO'),(632,'f','FUNDO')):
    o.append(f'<rect x="20" y="{y}" width="1140" height="200" rx="12" fill="{C[k]}" fill-opacity=".10" stroke="{C[k]}" stroke-opacity=".5"/>');t(40,y+20,n,13,c='#c9d1d9',w='700')
def ln(p,lab=None,lx=0,ly=0,d=''):
    o.append(f'<polyline points="{p}" fill="none" stroke="#c9d1d9" stroke-width="3" {d}/>')
    if lab:t(lx,ly,lab,12,c='#c9d1d9')
dd='stroke-dasharray="8 6"'
ln('340,195 440,195');ln('740,195 840,195')
ln('990,270 990,390','Escada principal',1000,325)
ln('540,270 540,320 190,320 190,390','Escada de serviço',300,312,dd)
ln('340,465 440,465');ln('740,465 840,465')
ln('190,540 190,600 330,600 330,660','Elevador de carga',200,592,dd)
ln('590,540 590,600 450,600 450,660','Escadaria do salão',600,592)
ln('540,735 660,735')
for x,y,w,h,k,ti,ls,m in A.values():
    o.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" fill="{C[k]}"/>');t(x+14,y+28,ti,17,w='700')
    for i,l in enumerate(ls):t(x+14,y+54+i*21,l,13.5)
    bx=x+14
    for c in m:
        col,n=M[c];ww=12+len(n)*8.2;o.append(f'<rect x="{bx}" y="{y+h-42}" width="{ww}" height="26" rx="13" fill="{col}" stroke="#fff" stroke-opacity=".5"/>');t(bx+ww/2,y+h-24,n,13,'middle',w='700');bx+=ww+8
t(40,868,'Linha cheia: caminho dos hóspedes.  Tracejada: caminho de serviço, mais curto e percorrido pela Camareira.',14,c='#c9d1d9')
open(SAIDA/'map.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{HH}" font-family="Arial, Helvetica, sans-serif">{"".join(o)}</svg>')

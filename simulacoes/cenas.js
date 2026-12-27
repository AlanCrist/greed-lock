// Cenas de movimento, câmera e combate, montadas sobre o corredor de ilustrar_estilos.html.
export function montar(cena,k){
const{T,s,cam,mat,add,cx,cap,esf,cil,luzMat,te,M,mP,mF,mPorta,mLat,mM,carpete,papel}=k;
const aco=mat(0x9aa4ad,{rug:.3}),pele=mat(0xc58f6c),couro=mat(0x4a2c1a),preto=mat(0x15120f),ouro=mLat,verm=mat(0xb3262b),claro=mat(0xe8e2d4);
const grupo=(x,y,z,pai=s)=>{const g=new T.Group();g.position.set(x,y,z);pai.add(g);return g};
// armas apontam para -z a partir da mão
function arma(tipo,pai){const g=grupo(0,0,0,pai),barra=(r,l,z,m,x=0,y=0)=>{const o=add(cil(r,r,l),m,x,y,z,g);o.rotation.x=Math.PI/2;return o};
 if(tipo=='pe'){barra(.022,.72,-.3,verm);const a=add(cx(.05,.16,.04),verm,0,.06,-.66,g);a.rotation.x=.4;add(cx(.06,.03,.1),verm,0,0,.08,g)}
 if(tipo=='castical'){barra(.03,.5,-.2,ouro);barra(.085,.05,.05,ouro);barra(.07,.07,-.46,ouro);barra(.03,.16,-.56,claro)}
 if(tipo=='martelo'){barra(.026,.6,-.22,mPorta);add(cx(.11,.26,.12),aco,0,0,-.53,g)}
 if(tipo=='taco'){barra(.018,.95,-.4,aco);barra(.028,.24,0,preto);add(cx(.05,.19,.07),aco,0,.07,-.88,g)}
 if(tipo=='machado'){barra(.026,.9,-.35,mPorta);add(cx(.04,.3,.2),verm,0,.1,-.72,g);add(cx(.03,.07,.26),aco,0,.27,-.72,g)}
 if(tipo=='pistola'){add(cx(.05,.07,.28),preto,0,.05,-.14,g);add(cx(.045,.16,.07),couro,0,-.04,-.02,g)}
 if(tipo=='garrafa'){barra(.045,.2,-.08,mat(0x2f7a4a));barra(.017,.13,-.24,mat(0x2f7a4a))}
 return g}
// pose: pernas [[coxa,joelho],...] e braços [[ombro,abertura,cotovelo],...]; positivo leva para a frente
function boneco(o){const pele=mat(o.pele??0xc58f6c),j=mat(o.jaq??0x4a6880),c=mat(o.cal??0x3a3432),cab=mat(o.cabelo??0x2a1a12),al=o.alt||1,lg=o.larg||1;
 const g=grupo(o.x,0,o.z);g.rotation.y=o.ry||0;g.scale.set(lg,al,lg);const pr=o.pernas||[[.25,-.1],[-.2,-.15]];
 const alt=Math.max(...pr.map(([a,b])=>.43*Math.cos(a)+.43*Math.cos(a+b)))+.09;const q=grupo(0,alt,0,g);
 pr.forEach(([a,b],i)=>{const d=i?1:-1,cx1=grupo(d*.115,0,0,q);cx1.rotation.x=a;add(cap(.09,.3),c,0,-.2,0,cx1);const p=grupo(0,-.43,0,cx1);p.rotation.x=b;add(cap(.075,.3),c,0,-.2,0,p);const pe=add(cx(.13,.1,.28),couro,0,-.43,-.05,p);pe.rotation.x=-(a+b)*.8});
 const t=grupo(0,0,0,q);t.rotation.set(o.tronco||0,o.giro||0,o.lado||0);const tr=add(cap(.2,.32),j,0,.33,0,t);tr.scale.set(1.1,1,.8);
 const h=grupo(0,.66,0,t);h.rotation.x=o.cabeca??-(o.tronco||0)*.8;h.rotation.z=o.tomba||0;h.scale.set((o.cab||1)/lg,(o.cab||1)/al,(o.cab||1)/lg);h.position.y+=o.pescoco||0;if(o.pescoco)add(cil(.05,.06,o.pescoco+.1),pele,0,.62+o.pescoco/2,0,t);add(cil(.06,.07,.14),pele,0,.02,0,h);add(esf(.14),pele,0,.18,0,h);const ca=add(esf(.15),cab,0,.215,.025,h);ca.scale.set(1,.88,.95);
 const ro=o.rosto||'simples',cj=(a,b,c,m,x,y,z)=>add(cx(a,b,c),m,x,y,z,h);
 if(ro=='simples'){for(const d of[-1,1])add(esf(.018),preto,d*.05,.18,-.135,h);cj(.03,.035,.04,pele,0,.145,-.145)}
 if(ro=='completo'){const br=mat(0xf4efe6),lab=mat(0x9a4a40),iris=mat(0x3f6a4a);for(const d of[-1,1]){cj(.05,.026,.02,br,d*.052,.19,-.132);cj(.022,.026,.012,iris,d*.052,.19,-.144);cj(.011,.014,.01,preto,d*.052,.19,-.151);cj(.062,.013,.02,cab,d*.052,.222,-.135).rotation.z=-d*.12;add(esf(.03),pele,d*.14,.17,0,h)}cj(.026,.06,.045,pele,0,.155,-.148);cj(.045,.02,.035,pele,0,.13,-.148);cj(.07,.014,.02,lab,0,.092,-.128);cj(.05,.01,.02,lab,0,.08,-.124)}
 if(ro=='boca'){cj(.2,.12,.06,preto,0,.11,-.12);for(let i=0;i<6;i++){cj(.018,.04,.02,claro,-.075+i*.03,.155,-.152);cj(.018,.035,.02,claro,-.075+i*.03,.07,-.152)}}
 if(o.semCabelo)ca.visible=false;
 if(o.quepe){add(cil(.13,.14,.12),verm,0,.33,0,h);add(cil(.142,.142,.025),ouro,0,.285,0,h)}
 if(o.botoes)for(const y of[.25,.38,.5])for(const d of[-1,1])add(esf(.02),ouro,d*.07,y,-.17,t);
 (o.bracos||[[.3,.12,.3],[-.2,.12,.3]]).forEach(([a,ab,e],i)=>{const d=i?1:-1,b=grupo(d*.27,.52,0,t);b.rotation.set(a,0,d*ab);b.scale.y=o.bracoL||1;add(cap(.065,.2),j,0,-.13,0,b);const an=grupo(0,-.28,0,b);an.rotation.x=e;add(cap(.055,.18),j,0,-.11,0,an);add(esf(.065),pele,0,-.27,0,an);if(o.arma&&i==(o.mao??1)){const w=arma(o.arma,an);w.position.y=-.27;w.rotation.x=o.punho||0;w.rotation.z=o.pz||0;w.rotation.y=o.py||0}});
 if(o.mochila!==false){const m=mat(0xa8682f);add(cx(.38,.48,.2),m,0,.36,.25,t);add(cx(.4,.12,.23),couro,0,.59,.25,t);add(cx(.26,.18,.07),couro,0,.25,.37,t)}
 g.userData={t,h,q};return g}
const mensageiro=o=>boneco({jaq:0xb3262b,cal:0x20202a,mochila:false,quepe:1,botoes:1,...o});
function carrinho(x,z,ry=0){const g=grupo(x,0,z);g.rotation.y=ry;add(cx(.8,.75,.55),claro,0,.55,0,g);add(cx(.88,.06,.62),mF,0,.96,0,g);for(const i of[-1,0,1])add(cx(.22,.14,.36),mat(i?0xf2efe6:0x9fb8c4),i*.26,1.06,0,g);for(const a of[-.33,.33])for(const b of[-.2,.2])add(esf(.07),preto,a,.08,b,g)}
function camareira(x,z,ry=0,bra=0){const g=grupo(x,0,z);g.rotation.y=ry;const p=mat(0x2b2b38);add(cil(.2,.48,1.2),p,0,.62,0,g);add(cap(.19,.5),p,0,1.42,0,g);const a=add(cx(.36,.98,.05),claro,0,.8,.36,g);a.rotation.x=-.22;add(cx(.26,.35,.04),claro,0,1.5,.19,g);add(esf(.15),mat(0xcbb6a4),0,2.02,0,g);add(cil(.15,.18,.1),claro,0,2.16,0,g);for(const d of[-1,1]){add(esf(.022),preto,d*.055,2.03,.14,g);const b=grupo(d*.27,1.7,0,g);b.rotation.set(-bra,0,d*.1);add(cap(.055,.7),p,0,-.42,0,b);add(esf(.06),mat(0xcbb6a4),0,-.86,0,b)}return g}
const olhar=(a,b,f=56)=>{cam.position.set(...a);cam.lookAt(...b);cam.fov=f;cam.updateProjectionMatrix();cam.updateMatrixWorld()};
const luz=(x,y,z,i=8,c=0xffc27a)=>{const p=new T.PointLight(c,i,8,1.6);p.position.set(x,y,z);s.add(p)};
// anotações em 2D: texto e setas presos a pontos da cena
const N=[],texto=(v,t,c='#fff')=>N.push({v,t,c}),seta=(a,b,c='#ffe066',arco=0)=>N.push({a,b,c,arco});
const fundo=add(cx(4,3,.1),mP,0,1.5,5.2);
M.visible=false;

if(cena=='camera-ombro'){boneco({x:-.42,z:.2,ry:.05,arma:'pe'});camareira(-.5,-9);M.visible=true;olhar([.22,1.78,1.75],[.25,1.35,-5])}
if(cena=='camera-alta'){te.visible=false;boneco({x:-.2,z:-1.2,arma:'pe'});camareira(-.5,-9);M.visible=true;olhar([.1,5.6,3.4],[0,.3,-3.6],50)}
if(cena=='camera-fixa'){boneco({x:-.35,z:-1.3,arma:'pe'});M.visible=true;M.position.set(1.2,0,-.4);olhar([1.2,2.7,-5.4],[-.35,.85,-.9],58)}
if(cena=='evitar-agachar'){boneco({x:.45,z:-1,ry:.15,pernas:[[1.75,-2.2],[1.1,-2.1]],tronco:-.55,bracos:[[1.1,.1,.6],[.9,.1,.5]],arma:'pe'});carrinho(.5,-2.2);camareira(-.75,-5.2,.1);olhar([1.05,1.75,1.5],[-.1,.85,-4])}
if(cena=='evitar-correr'){boneco({x:.35,z:-.9,ry:Math.PI+.1,pernas:[[1.05,-.75],[-.55,-1.15]],tronco:-.3,bracos:[[-.8,.15,1.4],[1,.15,1.5]]});camareira(-.45,-4,.12,1.35);olhar([-.75,1.35,2.1],[.05,1.05,-2.4])}
if(cena=='evitar-esconder'){const X=50;// quarto à parte
 const p=add(cx(7,.1,7),mat(0x7a2630,{map:carpete,rx:4,ry:4}),X,-.05,0);p.castShadow=false;
 const pp=mat(0x66836a,{map:papel,rx:4,ry:1.6});add(cx(2.6,3,.1),pp,X-2.2,1.5,-3);add(cx(3.4,3,.1),pp,X+1.8,1.5,-3);add(cx(1,.8,.1),pp,X-.4,2.6,-3);add(cx(.1,3,7),pp,X-3.2,1.5,0);add(cx(.1,3,7),pp,X+3.2,1.5,0);add(cx(7,.1,7),mat(0xb7a88c),X,3.05,0);
 add(cx(1.2,3,.05),luzMat(0xffd894),X-.4,1.5,-4.6);for(const d of[-.55,.55])add(cx(.12,2.25,.16),mF,X-.4+d,1.12,-2.96);add(cx(1.2,.12,.16),mF,X-.4,2.27,-2.96);
 const po=grupo(X-.9,0,-2.9);po.rotation.y=-1.25;add(cx(1,2.18,.07),mPorta,.5,1.1,0,po);
 camareira(X-.35,-2.5,.35);
 add(cx(1.7,.35,2.1),mF,X-2.1,.25,-.7);add(cx(1.66,.25,2.05),claro,X-2.1,.53,-.7);add(cx(1.7,.12,1.3),mat(0x39607a),X-2.1,.64,-.3);
 // guarda-roupa aberto na frente, com porta entreaberta
 const g=grupo(X+1.75,0,-.9);g.rotation.y=-.75;add(cx(1.5,2.3,.06),mF,0,1.15,-.4,g);for(const d of[-.75,.75])add(cx(.06,2.3,.85),mPorta,d,1.15,0,g);add(cx(1.6,.1,.95),mPorta,0,2.33,0,g);add(cx(1.5,.12,.85),mPorta,0,.06,0,g);
 const e=grupo(-.72,0,.43,g);e.rotation.y=-.25;add(cx(.56,2.15,.05),mPorta,.28,1.18,0,e);const f=grupo(.72,0,.43,g);f.rotation.y=1.9;add(cx(.7,2.15,.05),mPorta,-.35,1.18,0,f);
 const b=boneco({x:0,z:0,ry:Math.PI-.15,pernas:[[.5,-.8],[.45,-.8]],tronco:-.2,bracos:[[.5,.05,1.6],[.6,.05,1.5]],mochila:false});g.add(b);b.position.set(.16,.1,-.02);
 luz(X-.4,2.2,-3.7,9);luz(X+.6,2.5,1.4,13);luz(X-2.4,1.5,-2,5);olhar([X+.35,1.75,3.1],[X+.15,1.1,-1.6],62)}
if(cena=='arma-corpo'){const X=100;add(cx(9,4,.1),mM,X,1.5,-.4);
 [['pe','Pé de cabra'],['castical','Castiçal'],['martelo','Martelo'],['taco','Taco de golfe'],['machado','Machado']].forEach(([t,n],i)=>{const x=X-1.7+i*.85,g=arma(t,s);g.position.set(x,t=='taco'?1:1.1,0);g.rotation.set(Math.PI/2,0,0);const v=grupo(x,0,0);v.add(g);v.position.set(x,0,0);g.position.x=0;v.rotation.y=.9;texto([x,.68,0],n)});
 luz(X-1.5,2.3,1.6,8);luz(X+1.5,2.3,1.6,8);olhar([X,1.35,2.9],[X,1.28,0],50)}
if(cena=='arma-arremesso'){boneco({x:-.55,z:-.2,ry:-.15,pernas:[[.55,-.3],[-.45,-.2]],tronco:-.1,giro:.3,bracos:[[1,.3,.6],[2.5,.25,.5]],arma:'garrafa'});
 mensageiro({x:.35,z:-5.2,ry:-1.3,bracos:[[.2,.1,.2],[.2,.1,.2]]});for(const[a,b]of[[0,0],[.13,.1],[-.12,.12],[.05,-.12]])add(cx(.08,.03,.06),mat(0x2f7a4a),1.5+a,.03,-5.4+b).rotation.y=a*9;
 seta([-.2,2.05,-.4],[1.5,.15,-5.3],'#ffe066',150);texto([1.5,.62,-5.4],'CRASH!','#ffe066');olhar([.35,1.8,2.4],[.2,1.15,-4])}
if(cena=='arma-fogo'){boneco({x:-.45,z:-.1,ry:-.05,pernas:[[.35,-.2],[-.3,-.1]],bracos:[[1.35,-.28,.2],[1.5,-.05,.05]],arma:'pistola',punho:-1.5});mensageiro({x:.3,z:-4.6,ry:Math.PI,bracos:[[1.3,.1,.3],[.4,.1,.2]]});
 texto([.75,1,-1],'Munição: 6');olhar([.35,1.75,1.7],[.15,1.25,-4])}
if(cena.startsWith('combate')){luz(1.2,2.4,-1,7);const D=[1.55,1.6,.7],A=[-.15,1,-2.6];
 if(cena=='combate-esquiva'){mensageiro({x:-.75,z:-3.1,ry:-1.75,pernas:[[.6,-.4],[-.5,-.2]],tronco:-.3,bracos:[[-.3,.2,.5],[1.35,.1,.15]]});
  boneco({x:.75,z:-2.75,ry:1.45,pernas:[[.9,-1.3],[-.35,-.7]],tronco:.3,lado:.1,bracos:[[.6,.3,.9],[.3,.45,.9]],arma:'pe'});seta([-.2,.05,-2.45],[.75,.05,-2.2]);texto([-.55,2.15,-3.1],'golpe passa no vazio')}
 if(cena=='combate-bloqueio'){mensageiro({x:-.6,z:-2.7,ry:-1.6,pernas:[[.6,-.4],[-.5,-.2]],tronco:-.25,bracos:[[-.3,.2,.5],[1.9,.1,.3]]});
  boneco({x:.45,z:-2.65,ry:1.55,pernas:[[.5,-.5],[-.45,-.3]],tronco:.1,bracos:[[1.7,-.1,.6],[1.7,-.1,.6]],arma:'pe',punho:.9,py:0});N.push({est:[-.08,1.52,-2.65]});texto([-.1,2.15,-2.7],'arma segura o golpe')}
 if(cena=='combate-simples'){mensageiro({x:-.7,z:-2.8,ry:-1.6,pernas:[[.2,-.4],[-.5,-.4]],tronco:.35,bracos:[[.9,.4,.5],[.7,.5,.6]]});
  boneco({x:.3,z:-2.6,ry:1.6,pernas:[[.6,-.4],[-.5,-.2]],tronco:-.25,giro:.2,bracos:[[-.4,.2,.6],[1.5,.05,.1]],arma:'pe',punho:.35});N.push({est:[-.52,1.42,-2.7]});texto([-.2,2.15,-2.7],'só atacar e recuar')}
 olhar(D,A,50)}

// sinais da atenção e som: mesmo enquadramento da câmera sobre o ombro
const apagar=f=>s.traverse(o=>{if(o.isPointLight&&Math.abs(o.position.x)>1.5&&o.position.y>2&&f(o.position))o.intensity=0;if(o.isMesh&&o.material.isMeshBasicMaterial&&Math.abs(o.position.x)==1.8&&f(o.position))o.material=mat(0x6a6258)});
const portaExtra=(x,z,ry,rz=0,y=1.12,e=1)=>{const g=grupo(x,y,z);g.rotation.set(0,ry,rz);g.scale.setScalar(e);add(cx(1.2,2.3,.1),mF,0,0,0,g);add(cx(1,2.15,.16),mPorta,0,0,0,g);for(const j of[-.45,.5])add(cx(.62,.65,.2),mF,0,j,0,g);add(esf(.05),mLat,.4,-.07,.12,g)};
if(cena.startsWith('sinal')||cena.startsWith('som')){boneco({x:-.42,z:.2,ry:.05,arma:'pe'});olhar([.22,1.78,1.75],[.25,1.35,-5]);
 if(cena=='sinal-luz')apagar(p=>p.z<-7||(p.z<-3&&p.x>0));
 if(cena=='sinal-espaco'||cena=='sinal-auge'){portaExtra(1.93,-3.5,-Math.PI/2,.09);portaExtra(-1.93,-3.6,Math.PI/2,-.06);portaExtra(-1.93,-7.7,Math.PI/2,Math.PI);portaExtra(0,-10.5,0,.05,1.12,1);{const g=grupo(.35,2.95,-4.6);g.rotation.x=Math.PI/2;add(cx(1.2,2.3,.1),mF,0,0,0,g);add(cx(1,2.15,.18),mPorta,0,0,0,g);for(const j of[-.5,.5])add(cx(.62,.65,.24),mF,0,j,0,g);add(esf(.06),mLat,.4,0,.14,g)}add(cx(4,3,.1),mP,0,1.5,-10.65)}
 if(cena=='sinal-auge')apagar(p=>p.z<-3)}
if(cena=='som-direcional'){N.push({onda:[-1.9,1.5,-1.1],r:0});texto([-1.45,2.2,-1.1],'passos à esquerda','#9fe0ff')}
if(cena=='som-ambiente'){N.push({notas:1})}
if(cena=='som-indicador'){N.push({arco2:1})}

// casa: um cômodo em corte, à parte do corredor
if(/^(casa|lugar|evolucao)/.test(cena)){const tipo=cena=='lugar-apartamento'?'ap':cena=='lugar-trailer'?'tr':'of',ini=cena=='evolucao-inicio',C=grupo(150,0,0),dz=tipo=='tr'?1.45:2.5,b=(w,h,d,c,x,y,z,ry=0,pai=C)=>{const o=add(cx(w,h,d),typeof c=='number'?mat(c):c,x,y,z,pai);o.rotation.y=ry;return o};
 const pis={of:0x77736b,ap:0x8a5a38,tr:0x9a7a52}[tipo],par={of:0x8f6350,ap:0xb9a888,tr:0xa87c4f}[tipo],mad2=0x8a5a34;
 b(6.2,.1,dz*2+.2,pis,0,-.05,0);b(6.2,2.9,.12,par,0,1.45,-dz);b(.12,2.9,dz*2,par,-3.05,1.45,0);
 if(tipo=='of'){for(let i=0;i<7;i++)b(2.1,.3,.06,0x7d8a90,1.75,.2+i*.33,-dz+.1);b(2.3,.12,.1,0x3a3a3a,1.75,2.4,-dz+.1);b(1.5,.012,2.6,0x59554f,1.5,.006,.6)}
 if(tipo=='ap'){b(1.5,1.2,.06,luzMat(0x5f7fa8),1.6,1.65,-dz+.08);for(const x of[.8,2.4])b(.3,1.6,.1,0x7a3b3b,x,1.6,-dz+.14);b(.08,1.2,.08,0xe8e2d4,1.6,1.65,-dz+.1);b(2.4,.012,1.7,0x44606e,.6,.006,.9)}
 if(tipo=='tr'){for(const x of[-1.6,.2,2])b(1,.65,.06,luzMat(0x5f7fa8),x,1.75,-dz+.08);b(6.2,.15,.14,0xb3262b,0,1.15,-dz+.05)}
 // depósito
 const est=(x,z,ry)=>{const g=grupo(x,0,z,C);g.rotation.y=ry;for(const a of[-.55,.55])b(.06,2,.45,0x4a4f55,a,1,0,0,g);for(const y of[.25,.85,1.45,2])b(1.15,.05,.45,0x5b6168,0,y,0,0,g);[[-.3,.42,0xb3262b],[.2,.42,0x4a6880],[-.25,1.02,0xc79a4a],[.27,1.02,0x5f8a5a],[-.1,1.6,0xe8e2d4],[.32,1.6,0x6f4a7a]].forEach(([a,y,c])=>b(.38,.3,.32,c,a,y,0,0,g))};
 const n=ini?1:3,ze=tipo=='tr'?0:-1.6;if(tipo=='tr'){est(-2.7,-.5,Math.PI/2);if(!ini)est(-1.7,-1.15,0)}else for(let i=0;i<n;i++)est(-2.72,-1.7+i*1.3,Math.PI/2);
 const mesa=(x,z,c=mad2,w=1.3)=>{b(w,.08,.65,c,x,.82,z);for(const a of[-1,1])for(const e of[-1,1])b(.07,.8,.07,c,x+a*(w/2-.08),.4,z+e*.25)};
 const mz=tipo=='tr'?-1.05:-2.05,xb=tipo=='tr'?-.3:-1.25;
 // loja: telefone e catálogo
 const lx=tipo=='tr'?2.6:2.5,lz=tipo=='tr'?-.4:1.6;mesa(lx-.1,lz,0x5a3a26,.75);b(.24,.12,.2,0x15120f,lx-.2,.92,lz);b(.22,.03,.3,0xd8c070,lx+.1,.88,lz);
 if(!ini){mesa(xb,mz);b(.5,.05,.3,0x9aa4ad,xb-.2,.88,mz);b(.16,.2,.16,0xb3262b,xb+.35,.96,mz);b(1.2,.7,.04,0x5b4632,xb,1.65,-dz+.09);for(let i=0;i<4;i++)b(.05,.4,.04,i%2?0x9aa4ad:0xb3262b,xb-.42+i*.28,1.65,-dz+.13);
  const xc=tipo=='tr'?1.2:.35,zc2=tipo=='tr'?-1.05:.8;mesa(xc,zc2,0x6a4a7a);b(.6,.4,.42,0xc79a4a,xc-.15,1.07,zc2);b(.62,.06,.44,0xb3262b,xc-.15,1.07,zc2);b(.14,.14,.14,0x5f8a5a,xc+.42,.94,zc2);
  const xs=tipo=='tr'?1.95:-1,zs=tipo=='tr'?.75:1.6;mesa(xs,zs,0x4a4f55,1.1);const se=add(cil(.24,.24,.03),mat(0xc8d0d6),xs+.2,.95,zs,C);se.rotation.x=Math.PI/2;b(.42,.3,.3,0x7a3b2b,xs-.25,1.01,zs);
  // maquete exposta
  const xm=tipo=='tr'?-.6:.35,zm=tipo=='tr'?.8:-2.1;b(.5,.8,.4,0x3a241a,xm,.4,zm);b(.36,.5,.28,0xd8c8a0,xm,1.05,zm);b(.4,.08,.32,0x7a2630,xm,1.34,zm);b(.06,.07,.02,luzMat(0xffe066),xm+.08,1.15,zm+.15)}
 if(tipo!='of'||!0){const xd=tipo=='tr'?-2.3:tipo=='ap'?2.35:-.1,zd=tipo=='tr'?.85:tipo=='ap'?-1.4:2;if(tipo=='ap'||tipo=='tr'){b(1.1,.35,tipo=='tr'?.8:1.8,0x3a241a,xd,.2,zd);b(1.05,.18,tipo=='tr'?.75:1.7,0x39607a,xd,.45,zd);b(.6,.12,.3,0xe8e2d4,xd,.58,tipo=='tr'?zd:zd-.65)}}
 const la=b(.5,.1,.5,0x2b2b2b,0,2.6,0);if(cena!='casa-andar')la.visible=false;else add(esf(.12),luzMat(0xffe2a8),150,2.5,0);
 luz(150,2.45,.3,ini?11:15);luz(152,2.4,1.8,7);if(!ini)luz(148,2.2,-1,7);
 const ex=boneco(cena=='casa-andar'?{x:150.9,z:1.6,ry:.75,mochila:false}:{x:tipo=='tr'?150.4:151.5,z:tipo=='tr'?.3:.35,ry:-2.4,mochila:false});
 if(cena=='casa-andar')olhar([152.1,1.8,2.75],[149,1.05,-1.5],60);else olhar([155.2,tipo=='tr'?4.4:5,tipo=='tr'?5.6:6.2],[tipo=='tr'?150:149.9,.75,tipo=='tr'?-.1:-.2],tipo=='tr'?38:40);
 if(cena=='casa-comodo'){texto([147.3,2.35,-.4],'Depósito');texto([148.75,2.15,-2.3],'Bancada');texto([150.35,1.6,.8],'Mesa de coleção');texto([149,.35,2.1],'Mesa de abertura');texto([152.5,1.3,1.6],'Loja');texto([151.75,2.55,-2.4],'Sair para o hotel','#ffe066')}
 if(cena=='casa-menu')N.push({menu:1})}

// personagens: palco neutro, à parte do corredor
if(/^(proporcao|rosto|catador|inimigo|figura)/.test(cena)){const X=200;let H0=0;
 const palco=(p=0x4d5f50,c=0x5a2428)=>{add(cx(9,.1,6),mat(c),X,-.05,0);add(cx(9,4,.1),mat(p),X,2,-1.6);add(cx(9,1,.12),mM,X,.5,-1.56);add(cx(9,.07,.16),mF,X,1.02,-1.55)};
 luz(X-1.6,2.6,2.4,30,0xffe2bd);luz(X+1.8,2.2,2.4,20,0xffeedd);const F0=Math.PI,cat=(o)=>boneco({ry:F0-.25,z:0,...o,x:X+(o.x||0)});
 if(cena.startsWith('proporcao')){palco();const v={a:{cab:.84,alt:1.04,larg:.95,rosto:'completo'},b:{cab:1.12},c:{cab:2,alt:.72,larg:1.12}}[cena.slice(-1)];cat({x:-.75,...v,arma:'pe'});cat({x:.75,ry:.35,...v});texto([X-.75,-.12,.2],'de frente');texto([X+.75,-.12,.2],'como se vê no jogo');olhar([X,1.25,3.1],[X,.9,0],42)}
 if(cena.startsWith('rosto')){palco();const v={a:'completo',b:'simples',c:'nada'}[cena.slice(-1)];cat({x:0,rosto:v,ry:F0-.3});olhar([X+.05,1.72,1.15],[X,1.66,0],38)}
 const colete=(g,c,o2)=>{const t=g.userData.t,m=mat(c);add(cx(.44,.42,.36),m,0,.36,0,t);for(const d of[-1,1])add(cx(.17,.1,.22),m,d*.28,.56,0,t);if(o2)for(const y of[.22,.36,.5])add(cx(.46,.025,.38),ouro,0,y,0,t)};
 if(cena=='catador-fixo'){palco();const A=cat({x:-1.1,arma:'pe'});texto([X-1.1,-.12,.2],'kit');const B=cat({x:0,jaq:0x3f5a48,arma:'martelo'});colete(B,0x2f7a4a);texto([X,-.12,.2],'nível B');const C=cat({x:1.1,jaq:0x3a3a48,cal:0x22222c,arma:'machado'});colete(C,0x2b2b36,1);texto([X+1.1,-.12,.2],'nível S+');olhar([X,1.25,3.9],[X,.92,0],42)}
 if(cena=='catador-escolha'){palco();[{jaq:0x4a6880},{jaq:0x8a5a34,pele:0x6b4530,cabelo:0x120c08},{jaq:0x6a4a6a,pele:0xe2b590,cabelo:0xa8562a},{jaq:0x5f6a4a,pele:0xa8734c,cabelo:0xb8b4ac}].forEach((o,i)=>{const g=cat({x:-1.5+i,mochila:false,...o});if(i==1)g.userData.h.children.forEach(()=>0);if(i==2)add(cx(.26,.32,.09),mat(o.cabelo),0,.1,.13,g.userData.h);if(i==3)add(cx(.17,.09,.05),mat(o.cabelo),0,.09,-.125,g.userData.h)});olhar([X,1.25,3.9],[X,.92,0],42)}
 if(cena=='catador-editor'){palco();cat({x:-.75,rosto:'simples'});N.push({editor:1});olhar([X,1.25,3.2],[X,.98,0],42)}
 if(cena.startsWith('inimigo')){palco();const v=cena.slice(-1);
  const roupao=(o)=>{const g=boneco({jaq:0x3a4f7a,cal:0xb9a890,cabelo:0x5a5048,mochila:false,z:0,ry:F0,bracos:[[.15,.12,.2],[.1,.12,.25]],...o,x:X+1.15});add(cil(.22,.33,.55),mat(0x3a4f7a),0,-.2,0,g.userData.q);add(cx(.05,.5,.05),claro,0,.38,-.17,g.userData.t);return g};
  const cam2=(sy,mod)=>{const g=camareira(X,-.2,0);g.scale.set(1,sy,1);if(mod)mod(g);return g};
  const me=o=>mensageiro({z:0,ry:F0,bracos:[[.1,.12,.15],[.1,.12,.15]],...o,x:X-1.15});
  if(v=='a'){me({rosto:'completo'});cam2(.95);roupao({rosto:'completo'})}
  if(v=='b'){me({bracoL:1.55,rosto:'nada',tomba:.35});cam2(1.17,g=>{for(const d of[-1,1])add(esf(.03),claro,d*.055,2.03,.15,g);add(cx(.13,.012,.02),preto,0,1.95,.145,g)});const h=roupao({rosto:'simples'});h.userData.h.rotation.y=Math.PI*.85}
  if(v=='c'){const m=me({rosto:'boca',bracoL:1.6,pele:0x9aa08a,cab:1.25});for(const d of[-1,1]){const b=grupo(d*.24,.3,0,m.userData.t);b.rotation.set(.9,0,d*.9);add(cap(.05,.6),mat(0xb3262b),0,-.35,0,b);add(esf(.07),mat(0x9aa08a),0,-.72,0,b)}
   cam2(1.2,g=>{add(cx(.26,.3,.05),preto,0,1.93,.13,g);for(let i=0;i<5;i++){add(cx(.02,.07,.03),claro,-.08+i*.04,2.04,.15,g);add(cx(.02,.07,.03),claro,-.08+i*.04,1.82,.15,g)}for(const d of[-1,1]){const b=grupo(d*.3,1.4,0,g);b.rotation.set(-.8,0,d*.8);add(cap(.05,.8),mat(0x2b2b38),0,-.45,0,b);add(cx(.06,.3,.06),aco,0,-1,0,b)}});
   roupao({rosto:'boca',pescoco:.4,pele:0xa8b0a0,semCabelo:1,cab:1.2,bracoL:1.45})}
  [['Mensageiro',-1.15],['Camareira',0],['Hóspede',1.15]].forEach(([t,x])=>texto([X+x,-.14,.2],t));olhar([X,1.35,4.3],[X,1.08,0],42)}
 if(cena.startsWith('figura')){palco(0x4a2f22,0x5a2428);for(let i=0;i<9;i++)for(let j=0;j<3;j++){add(cx(.3,.24,.12),mF,X-1.6+i*.4,1.45+j*.32,-1.5);if((i*3+j)%4)add(cx(.04,.1,.03),ouro,X-1.6+i*.4,1.43+j*.32,-1.42)}
  add(cx(3.4,1.02,.6),mPorta,X,.51,.35);add(cx(3.6,.07,.75),mF,X,1.05,.35);add(cil(.02,.08,.06),ouro,X+.55,1.12,.45);add(cil(.03,.05,.3),ouro,X-1.05,1.22,.3);add(cil(.12,.2,.2),luzMat(0xffdca0),X-1.05,1.45,.3);
  const v=cena.slice(-1),pose={z:-.35,ry:F0,bracos:[[.75,.05,.7],[.75,.05,.7]],mochila:false,x:X};
  if(v=='a'){const g=boneco({...pose,jaq:0x1d1c22,cal:0x1d1c22,pele:0x0c0b0d,rosto:'nada',semCabelo:1,alt:1.1});add(cil(.15,.16,.2),mat(0x17161a),0,.38,0,g.userData.h);add(cil(.27,.27,.025),mat(0x17161a),0,.28,0,g.userData.h);add(cx(.09,.05,.05),verm,0,.58,-.18,g.userData.t)}
  if(v=='b'){const g=boneco({...pose,jaq:0x4a2a4a,cal:0x2a1a2a,pele:0x1a1418,rosto:'nada',semCabelo:1,alt:1.08}),h=g.userData.h,b=mat(0xf4f0e8);add(esf(.17),mat(0x3a2038),0,.2,.03,h);const ms=add(esf(.135),b,0,.18,-.06,h);ms.scale.set(.9,1.15,.7);for(const d of[-1,1])add(cx(.045,.02,.03),preto,d*.05,.2,-.15,h);const q=add(cx(.07,.012,.03),verm,0,.115,-.142,h)}
  if(v=='c'){const g=boneco({...pose,mochila:true,rosto:'simples',jaq:0x5a6a72,pele:0xb8a898,cabelo:0x8a8680});add(cx(.1,.012,.02),preto,0,.1,-.135,g.userData.h);for(const d of[-1,1])add(cx(.02,.014,.02),preto,d*.058,.109,-.128,g.userData.h)}
  olhar([X+.25,1.6,2.45],[X,1.42,-.2],42)}}

// época e conservação: o próprio corredor, com outras cores e peças
if(/^(epoca|estado)/.test(cena)){boneco({x:-.3,z:.1,ry:.1});olhar([.75,1.95,3.1],[.1,1.2,-5]);const v=cena.slice(-1),chao=s.children.find(o=>o.isMesh&&o.geometry.type=='PlaneGeometry'&&o.position.y==0),paredes=f=>{for(const d of[-1,1])for(let z=2;z>-20;z-=1)f(d,z)};
 if(cena=='epoca-a'){mP.color.set(0x1f3d3a);mM.color.set(0x191512);mF.color.set(0xb08a3a);mPorta.color.set(0x2a1a14);chao.material.color.set(0x25282e);paredes((d,z)=>{for(const[k,h]of[[-.2,1],[0,1.35],[.2,1]])add(cx(.02,h,.035),ouro,d*1.985,1.05+h/2,z+k)})}
 if(cena=='epoca-b'){mP.color.set(0xb8792e);mM.color.set(0x6b3f22);mF.color.set(0x4a2a18);mPorta.color.set(0xa8552a);chao.material.color.set(0x6b4a1e);const c1=mat(0x7a3a1c),c2=mat(0xe0b45a);paredes((d,z)=>{for(const y of[1.45,2.45]){for(const[r2,m,e]of[[.36,c1,.012],[.22,c2,.02],[.1,c1,.028]]){const o=add(cil(r2,r2,e*2),m,d*1.995,y,z+(y>2?.5:0));o.rotation.z=Math.PI/2}}})}
 if(cena=='epoca-c'){mP.color.set(0xc8bfae);mM.color.set(0xb8ad9a);mF.color.set(0x8a8378);mPorta.color.set(0xd8d0c0);chao.material.color.set(0x3f5266);for(let z=1;z>-20;z-=4)add(cx(1.1,.04,.5),luzMat(0xfff4dc),0,2.98,z)}
 const vaso=(x,z)=>{add(cx(.45,.75,.45),mPorta,x,.38,z);add(cil(.09,.06,.24),mat(0x3f6a8a),x,.87,z);for(const[a,b,c]of[[0,.2,0],[.09,.13,.03],[-.09,.14,-.03]])add(esf(.075),mat(0xd8b0c0),x+a,.95+b,z+c)};
 if(cena=='estado-a'){vaso(1.68,-3.6);vaso(-1.68,-3.6)}
 if(cena!='estado-a'&&cena.startsWith('estado')){const r=v=='c',cl=mat(0x8f8f70),esc=mat(0x2a2018),man=mat(0x3f4a34);mP.color.set(r?0x4a5344:0x5d6f58);mPorta.color.set(r?0x3f2c20:0x66432c);chao.material.color.set(r?0x4a2422:0x6a2a2c);
  [[-1,.6,2.2,.5],[1,-2.9,2.1,.7],[-1,-4.4,1.9,.8],[1,-7.6,2.3,.6],[-1,-8.3,2,.6]].forEach(([d,z,y,t])=>{const m=add(cx(.02,t*1.3,t),cl,d*1.985,y,z);m.rotation.x=.2;const f=add(cx(.05,.35,t*.95),mat(0x7a8a6a),d*1.93,y-t*.75,z);f.rotation.z=d*.5});
  for(const[x,z,q]of[[.9,-1.5,.5],[-.9,-4,.7],[.3,-6.5,.6]])add(cil(q,q,.012),esc,x,.008,z);add(cil(.7,.7,.02),man,.4,2.985,-3);
  s.traverse(o=>{if(o.isPointLight&&Math.abs(o.position.x)>1.5&&(r?o.position.z<-1:o.position.z<-3&&o.position.x>0))o.intensity=0;if(o.isMesh&&o.material.isMeshBasicMaterial&&Math.abs(o.position.x)==1.8&&(r?o.position.z<-1:o.position.z<-3&&o.position.x>0))o.material=mat(0x6a6258)});
  if(r){for(let i=0;i<34;i++){const a=Math.sin(i*12.9)*.5+.5,b=Math.sin(i*78.2)*.5+.5,c=add(cx(.12+a*.35,.06+b*.2,.12+b*.3),i%3?mat(0x8a8070):mF,(i%2?1:-1)*(.7+b*1.1),.08,-1-a*8);c.rotation.set(a,b*3,0)}const q=add(cx(1,2.1,.08),mPorta,-.7,.35,-4.2);q.rotation.set(-1.25,.5,.1);add(cx(.05,1.3,1),preto,-1.97,1.9,-3.4);add(cx(1.1,.04,1.5),preto,.5,2.985,-4.6);const vg=add(cx(.16,2.6,.16),mF,.8,1.75,-4.3);vg.rotation.z=.5;luz(0,1.8,-5.5,3)}}}

// revisão do estilo e da época
if(/^novo/.test(cena)){const chao=s.children.find(o=>o.isMesh&&o.geometry.type=='PlaneGeometry'&&o.position.y==0),liso=(m,c)=>{m.map=m.bumpMap=null;m.color.set(c)},B60=cena=='novo-epoca-b';
 const o={cab:1.12,rosto:'completo'},me={cab:1.12,rosto:'nada',bracoL:1.45,tomba:.35};
 if(B60){liso(mP,0xa9874f);mM.color.set(0x8a5a38);mF.color.set(0x4a2a18);mPorta.color.set(0xa8623a);liso(chao.material,0x6b4a2a);const l=mat(0x9d7a45);for(const d of[-1,1])for(let z=3;z>-20;z-=.8)add(cx(.012,1.85,.32),l,d*1.992,1.98,z)}
 else{liso(mP,0x27433f);mM.color.set(0x6a4a38);mF.color.set(0x9a7a3a);mPorta.color.set(0x6a4030);liso(chao.material,0x4a2329);const l=mat(0x305049);for(const d of[-1,1])for(let z=3;z>-20;z-=1){add(cx(.012,1.7,.5),l,d*1.992,1.98,z);add(cx(.02,1.7,.02),ouro,d*1.99,1.98,z+.5)}}
 if(cena=='novo-retrato'){const X=200;add(cx(9,.1,6),mat(0x4a2329),X,-.05,0);add(cx(4.9,4,.1),mat(0x27433f),X,2,-1.6);add(cx(4.9,1,.12),mM,X,.5,-1.56);add(cx(4.9,.07,.16),ouro,X,1.02,-1.55);
  luz(X-1.5,2.5,2.4,26,0xffe2bd);luz(X+1.7,2.1,2.2,15,0xffeedd);boneco({...o,x:X-.42,z:.35,ry:Math.PI-.25});mensageiro({...me,x:X+.42,z:-.35,ry:Math.PI+.15,bracos:[[.1,.12,.15],[.1,.12,.15]]});olhar([X,1.55,2.5],[X,1.27,0],42)}
 else{boneco({...o,x:-.3,z:.1,ry:.1});if(cena=='novo-corredor')camareira(-.4,-7).scale.set(1,1.17,1);olhar([.75,1.95,3.1],[.1,1.2,-5]);
  if(cena!='novo-corredor'){// objetos do catálogo sobre um aparador
   add(cx(.5,.8,1.5),mPorta,1.7,.4,-2.7);const tv=grupo(1.62,.8,-2.35);tv.rotation.y=-.55;add(cx(.44,.38,.36),mat(0xd8692a),0,.22,0,tv);add(cx(.27,.25,.03),mat(0x9fb8b0),-.06,.23,.18,tv);for(const y of[.3,.18])add(esf(.024),claro,.15,y,.19,tv);for(const d of[-1,1]){const a=add(cil(.006,.006,.4),aco,d*.09,.58,0,tv);a.rotation.z=-d*.45}
   const te2=grupo(1.55,.8,-3);te2.rotation.y=-.5;add(cx(.26,.12,.2),verm,0,.07,0,te2);add(cx(.32,.06,.07),verm,0,.18,0,te2)}}}
if(cena=='figura-d'){const X=200;const g=boneco({x:X,z:-.35,ry:Math.PI,bracos:[[.75,.05,.7],[.75,.05,.7]],jaq:0x39444a,pele:0x14110f,cabelo:0x2a2826,rosto:'nada'});}

return(F,W,H)=>{const pj=v=>{const p=new T.Vector3(...v).project(cam);return[(p.x+1)*W/2,(1-p.y)*H/2]};
 F.lineJoin=F.lineCap='round';F.textAlign='center';F.font='bold 30px Arial';
 for(const n of N){
  if(n.t){const[x,y]=pj(n.v);F.lineWidth=8;F.strokeStyle='#000';F.strokeText(n.t,x,y);F.fillStyle=n.c;F.fillText(n.t,x,y)}
  if(n.a){const a=pj(n.a),b=pj(n.b),c=[(a[0]+b[0])/2,(a[1]+b[1])/2-n.arco],g=Math.atan2(b[1]-c[1],b[0]-c[0]);
   for(const[l,cor]of[[14,'#000'],[7,n.c]]){F.lineWidth=l;F.strokeStyle=cor;F.beginPath();F.moveTo(...a);F.quadraticCurveTo(...c,...b);F.moveTo(b[0]-26*Math.cos(g-.5),b[1]-26*Math.sin(g-.5));F.lineTo(...b);F.lineTo(b[0]-26*Math.cos(g+.5),b[1]-26*Math.sin(g+.5));F.stroke()}}
  const linha=(l,c)=>{F.lineWidth=l;F.strokeStyle=c;F.stroke()};
  if(n.onda){const[x,y]=pj(n.onda);for(let i=1;i<4;i++){F.beginPath();F.arc(x-60,y,i*38+20,-.7,.7);linha(14,'#000');linha(7,'#9fe0ff')}}
  if(n.notas){F.font='bold 70px Arial';for(const[x,y]of[[180,180],[420,110],[840,130],[1080,220],[1000,480]]){F.lineWidth=8;F.strokeStyle='#000';F.strokeText('♪',x,y);F.fillStyle='#ffe066';F.fillText('♪',x,y)}F.font='bold 30px Arial'}
  if(n.arco2){F.beginPath();F.arc(W/2,H/2,250,Math.PI-.35,Math.PI+.35);linha(26,'#000');linha(16,'#ff6a5a');F.strokeStyle='#000';F.lineWidth=8;F.strokeText('indicador na tela',W/2-190,H/2-130);F.fillStyle='#ff6a5a';F.fillText('indicador na tela',W/2-190,H/2-130)}
  if(n.menu){F.fillStyle='#17130f';F.fillRect(0,0,W,H);F.textAlign='left';F.fillStyle='#f3e6c8';F.font='bold 44px Arial';F.fillText('Casa',70,90);F.textAlign='right';F.fillStyle='#ffe066';F.fillText('$ 48.200',W-70,90);F.textAlign='left';
   [['Depósito','84 de 120 espaços'],['Bancada','Fabricar equipamento'],['Mesa de coleção','3 caixas em andamento'],['Mesa de abertura','Mala prateada: falta 1 ida'],['Loja','Equipamento até o nível A'],['Sair para o hotel','Escolher o que levar']].forEach(([a,c],i)=>{const x=70+i%3*390,y=140+(i/3|0)*260;F.fillStyle=i==5?'#7a2630':'#33271d';F.fillRect(x,y,360,230);F.strokeStyle='#c08a3a';F.lineWidth=4;F.strokeRect(x,y,360,230);F.fillStyle='#fff';F.font='bold 32px Arial';F.fillText(a,x+24,y+60);F.fillStyle='#d0c0a0';F.font='24px Arial';F.fillText(c,x+24,y+105)});F.textAlign='center'}
  if(n.editor){F.textAlign='left';F.fillStyle='rgba(23,19,15,.92)';F.fillRect(690,90,520,540);F.strokeStyle='#c08a3a';F.lineWidth=4;F.strokeRect(690,90,520,540);['Rosto','Pele','Cabelo','Barba','Corpo','Jaqueta'].forEach((t,i)=>{const y=155+i*80;F.fillStyle='#fff';F.font='bold 28px Arial';F.fillText(t,720,y);F.fillStyle='#5a4a38';F.fillRect(890,y-18,280,12);F.fillStyle='#ffe066';F.beginPath();F.arc(890+[90,190,40,230,140,70][i],y-12,15,0,7);F.fill()});F.textAlign='center'}
  if(n.est){const[x,y]=pj(n.est);F.beginPath();for(let i=0;i<16;i++){const r=i%2?16:44,a=i*Math.PI/8;F.lineTo(x+r*Math.cos(a),y+r*Math.sin(a))}F.closePath();F.fillStyle='#ffe066';F.lineWidth=5;F.strokeStyle='#000';F.stroke();F.fill()}}}
}

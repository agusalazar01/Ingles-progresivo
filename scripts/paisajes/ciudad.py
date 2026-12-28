from base import *
ST=(-.225*L,-.725*L); SW=2.9      # calles que cruzan
def sy(y): return np.min([np.abs((y-c+L/2)%L-L/2) for c in ST],0)
def h(x,y): return (fbm(x,y,.1,11,3)-.5)*.5*np.clip((road_d(x,y)-1.7)/3,0,1)*np.clip((sy(y)-SW-1.3)/3,0,1)*(np.abs(x)<6.6)
E.h=h
B=[ # edificios: x, f, ancho, fondo, alto, color
 (9.0,.045,5.2,7.0,6.2,'#b5533c'),(9.3,.135,5.6,6.6,8.6,'#d9cbb0'),(9.0,.325,5.4,7.2,7.4,'#5f7f8d'),(9.2,.415,5.6,6.4,5.4,'#c98f4e'),(9.1,.585,5.4,7.4,8.8,'#9a4a3a'),(9.4,.83,5.8,7.2,6.6,'#cfd3cf'),(9.0,.925,5.2,6.8,8.2,'#7d6a8a'),
 (-9.2,.085,5.4,7.6,7.6,'#cdbb98'),(-9.4,.33,5.6,7.0,8.8,'#8c4636'),(-9.1,.425,5.2,6.6,6.0,'#d6d0c2'),(-9.3,.60,5.4,7.2,7.8,'#4f6f63'),(-9.1,.845,5.4,7.0,8.4,'#b98a5a'),(-9.4,.945,5.6,6.4,5.6,'#a5b4bb')]
def pav(x,y): return np.maximum((np.abs(x)>6.2)*1.0,np.clip((SW+1.25-sy(y))/.05,0,1))
def masks(x,y):
    d=road_d(x,y); return np.clip(np.maximum(np.clip((1.3-d)/.06,0,1),pav(x,y)),0,1),np.clip((fbm(x,y,.2,51,3)-.45)*4,0,1),np.clip((SW-sy(y))/.05,0,1)
def tiles(nt,b,sp,n1,n2,pc):
    t=N(nt,'ShaderNodeTexCoord').outputs['Object']; br=N(nt,'ShaderNodeTexBrick',_Vector=t,_Scale=2.2); br.inputs['Color1'].default_value=(*rgb('#b8a48c'),1); br.inputs['Color2'].default_value=(*rgb('#a08a74'),1); br.inputs['Mortar'].default_value=(*rgb('#6f6155'),1); br.inputs['Mortar Size'].default_value=.022
    k=N(nt,'ShaderNodeMix',data_type='RGBA',blend_type='OVERLAY'); k.inputs[0].default_value=.5; link(nt,br.outputs[0],k.inputs[6]); link(nt,ramp(nt,n1,[(.3,(.35,)*3),(.7,(.65,)*3)]),k.inputs[7])
    old=b.inputs['Base Color'].links[0].from_socket; c=mixc(nt,sp[0],old,k.outputs[2]); asf=ramp(nt,n2,[(.3,rgb('#3a3c3f')),(.7,rgb('#55575a'))]); link(nt,mixc(nt,sp[2],c,asf),b.inputs['Base Color'])
ground(h,masks,([(.3,'#3f6424'),(.7,'#5f8a34')],[(.3,'#5a7d2e'),(.7,'#86a24a')],[(.3,'#a89680'),(.7,'#b8a892')],[(.3,'#3a3c3f'),(.7,'#55575a')]),bump=.12,extra=tiles)
grass=lambda x,y:(road_d(x,y)>1.42)*(pav(x,y)<.5)*(np.abs(x)<6.1)
gr=foliage('cesped',['#3f6a22','#5c8c2e','#82a944','#a9b95c'],.3); sc_=coll('cesped',[tuft(k,.14,18,.16,.016,.6,gr) for k in range(6)]); go('cesped_',210000,grass,sc_,6,.8,1.35,lambda x,y:.15+.5*fbm(x,y,.2,51,3))
# cordones y borde del sendero
con=solid('cordon','#c9c4b8',.85,.1,6); wh=solid('blanco','#efece2',.7); ye=solid('amarillo','#e8b62c',.7)
cut=sorted([c+d_+s*(SW+.05) for c in ST for d_ in (0,L,-L) for s in (-1,1)]); cut=[-L-14]+[q for q in cut if -L-14<q<14]+[14]
for a,b in zip(cut[:-1],cut[1:]):
    if sy(np.array([(a+b)/2]))[0]<SW: continue
    for sg in (-1,1): v,f=tube([(road_x(y)+sg*1.36,y,.03) for y in np.linspace(a,b,max(8,int((b-a)*7)))],.075,6); mesh('b',v,f,con,smooth=True)
for c in ST:
    for d_ in (0,L,-L):
        for sg in (-1,1): S.collection.objects.link(ob([box((0,c+d_+sg*(SW+.08),.06),(34,.18,.14))],con,bevel=.03))
        rx=float(road_x(c+d_)); S.collection.objects.link(ob([box((x,c+d_,.012),(1.1,.13,.012)) for x in np.arange(-16,16,2.2) if abs(x-rx)>2.2],wh)); S.collection.objects.link(ob([box((rx+k*.0,c+d_+j,.013),(2.5,.38,.012)) for k in (0,) for j in np.arange(-2.5,2.6,.76)],wh))
# edificios
gls=solid('vidrio','#22343e',.12); frm=solid('marco','#ebe5d8',.6); lit=solid('vent','#ffc56b',.4,emit=5 if NIGHT else 0) if NIGHT else gls; rf=solid('techo','#8f8b84',.95,.2,2.5,bump=.4); rf2=solid('techo2','#6f6a66',.95,.2,2.5,bump=.4); duct=solid('chapa','#b9bdbd',.4,.1,4,metal=.6); gar=foliage('huerta',['#3b6428','#5f8c36','#93ad4e'],.3); awn=[solid('toldo%d'%k,c,.75) for k,c in enumerate(('#c4452f','#2f7f73','#e0a02c'))]
br_=random.Random(4)
def building(w,d,H,col,sd):
    r=random.Random(sd)
    def brick(nt):
        t=N(nt,'ShaderNodeTexCoord').outputs['Object']; mp=N(nt,'ShaderNodeMapping',_Vector=t); mp.inputs['Rotation'].default_value=(math.pi/2,0,0); b=N(nt,'ShaderNodeTexBrick',_Vector=mp.outputs[0],_Scale=3.4); a=rgb(col); b.inputs['Color1'].default_value=(*a,1); b.inputs['Color2'].default_value=(*[q*.78 for q in a],1); b.inputs['Mortar'].default_value=(*[min(1,q*1.25+.03) for q in a],1); b.inputs['Mortar Size'].default_value=.012; n=N(nt,'ShaderNodeTexNoise',_Vector=t,_Scale=.9,_Detail=5).outputs[0]
        k=N(nt,'ShaderNodeMix',data_type='RGBA',blend_type='OVERLAY'); k.inputs[0].default_value=.45; link(nt,b.outputs[0],k.inputs[6]); link(nt,ramp(nt,n,[(.3,(.35,)*3),(.7,(.65,)*3)]),k.inputs[7]); q=N(nt,'ShaderNodeBsdfPrincipled',_Roughness=.9); link(nt,k.outputs[2],q.inputs['Base Color']); return q.outputs[0]
    wall=mat('muro%d'%sd,brick); out=[ob([box((0,0,H/2),(w,d,H))],wall)]
    out.append(ob([box((0,sg*(d/2-.12),H+.18),(w+.12,.26,.42)) for sg in(-1,1)]+[box((sg*(w/2-.12),0,H+.18),(.26,d+.12,.42)) for sg in(-1,1)]+[box((0,-d/2-.06,2.55),(w+.1,.16,.18))],frm,bevel=.03)); out.append(ob([box((0,0,H+.03),(w-.3,d-.3,.06))],r.choice([rf,rf2])))
    nw=max(3,int(w/1.25)); fl=int((H-2.7)/1.75)+1; G=[];K=[];M=[]
    for j in range(fl):
        z=3.55+1.75*j
        if z+.6>H: break
        for i in range(nw):
            x=-w/2+(i+.5)*w/nw; (K if r.random()<.55 else G).append(box((x,-d/2-.02,z),(.62,.07,1.02))); M+=[box((x,-d/2-.05,z-.58),(.86,.2,.09)),box((x,-d/2-.05,z+.56),(.8,.12,.09)),box((x,-d/2-.05,z),(.05,.06,1.02))]
        for sg in(-1,1):
            for i in range(int(d/1.6)): (K if r.random()<.5 else G).append(box((sg*(w/2+.02),-d/2+(i+.5)*d/int(d/1.6),z),(.07,.6,1.0)))
    K+=[box((-w*.22,-d/2-.03,1.25),(w*.4,.07,1.7))]; G+=[box((w*.30,-d/2-.03,1.1),(.95,.07,2.1))]
    out+= [ob(G,gls),ob(K,lit),ob(M,frm)]
    aw=[];n=10
    for i in range(n): x0=-w*.44+i*w*.44/n; aw.append(([(x0,-d/2,2.45),(x0+w*.44/n,-d/2,2.45),(x0+w*.44/n,-d/2-1.0,1.95),(x0,-d/2-1.0,1.95)],[(0,1,2,3)]))
    out+=[ob(aw[::2],r.choice(awn)),ob(aw[1::2],frm)]
    out.append(ob([box((r.uniform(-.25,.25)*w,r.uniform(-.3,.35)*d,H+.42),(.95,.8,.7)) for _ in range(3)]+[tube([(w*.3,d*.25,H),(w*.3,d*.25,H+1.2)],.13,10)],duct,bevel=.04))
    if sd%2==0: out+=[ob([box((-w*.18,d*.12,H+.2),(w*.42,d*.36,.35))],solid('cant%d'%sd,'#7a5236',.9,.2,6)),]; 
    return out,(sd%2==0)
pl_=[]
for k,(x,f,w,d,H,c) in enumerate(B):
    o,g=building(w,d,H,c,k); y=-f*L-d*.0; place_all(o,x,y,-.02)
    if g: pl_.append((x-w*.18,y+d*.12,H+.36,w*.4,d*.33))
    lamp(x-w*.1,f,2.0,45,.3,(1,.72,.38),-d/2-1.5)
hx=[];hy=[];hh=[]
for x,y,z,w,d in pl_: n=160; hx.append(x+rs.uniform(-.5,.5,n)*w); hy.append(y+rs.uniform(-.5,.5,n)*d); hh.append(np.full(n,z))
hx,hy,hh=map(np.concatenate,(hx,hy,hh)); hx,hy,hh=wrap(hx,hy,hh,m=14); q=len(hx); scatter('huerta',np.stack([hx,hy,hh],1),np.stack([hx*0,hx*0,rs.rand(q)*6],1),1.2+rs.rand(q)*1.4,rs.randint(5,size=q),rs.rand(q),coll('huerta',[tuft(60+k,.3,26,.22,.04,.8,gar) for k in range(5)]))
# árboles: jacarandás en flor y verdes
bk=solid('corteza','#5f5046',.95,.4,7,bump=1); ja=foliage('jaca',['#5f3f8c','#8560b4','#aa8bd0','#d0bbe8'],.4,.55); lf=foliage('hoja',['#234a1a','#3c6a26','#5f8a34','#8fae4c'],.32,.5)
j1=tree(5,bk,ja,4.6,2.5,.2,1,.4,11000,.13,.35,4,.8,.55); j2=tree(12,bk,ja,4.0,2.2,.18,2,.38,9000,.13,.3,4,.8,.5); v1=tree(8,bk,lf,4.4,2.3,.2,1,.4,9000,.15,.35,4,.8,.55); sb=tree(21,bk,lf,1.1,.85,.05,3,.35,2600,.09,.3,3,.8,.26)
for t,x,f,r in ((j1,-4.6,.035,0),(v1,-3.4,.12,1),(j2,5.0,.31,2),(j1,4.2,.395,3),(v1,3.6,.455,4),(j2,4.4,.53,1),(j1,-4.7,.545,2),(v1,-4.9,.635,3),(j1,4.9,.80,4),(v1,3.7,.865,0),(j2,3.0,.955,2),(j1,-.6,.415,5),(j2,-1.4,.90,1)):
    if rd(x,-f*L)>1.9: T(t,x,f,r,.95)
# pétalos caídos
pt=coll('petalo',[mesh('p',[(-1,0,0),(0,-.6,.1),(1,0,0),(0,.6,.1)],[(0,1,2,3)],solid('pet','#9a7cd6',.7),link=False)])
def near(x,y):
    m=np.zeros_like(x)
    for a,f in ((-4.6,.035),(5.0,.31),(4.2,.395),(4.4,.53),(-4.7,.545),(4.9,.80),(3.0,.955),(-.6,.415),(-1.4,.90)): dy=(y+f*L+L/2)%L-L/2; m=np.maximum(m,np.exp(-((x-a)**2+dy**2)/5))
    return m
go('petalos',26000,lambda x,y:near(x,y)*.85,pt,1,.035,.06,z=.05,tl=.4)
flowers(9000,lambda x,y:grass(x,y)*np.exp(-((road_d(x,y)-1.85)/.22)**2)*(fbm(x,y,.12,85,2)>.5),(('#e2483a',.3),('#f6cf3a',.28),('#f5f0e6',.28)),.9,1.4)
for k in range(40):
    f=k/40+.01; y=-f*L
    for sg in(-1,1):
        if sy(np.array([y]))[0]>SW+1.8 and rs.rand()<.55: T(sb,sg*5.75,f,k,.7+.2*rs.rand())
# faroles, bancos, fuente, mesas
irn=solid('hierro','#23292b',.5,metal=.4); glb=solid('farol','#ffe0a0',.3,emit=28 if NIGHT else .2); wd=solid('madera','#8a5a34',.8,.3,8)
fl=[ob([tube([(0,0,0),(0,0,.3)],.13,10),tube([(0,0,.3),(0,0,2.9)],.05,8),tube([(0,0,3.28),(0,0,3.4)],[.2,.03],10)],irn),ob([(ico(3)[0]*.19+np.array([0,0,3.08]),ico(3)[1])],glb,True)]
for k in range(12):
    f=(k+.5)/12; y=-f*L
    if sy(np.array([y]))[0]<SW+.4: continue
    x=float(road_x(y))+(1.75 if k%2 else -1.75); T(fl,x,f,0,1,0); lamp(x,f,3.0,85,.2,(1,.70,.36),-.1)
bn=[ob([box((0,y,.45),(1.6,.12,.05)) for y in(-.2,-.05,.1)]+[box((0,.24,z),(1.6,.05,.11)) for z in(.65,.82)],wd,bevel=.01),ob([box((x,0,.22),(.06,.5,.44)) for x in(-.65,.65)]+[box((x,.22,.6),(.06,.06,.6)) for x in(-.65,.65)],irn)]
for f,sg in ((.07,1),(.345,1),(.50,1),(.60,-1),(.79,1),(.985,1)): y=-f*L; x=float(road_x(y))+sg*2.1; T(bn,x,f,-sg*1.45,1,0)
wt=solid('agua','#5fb0b8',.06); T([ob([tube([(0,0,0),(0,0,.5)],1.75,48)],con,bevel=.05),ob([tube([(0,0,.42),(0,0,.52)],1.52,48)],wt),ob([tube([(0,0,.4),(0,0,1.2),(0,0,1.3)],[.22,.14,.2],16),tube([(0,0,1.25),(0,0,1.42)],[.3,.85],28)],con,True),ob([tube([(0,0,1.38),(0,0,1.43)],.78,28)],wt),ob([(ico(2)[0]*np.array([.12,.12,.4])+np.array([0,0,1.75]),ico(2)[1])],wh,True)],1.7,.345,0,1.0,0)
def umb(c1):
    k=8; V=[(0,0,2.25)]+[(1.05*math.cos(TAU*i/k),1.05*math.sin(TAU*i/k),1.85) for i in range(k)]; return [mesh('u',V,[(0,1+i,1+(i+1)%k) for i in range(k)],c1,link=False),ob([tube([(0,0,0),(0,0,2.25)],.03,6)],irn),ob([tube([(0,0,.72),(0,0,.76)],.42,20)]+[tube([(.75*math.cos(a),.75*math.sin(a),.4),(.75*math.cos(a),.75*math.sin(a),.45)],.2,12) for a in (.6,2.7,4.8)],wd)]
for k,(x,f) in enumerate(((5.0,.095),(5.3,.12),(-5.0,.375),(-5.2,.40),(-5.0,.80),(5.2,.665),(4.9,.64))): 
    if rd(x,-f*L)>2: T(umb(awn[k%3]),x,f,k,1,0)
# autos
rub=solid('goma','#17181a',.9); hl=solid('faro','#fff0c8',.3,emit=25 if NIGHT else 0); tl=solid('stop','#c22a20',.4,emit=8 if NIGHT else 0)
def car(c,bus=False):
    pt_=solid('auto'+c,c,.22,metal=.1); W_=lambda x,y,r=.32:tr(tube([(0,-.12,0),(0,.12,0)],r,18),x,y,r)
    if bus: return [ob([box((0,0,1.35),(6.4,1.75,2.1))],pt_,bevel=.14),ob([box((0,0,1.6),(6.0,1.8,.8)),box((3.18,0,1.55),(.1,1.5,.95))],gls),ob([box((-1,0,2.5),(1.6,1.1,.2))],frm,bevel=.05),ob([W_(x,y,.38) for x in(-2.1,2.1) for y in(-.8,.8)],rub),ob([box((3.21,y,.7),(.04,.3,.18)) for y in(-.6,.6)],hl)]
    return [ob([box((0,0,.62),(3.5,1.5,.5))],pt_,bevel=.14),ob([box((-.15,0,1.0),(1.9,1.32,.52))],gls,bevel=.18),ob([box((-.2,0,1.27),(1.25,1.16,.06))],pt_,bevel=.03),ob([W_(x,y) for x in(-1.1,1.1) for y in(-.7,.7)],rub),ob([box((1.75,y,.68),(.04,.3,.16)) for y in(-.5,.5)],hl),ob([box((-1.75,y,.7),(.04,.28,.14)) for y in(-.52,.52)],tl)]
for x,c,lane,col,b in ((6.4,0,1,'#c43a2c',0),(-8.6,0,1,'#e9e6de',0),(8.4,0,-1,'#2f6f9f',0),(-3.4,0,-1,'#e9b52c',0),(-6.0,1,1,'#3a7d4e',1),(6.6,1,-1,'#dadfe2',0),(3.0,1,1,'#22303c',0),(9.8,1,1,'#b9532c',0)):
    y=ST[c]+lane*-1.45
    if abs(x-float(road_x(y)))>2.6: place_all(car(col,bool(b)),x,y,.02,0 if lane>0 else math.pi); LAMPS.append((x+lane*(4.4 if b else 3.0),y,.8,14,.2,(1,.9,.7)))
finish(day=dict(sun=5.6,elev=40,amb=.7,col=(1,.88,.70)),dexp=.1,nexp=.4)

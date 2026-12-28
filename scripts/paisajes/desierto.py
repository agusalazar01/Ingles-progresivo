from base import *
def h(x,y):
    d=road_d(x,y); rip=.035*np.sin(x*5+8*fbm(x,y,.12,17,3)+y*TAU*round(L*.12)/L)*np.clip((d-1.4),0,1)
    return (fbm(x,y,.08,11,4)-.45)*2.4*np.clip((d-1.6)/4,0,1)+(fbm(x,y,.9,31,3)-.5)*.12+rut(d)*1.3+rip
E.h=h
def masks(x,y):
    d=road_d(x,y); e=fbm(x,y,1.1,41,4); return np.clip((1.2+(e-.5)*1.1-d)/.4,0,1)*(1-.5*np.exp(-(d/.22)**2)),np.clip((fbm(x,y,.15,51,4)-.45)*4,0,1),np.clip((fbm(x,y,.3,61,4)-.6)*7,0,1)*(d>1.3)
ground(h,masks,([(.3,'#8a3a1c'),(.55,'#a94f29'),(.75,'#c06a3c')],[(.3,'#a3481f'),(.7,'#d07a42')],[(.3,'#b8693c'),(.55,'#d99863'),(.75,'#efbf8c')],[(.3,'#7a2c12'),(.7,'#a04420')]),bump=.4)
sp=foliage('spin',['#8d8a45','#b8a653','#d9c274','#eedd9c'],.35); spc=coll('spin',[tuft(k,.42,60,.32,.011,1.0,sp) for k in range(6)]); dr=foliage('seco',['#a58a4c','#cfae68','#ecd598'],.35); drc=coll('seco',[tuft(30+k,.3,14,.14,.013,.6,dr) for k in range(5)])
free=lambda x,y:(road_d(x,y)>1.45)
go('spinifex',7500,lambda x,y:free(x,y)*np.clip((fbm(x,y,.2,71,4)-.38)*4,0,1)*.8,spc,6,.7,1.9)
go('seco_',26000,lambda x,y:free(x,y)*np.clip((fbm(x,y,.4,73,4)-.45)*5,0,1),drc,5,.6,1.3)
go('borde',5000,lambda x,y:np.exp(-((road_d(x,y)-1.5)/.25)**2)*.7,drc,5,.6,1.2)
flowers(6000,lambda x,y:free(x,y)*np.clip((fbm(x,y,.3,81,3)-.6)*8,0,1),(('#fbf4e6',.24),('#f6c83a',.26),('#c478c8',.26)))
def rojo(nt):
    t=N(nt,'ShaderNodeTexCoord').outputs['Object']; n=N(nt,'ShaderNodeTexNoise',_Vector=t,_Scale=2.2,_Detail=9,_Roughness=.68).outputs[0]; f=N(nt,'ShaderNodeTexNoise',_Vector=t,_Scale=22,_Detail=3).outputs[0]
    ad=N(nt,'ShaderNodeMath',operation='ADD',_0=n,_1=f); b=N(nt,'ShaderNodeBump',_Strength=1,_Distance=.1,_Height=ad.outputs[0]); q=N(nt,'ShaderNodeBsdfPrincipled',_Roughness=.9); link(nt,ramp(nt,n,[(.3,rgb('#5e2411')),(.5,rgb('#a4481f')),(.7,rgb('#d0743d'))]),q.inputs['Base Color']); link(nt,b.outputs[0],q.inputs['Normal']); return q.outputs[0]
rm=mat('roja',rojo); RK=[rock('r',k,rm,(1,.85,.8)) for k in range(7)]; rc=coll('piedra',RK)
def marble(sd): V,F=ico(5); return mesh('b',lump(lump(V,sd,.16,.8),sd+5,.03,5)*np.array([1,.95,.86]),np.array(F),rm,smooth=True,link=False)
MB=[marble(k) for k in range(5)]
go('piedras',2200,lambda x,y:(road_d(x,y)>1.3)*np.clip((fbm(x,y,.2,91,3)-.45)*5,0,1),rc,7,.05,.4,tl=1,pw=4); go('canto',9000,lambda x,y:(road_d(x,y)<1.7)*.8,rc,7,.018,.06,tl=2,pw=3)
for x,f,s,k,z in ((7.4,.08,1.9,0,1.2),(9.2,.10,1.3,1,.8),(6.3,.115,.9,2,.5),(7.9,.066,.95,3,3.3),(-8.2,.325,1.7,4,1.0),(-6.6,.345,1.0,1,.6),(-9.4,.35,1.2,2,.8),(8.6,.70,2.0,3,1.2),(6.8,.725,1.1,0,.6),(9.4,.735,1.3,4,.8),(-7.0,.955,1.2,2,.7),(-8.5,.97,1.6,0,1.0)): y=-f*L; place(MB[k],x,y,H1(x,y)+z,k*1.7,s)
# termiteros
def term(sd):
    r=np.random.RandomState(sd); V,F=ico(5); V=V*np.array([.42,.3,1]); V[:,:2]*=(1.25-.45*V[:,2:3]); V=lump(V,sd,.16,2.2); return mesh('t',lump(V,sd+4,.05,6)+np.array([0,0,.55]),np.array(F),rm,smooth=True,link=False)
TM=[term(k) for k in range(4)]
for x,f,s in ((-5.6,.05,1.3),(-6.7,.062,.9),(6.6,.27,1.5),(7.9,.262,1.0),(7.1,.29,.7),(-6.2,.53,1.4),(-7.4,.545,1.0),(5.6,.86,1.2),(6.6,.872,.8),(-4.6,.80,.9)): T([TM[int(s*10)%4]],x,f,s*7,s,0)
gb=solid('ghost','#ece4d6',.8,.14,4,bump=.4); gl=foliage('euc',['#3f5b34','#65804a','#8fa368','#b9c08a'],.35,.45); g1=tree(5,gb,gl,5.6,3.0,.24,1,.42,6500,.17,.3,4,.75,.42,.3); g2=tree(14,gb,gl,4.6,2.6,.2,2,.4,5500,.16,.25,4,.75,.4,.3); sb=tree(23,solid('ram','#6b5442',.9),gl,1.3,1.2,.05,4,.35,1800,.1,.3,3,.8,.3)
for t,x,f,r,s in ((g1,-7.6,.155,1,1),(g2,8.6,.19,2,1),(g1,7.6,.385,3,1),(g2,-8.2,.445,4,1),(g2,9.0,.52,1,1.05),(g1,-8.0,.665,5,1),(g2,8.4,.93,2,1),(g1,-8.8,.86,0,1.05)): T(t,x,f,r,s)
for k in range(24):
    x=rs.choice([-1,1])*rs.uniform(4,11); f=rs.rand()
    if rd(x,-f*L)>2.8: T(sb,x,f,k,.5+.6*rs.rand())
# canguros
def roo():
    V,F=metal_body([((0,0,.62),.34,(.85,.68,1.0)),((.08,0,.95),.24,(.75,.65,1.1)),((.16,0,1.2),.13,(.8,.7,1.3)),((.24,0,1.4),.13,(1.25,.75,.85)),((.36,0,1.37),.08,(1.2,.8,.8)),((-.1,.17,.42),.2,(1.0,.6,1.2)),((-.1,-.17,.42),.2,(1.0,.6,1.2)),((.12,.17,.06),.09,(2.6,.7,.6)),((.12,-.17,.06),.09,(2.6,.7,.6)),((-.32,0,.38),.16,(1.3,.7,.8)),((-.58,0,.2),.12,(1.7,.7,.7)),((-.9,0,.09),.09,(2.2,.7,.7)),((.22,.12,.85),.07,(1.3,.6,.6)),((.22,-.12,.85),.07,(1.3,.6,.6))],.035)
    e=ico(2); return [mesh('k',V,F,solid('canguro','#b89a7c',.85,.15,4),smooth=True,link=False),ob([(e[0]*np.array([.035,.03,.12])+np.array([.19,sy,1.58]),e[1]) for sy in (-.06,.06)],solid('orej','#8a6a50',.8),True)]
K=roo()
for x,f,r,s in ((-5.2,.235,.3,1.25),(-7.6,.252,2.6,1.1),(-5.6,.272,-.3,.9),(6.2,.585,3.4,1.25),(8.2,.60,2.8,1.1),(-6.0,.735,.2,1.2)): T(K,x,f,r,s*1.55,0)
# cartel amarillo
ye=solid('cartel','#f2b616',.5); bl=solid('negro','#17130e',.6); pole=solid('caño','#8b8f8f',.4,metal=.8); q=.62
sil=[(.10,.34),(.17,.36),(.2,.29),(.13,.24),(.1,.1),(.06,-.02),(.1,-.12),(.04,-.2),(.1,-.3),(-.02,-.3),(-.05,-.17),(-.14,-.14),(-.24,-.27),(-.37,-.33),(-.22,-.15),(-.12,.02),(0,.13),(.05,.25)]
sign=[ob([tube([(0,0,0),(0,0,1.7)],.045,8)],pole),ob([box((0,0,0),(q*1.41,.04,q*1.41))],ye),mesh('s',[(a*1.25,b*1.25*.53-.04,b*1.25*.85+1.85+.03) for a,b in sil],[tuple(range(len(sil)))],bl,link=False)]
c,s_=math.cos(math.pi/4),math.sin(math.pi/4); me=sign[1].data; v=np.array([p.co[:] for p in me.vertices]); v=np.stack([v[:,0]*c-v[:,2]*s_,v[:,1],v[:,0]*s_+v[:,2]*c],1); v=np.stack([v[:,0],v[:,1]*.85+v[:,2]*.53,v[:,2]*.85-v[:,1]*.53+1.85],1); me.vertices.foreach_set('co',v.astype(np.float32).ravel())
T(sign,-1.7,.405,.1,1.5,0); T(sign,-.6,.915,-.1,1.5,0)
# molino y tanque
ac=solid('acero','#a9aeb0',.45,.15,5,metal=.7); qh=4.6; pr=[tube([(sx*.7,sy*.7,0),(sx*.1,sy*.1,qh)],.045,5) for sx in(-1,1) for sy in(-1,1)]
for t in np.linspace(.05,.9,6):
    a=.7*(1-t)+.1*t; C=[(-1,-1),(1,-1),(1,1),(-1,1)]
    for i in range(4): u=C[i];v=C[(i+1)%4]; pr.append(tube([(u[0]*a,u[1]*a,qh*t),(v[0]*a,v[1]*a,qh*t)],.02,4)); pr.append(tube([(u[0]*a,u[1]*a,qh*t),(v[0]*a*.85,v[1]*a*.85,qh*min(1,t+.15))],.015,4))
bl_=[]
for i in range(18): a=TAU*i/18; ca,sa=math.cos(a),math.sin(a); bl_.append(([(r*ca-k*sa*r,-.35+k*.35,qh+.1+r*sa+k*ca*r) for r,k in ((.3,-.15),(.3,.15),(1.15,.15),(1.15,-.15))],[(0,1,2,3)]))
T([ob(pr,ac),ob(bl_+[tube([(0,-.4,qh+.1),(0,1.4,qh+.1)],.035,5)],ac),ob([([(0,1.0,qh-.2),(0,1.8,qh-.35),(0,1.8,qh+.5),(0,1.0,qh+.3)],[(0,1,2,3)])],solid('rojo','#a33a2a',.6))],6.3,.475,-.5,1)
def chapa(nt):
    t=N(nt,'ShaderNodeTexCoord').outputs['Object']; w=N(nt,'ShaderNodeTexWave',_Vector=t,_Scale=3.2); w.bands_direction='Z'; n=N(nt,'ShaderNodeTexNoise',_Vector=t,_Scale=2,_Detail=6).outputs[0]; b=N(nt,'ShaderNodeBump',_Strength=.7,_Distance=.05,_Height=w.outputs[1]); q=N(nt,'ShaderNodeBsdfPrincipled',_Roughness=.45,_Metallic=.6); link(nt,ramp(nt,n,[(.42,rgb('#b3b8b6')),(.6,rgb('#8d7f70')),(.72,rgb('#8a4f2d'))]),q.inputs['Base Color']); link(nt,b.outputs[0],q.inputs['Normal']); return q.outputs[0]
T([mesh('tq',*tube([(0,0,0),(0,0,1.7)],1.35,40),mat('chapa',chapa),link=False)],8.4,.462,0,1)
# camioneta y fogón
wh=solid('pintura','#e9e4d8',.3,.06,3); gls=solid('vidrio','#1c2a30',.12); rub=solid('goma','#1b1a19',.9); lt=solid('faro','#ffe9b8',.3,emit=25 if NIGHT else 0); W_=lambda x,y:tr((np.asarray(tube([(0,-.13,0),(0,.13,0)],.36,18)[0]),tube([(0,-.13,0),(0,.13,0)],.36,18)[1]),x,y,.36)
ute=[ob([box((0,0,.78),(4.3,1.7,.55)),box((-1.25,.8,1.15),(1.8,.07,.3)),box((-1.25,-.8,1.15),(1.8,.07,.3)),box((-2.12,0,1.15),(.07,1.65,.3)),box((.42,0,1.72),(1.35,1.4,.08))],wh,bevel=.07),ob([box((.45,0,1.38),(1.5,1.46,.62))],gls,bevel=.12),ob([W_(x,y) for x in(-1.35,1.4) for y in(-.8,.8)],rub),ob([box((2.16,y,.85),(.04,.32,.2)) for y in(-.58,.58)],lt)]
T(ute,-6.4,.605,.45,1.0,.02)
wd=solid('leña','#4c3421',.9,.35,8); fire=solid('fuego','#ff8a2a',.5,emit=30 if NIGHT else 2); fx,ff=-4.1,.645
T([ob([tube([(math.cos(a)*.35,math.sin(a)*.35,.03),(0,0,.3)],.05,6) for a in np.arange(6)*1.05],wd),ob([(ico(2)[0]*np.array([.12,.12,.24])+np.array([0,0,.26]),ico(2)[1])],fire)],fx,ff,0,1,0)
for a in np.arange(9)*.7: place(RK[int(a*3)%7],fx+.52*math.cos(a),-ff*L+.52*math.sin(a),H1(fx,-ff*L)+.05,a,.13)
lamp(fx,ff,H1(fx,-ff*L)+.75,170,.2,(1,.5,.18))
finish(day=dict(sun=6.0,elev=30,amb=.55,col=(1,.80,.56)),dexp=.12,nexp=1.05)

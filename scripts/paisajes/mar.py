from base import *
sx=lambda y:-5.75+.55*np.sin(TAU*y/L*2+1)+.28*np.sin(TAU*y/L*7)
def sd(x,y): return x-sx(y)+.5*(fbm(x,y,.35,7,3)-.5)      # >0 arena, <0 mar
def h(x,y):
    s=sd(x,y); d=road_d(x,y); dune=np.clip((x-3.2)/4,0,1)*(.25+1.5*fbm(x,y,.13,11,4))*np.clip((d-1.7)/2.2,0,1)
    return np.clip(s*.075,-1.6,.32)+dune+(fbm(x,y,1.1,31,3)-.5)*.13*np.clip(s,0,1)*np.clip((d-.6),.2,1)
E.h=h
def masks(x,y):
    s=sd(x,y); return x*0,np.clip((x-4.6+3*(fbm(x,y,.2,51,3)-.5))/2.5,0,1)*.8,np.clip((1.05-s)/.7,0,1)
ground(h,masks,([(.3,'#cdb487'),(.55,'#e0cba0'),(.75,'#efdfbb')],[(.3,'#b9a472'),(.7,'#d9c596')],[(.3,'#e0cba0'),(.7,'#efdfbb')],[(.3,'#8d7650'),(.7,'#ab9368')]),bump=.42,sc=(1.4,9,5))
# mar: color por profundidad y espuma en líneas
nx=150;ny=1480; xs=np.linspace(-16,-3.5,nx); ys=np.linspace(12,-L-12,ny); X,Y=[q.ravel() for q in np.meshgrid(xs,ys)]; s=-sd(X,Y); n1=fbm(X,Y,.7,101,4); n2=fbm(X,Y,2.2,111,3)
fo=np.zeros_like(X)
for c0,wd,a in ((-.12,.13,1),(.55,.13,.75),(1.75,.15,.8),(3.3,.15,.55)): u=s-c0-.9*(n1-.5); fo=np.maximum(fo,a*np.exp(-(u/wd)**2)*np.clip((fbm(X,Y,.22,121+int(c0*9),2)-.3)*4,0 if c0>0 else .8,1)); fo=np.maximum(fo,a*.55*np.clip(1-u/1.0,0,1)*(u>0)*np.clip((n2-.5)*6,0,1)*(c0>0))
wz=-.015+.10*np.sin(s*3.6+4*n1)*np.clip(s/3,0,1)
i=np.arange((ny-1)*nx).reshape(ny-1,nx)[:,:-1].ravel(); F=np.stack([i,i+nx,i+nx+1,i+1],1); c=TAU/L
def sea(nt):
    A=lambda q:N(nt,'ShaderNodeAttribute',attribute_name=q).outputs; pc=A('pc')['Vector']; n=N(nt,'ShaderNodeTexNoise',_Vector=pc,_Scale=2.6,_Detail=5).outputs[0]; b=N(nt,'ShaderNodeBump',_Strength=.45,_Distance=.07,_Height=n)
    dp=N(nt,'ShaderNodeMath',operation='ADD',_0=A('dep')['Fac']); m=N(nt,'ShaderNodeMath',operation='MULTIPLY_ADD',_0=n,_1=.25,_2=-.125); link(nt,m.outputs[0],dp.inputs[1])
    col=ramp(nt,dp.outputs[0],[(0,rgb('#a9c9ae')),(.1,rgb('#6fc0b4')),(.35,rgb('#2f9ca6')),(.7,rgb('#14708c')),(1,rgb('#0d5273'))]); q=N(nt,'ShaderNodeBsdfPrincipled',_Roughness=.08); link(nt,col,q.inputs['Base Color']); link(nt,b.outputs[0],q.inputs['Normal'])
    f=N(nt,'ShaderNodeBsdfDiffuse'); f.inputs[0].default_value=(.93,.96,.95,1); g=N(nt,'ShaderNodeMath',operation='SUBTRACT',_0=A('foam')['Fac']); k=N(nt,'ShaderNodeMath',operation='MULTIPLY',_1=.35); link(nt,N(nt,'ShaderNodeTexNoise',_Vector=pc,_Scale=9,_Detail=4).outputs[0],k.inputs[0]); link(nt,k.outputs[0],g.inputs[1]); r=ramp(nt,g.outputs[0],[(.18,(0,0,0)),(.5,(1,1,1))])
    x=N(nt,'ShaderNodeMixShader',_1=q.outputs[0],_2=f.outputs[0]); link(nt,r,x.inputs[0]); return x.outputs[0]
mesh('mar',np.stack([X,Y,wz],1),F,mat('mar',sea),{'pc':('FLOAT_VECTOR',np.stack([X,np.cos(Y*c)/c,np.sin(Y*c)/c],1)),'foam':('FLOAT',fo),'dep':('FLOAT',np.clip(s/5.5,0,1))},smooth=True)
# pasarela de madera
wdm=[solid('tabla%d'%k,c_,.85,.3,7,bump=.6) for k,c_ in enumerate(('#a58a68','#b59b78','#927858','#c0a88a'))]
arc=[];yy=np.linspace(0,-L,6000); xx=road_x(yy); ds=np.r_[0,np.cumsum(np.hypot(np.diff(xx),np.diff(yy)))]; npl=int(ds[-1]/.27); st=np.linspace(0,ds[-1],npl,endpoint=False); py=np.interp(st,ds,yy); px=road_x(py); an=np.arctan((road_x(py+.05)-road_x(py-.05))/.1)
pl=coll('tablas',[ob([box((0,0,0),(2.25+.12*rs.rand(),.225,.09))],wdm[k%4],bevel=.012) for k in range(8)])
hz=.42
X_,Y_,A_=wrap(px,py,an,m=12); q=len(X_); scatter('tab',np.stack([X_,Y_,X_*0+hz],1),np.stack([rs.normal(size=q)*.012,rs.normal(size=q)*.006,-A_+rs.normal(size=q)*.012],1),np.ones(q),rs.randint(8,size=q),rs.rand(q),pl)
for off in (-.95,.95):
    ys_=np.linspace(12,-L-12,900); v,f=tube([(road_x(y)+off,y,hz-.12) for y in ys_],.09,6); mesh('viga',v,f,wdm[2],smooth=True)
post=ob([tube([(0,0,-.5),(0,0,.85)],.065,8)],wdm[2]); rope=solid('soga','#e4d6b4',.9)
k=0; prev=None
for y in np.arange(0,-L,-2.4*1.0)[:int(L/2.4)]: 
    for sg in (-1,1): place(post,road_x(y)+sg*1.22,y,hz,k)
    k+=1
# pasto de duna, plantas
gr=foliage('duna',['#7e8a4a','#a5a65a','#cdbf7c','#e6d9a6'],.4); du=coll('duna',[tuft(k,.62,30,.2,.013,.9,gr) for k in range(6)]); gv=foliage('suc',['#3f6a35','#5f8c40','#8fae55'],.25,.4); sv=coll('suc',[tuft(40+k,.17,26,.3,.03,1.2,gv) for k in range(5)])
land=lambda x,y:(road_d(x,y)>1.5)*(sd(x,y)>1.6)
go('duna_',26000,lambda x,y:land(x,y)*np.clip((x-3.6)/3.5,0,1)*np.clip((fbm(x,y,.25,71,4)-.36)*4,0,1),du,6,.7,1.5)
go('suelta',2600,lambda x,y:land(x,y)*(x<4)*np.clip((fbm(x,y,.3,73,4)-.58)*9,0,1),du,6,.6,1.1)
go('suc_',26000,lambda x,y:land(x,y)*np.clip((x-2.5)/3,0,1)*np.clip((fbm(x,y,.22,75,4)-.55)*9,0,1),sv,5,.8,1.8)
flowers(5000,lambda x,y:land(x,y)*(x>3)*np.clip((fbm(x,y,.22,75,4)-.57)*9,0,1),(('#d85ba6',.2),('#f6cf3a',.2)))
rk=solid('piedra','#5a5650',.9,.5,2.6,bump=1); RK=[rock('r',k,rk,(1,.85,.7)) for k in range(7)]; rc=coll('piedra',RK)
sh=solid('caracol','#f3e6d6',.6); shp=solid('caracol2','#d9a58c',.6); cc=coll('car',[ob([tr((ico(2)[0]*np.array([1,.7,.45]),ico(2)[1]))],m,True) for m in (sh,shp)])
go('car_',2600,lambda x,y:np.exp(-((sd(x,y)-.9)/.6)**2)*.8,cc,2,.035,.085,tl=1)
def rocks(x,f,s,n,q0):
    r=np.random.RandomState(q0)
    for j in range(n): a=r.rand()*TAU; q=s*(1 if j==0 else .3+.5*r.rand()); ox,oy=(0,0) if j==0 else (math.cos(a)*s*1.2,math.sin(a)*s*1.4); y=-f*L+oy; place(RK[(q0+j)%7],x+ox,y,max(-.35,H1(x+ox,y))+q*.1,r.rand()*6,q)
rocks(-7.4,.60,1.4,11,1); rocks(-8.9,.635,1.1,8,2); rocks(-6.3,.075,.7,5,3)
P1=palm(1,5.6,22,2.3,.9,('#3f6a2f','#6a9440','#a5bb62'),'#8b7657',down=1.15); P2=palm(2,4.3,20,2.1,1.2,('#3f6a2f','#6a9440','#a5bb62'),'#8b7657',down=1.15)
for x,f,r,s,p in ((7.4,.05,2.6,1,P1),(9.2,.075,1,.95,P2),(8.6,.27,3.5,1,P1),(7.2,.30,3,.95,P2),(8.8,.47,2,1,P2),(9.5,.62,3,1,P1),(6.9,.90,3.3,1,P1),(8.8,.925,.5,1,P2),(-.3,.445,2.9,.9,P2)): T(p,x,f,r,s)
# faro
wm_=solid('cal','#f4efe4',.7,.05,3); rd_=solid('rojo','#b5382a',.55,.1,4); gl=solid('luz','#ffdf8a',.2,emit=40 if NIGHT else 0); dk=solid('hierro','#2e3436',.5)
R_=lambda z:1.05-.09*z
T([ob([tube([(0,0,-.5),(0,0,1.2)],[R_(0),R_(1.2)],36),tube([(0,0,2.3),(0,0,3.4)],[R_(2.3),R_(3.4)],36),tube([(0,0,4.5),(0,0,5.4)],[R_(4.5),R_(5.4)],36)],wm_,True),ob([tube([(0,0,1.2),(0,0,2.3)],[R_(1.2),R_(2.3)],36),tube([(0,0,3.4),(0,0,4.5)],[R_(3.4),R_(4.5)],36),tube([(0,0,6.35),(0,0,6.95)],[.62,.04],24)],rd_,True),ob([tube([(0,0,5.4),(0,0,5.52)],.85,30)]+[tube([(.8*math.cos(a),.8*math.sin(a),5.5),(.8*math.cos(a),.8*math.sin(a),5.9)],.02,4) for a in np.arange(16)*TAU/16],dk),ob([tube([(0,0,5.5),(0,0,6.35)],.42,20)],gl,True),ob([box((0,-R_(.5),.55),(.5,.1,1.1)),box((0,-R_(2.8),2.85),(.25,.08,.4)),box((0,-R_(4.9),4.9),(.22,.08,.35))],dk)],7.9,.775,0,1.0)
lamp(7.9,.775,H1(7.9,-.775*L)+6.0,900,.4,(1,.80,.45)); lamp(7.9,.775,H1(7.9,-.775*L)+3,120,.3,(1,.7,.4),-2.6)
# muelle
jy=-.20*L; jx0=-3.2; dock=[box((x,0,0),(.23,1.7,.08)) for x in np.arange(-13,-4.6,.27)]; o=ob(dock,wdm[1],bevel=.012); place(o,0,jy,.62)
place(ob([tube([(x,sg*.8,-1.4),(x,sg*.8,1.05)],.1,8) for x in np.arange(-12.6,-4.4,1.6) for sg in (-1,1)]+[box((-8.8,sg*.72,-.1),(8.6,.12,.14)) for sg in (-1,1)],wdm[2]),0,jy,.62)
place(ob([box((-4.35,0,-.12),(.9,1.5,.07)),box((-3.75,0,-.24),(.6,1.5,.07))],wdm[1]),0,jy,.62); lamp(-8.6,.2,2.4,60,.12); lamp(-5.4,.2,2.4,60,.12)
lp=[ob([tube([(0,0,0),(0,0,2.2)],.035,6)],dk),ob([(ico(2)[0]*.13+np.array([0,0,2.25]),ico(2)[1])],gl,True)]
for x in (-8.6,-5.4): place_all(lp,x,jy+.8,.62)
# veleros y bote
def hull(lg,w,hh,m,m2):
    V=[];F=[];n=16
    for i in range(n+1):
        t=i/n; b=w*math.sin(math.pi*min(1,t*.62+.38))**.8*(1 if t<.98 else .1); x=lg*(t-.45); V+=[(x,-b,hh),(x,-b*.62,-.1),(x,b*.62,-.1),(x,b,hh)]
    for i in range(n): F+=[(i*4+j,(i+1)*4+j,(i+1)*4+j+1,i*4+j+1) for j in range(3)]
    dv=[(V[i*4][0],V[i*4][1]*.93,hh-.06) for i in range(n+1)]+[(V[i*4][0],-V[i*4][1]*.93,hh-.06) for i in range(n,-1,-1)]
    return [ob([(V,F+[(0,1,2,3)])],m),mesh('d',dv,[tuple(range(len(dv)))],m2,link=False)]
sail=solid('vela','#fbf6ea',.8); hb=solid('azul','#23506e',.35)
def crv(P0,P1,P2,bul):
    n=10;V=[];F=[]
    for i in range(n+1):
        for j in range(n+1): u=i/n; v=j/n*(1); a=np.array(P0)*(1-u)+np.array(P1)*u; b=np.array(P0)*(1-u)+np.array(P2)*u; p=a*(1-v)+b*v; p=p+np.array([0,bul*math.sin(math.pi*v)*math.sin(math.pi*u*.9),0]); V.append(p)
    return V,[(i*(n+1)+j,(i+1)*(n+1)+j,(i+1)*(n+1)+j+1,i*(n+1)+j+1) for i in range(n) for j in range(n)]
yat=hull(4.4,.72,.5,wm_,wdm[1])+[ob([tube([(.2,0,.4),(.2,0,5.0)],.04,6),tube([(.2,0,1.0),(-1.7,.25,1.0)],.035,6)],dk),ob([crv((.15,0,4.9),(.15,0,1.05),(-1.65,.25,1.05),.3),crv((.3,0,4.6),(2.2,0,.6),(.35,.2,.8),.3)],sail,True),ob([box((-.1,0,.55),(1.3,.7,.3))],wm_,bevel=.08)]
place_all(yat,-9.0,-.375*L,.05,1.1,1.0); place_all(yat,-9.6,-.87*L,.05,2.0,.95)
bote=hull(2.5,.55,.42,hb,wdm[3])+[ob([box((x,0,.38),(.22,.95,.05)) for x in (-.5,.3)],wdm[1])]
place_all(bote,-7.5,-.232*L,.02,.25,1); place_all(bote,-3.1,-.70*L,H1(-3.1,-.70*L)+.05,.9,1)
# sombrillas, toallas, tablas, banderas
def umb(c1,c2):
    k=16;out=[]
    for z,m in ((0,c1),(1,c2)):
        V=[];F=[]
        for i in range(z,k,2):
            b=len(V); a0,a1=TAU*i/k,TAU*(i+1)/k; V+=[(0,0,2.1)]+[(r*math.cos(a),r*math.sin(a),2.1-.5*(r/1.25)**2) for r in (.6,1.25) for a in (a0,a1)]; F+=[(b,b+1,b+2),(b+1,b+3,b+4,b+2)]
        out.append(mesh('u',V,F,m,link=False))
    return out+[ob([tube([(0,0,0),(0,0,2.15)],.03,6)],wm_)]
co={k:solid('t'+k,v,.75) for k,v in dict(r='#d8452f',a='#f2c230',b='#2f7f9f',w='#f7f1e4',v='#4d9a72',n='#ef8a3c').items()}
tw=lambda m,m2:[ob([box((0,0,.03),(.8,1.7,.03))],m),ob([box((0,y,.048),(.8,.16,.01)) for y in (-.6,-.2,.2,.6)],m2)]
U=[umb(co['r'],co['w']),umb(co['b'],co['w']),umb(co['a'],co['w']),umb(co['v'],co['w'])]
for k,(x,f) in enumerate(((-2.4,.125),(-1.2,.155),(-1.0,.395),(-3.0,.345),(-2.2,.655),(-1.4,.94),(-2.9,.915))):
    if rd(x,-f*L)>1.9: T(U[k%4],x,f,k,.95,0); T(tw(co['rbavn'[k%5]],co['w']),x+.9,f+.012,.3-k*.2,1,.02); 
surf=lambda m:[ob([tr((ico(4)[0]*np.array([.27,1.05,.045])*np.stack([1-.25*ico(4)[0][:,1]**2]*1+[np.ones(len(ico(4)[0]))]*2,1),ico(4)[1]))],m,True)]
for x,f,m,r in ((-3.9,.13,'n',.3),(-3.4,.136,'w',.5),(-3.7,.335,'b',-.4),(-3.6,.93,'a',.7)): T(surf(co[m]),x,f,r,1,.07)
for x,f in ((-4.2,.105),(-4.3,.165)): T([ob([tube([(0,0,0),(0,0,2.2)],.03,6)],dk),ob([crv((0,0,2.2),(0,0,1.75),(1.0,.1,1.75),.08),([(0,0,1.75),(1,.1,1.75),(1,.1,2.2),(0,0,2.2)],[(0,1,2,3)])],co['r']),ob([([(0,-.01,1.3),(1,.09,1.3),(1,.09,1.75),(0,-.01,1.75)],[(0,1,2,3)])],co['a'])],x,f,.1,1,0)
# puesto de guardavidas
T([ob([tube([(a,b,0),(a*.8,b*.8,1.6)],.06,6) for a in(-.8,.8) for b in(-.7,.7)]+[box((0,0,1.6),(1.7,1.5,.1))],wdm[1]),ob([box((0,.15,2.15),(1.3,1.0,1.0))],co['a'],bevel=.03),ob([box((0,0,2.75),(1.8,1.7,.12))],co['r'],bevel=.04),ob([box((0,-.36,2.2),(.9,.04,.5))],dk)],-2.5,.56,.15,1.1,0)
finish(day=dict(sun=5.4,elev=38,amb=.7,col=(1,.90,.74)),dexp=0,nexp=.05)

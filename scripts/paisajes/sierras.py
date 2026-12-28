from base import *
cx=lambda y:-7.1+1.15*np.sin(TAU*y/L*3+.6)+.5*np.sin(TAU*y/L*7)
def cd(x,y): return np.abs(x-cx(y))/(1.0+.35*np.sin(TAU*y/L*5)+.5*(fbm(x,y,.8,7,3)-.5))
def h(x,y):
    d=road_d(x,y); q=(fbm(x,y,.11,11,5)-.45)*3.4*np.clip((d-1.6)/4,0,1)+(fbm(x,y,.9,31,3)-.5)*.2+rut(d); c=cd(x,y); q=np.where(q<-.12,-.12+(q+.12)*.12,q); return q*np.clip((c-.9)/1.6,0,1)-.75*np.clip(1.3-c,0,1)**.7
E.h=h
def rmask0(x,y): e=fbm(x,y,1.1,41,4); return np.clip((1.12+(e-.5)*1.5-road_d(x,y))/.35,0,1)
def masks(x,y):
    d=road_d(x,y); e=fbm(x,y,1.1,41,4); mid=np.exp(-(d/.24)**2)*(e>.5)*.6; bare=np.clip((fbm(x,y,.33,61,4)-.6)*8,0,1)
    return np.clip(rmask0(x,y)-mid,0,1),np.clip((fbm(x,y,.13,51,4)-.36)*4,0,1),np.maximum(np.clip((1.75-cd(x,y))/.35,0,1),bare*.8)
ground(h,masks,([(.3,'#4d5a26'),(.7,'#7c8240')],[(.3,'#857539'),(.7,'#b49c58')],[(.3,'#7d6a55'),(.55,'#a89277'),(.75,'#cdbb9f')],[(.3,'#5d5850'),(.7,'#98917f')]))
def wm(nt):
    pc=N(nt,'ShaderNodeTexCoord').outputs['Object']; mp=N(nt,'ShaderNodeMapping',_Vector=pc); mp.inputs['Scale'].default_value=(3,1.1,1); n=N(nt,'ShaderNodeTexNoise',_Vector=mp.outputs[0],_Scale=2.2,_Detail=5).outputs[0]; b=N(nt,'ShaderNodeBump',_Strength=.35,_Distance=.05,_Height=n)
    q=N(nt,'ShaderNodeBsdfPrincipled',_Roughness=.06); link(nt,ramp(nt,n,[(.3,rgb('#16282a')),(.52,rgb('#27494a')),(.68,rgb('#4c7472')),(.78,rgb('#cfdcd6'))]),q.inputs['Base Color']); link(nt,b.outputs[0],q.inputs['Normal']); return q.outputs[0]
place(mesh('agua',[(-3.4,-L/2,0),(3.4,-L/2,0),(3.4,L/2,0),(-3.4,L/2,0)],[(0,1,2,3)],mat('agua',wm),link=False),-7.1,-L/2,-.3,m=L)
gr=foliage('pasto',['#4a6424','#76883a','#a39c4c','#c4ad62','#dcc98c'],.3); al=foliage('alto',['#94884a','#c4a860','#e6d29a'],.38)
short=coll('corto',[tuft(k,.24,18,.17,.017,.7,gr) for k in range(6)]); tall=coll('alto',[tuft(20+k,.8,30,.2,.014,.75,al) for k in range(5)])
def gm_(x,y): return (1-rmask0(x,y))*(cd(x,y)>1.45)*(1-.8*np.clip((fbm(x,y,.33,61,4)-.6)*8,0,1))
go('corto_',210000,gm_,short,6,.7,1.5,lambda x,y:.15+.7*np.clip((fbm(x,y,.13,51,4)-.36)*3,0,1))
go('alto_',26000,lambda x,y:gm_(x,y)*(road_d(x,y)>1.6)*np.clip((fbm(x,y,.25,71,4)-.48)*6,0,1),tall,5,.7,1.4)
flowers(12000,lambda x,y:gm_(x,y)*np.clip((fbm(x,y,.28,81,3)-.58)*8,0,1),(('#e8a0c0',.28),('#f6d13a',.3),('#fbf4e6',.26)))
# granito con líquenes
def gran(nt):
    t=N(nt,'ShaderNodeTexCoord').outputs['Object']; n=N(nt,'ShaderNodeTexNoise',_Vector=t,_Scale=2.4,_Detail=8,_Roughness=.7).outputs[0]; f=N(nt,'ShaderNodeTexNoise',_Vector=t,_Scale=30,_Detail=3).outputs[0]; l=N(nt,'ShaderNodeTexNoise',_Vector=t,_Scale=3.3,_Detail=6).outputs[0]
    c=ramp(nt,n,[(.3,rgb('#3f3e3a')),(.5,rgb('#77736a')),(.7,rgb('#a19b8d'))]); c=mixc(nt,ramp(nt,l,[(.56,(0,0,0)),(.62,(.8,)*3)]),c,ramp(nt,f,[(.3,rgb('#8a9152')),(.7,rgb('#c9a84a'))]))
    ad=N(nt,'ShaderNodeMath',operation='ADD',_0=n,_1=f); b=N(nt,'ShaderNodeBump',_Strength=1,_Distance=.12,_Height=ad.outputs[0]); q=N(nt,'ShaderNodeBsdfPrincipled',_Roughness=.92); link(nt,c,q.inputs['Base Color']); link(nt,b.outputs[0],q.inputs['Normal']); return q.outputs[0]
rk=mat('granito',gran); RK=[rock('r',k,rk,(1,.8,.7)) for k in range(8)]; rc=coll('piedra',RK)
go('piedras',2600,lambda x,y:(road_d(x,y)>1.3)*np.clip((fbm(x,y,.2,91,3)-.45)*5,0,1),rc,8,.08,.6,tl=1,pw=4)
go('orilla',9000,lambda x,y:np.exp(-((cd(x,y)-1.35)/.3)**2)*.7,rc,8,.06,.34,tl=1.5,pw=2.5)
go('canto',9000,lambda x,y:(road_d(x,y)<1.6)*.8,rc,8,.018,.065,tl=2,pw=3)
def outcrop(x,f,s,n,sd):
    r=np.random.RandomState(sd)
    for j in range(n):
        a=r.rand()*TAU; q=s*(1 if j==0 else .35+.45*r.rand()); ox,oy=(0,0) if j==0 else (math.cos(a)*s*1.15,math.sin(a)*s*1.3); y=-f*L+oy
        if rd(x+ox,y)>1.2+q*.9: place(RK[(sd+j)%8],x+ox,y,H1(x+ox,y)+q*.12,r.rand()*6,q)
outcrop(7.6,.06,1.7,7,1); outcrop(-3.2,.115,1.0,4,2); outcrop(7.4,.335,2.1,9,3); outcrop(3.6,.47,1.1,5,4); outcrop(8.2,.655,1.8,8,5); outcrop(-3.0,.62,1.1,5,6); outcrop(7.8,.93,1.5,6,7); outcrop(-10,.38,1.4,5,8)
P1=palm(1,5.2,26,2.1,.3,('#50684a','#7f9876','#b3c2a0')); P2=palm(2,3.9,24,1.9,.7,('#50684a','#86a07a','#b9c7a6'))
for x,f,r,s,p in ((6.6,.155,0,1,P1),(8.6,.175,2,1.05,P2),(7.1,.195,4,.85,P2),(-4.0,.255,1,.85,P2),(-9.9,.13,3,1,P1),(6.4,.54,5,1,P1),(8.3,.565,1,.9,P2),(-9.8,.70,2,1,P1),(-4.3,.885,3,.85,P2),(9.3,.80,3,1.05,P1),(-10,.96,1,.9,P2)): T(p,x,f,r,s)
bk=solid('corteza','#5e5145',.95,.4,7,bump=1); lf=foliage('hoja',['#26401c','#40602a','#67803a','#96a050'],.3,.5); shb=tree(21,bk,lf,1.6,1.3,.07,3,.35,3000,.12,.3,3,.8,.34); cor=tree(9,bk,lf,3.2,2.4,.2,2,.34,8000,.13,.2,4,.8,.5)
T(cor,8.9,.44,1,1); T(cor,-9.9,.52,2,1); T(cor,9.2,.255,2,.95)
for k in range(30):
    x=rs.choice([-1,1])*rs.uniform(3,11); f=rs.rand(); y=-f*L
    if rd(x,y)>2.6 and float(cd(np.array([x]),np.array([y]))[0])>1.9: T(shb,x,f,k,.45+.55*rs.rand())
# corral de piedra
for k in range(46):
    a=k/46*TAU*.88+.5; x=7.6+2.1*math.cos(a); y=-.735*L+2.5*math.sin(a)
    for z in (0,.28,.5): place(RK[(k+int(z*9))%8],x+rs.normal()*.05,y+rs.normal()*.05,H1(7.6,-.735*L)+z+.05,rs.rand()*6,.27-.1*z)
# carpa y fogón
tl=solid('lona','#cf6a35',.7,.12,5); tl2=solid('lona2','#f0dfba',.7); a_,b_,c_=1.5,1.15,1.35
carpa=[ob([([(-a_,-b_,0),(a_,-b_,0),(a_,0,c_),(-a_,0,c_)],[(0,1,2,3)]),([(-a_,b_,0),(-a_,0,c_),(a_,0,c_),(a_,b_,0)],[(0,1,2,3)])],tl),ob([([(-a_,-b_,0),(-a_,0,c_),(-a_,b_,0)],[(0,1,2)]),([(a_,-b_,0),(a_,b_,0),(a_,0,c_)],[(0,1,2)])],tl2)]
T(carpa,-.6,.41,-.35,1.05,0)
wd=solid('leña','#5c4029',.9,.35,8); fire=solid('fuego','#ff8a2a',.5,emit=30 if NIGHT else 2)
fx,ff=-.3,.443; fz=H1(fx,-ff*L); T([ob([tube([(math.cos(a)*.35,math.sin(a)*.35,.03),(0,0,.3)],.05,6) for a in np.arange(6)*1.05],wd),ob([(ico(2)[0]*np.array([.12,.12,.24])+np.array([0,0,.26]),ico(2)[1])],fire)],fx,ff,0,1,0)
for a in np.arange(9)*.7: place(RK[int(a*3)%8],fx+.52*math.cos(a),-ff*L+.52*math.sin(a),fz+.05,a,.13)
lamp(fx,ff,fz+.75,170,.2,(1,.5,.18)); lamp(-.6,.41,H1(-.6,-.41*L)+.6,25,.2)
finish()

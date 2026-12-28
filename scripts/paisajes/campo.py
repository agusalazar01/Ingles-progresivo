import sys,time; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from kit import *
T0=time.time(); S=reset(); rs=np.random.RandomState(5)
POND=(-7.3,-.215*L,3.3,5.2)   # tajamar
def pond_d(x,y):
    a=np.arctan2(y-POND[1],x-POND[0]); k=1+.13*np.sin(3*a+1)+.08*np.sin(5*a)
    return np.sqrt(((x-POND[0])/POND[2])**2+((y-POND[1])/POND[3])**2)/k
def height(x,y):
    d=road_d(x,y); h=(fbm(x,y,.09,11,4)-.5)*2.1*np.clip((d-1.6)/3.5,0,1)+(fbm(x,y,.9,31,3)-.5)*.16
    h=h-.07*np.exp(-((d-.48)/.2)**2)+.05*np.exp(-(d/.2)**2)
    p=pond_d(x,y); return h*np.clip((p-.9)/.8,0,1)-1.1*np.clip(1.12-p,0,1)**.8
# terreno
nx=330; ny=1480; xs=np.linspace(-16,16,nx); ys=np.linspace(12,-L-12,ny); X,Y=[q.ravel() for q in np.meshgrid(xs,ys)]
Z=height(X,Y); d=road_d(X,Y); p=pond_d(X,Y); e=fbm(X,Y,1.1,41,4)
road=np.clip((1.18+(e-.5)*1.5-d)/.35,0,1); mid=np.exp(-(d/.24)**2)*(e>.47)*.75
dry=np.clip((fbm(X,Y,.13,51,4)-.42)*4,0,1); bare=np.clip((fbm(X,Y,.35,61,4)-.63)*8,0,1); mud=np.clip((1.3-p)/.25,0,1)
r1=np.clip(road-mid,0,1)
i=np.arange((ny-1)*nx).reshape(ny-1,nx)[:,:-1].ravel(); F=np.stack([i,i+nx,i+nx+1,i+1],1); c=2*math.pi/L
def gm(nt):
    A=lambda n:N(nt,'ShaderNodeAttribute',attribute_name=n); pc=A('pc').outputs['Vector']; m=A('mk').outputs['Vector']; sp=N(nt,'ShaderNodeSeparateXYZ',_0=m)
    n1=N(nt,'ShaderNodeTexNoise',_Vector=pc,_Scale=2.2,_Detail=8,_Roughness=.62).outputs[0]; n2=N(nt,'ShaderNodeTexNoise',_Vector=pc,_Scale=14,_Detail=5,_Roughness=.6).outputs[0]
    v=N(nt,'ShaderNodeTexVoronoi',_Vector=pc,_Scale=9).outputs[0]
    g1=ramp(nt,n1,[(.3,rgb('#3f5a22')),(.55,rgb('#5f7a30')),(.75,rgb('#7d8f3e'))]); g2=ramp(nt,n1,[(.3,rgb('#8a7a3c')),(.7,rgb('#b8a35a'))]); s=ramp(nt,n2,[(.3,rgb('#8e6238')),(.55,rgb('#b98b57')),(.75,rgb('#d8b27e'))]); md=ramp(nt,n2,[(.3,rgb('#4a3522')),(.7,rgb('#6d5135'))])
    def mix(f,a,b): q=N(nt,'ShaderNodeMix',data_type='RGBA'); nt.links.new(f,q.inputs[0]); nt.links.new(a,q.inputs[6]); nt.links.new(b,q.inputs[7]); return q.outputs[2]
    col=mix(sp.outputs[1],g1,g2); col=mix(sp.outputs[0],col,s); col=mix(sp.outputs[2],col,md)
    ad=N(nt,'ShaderNodeMath',operation='ADD',_0=n2,_1=v); bp=N(nt,'ShaderNodeBump',_Strength=.55,_Distance=.09,_Height=ad.outputs[0])
    b=N(nt,'ShaderNodeBsdfPrincipled',_Roughness=.93); nt.links.new(col,b.inputs['Base Color']); nt.links.new(bp.outputs[0],b.inputs['Normal']); return b.outputs[0]
mesh('suelo',np.stack([X,Y,Z],1),F,mat('suelo',gm),{'pc':('FLOAT_VECTOR',np.stack([X,np.cos(Y*c)/c,np.sin(Y*c)/c],1)),'mk':('FLOAT_VECTOR',np.stack([np.clip(r1+bare*.7,0,1),dry,mud],1))},smooth=True)
# agua
def wm(nt):
    pc=N(nt,'ShaderNodeTexCoord').outputs['Object']; n=N(nt,'ShaderNodeTexNoise',_Vector=pc,_Scale=3.2,_Detail=3).outputs[0]; b=N(nt,'ShaderNodeBump',_Strength=.35,_Distance=.06,_Height=n)
    q=N(nt,'ShaderNodeBsdfPrincipled',_Roughness=.05,_IOR=1.33); s_=N(nt,'ShaderNodeTexNoise',_Vector=pc,_Scale=.35,_Detail=4).outputs[0]; nt.links.new(ramp(nt,s_,[(.35,rgb('#1c3a38')),(.6,rgb('#2f5f63')),(.72,rgb('#6fa3ad'))]),q.inputs['Base Color']); q.inputs['Specular IOR Level'].default_value=.9; nt.links.new(b.outputs[0],q.inputs['Normal']); return q.outputs[0]
w=mesh('agua',[(-5,-7,0),(5,-7,0),(5,7,0),(-5,7,0)],[(0,1,2,3)],mat('agua',wm),link=False); place(w,POND[0],POND[1],-.17)
# pasto
gr=foliage('pasto',['#3d6420','#5f8a2d','#87a63c','#b5ae54','#d2bd70'],.3); al=foliage('alto',['#6e7f35','#a5994c','#d6c17c'],.35)
short=coll('corto',[tuft(k,.24,18,.17,.017,.7,gr) for k in range(6)]); tall=coll('alto',[tuft(20+k,.72,22,.22,.016,.55,al) for k in range(5)])
def spread(n,mask,m=8):
    x=rs.uniform(-15,15,n); y=-rs.rand(n)*L; k=rs.rand(n)<mask(x,y); return wrap(x[k],y[k],m=m)
def go(name,n,mask,cl,k,s0,s1,tint,zoff=0,tl=.25):
    x,y=spread(n,mask); q=len(x); z=height(x,y)+zoff; scatter(name,np.stack([x,y,z],1),np.stack([rs.normal(size=q)*tl*.5,rs.normal(size=q)*tl*.5,rs.rand(q)*6.28],1),s0+(s1-s0)*rs.rand(q)**1.5,rs.randint(k,size=q),np.clip(tint(x,y)+rs.normal(size=q)*.09,0,1),cl); print(name,q)
def rmask(x,y):
    d=road_d(x,y); e=fbm(x,y,1.1,41,4); r=np.clip((1.1+(e-.5)*1.5-d)/.3,0,1); return (1-r)*(pond_d(x,y)>1.12)*(1-.75*np.clip((fbm(x,y,.35,61,4)-.63)*8,0,1))
D=float(sys.argv[3]) if len(sys.argv)>3 else 1
go('corto_',int(230000*D),lambda x,y:rmask(x,y),short,6,.75,1.6,lambda x,y:.12+.62*np.clip((fbm(x,y,.13,51,4)-.38)*3,0,1))
go('medio_',int(16000*D),lambda x,y:(road_d(x,y)<.3)*(fbm(x,y,1.1,41,4)>.5)*(fbm(x,y,2.1,43,2)>.45),short,6,.45,.8,lambda x,y:x*0+.35)
go('alto_',int(34000*D),lambda x,y:rmask(x,y)*(road_d(x,y)>1.7)*np.clip((fbm(x,y,.22,71,4)-.5)*7,0,1),tall,5,.7,1.35,lambda x,y:.2+.6*fbm(x,y,.13,51,4))
go('juncos',int(60000*D),lambda x,y:np.exp(-((pond_d(x,y)-1.1)/.09)**2)*.8,tall,5,1.0,1.9,lambda x,y:x*0+.1)
# flores
def flower(c1,c2,h):
    V=[];F=[];st=tube([(0,0,0),(.01,0,h*.6),(.03,0,h)],.008,4); 
    k=8; P_=[(0.03,0,h+.012)]; 
    for j in range(k*2): a=math.pi*j/k; r=.075 if j%2 else .03; P_.append((.03+math.cos(a)*r,math.sin(a)*r,h+(.02 if j%2 else 0)))
    f=[(0,1+j,1+(j+1)%(2*k)) for j in range(2*k)]; o=mesh('f',P_,f,solid('fl'+c1,c1,.6),link=False); return o
fl=[flower(c,'',h) for c,h in (('#f6d13a',.3),('#fbf4e6',.26),('#9a5fc4',.36),('#e8743c',.3))]; fc=coll('flor',fl)
x,y=spread(17000,lambda x,y:rmask(x,y)*np.clip((fbm(x,y,.28,81,3)-.58)*8,0,1)); q=len(x)
scatter('flores',np.stack([x,y,height(x,y)+.04],1),np.stack([rs.normal(size=q)*.2-.25,rs.normal(size=q)*.2,rs.rand(q)*6],1),.6+rs.rand(q)*.65,np.clip((fbm(x,y,.12,83,2)*8-2+rs.normal(size=q)*.5),0,3).astype(int),rs.rand(q),fc)
# camalotes
pd=[]
for k in range(4):
    n=14; pd.append(mesh('h',[(0,0,.02)]+[(math.cos(a)*.17,math.sin(a)*.17,.03+.012*math.sin(3*a)) for a in np.linspace(.25,6.1,n)],[(0,i+1,i+2) for i in range(n-1)],foliage('cam%d'%k,['#2f5a24','#5d8a34','#8fae4a'],.2,.35),{'occ':('FLOAT',np.ones(n+1))},link=False))
x,y=spread(9000,lambda x,y:(pond_d(x,y)<.93)*np.clip((fbm(x,y,.6,95,3)-.53)*9,0,1)); q=len(x); scatter('camalotes',np.stack([x,y,x*0-.16],1),np.stack([x*0,x*0,rs.rand(q)*6],1),.6+rs.rand(q)*.9,rs.randint(4,size=q),rs.rand(q),coll('camalote',pd))
# piedras
rk=solid('piedra','#66625a',.95,.5,2.6,bump=1); rc=coll('piedra',[rock('r',k,rk,(1,.8,.62)) for k in range(6)])
x,y=spread(900,lambda x,y:(road_d(x,y)>1.25)*(pond_d(x,y)>1.05)*(fbm(x,y,.2,91,3)>.5)); q=len(x); scatter('piedras',np.stack([x,y,height(x,y)],1),np.stack([rs.rand(q),rs.rand(q),rs.rand(q)*6],1),.07+.3*rs.rand(q)**4,rs.randint(6,size=q),rs.rand(q),rc)
x,y=spread(9000,lambda x,y:(road_d(x,y)<1.5)*.8); q=len(x); scatter('canto',np.stack([x,y,height(x,y)],1),np.stack([rs.rand(q),rs.rand(q),rs.rand(q)*6],1),.018+.045*rs.rand(q)**3,rs.randint(6,size=q),rs.rand(q),rc)
for (x,y,s) in ((8.2,-.36*L,.95),(7.0,-.37*L,.6),(-8.6,-.63*L,.8)): o=rock('R',int(s*100),rk,(1,.85,.7)); place(o,x,y,height(np.array([x]),np.array([y]))[0]-.1,s*5,s*1.2)
# árboles
bk=solid('corteza','#6b5442',.95,.4,7,bump=1); lf=foliage('hoja',['#1f3f16','#33591e','#4d7628','#7b9a3a'],.3,.5); lf2=foliage('hoja2',['#33521f','#557a2b','#86a53d','#b9c45a'],.38,.5); lc=foliage('ceibo',['#2c4f1d','#4f7a2a','#7fa03a','#a9b94e'],.35,.5)
omb=tree(3,bk,lf,5.4,4.3,.62,3,.34,15000,.2,.2,4,.75,.8); a2=tree(8,bk,lf2,4.6,2.6,.24,1,.4,8500,.17,.35,4,.8,.6); a3=tree(12,bk,lf,4.0,2.3,.2,2,.36,7500,.16,.3,4,.8,.55); shb=tree(21,bk,lf2,1.5,1.1,.06,3,.35,2600,.12,.3,3,.8,.32)
H1=lambda x,y:float(height(np.array([x]),np.array([y]))[0])
def T(t,x,f,rz,s): y=-f*L; place_all(t,x,y,H1(x,y)-.05,rz,s)
T(omb,-7.6,.415,.5,1.0); T(a2,9.0,.075,1,1.0); T(a3,7.4,.105,2,.9); T(a2,-9.4,.60,3,1.05); T(a3,9.6,.545,4,1.05); T(omb,9.4,.90,2.4,.92); T(a2,-9.8,.02,5,.95); T(a3,-9.2,.80,.3,1)
for k in range(26):
    x=rs.choice([-1,1])*rs.uniform(5.5,11); f=rs.rand()
    if road_d(np.array([x]),np.array([-f*L]))[0]>3.2 and pond_d(np.array([x]),np.array([-f*L]))[0]>1.35: T(shb,x,f,k,.5+.6*rs.rand())
# alambrado
wd=solid('poste','#7d6a55',.95,.4,9,bump=1); wi=solid('alambre','#8d918f',.4,metal=1); fx=lambda y:8.3+.8*math.sin(2*math.pi*y/L*2)
ps=np.arange(0,1,1/34)*L; prev=None
for k,yy in enumerate(list(ps)+[L]):
    y=-yy; x=fx(y); z=H1(x,y); fr=yy/L
    if not (.13<fr<.50 or .815<fr<.885): prev=None; continue
    if k<34: g,f=tube([(0,0,-.2),(.02,.01,.6),(.03,0,1.12)],[.12,.11,.10],8); o=mesh('p',g,f,wd,smooth=False,link=False); place(o,x,y,z,k)
    if prev:
        for h in (.35,.65,.95):
            m_=[(prev[0]*(1-t)+x*t,prev[1]*(1-t)+y*t,(prev[2]*(1-t)+z*t)+h-.05*math.sin(math.pi*t)) for t in (0,.33,.66,1)]; g,f=tube(m_,.016,4,False); o=mesh('w',g,f,wi,link=False); place(o,0,0,0) if False else [bpy.context.scene.collection.objects.link(q) or setattr(q,'location',(0,dd,0)) for dd,q in [(0,o),(L,o.copy()),(-L,o.copy())]]
    prev=(x,y,z)
# rancho
def rancho():
    ad=solid('adobe','#dcc6a0',.95,.18,2.5,bump=.5); th=solid('madera','#5c4029',.9,.35,8,bump=.6); gl=solid('ventana','#f7b85a',.3,emit=GLOW)
    def tm(nt):
        t=N(nt,'ShaderNodeTexCoord'); mp=N(nt,'ShaderNodeMapping',_Vector=t.outputs['Object']); mp.inputs['Scale'].default_value=(26,2.2,2.2); n=N(nt,'ShaderNodeTexNoise',_Vector=mp.outputs[0],_Scale=1.6,_Detail=6).outputs[0]
        c=ramp(nt,n,[(.3,rgb('#6b5127')),(.52,rgb('#a98745')),(.72,rgb('#d6b56c'))]); b=N(nt,'ShaderNodeBump',_Strength=1,_Distance=.12,_Height=n); q=N(nt,'ShaderNodeBsdfPrincipled',_Roughness=.95); nt.links.new(c,q.inputs['Base Color']); nt.links.new(b.outputs[0],q.inputs['Normal']); return q.outputs[0]
    pj=mat('paja',tm); out=[]
    v,f=box((0,0,1.05),(4.4,2.9,2.1)); out.append(mesh('m',v,f,ad,link=False))
    v,f,_=merge([([(-2.2,-1.45,2.1),(-2.2,1.45,2.1),(-2.2,0,3.35)],[(0,1,2)]),([(2.2,-1.45,2.1),(2.2,1.45,2.1),(2.2,0,3.35)],[(0,2,1)])]); out.append(mesh('m',v,f,ad,link=False))
    n=40;k=14; V=[];F=[]
    for sd in (-1,1):
        b=len(V)
        for i in range(n):
            for j in range(k):
                t=j/(k-1); x=-2.75+5.5*i/(n-1); V.append((x+rs.normal()*.02,sd*(t*2.15),3.62-1.72*t-.12*math.sin(t*3.1)+rs.normal()*.03-(.10*rs.rand() if j==k-1 else 0)))
        F+=[(b+i*k+j,b+i*k+j+1,b+(i+1)*k+j+1,b+(i+1)*k+j)[::sd] for i in range(n-1) for j in range(k-1)]
    o=mesh('techo',V,F,pj,smooth=True,link=False); o.modifiers.new('s','SOLIDIFY').thickness=.22; out.append(o)
    v,f=tube([(-2.8,0,3.66),(0,.02,3.7),(2.8,0,3.66)],.17,8); out.append(mesh('c',v,f,pj,smooth=True,link=False))
    v,f,_=merge([box((.1,-1.47,.92),(.85,.06,1.85)),box((-1.35,-1.47,1.25),(.95,.05,.08)),box((-1.35,-1.47,.8),(.95,.05,.08)),box((1.45,-1.47,1.6),(.8,.05,.08)),box((1.45,-1.47,.9),(.8,.05,.08)),tube([(-2.5,-2.5,0),(-2.5,-2.5,1.95)],.07),tube([(2.5,-2.5,0),(2.5,-2.5,1.95)],.07)]); out.append(mesh('t',v,f,th,link=False))
    v,f,_=merge([box((-1.35,-1.46,1.25),(.75,.05,.75)),box((1.45,-1.46,1.25),(.65,.05,.65))]); out.append(mesh('v',v,f,gl,link=False))
    v,f=box((1.5,.55,3.35),(.5,.5,1.5)); out.append(mesh('ch',v,f,ad,link=False)); return out
NIGHT=sys.argv[1]=='noche'; GLOW=14 if NIGHT else .0
RX_,RF=7.0,.765; ry=-RF*L; place_all(rancho(),RX_,ry,H1(RX_,ry-1)-.1,.22)
# molino
def molino():
    ac=solid('acero','#a9aeb0',.45,.15,5,metal=.7); rj=solid('rojo','#a33a2a',.6,.2,6); pr=[]; q=5.4
    for sx in(-1,1):
        for sy in(-1,1): pr.append(tube([(sx*.8,sy*.8,0),(sx*.12,sy*.12,q)],.045,5))
    for t in np.linspace(.05,.9,7):
        a=.8*(1-t)+.12*t; b=.8*(1-t-.13)+.12*(t+.13); z=q*t; z2=q*(t+.13); C=[(-1,-1),(1,-1),(1,1),(-1,1)]
        for i in range(4): u=C[i];v=C[(i+1)%4]; pr.append(tube([(u[0]*a,u[1]*a,z),(v[0]*a,v[1]*a,z)],.02,4)); pr.append(tube([(u[0]*a,u[1]*a,z),(v[0]*b,v[1]*b,z2)],.014,4))
    v,f,_=merge(pr); o=[mesh('torre',v,f,ac,link=False)]; bl=[]
    for i in range(18):
        a=2*math.pi*i/18; c_,s_=math.cos(a),math.sin(a); w_=.17; g=[(r*c_-k*s_*r/1.1,-.35+k*.35,q+.1+r*s_+k*c_*r/1.1) for r,k in ((.35,-w_),(.35,w_),(1.25,w_),(1.25,-w_))]; bl.append((g,[(0,1,2,3)]))
    bl.append(tube([(0,-.4,q+.1),(0,1.5,q+.1)],.035,5)); v,f,_=merge(bl); o.append(mesh('aspas',v,f,ac,link=False))
    v,f=[(0,1.1,q-.15),(0,1.95,q-.35),(0,1.95,q+.6),(0,1.1,q+.35)],[(0,1,2,3)]; o.append(mesh('cola',v,f,rj,link=False)); return o
mx,my=-6.3,-.30*L; place_all(molino(),mx,my,H1(mx,my)-.05,.55,1.05)
# animales
def animal(kind):
    mb=bpy.data.metaballs.new('mb'); mb.resolution=.05; mb.render_resolution=.05; o=bpy.data.objects.new('mb',mb); bpy.context.scene.collection.objects.link(o)
    def el(p,r,s=(1,1,1)): e=mb.elements.new(type='ELLIPSOID'); e.co=p; e.radius=r*1.5; e.size_x,e.size_y,e.size_z=[q for q in s]
    if kind=='vaca':
        el((0,0,1.02),.62,(1.35,.62,.7)); el((.62,0,1.05),.5,(.7,.6,.8)); el((-.65,0,1.06),.52,(.7,.62,.78)); el((1.0,0,1.2),.42,(.9,.6,.8)); el((1.3,0,1.2),.3,(.9,.55,.7)); 
        for sx in(-.72,.68):
            for sy in(-.22,.22): el((sx,sy,.62),.19,(.8,.7,1.6)); el((sx,sy,.25),.13,(.8,.8,2.2))
    else:
        el((0,0,.62),.45,(1.25,.75,.8)); el((.35,0,.66),.35); el((-.35,0,.64),.36)
    bpy.context.view_layer.update(); me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    V=np.array([v.co[:] for v in me.vertices]); F=[tuple(q.vertices) for q in me.polygons]; out=[]
    if kind=='vaca':
        def cm(nt):
            t=N(nt,'ShaderNodeTexCoord').outputs['Object']; n=N(nt,'ShaderNodeTexNoise',_Vector=t,_Scale=1.5,_Detail=1).outputs[0]; s=N(nt,'ShaderNodeSeparateXYZ',_0=t).outputs; c=ramp(nt,n,[(.49,rgb('#6e3219')),(.53,rgb('#efe6d6'))]); q=N(nt,'ShaderNodeBsdfPrincipled',_Roughness=.75); nt.links.new(c,q.inputs['Base Color']); return q.outputs[0]
        out.append(mesh('v',V,F,mat('pelo',cm),smooth=True,link=False)); wh=solid('cara','#f1e9db',.8); hv=ico(3); h1=hv[0]*np.array([.3,.17,.2])+np.array([1.5,0,1.12]); h2=hv[0]*np.array([.13,.13,.12])+np.array([1.74,0,1.04]); e1=hv[0]*np.array([.05,.17,.09])+np.array([1.32,.24,1.24]); e2=e1*np.array([1,-1,1])
        v,f,_=merge([(h1,hv[1]),(h2,hv[1])]); out.append(mesh('c',v,f,wh,smooth=True,link=False)); v,f,_=merge([(e1,hv[1]),(e2,hv[1]),tube([(-1.02,0,1.3),(-1.16,.02,1),(-1.14,.04,.5)],[.035,.025,.045],6)]); out.append(mesh('o',v,f,solid('oreja','#5d2a15',.8),smooth=True,link=False))
    else:
        wo=solid('lana','#ece3cf',1,.12,8,bump=1); dk=solid('hocico','#2f2723',.8); V=lump(V-np.array([0,0,.62]),4,.13,7)+np.array([0,0,.62]); out.append(mesh('l',V,F,wo,smooth=True,link=False)); hv=ico(2)
        v,f,_=merge([(hv[0]*np.array([.2,.11,.13])+np.array([.72,0,.78]),hv[1]),(hv[0]*np.array([.05,.13,.05])+np.array([.62,0,.87]),hv[1])]+[tube([(sx,sy,.4),(sx,sy,0)],.045,6) for sx in(-.3,.32) for sy in(-.14,.14)]); out.append(mesh('h',v,f,dk,smooth=True,link=False))
    return out
vac=animal('vaca'); ov=animal('oveja')
for x,f,r in ((-6.0,.135,.4),(-8.6,.105,2.6),(6.9,.44,3.5)): T(vac,x,f,r,1.12)
for x,f,r in ((6.4,.60,.5),(7.6,.615,2.2),(6.9,.635,4),(8.2,.592,5.5),(-6.6,.665,1),(-7.7,.69,3.4),(-6.1,.70,5)): T(ov,x,f,r,1.25)
print('escena',round(time.time()-T0),'s')
if NIGHT:
    q,b=light(True,1.5,40,-128,(.07,.15,.48),1.0,(.50,.68,1)); S.view_settings.exposure=1.0
    def lamp(x,y,z,e,r=.15):
        for dd in (0,L,-L): l=bpy.data.lights.new('l','POINT'); l.energy=e; l.color=(1,.62,.26); l.shadow_soft_size=r; o=bpy.data.objects.new('l',l); o.location=(x,y+dd,z); bpy.context.scene.collection.objects.link(o)
    lamp(RX_-.2,ry-3.0,1.7,130,.3)
else: light(sun=6.2,elev=33,amb=.62); S.view_settings.exposure=.28
if len(sys.argv)>4 and sys.argv[4]=='crop': y0,y1=float(sys.argv[5]),float(sys.argv[6]); cam_tile(float(sys.argv[2]),y0,y1)
else: cam_tile(float(sys.argv[2]))
render(sys.argv[7] if len(sys.argv)>7 else '/tmp/b3d/campo.png',int(sys.argv[8]) if len(sys.argv)>8 else 32); print('total',round(time.time()-T0),'s')

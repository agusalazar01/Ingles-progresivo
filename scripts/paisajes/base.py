import sys,time; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from kit import *
T0=time.time(); S=reset(); rs=np.random.RandomState(5)
NIGHT=sys.argv[1]=='noche'; D=float(sys.argv[3]) if len(sys.argv)>3 else 1
TAU=2*math.pi
def link(nt,a,b): nt.links.new(a,b)
def mixc(nt,f,a,b):
    q=N(nt,'ShaderNodeMix',data_type='RGBA'); link(nt,f,q.inputs[0]); link(nt,a,q.inputs[6]); link(nt,b,q.inputs[7]); return q.outputs[2]
def rut(d): return -.07*np.exp(-((d-.48)/.2)**2)+.05*np.exp(-(d/.2)**2)
def ground(height,masks,cols,bump=.55,rough=.93,sc=(2.2,14,9),extra=None):
    """masks(x,y) -> (camino, variante, tercera); cols: base, variante, camino, tercera -> listas de (pos,color)"""
    nx=330; ny=1480; xs=np.linspace(-16,16,nx); ys=np.linspace(12,-L-12,ny); X,Y=[q.ravel() for q in np.meshgrid(xs,ys)]; Z=height(X,Y); m=masks(X,Y)
    i=np.arange((ny-1)*nx).reshape(ny-1,nx)[:,:-1].ravel(); F=np.stack([i,i+nx,i+nx+1,i+1],1); c=TAU/L
    def gm(nt):
        A=lambda n:N(nt,'ShaderNodeAttribute',attribute_name=n).outputs['Vector']; pc=A('pc'); sp=N(nt,'ShaderNodeSeparateXYZ',_0=A('mk')).outputs
        n1=N(nt,'ShaderNodeTexNoise',_Vector=pc,_Scale=sc[0],_Detail=8,_Roughness=.62).outputs[0]; n2=N(nt,'ShaderNodeTexNoise',_Vector=pc,_Scale=sc[1],_Detail=5,_Roughness=.6).outputs[0]; v=N(nt,'ShaderNodeTexVoronoi',_Vector=pc,_Scale=sc[2]).outputs[0]
        R=lambda n,l:ramp(nt,n,[(p,rgb(h)) for p,h in l])
        col=mixc(nt,sp[1],R(n1,cols[0]),R(n1,cols[1])); col=mixc(nt,sp[0],col,R(n2,cols[2])); col=mixc(nt,sp[2],col,R(n2,cols[3]))
        ad=N(nt,'ShaderNodeMath',operation='ADD',_0=n2,_1=v); bp=N(nt,'ShaderNodeBump',_Strength=bump,_Distance=.09,_Height=ad.outputs[0]); b=N(nt,'ShaderNodeBsdfPrincipled',_Roughness=rough); link(nt,col,b.inputs['Base Color']); link(nt,bp.outputs[0],b.inputs['Normal'])
        if extra: extra(nt,b,sp,n1,n2,pc)
        return b.outputs[0]
    return mesh('suelo',np.stack([X,Y,Z],1),F,mat('suelo',gm),{'pc':('FLOAT_VECTOR',np.stack([X,np.cos(Y*c)/c,np.sin(Y*c)/c],1)),'mk':('FLOAT_VECTOR',np.stack(m,1))},smooth=True)
class Esc: pass
E=Esc()
def H1(x,y): return float(E.h(np.array([x],float),np.array([y],float))[0])
def rd(x,y): return float(road_d(np.array([x],float),np.array([y],float))[0])
def spread(n,mask,m=8):
    n=int(n*D); x=rs.uniform(-15,15,n); y=-rs.rand(n)*L; k=rs.rand(n)<mask(x,y); return wrap(x[k],y[k],m=m)
def go(name,n,mask,cl,k,s0,s1,tint=lambda x,y:x*0+.4,z=0,tl=.25,pw=1.5):
    x,y=spread(n,mask); q=len(x); scatter(name,np.stack([x,y,E.h(x,y)+z],1),np.stack([rs.normal(size=q)*tl*.5,rs.normal(size=q)*tl*.5,rs.rand(q)*TAU],1),s0+(s1-s0)*rs.rand(q)**pw,rs.randint(k,size=q),np.clip(tint(x,y)+rs.normal(size=q)*.09,0,1),cl); print(name,q)
def T(t,x,f,rz=0,s=1,dz=-.05): y=-f*L; place_all(t,x,y,H1(x,y)+dz,rz,s)
def ob(parts,m,smooth=False,bevel=0):
    v,f,_=merge(parts); o=mesh('o',v,f,m,smooth=smooth,link=False)
    if bevel: b=o.modifiers.new('b','BEVEL'); b.width=bevel; b.segments=3
    return o
def tr(p,dx=0,dy=0,dz=0,rz=0,s=1):
    v,f=p[0],p[1]; a=math.cos(rz);b=math.sin(rz); return np.asarray(v,float)@np.array([[a,b,0],[-b,a,0],[0,0,1]])*s+np.array([dx,dy,dz]),f
LAMPS=[]
def lamp(x,f,z,e,r=.15,c=(1,.62,.26),dy=0): LAMPS.append((x,-f*L+dy,z,e,r,c))
def flower(c1,h,R=.075):
    k=8; P_=[(0,0,h+.012)]
    for j in range(k*2): a=math.pi*j/k; r=R if j%2 else R*.4; P_.append((math.cos(a)*r,math.sin(a)*r,h+(.02 if j%2 else 0)))
    return mesh('f',P_,[(0,1+j,1+(j+1)%(2*k)) for j in range(2*k)],solid('fl'+c1,c1,.6),link=False)
def flowers(n,mask,cs,s0=.6,s1=1.2):
    fc=coll('flor',[flower(c,h) for c,h in cs]); x,y=spread(n,mask); q=len(x); K=len(cs)
    scatter('flores',np.stack([x,y,E.h(x,y)+.04],1),np.stack([rs.normal(size=q)*.2-.25,rs.normal(size=q)*.2,rs.rand(q)*6],1),s0+rs.rand(q)*(s1-s0),np.clip(fbm(x,y,.12,83,2)*2*K-K/2+rs.normal(size=q)*.5,0,K-1).astype(int),rs.rand(q),fc)
def metal_body(els,res=.05):
    mb=bpy.data.metaballs.new('mb'); mb.resolution=res; mb.render_resolution=res; o=bpy.data.objects.new('mb',mb); S.collection.objects.link(o)
    for p,r,s in els: e=mb.elements.new(type='ELLIPSOID'); e.co=p; e.radius=r*1.5; e.size_x,e.size_y,e.size_z=s
    bpy.context.view_layer.update(); me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    return np.array([v.co[:] for v in me.vertices]),[tuple(q.vertices) for q in me.polygons]
def palm(seed,H=4.6,n=24,ln=1.9,bend=.5,fc=('#4d6a3a','#7b9560','#a9b886'),bark='#7a6750',blue=0,r0=.17,down=1.0):
    r=np.random.RandomState(seed); pts=[(bend*t*t*H*.3,0,H*t) for t in np.linspace(0,1,9)]; w=mesh('w',*tube(pts,[r0*(1.35-.45*t+.07*(i%2)) for i,t in enumerate(np.linspace(0,1,9))],10),solid('tr%d'%seed,bark,.95,.4,9,bump=1),smooth=True,link=False)
    top=np.array(pts[-1]); V=[];F=[];O=[];LT=[]
    for i in range(n):
        a=i*2.399+r.rand()*.3; el=1.15-1.35*(i/n)+r.normal()*.08; d=np.array([math.cos(a),math.sin(a),0]); s=np.array([-d[1],d[0],0]); l=ln*(.85+.3*r.rand()); lt=.25+.5*r.rand()*(1-i/n*.4)
        q0=None; m=17
        for j in range(m+1):
            t=j/m; e=el-down*1.35*t*t; 
            p=top+d*l*t*math.cos(el*.75)+np.array([0,0,l*(t*math.sin(el)-down*.62*t*t)])
            if q0 is not None and j>1:
                ll=l*.30*math.sin(math.pi*min(1,.18+t*.86))**.7; ax=(p-q0)/np.linalg.norm(p-q0)
                for sg in (-1,1):
                    k=len(V); tip=p+s*sg*ll*.86+ax*ll*.5+np.array([0,0,-ll*(.25+.25*r.rand())]); wd=ax*l*.021; V+=[p-wd,p+wd,(p+tip)/2+wd*1.1+np.array([0,0,.05*ll]),tip,(p+tip)/2-wd*1.1+np.array([0,0,.05*ll])]; F.append((k,k+1,k+2,k+3,k+4)); O+=[.6,.6,.85,1,.85]; LT+=[lt]*5
            q0=p
    return [w,mesh('l',V,F,foliage('pal%d'%seed,list(fc),.25,.45),{'occ':('FLOAT',O),'lt':('FLOAT',LT)},link=False)]
def finish(day=dict(sun=6.2,elev=33,amb=.62),dexp=.28,night=dict(sun=1.5,elev=40,az=-128,sky=(.07,.15,.48),amb=1.0,col=(.50,.68,1)),nexp=1.0):
    print('escena',round(time.time()-T0),'s')
    if NIGHT:
        light(True,**night); S.view_settings.exposure=nexp
        for x,y,z,e,r,c in LAMPS:
            for dd in (0,L,-L):
                if -L-14<y+dd<14: l=bpy.data.lights.new('l','POINT'); l.energy=e; l.color=c; l.shadow_soft_size=r; o=bpy.data.objects.new('l',l); o.location=(x,y+dd,z); S.collection.objects.link(o)
    else: light(**day); S.view_settings.exposure=dexp
    A=sys.argv
    if A[4]=='crop': cam_tile(float(A[2]),float(A[5]),float(A[6]))
    else: cam_tile(float(A[2]))
    render(A[7],int(A[8])); print('total',round(time.time()-T0),'s')

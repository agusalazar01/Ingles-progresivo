import bpy, numpy as np, math, random
from mathutils import Vector, Matrix
PX=20.0; TILT=math.radians(40); CY=math.cos(TILT); SZ=math.sin(TILT)
P=784.0; TP=2*P; W=480.0; L=TP/(PX*CY)
OFF=[0,52,82,52,0,-52,-82,-52]

def w2(xp,yp): return ((xp-W/2)/PX, -yp/(PX*CY))
def road_fn():
    pts=[(W/2+OFF[k%8],98*k+49) for k in range(-10,30)]
    X=[];Y=[]
    for i in range(1,len(pts)-2):
        p0,p1,p2,p3=[np.array(q,float) for q in pts[i-1:i+3]]
        c1=p1+(p2-p0)/6; c2=p2-(p3-p1)/6
        for t in np.linspace(0,1,24,endpoint=False):
            q=(1-t)**3*p1+3*(1-t)**2*t*c1+3*(1-t)*t*t*c2+t**3*p2
            X.append(q[0]);Y.append(q[1])
    X=np.array(X);Y=np.array(Y)
    x,y=w2(X,Y); o=np.argsort(y); return y[o],x[o]
RY,RX=road_fn()
def road_x(y): return np.interp(y,RY,RX)
def road_d(x,y):
    s=(road_x(y+.05)-road_x(y-.05))/.1
    return np.abs(x-road_x(y))/np.sqrt(1+s*s)

def pn(x,y,f,seed):
    """ruido de valor, periódico en y cada L"""
    ny=max(1,int(round(L*f))); r=np.random.RandomState(seed); nx=128
    G=r.rand(nx,ny); u=x*f+1000; v=(y/L*ny)
    i=np.floor(u).astype(int); j=np.floor(v).astype(int); a=u-i; b=v-j
    a=a*a*(3-2*a); b=b*b*(3-2*b); g=lambda p,q:G[p%nx,q%ny]
    return (g(i,j)*(1-a)+g(i+1,j)*a)*(1-b)+(g(i,j+1)*(1-a)+g(i+1,j+1)*a)*b
def fbm(x,y,f,seed,o=4):
    s=0;a=1;t=0
    for k in range(o): s=s+a*pn(x,y,f*2**k,seed+k);t+=a;a*=.5
    return s/t

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; bpy.ops.preferences.addon_enable(module='cycles') if 'cycles' not in bpy.context.preferences.addons else None
    s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'
    c.max_bounces=6; c.diffuse_bounces=3; c.glossy_bounces=2; c.transmission_bounces=4; c.transparent_max_bounces=6; c.use_adaptive_sampling=True; c.adaptive_threshold=.03
    c.caustics_reflective=False; c.caustics_refractive=False
    s.render.threads_mode='FIXED'; s.render.threads=2; s.render.use_persistent_data=True
    s.view_settings.view_transform='AgX'
    try: s.view_settings.look='AgX - Medium High Contrast'
    except Exception as e: print(e)
    return s

# ── materiales
def mat(name,fn,trans=None):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear()
    o=nt.nodes.new('ShaderNodeOutputMaterial'); sh=fn(nt); nt.links.new(sh,o.inputs[0]); return m
def N(nt,t,**k):
    n=nt.nodes.new(t)
    for a,b in k.items():
        if a.startswith('_'): 
            key=a[1:]; key=int(key) if key.isdigit() else key.replace('_',' ')
            if hasattr(b,'node') : nt.links.new(b,n.inputs[key])
            else: n.inputs[key].default_value=b
        else: setattr(n,a,b)
    return n
def ramp(nt,fac,stops):
    r=N(nt,'ShaderNodeValToRGB',_0=fac); e=r.color_ramp.elements
    while len(e)<len(stops): e.new(.5)
    for q,(p,c) in zip(e,stops): q.position=p; q.color=(*c,1)
    return r.outputs[0]
def rgb(h):
    h=h.lstrip('#'); v=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in v)
def solid(name,col,rough=.8,noise=0,scale=6,metal=0,bump=0,emit=None):
    def f(nt):
        c=(*rgb(col),1)
        b=N(nt,'ShaderNodeBsdfPrincipled',_Roughness=rough,_Metallic=metal)
        b.inputs['Base Color'].default_value=c
        if noise:
            t=N(nt,'ShaderNodeTexCoord'); n=N(nt,'ShaderNodeTexNoise',_Vector=t.outputs['Object'],_Scale=scale,_Detail=5)
            a=rgb(col); r=ramp(nt,n.outputs[0],[(.3,tuple(x*(1-noise) for x in a)),(.7,tuple(min(1,x*(1+noise)) for x in a))]); nt.links.new(r,b.inputs['Base Color'])
            if bump:
                q=N(nt,'ShaderNodeBump',_Strength=bump,_Distance=.05,_Height=n.outputs[0]); nt.links.new(q.outputs[0],b.inputs['Normal'])
        if emit: b.inputs['Emission Color'].default_value=(*rgb(col),1); b.inputs['Emission Strength'].default_value=emit
        return b.outputs[0]
    return mat(name,f)
def foliage(name,cols,trans=.35,rough=.6):
    """cols: colores según el tinte de la instancia (o de la hoja) 0–1"""
    def f(nt):
        a=N(nt,'ShaderNodeAttribute',attribute_type='INSTANCER',attribute_name='tint'); b=N(nt,'ShaderNodeAttribute',attribute_type='GEOMETRY',attribute_name='lt')
        s=N(nt,'ShaderNodeMath',operation='ADD',_0=a.outputs['Fac'],_1=b.outputs['Fac'])
        c=ramp(nt,s.outputs[0],[(i/(len(cols)-1),rgb(h)) for i,h in enumerate(cols)])
        ao=N(nt,'ShaderNodeAttribute',attribute_type='GEOMETRY',attribute_name='occ')
        mx=N(nt,'ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); mx.inputs[0].default_value=1; nt.links.new(c,mx.inputs[6])
        g=N(nt,'ShaderNodeCombineColor'); [nt.links.new(ao.outputs['Fac'],g.inputs[i]) for i in range(3)]; nt.links.new(g.outputs[0],mx.inputs[7]); c=mx.outputs[2]
        d=N(nt,'ShaderNodeBsdfPrincipled',_Roughness=rough); nt.links.new(c,d.inputs['Base Color']); d.inputs['Specular IOR Level'].default_value=.25
        t=N(nt,'ShaderNodeBsdfTranslucent'); nt.links.new(c,t.inputs[0])
        m=N(nt,'ShaderNodeMixShader',_0=trans,_1=d.outputs[0],_2=t.outputs[0]); return m.outputs[0]
    return mat(name,f)

# ── mallas
def mesh(name,V,F,m=None,attrs=None,smooth=False,link=True):
    me=bpy.data.meshes.new(name); V=np.asarray(V,np.float32); me.vertices.add(len(V)); me.vertices.foreach_set('co',V.ravel())
    if isinstance(F,np.ndarray):
        n,k=F.shape; me.loops.add(n*k); me.loops.foreach_set('vertex_index',F.ravel().astype(np.int32)); me.polygons.add(n); me.polygons.foreach_set('loop_start',np.arange(0,n*k,k,dtype=np.int32))
    else:
        tot=sum(map(len,F)); me.loops.add(tot); me.loops.foreach_set('vertex_index',np.array([i for f in F for i in f],np.int32)); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.cumsum([0]+[len(f) for f in F[:-1]]).astype(np.int32))
    me.update(calc_edges=True)
    for a,(t,v) in (attrs or {}).items():
        at=me.attributes.new(a,t,'POINT'); at.data.foreach_set({'FLOAT':'value','INT':'value','FLOAT_VECTOR':'vector','FLOAT_COLOR':'color'}[t],np.asarray(v).ravel())
    if smooth: me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool))
    o=bpy.data.objects.new(name,me)
    if m: me.materials.append(m)
    if link: bpy.context.scene.collection.objects.link(o)
    return o
def merge(parts):
    V=[];F=[];A={};n=0
    for v,f,*a in parts:
        V.append(np.asarray(v,float)); F+= [tuple(i+n for i in q) for q in f]; n+=len(v)
        for k,x in (a[0] if a else {}).items(): A.setdefault(k,[]).append(x)
    return np.concatenate(V),F,{k:np.concatenate(x) for k,x in A.items()}
def tube(pts,rad,k=8,cap=True):
    pts=[np.array(p,float) for p in pts]; V=[];F=[]; u=np.array([1,0,0.])
    for i,p in enumerate(pts):
        d=pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]; d/=np.linalg.norm(d)+1e-9
        if abs(d@u)>.9: u=np.array([0,1,0.]) if abs(d[1])<.9 else np.array([0,0,1.])
        a=u-d*(d@u); a/=np.linalg.norm(a); b=np.cross(d,a); u=a
        r=rad[i] if hasattr(rad,'__len__') else rad
        for j in range(k):
            t=2*math.pi*j/k; V.append(p+r*(math.cos(t)*a+math.sin(t)*b))
    for i in range(len(pts)-1):
        for j in range(k): F.append((i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j))
    if cap: F.append(tuple(range(k))[::-1]); F.append(tuple((len(pts)-1)*k+j for j in range(k)))
    return np.array(V),F
def box(c,s,rz=0):
    c=np.array(c,float); s=np.array(s,float)/2; v=np.array([[x,y,z] for x in(-1,1) for y in(-1,1) for z in(-1,1)])*s
    a=math.cos(rz);b=math.sin(rz); v=v@np.array([[a,b,0],[-b,a,0],[0,0,1]])+c
    return v,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
def ico(sub=3):
    import bmesh; b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=sub,radius=1); V=np.array([v.co[:] for v in b.verts]); F=[tuple(v.index for v in f.verts) for f in b.faces]; b.free(); return V,F
def lump(V,seed,amp,f):
    from mathutils import noise
    off=Vector((seed*7.1,seed*3.3,seed*1.7)); d=np.array([noise.fractal(Vector(v)*f+off,1,2,4) for v in V]); return V*(1+amp*d)[:,None]
def rock(name,seed,m,sq=(1,.8,.6)):
    V,F=ico(4); V=lump(V,seed,.35,1.1); r=np.random.RandomState(seed)
    for _ in range(9):  # caras planas, como piedra partida
        n=r.normal(size=3); n/=np.linalg.norm(n); h=.72+.2*r.rand(); d=V@n; V=V-np.outer(np.maximum(d-h,0)*.92,n)
    return mesh(name,lump(lump(V,seed+9,.07,5),seed+3,.03,14)*np.array(sq),np.array(F),m,link=False)

# ── dispersión con nodos de geometría
def coll(name,objs):
    c=bpy.data.collections.new(name)
    for i,o in enumerate(objs): o.name=f'{name}_{i:02d}'; c.objects.link(o)
    return c
def scatter(name,pts,rot,scl,idx,tint,col):
    n=len(pts); o=mesh(name,pts,np.zeros((0,3),int),None,{'rot':('FLOAT_VECTOR',rot),'scl':('FLOAT',scl),'idx':('INT',idx.astype(np.int32)),'tint':('FLOAT',tint)})
    g=bpy.data.node_groups.new(name,'GeometryNodeTree'); g.interface.new_socket('G',in_out='INPUT',socket_type='NodeSocketGeometry'); g.interface.new_socket('G',in_out='OUTPUT',socket_type='NodeSocketGeometry')
    A=lambda t,nm:N(g,'GeometryNodeInputNamedAttribute',data_type=t,_Name=nm).outputs[0]
    i=g.nodes.new('NodeGroupInput'); u=g.nodes.new('NodeGroupOutput'); c=N(g,'GeometryNodeCollectionInfo'); c.inputs[0].default_value=col; c.inputs[1].default_value=True; c.inputs[2].default_value=True
    q=g.nodes.new('GeometryNodeInstanceOnPoints'); e=N(g,'FunctionNodeEulerToRotation'); g.links.new(A('FLOAT_VECTOR','rot'),e.inputs[0])
    g.links.new(i.outputs[0],q.inputs['Points']); g.links.new(c.outputs[0],q.inputs['Instance']); q.inputs['Pick Instance'].default_value=True
    g.links.new(A('INT','idx'),q.inputs['Instance Index']); g.links.new(e.outputs[0],q.inputs['Rotation']); g.links.new(A('FLOAT','scl'),q.inputs['Scale']); g.links.new(q.outputs[0],u.inputs[0])
    o.modifiers.new('g','NODES').node_group=g; return o
def wrap(x,y,*rest,m=9):
    """repite los puntos cerca de los bordes para que la imagen empalme consigo misma"""
    X=[x];Y=[y];R=[[r] for r in rest]
    a=y<-L+m; b=y>-m
    X+= [x[a],x[b]]; Y+=[y[a]+L,y[b]-L]
    for q,r in zip(R,rest): q+=[r[a],r[b]]
    return (np.concatenate(X),np.concatenate(Y),*[np.concatenate(q) for q in R])
def place(o,x,y,z=0,rz=0,s=1,m=14):
    for d in (0,L,-L):
        if -L-m<y+d<m:
            c=o.copy(); c.location=(x,y+d,z); c.rotation_euler=(0,0,rz); c.scale=(s,)*3; bpy.context.scene.collection.objects.link(c)

# ── vegetación
def tuft(seed,h=.34,n=16,spread=.13,w=.018,curl=.6,m=None):
    r=np.random.RandomState(seed); V=[];F=[];H=[];T=[];O=[]
    for _ in range(n):
        a=r.rand()*6.28; d=np.array([math.cos(a),math.sin(a),0]); s=np.array([-d[1],d[0],0]); b=d*r.rand()*spread*.6; hh=h*(.55+.6*r.rand()); c=curl*(.3+r.rand()); k=len(V); t=r.rand()*.22-.11
        for q,ww in ((0,1),(.4,.85),(.75,.55),(1,0)):
            p=b+d*c*hh*q*q+np.array([0,0,hh*q*(1-.25*c*q)])
            if ww: V+=[p-s*w*ww,p+s*w*ww]; T+=[t,t]; O+=[.45+.55*q]*2
            else: V.append(p); T.append(t); O.append(1)
        F+=[(k,k+1,k+3,k+2),(k+2,k+3,k+5,k+4),(k+4,k+5,k+6)]
    return mesh('t',V,F,m,{'lt':('FLOAT',T),'occ':('FLOAT',O)},link=False)
def tree(seed,bark,leaf,H=5,R=3.4,r0=.32,trunks=1,first=.35,leaves=7000,ls=.2,up=.25,lev=4,flat=.7,clump=.55,droop=0,lean=0):
    r=random.Random(seed); nr=np.random.RandomState(seed); parts=[]; tips=[]
    def br(p,d,l,rad,k):
        pts=[p];rs=[rad]; n=5
        for i in range(n):
            d=(d+Vector((r.gauss(0,.13),r.gauss(0,.13),r.gauss(0,.07)+up*.12*(k>0)-droop*.1*k))).normalized(); p=p+d*(l/n); pts.append(p); rs.append(rad*(1-.42*(i+1)/n))
        parts.append(tube(pts,rs,9 if k<2 else 5,False))
        if k>=lev: tips.extend(pts[2:]); return
        for j in range(r.choice([2,3,3]) if k else r.choice([4,5])):
            a=pts[-1] if j<2 else pts[r.randint(3,5)]; f=Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(0,.45))).normalized()
            br(a,(d*.62+f*(.8 if k else .95)).normalized(),l*r.uniform(.6,.82),rad*.56,k+1)
    for t in range(trunks):
        a=6.28*t/trunks+r.random(); o=Vector((math.cos(a),math.sin(a),0))*(r0*.7*(trunks>1)); br(o,Vector((math.cos(a)*.35*(trunks>1)+lean,math.sin(a)*.35*(trunks>1),1)).normalized(),H*first,r0*(1 if trunks==1 else .72),0)
    tp=np.array([t[:] for t in tips]); c=tp.mean(0); rad=np.percentile(np.linalg.norm((tp-c)[:,:2],axis=1),92); q=np.array([R/rad]*2+[1]); zf=(H-tp[:,2].min())/(np.ptp(tp[:,2])+1e-6)*flat
    k=nr.randint(len(tp),size=leaves); C=tp[k]+nr.normal(size=(leaves,3))*clump*np.array([1,1,.7])*.55
    # hojas: cuadraditos doblados que miran hacia afuera
    out=C-(c-np.array([0,0,.6])); out/=np.linalg.norm(out,axis=1)[:,None]; nn=out+nr.normal(size=(leaves,3))*.55+np.array([0,0,.35]); nn/=np.linalg.norm(nn,axis=1)[:,None]
    a=np.cross(nn,nr.normal(size=(leaves,3))); a/=np.linalg.norm(a,axis=1)[:,None]; b=np.cross(nn,a); s=(ls*(.6+.7*nr.rand(leaves)))[:,None]
    V=np.stack([C-a*s,C-b*s*.42+nn*s*.1,C+a*s,C+b*s*.42+nn*s*.1],1).reshape(-1,3); F=np.arange(leaves*4).reshape(-1,4)
    dep=np.linalg.norm((C-c)/np.array([rad,rad,np.ptp(tp[:,2])*.6+.1]),axis=1); occ=np.clip(.35+.65*dep+.15*(C[:,2]-c[2]),.3,1); lt=np.clip(.5+nr.normal(size=leaves)*.16+.12*(C[:,2]-c[2]),0,1)
    v,f,_=merge(parts); w=mesh('w',v,f,bark,smooth=True,link=False); lf=mesh('l',V,F,leaf,{'occ':('FLOAT',np.repeat(occ,4)),'lt':('FLOAT',np.repeat(lt,4))},link=False)
    return [w,lf]
def place_all(objs,*a,**k):
    for o in objs: place(o,*a,**k)

# ── luz y cámara
def light(night=False,sun=4.2,elev=38,az=-128,sky=(.55,.72,1),amb=.75,col=(1,.86,.66)):
    s=bpy.context.scene; w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; b=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value=(*sky,1); b.inputs[1].default_value=amb
    o=w.node_tree.nodes.get('World Output') or w.node_tree.nodes.new('ShaderNodeOutputWorld'); w.node_tree.links.new(b.outputs[0],o.inputs[0])
    l=bpy.data.lights.new('sun','SUN'); l.energy=sun; l.angle=math.radians(1.6); l.color=col; q=bpy.data.objects.new('sun',l); s.collection.objects.link(q)
    e=math.radians(elev);a=math.radians(az); d=Vector((-math.cos(e)*math.sin(a),-math.cos(e)*math.cos(a)*-1,-math.sin(e))); q.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); return q,b
def cam_tile(scale=2,y0=0,y1=TP):
    s=bpy.context.scene; c=bpy.data.cameras.new('c'); c.type='ORTHO'; o=bpy.data.objects.new('c',c); s.collection.objects.link(o); s.camera=o
    hpx=y1-y0; c.ortho_scale=max(W,hpx)/PX; c.clip_end=400; c.sensor_fit='AUTO'
    yc=-(y0+y1)/2/(PX*CY); o.rotation_euler=(TILT,0,0); o.location=Vector((0,yc,0))+Vector((0,-math.sin(TILT),math.cos(TILT)))*120
    s.render.resolution_x=int(W*scale); s.render.resolution_y=int(hpx*scale); s.render.resolution_percentage=100
def render(path,spp=48):
    s=bpy.context.scene; s.cycles.samples=spp; s.render.filepath=path; s.render.image_settings.file_format='PNG'; bpy.ops.render.render(write_still=True)

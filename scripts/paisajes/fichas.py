import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from kit import *
S=reset(); S.render.film_transparent=True; S.render.image_settings.color_mode='RGBA'
def lathe(prof,k=96):
    V=[];F=[];n=len(prof)
    for i in range(k):
        a=2*math.pi*i/k; V+=[(r*math.cos(a),r*math.sin(a),z) for r,z in prof]
    for i in range(k):
        for j in range(n-1): F.append((i*n+j,((i+1)%k)*n+j,((i+1)%k)*n+j+1,i*n+j+1))
    return V,F
def met(col,rough): return solid('m'+col,col,rough,.12,9,metal=1,bump=.12)
def enamel(col,c2):
    def f(nt):
        t=N(nt,'ShaderNodeTexCoord').outputs['Object']; n=N(nt,'ShaderNodeTexNoise',_Vector=t,_Scale=1.3,_Detail=4).outputs[0]
        q=N(nt,'ShaderNodeBsdfPrincipled',_Roughness=.22); nt.links.new(ramp(nt,n,[(.35,rgb(c2)),(.65,rgb(col))]),q.inputs['Base Color']); q.inputs['Coat Weight'].default_value=.7; q.inputs['Coat Roughness'].default_value=.08; return q.outputs[0]
    return mat('e'+col,f)
brass=met('#c89a45',.32); gold=met('#f0bd4c',.26); steel=met('#77706a',.6)
stone=solid('st','#6f685d',.95,.3,3.2,bump=.9); stone2=solid('st2','#857d70',.95,.25,4,bump=.8)
K={'done':(brass,enamel('#1f8a3c','#177033')),'current':(gold,enamel('#f7a80f','#e08e00')),'open':(brass,enamel('#f3e6c8','#e6d5ae')),'locked':(stone,stone2)}
# suelo que solo recibe sombra
p=mesh('p',[(-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)],[(0,1,2,3)]); p.is_shadow_catcher=True
light(sun=4,elev=40,amb=.6); S.view_settings.exposure=-.15
R=2.1; rim=[(R*.80,.50),(R*.83,.60),(R*.88,.65),(R*.95,.64),(R*.995,.57),(R,.45),(R*.985,.1),(R*.97,0)]; face=[(0,.545),(R*.4,.54),(R*.7,.52),(R*.805,.50)]
s=S; c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=6; o=bpy.data.objects.new('c',c); s.collection.objects.link(o); s.camera=o; o.rotation_euler=(TILT,0,0); o.location=Vector((.35,-.25,.25))+Vector((0,-math.sin(TILT),math.cos(TILT)))*40
s.render.resolution_x=s.render.resolution_y=360
for n,(a,b) in K.items():
    v,f=lathe(rim); x=mesh('r',v,f,a,smooth=True); v,f=lathe(face); y=mesh('f',v,f,b,smooth=True); render(f'/tmp/b3d/ficha-{n}.png',96); bpy.data.objects.remove(x); bpy.data.objects.remove(y)

import bpy,sys,math,random
from mathutils import Vector as V
S='/tmp/claude-0/s/011613919403/scratchpad/'; Q=float(sys.argv[1]); spp=int(sys.argv[2]); KOJI=sys.argv[3].split(',')
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.engine='CYCLES'; c=sc.cycles; c.samples=spp; c.use_denoising=True; c.max_bounces=8
sc.render.film_transparent=True; sc.view_settings.view_transform='Standard'; sc.render.image_settings.color_mode='RGBA'
def M(col,r=.5,me=0,coat=0,bump=0,bs=60,tex=None):
    m=bpy.data.materials.new('m'); m.use_nodes=True; n=m.node_tree.nodes;l=m.node_tree.links;b=n['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=me;b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.05
    if bump:
        z=n.new('ShaderNodeTexNoise');z.inputs['Scale'].default_value=bs;z.inputs['Detail'].default_value=6;q=n.new('ShaderNodeBump');q.inputs['Strength'].default_value=bump;q.inputs['Distance'].default_value=.004;l.new(z.outputs[0],q.inputs['Height']);l.new(q.outputs[0],b.inputs['Normal'])
        mr=n.new('ShaderNodeMapRange');mr.inputs[3].default_value=max(0,r-.12);mr.inputs[4].default_value=min(1,r+.15);l.new(z.outputs[0],mr.inputs[0]);l.new(mr.outputs[0],b.inputs['Roughness'])
    if tex:
        t=n.new('ShaderNodeTexImage');t.image=bpy.data.images.load(tex[0]);
        if len(tex)>1: 
            tc=n.new('ShaderNodeTexCoord');mp=n.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=tex[1];l.new(tc.outputs['Object'],mp.inputs[0]);l.new(mp.outputs[0],t.inputs[0]);t.projection='BOX';t.projection_blend=.2
        l.new(t.outputs[0],b.inputs['Base Color'])
    return m
def add(o,m,bev=0,smooth=False):
    o.data.materials.clear();o.data.materials.append(m)
    if bev: q=o.modifiers.new('b','BEVEL');q.width=bev;q.segments=3
    if smooth:
        for p in o.data.polygons:p.use_smooth=True
    return o
def beam(p,q,w,d,m,bev=.004):
    p,q=V(p),V(q);bpy.ops.mesh.primitive_cube_add(size=1);o=bpy.context.object;o.data.transform(__import__('mathutils').Matrix.Diagonal((w,d,(q-p).length,1)));o.location=(p+q)/2;o.rotation_mode='QUATERNION';o.rotation_quaternion=(q-p).to_track_quat('Z','Y');return add(o,m,bev)
def tube(pts,r,m,cyc=False):
    cu=bpy.data.curves.new('c','CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=8;s=cu.splines.new('POLY');s.points.add(len(pts)-1)
    for a,p in zip(s.points,pts):a.co=(*p,1)
    s.use_smooth=True;o=bpy.data.objects.new('t',cu);sc.collection.objects.link(o);cu.materials.append(m);return o
def cyl(p,q,r,m,bev=0,v=96):
    p,q=V(p),V(q);bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=(q-p).length,vertices=v);o=bpy.context.object;o.location=(p+q)/2;o.rotation_mode='QUATERNION';o.rotation_quaternion=(q-p).to_track_quat('Z','Y');add(o,m,bev,True);o.modifiers.new('e','EDGE_SPLIT').split_angle=.7;return o
def lathe(prof,m,uv=False,n=128,a0=0):
    vs=[(r*math.cos(a0+2*math.pi*i/n),r*math.sin(a0+2*math.pi*i/n),z) for r,z in prof for i in range(n+1)];k=n+1;fs=[(j*k+i,j*k+i+1,(j+1)*k+i+1,(j+1)*k+i) for j in range(len(prof)-1) for i in range(n)]
    me=bpy.data.meshes.new('l');me.from_pydata(vs,[],fs);u=me.uv_layers.new()
    for f in me.polygons:
        f.use_smooth=True
        for li in f.loop_indices:
            vi=me.loops[li].vertex_index;u.data[li].uv=((vi%k)/n,(vi//k)/(len(prof)-1))
    o=bpy.data.objects.new('l',me);sc.collection.objects.link(o);me.materials.append(m);return o
def area(loc,rot,p,s,col=(1,1,1)):
    d=bpy.data.lights.new('a','AREA');d.energy=p;d.size=s;d.color=col;o=bpy.data.objects.new('a',d);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=[math.radians(x) for x in rot]
def catcher(vs):
    me=bpy.data.meshes.new('k');me.from_pydata(vs,[],[(0,1,2,3)]);o=bpy.data.objects.new('k',me);sc.collection.objects.link(o);o.is_shadow_catcher=True;me.materials.append(M((.8,.8,.8),.9))
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[1].default_value=.45;w.node_tree.nodes['Background'].inputs[0].default_value=(.95,.97,1,1)
YEL=(1,.6,.005); cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co
steel=M((.62,.62,.62),.28,1,bump=.15,bs=200); black=M((.012,.012,.012),.42,bump=.25,bs=350)
import random
# svaki alat u metrima, gledan ravno na zid (x desno, z gore); y<0 je prema kameri
rub=M((.02,.02,.021),.5,bump=.3,bs=300); yp=M((.95,.56,.01),.36,bump=.05,bs=60); inox=M((.50,.51,.52),.24,1,bump=.05,bs=30); wd=M((.45,.25,.10),.45,0,.2,bump=.1,bs=60); masa=M((.80,.79,.76),.55,bump=.5,bs=45); alu=M((.75,.75,.76),.35,1,bump=.1,bs=90)
def ploca(pts,y0,y1,m,bev=.0012):
    n=len(pts); me=bpy.data.meshes.new('p'); me.from_pydata([(x,y0,z) for x,z in pts]+[(x,y1,z) for x,z in pts],[],[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]); me.validate(); me.update()
    o=bpy.data.objects.new('p',me); sc.collection.objects.link(o); return add(o,m,bev)
def rub_mase(x0,x1,y,z,rr,sj):
    # mekani val glet mase ispred ostrice
    import numpy as np
    r=np.random.default_rng(sj); n=int((x1-x0)/.0025); x=np.linspace(x0,x1,n); f=sum(np.sin(x*k*6.28+r.uniform(0,6))*a for k,a in((6,.35),(13,.22),(29,.14),(61,.07)))
    R=rr*(1+.45*f)*np.clip(np.minimum(x-x0,x1-x)/.012,.25,1); vs=[];K=20
    for i in range(n):
        for k in range(K): t=k/(K-1)*math.pi*2; vs.append((x[i],y-R[i]*.8*(1+math.cos(t))*.5,z+R[i]*.9*(1+math.sin(t))*.5+.0*k))
    me=bpy.data.meshes.new('b'); me.from_pydata(vs,[],[(i*K+k,i*K+k+1,(i+1)*K+k+1,(i+1)*K+k) for i in range(n-1) for k in range(K-1)]); [setattr(p,'use_smooth',True) for p in me.polygons]; o=bpy.data.objects.new('b',me); sc.collection.objects.link(o); me.materials.append(masa)
def spahtla(e):
    ploca([(-.055,0),(.055,0),(.05,.03),(.020,.105),(-.020,.105),(-.05,.03)],-.006,-.0045,inox,.0004); cyl((0,-.007,.10),(0,-.012,.13),.012,steel,.002); lathe([(0,0),(.013,0),(.017,.012),(.0155,.03),(.0165,.07),(.0185,.10),(.014,.118),(0,.12)],rub).location=(0,-.013,.125); cyl((0,-.013,.243),(0,-.013,.252),.0125,yp,.002)
    rub_mase(-.05,.05,-.006,.001,.016,3)
def gleterica(e):
    ploca([(-.30,0),(.30,0),(.30,.13),(-.30,.13)],-.010,-.0085,inox,.0004); beam((-.24,-.016,.085),(.24,-.016,.085),.026,.012,alu,.003)
    for s in(-1,1): cyl((s*.075,-.012,.085),(s*.075,-.058,.085),.008,alu,.001)
    cyl((-.085,-.062,.085),(.085,-.062,.085),.0165,rub,.004); 
    for s in(-1,1): cyl((s*.085,-.062,.085),(s*.094,-.062,.085),.0168,yp,.003)
    rub_mase(-.295,.295,-.0095,.001,.022,5)
def brusilica(e):
    cyl((0,-.004,0),(0,-.012,0),.112,M((.62,.36,.12),.95,bump=.8,bs=500),.001); cyl((0,-.012,0),(0,-.042,0),.115,rub,.008); cyl((0,-.042,0),(0,-.062,0),.07,yp,.008); cyl((0,-.062,0),(0,-.078,0),.045,rub,.006)
    beam((-.045,-.052,-.01),(-.045,-.075,-.13),.012,.03,alu,.003); beam((.045,-.052,-.01),(.045,-.075,-.13),.012,.03,alu,.003); beam((-.05,-.075,-.13),(.05,-.075,-.13),.03,.03,rub,.006); cyl((0,-.075,-.12),(0,-.30,-2.2),.0185,alu); cyl((0,-.128,-.62),(0,-.17,-1.0),.024,rub,.004)
    tube([(.03+.02*math.sin(i*.35),-.10-.006*i,-.10-.05*i) for i in range(44)],.016,M((.05,.05,.05),.6,bump=.4,bs=200))
def traka(e): pass
w.node_tree.nodes['Background'].inputs[1].default_value=.5
area((-2.2,-2.0,2.4),(48,0,-45),70,.7,(1,.95,.88)); area((2.2,-2.4,.4),(85,0,42),22,1.6,(.92,.96,1)); area((0,-1.6,-1.8),(120,0,0),16,1.4)
cam.type='ORTHO'; co.rotation_euler=(math.radians(90),0,0); sc.render.use_persistent_data=False
OK={'spahtla':(.18,.40,(0,.125)),'gleterica':(.72,.30,(0,.075)),'brusilica':(.34,2.36,(0,-1.025))}   # sirina, visina, srediste
for k in KOJI:
    n0=set(bpy.data.objects); globals()[k](None); W_,H_,(cx,cz)=OK[k]; pm=1500*Q
    sc.render.resolution_x=int(W_*pm); sc.render.resolution_y=int(H_*pm); cam.sensor_fit='AUTO'; cam.ortho_scale=max(W_,H_); co.location=(cx,-6,cz); sc.render.filepath=S+f'rek/pl/a-{k}.png'; bpy.ops.render.render(write_still=True)
    for o in set(bpy.data.objects)-n0: bpy.data.objects.remove(o)

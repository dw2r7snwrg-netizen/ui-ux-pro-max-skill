import bpy,sys,os,math,json
S='/tmp/claude-0/s/011613919403/scratchpad/'
a=dict(x.split('=') for x in sys.argv[1:]); W=int(a.get('w',540)); spp=int(a.get('spp',16)); zad=a['z'].split(','); out=a.get('out',S+'rek/pl'); src=open(S+'bl/room.py').read()
H=2.75; XR=1.02; XL=-2.7; D=5.0; CZ=1.38; PW=3.0; ASP=a.get('asp'); PH=5.2      # projektor: ravno na zid, PW x PH metara u ravnini zida
os.makedirs(out,exist_ok=True)
i=src.index('bpy.ops.wm.read'); j=src.index('wm={k:mat'); room='boravak'; mode='day'; exec(src[i:j].replace("int(W*.7)","int(W*5.2/3.0)"))
P['star']=dict(diff=S+'rek/tex/star.png',rough=S+'rek/tex/peel_rough.jpg',nor=S+'rek/tex/peel_nor_gl.jpg',disp=S+'rek/tex/peel_disp.jpg',tile=2.8,ds=.022,ns=1.1)
c.max_bounces=7
def glet():
    m=mat('glatko'); m.name='glet'; n=m.node_tree.nodes;l=m.node_tree.links;b=n['Principled BSDF']
    # tragovi gleterice: siroki, blagi potezi
    tc=n.new('ShaderNodeTexCoord');mp=n.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1.0,1.0,.5);mp.inputs['Rotation'].default_value=(0,.5,0);l.new(tc.outputs['Object'],mp.inputs[0]);z=n.new('ShaderNodeTexNoise');z.inputs['Scale'].default_value=4.2;z.inputs['Detail'].default_value=5;z.inputs['Distortion'].default_value=.7;l.new(mp.outputs[0],z.inputs[0])
    r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.36;r.color_ramp.elements[0].color=(.57,.565,.545,1);r.color_ramp.elements[1].position=.66;r.color_ramp.elements[1].color=(.625,.62,.60,1);l.new(z.outputs[0],r.inputs[0]);l.new(r.outputs[0],b.inputs['Base Color'])
    n['Normal Map'].inputs['Strength'].default_value=.12; b.inputs['Roughness'].default_value=.6; [l.remove(k) for k in list(b.inputs['Roughness'].links)]; return m
def boja():
    m=mat('glatko'); m.name='boja'; n=m.node_tree.nodes;l=m.node_tree.links;b=n['Principled BSDF']; [l.remove(k) for k in list(b.inputs['Base Color'].links)+list(b.inputs['Roughness'].links)]
    b.inputs['Base Color'].default_value=(.64,.64,.64,1); b.inputs['Roughness'].default_value=.62; n['Normal Map'].inputs['Strength'].default_value=.45; return m
wm={'star':mat('star',wall=True),'glet':glet(),'boja':boja()}
wall=plane('wall',[(XL,0,0),(XR,0,0),(XR,0,H),(XL,0,H)],[(XL+1.6,.02),(XR+1.6,.02),(XR+1.6,H+.02),(XL+1.6,H+.02)],wm['star'])
sub=wall.modifiers.new('s','SUBSURF'); sub.subdivision_type='SIMPLE'; sub.levels=1; sub.render_levels=int(a.get('sub',9))
fl=mat('floor'); F=plane('floor',[(XL,-7,0),(XR,-7,0),(XR,.1,0),(XL,.1,0)],[(-7,XL),(-7,XR),(.1,XR),(.1,XL)],fl)
wl=(.80,.795,.77)
okv=[F,box(XL,XR,-.018,.03,0,.10,(.86,.86,.84),.35),box(XR-.018,XR+.03,-7,.0,0,.10,(.86,.86,.84),.35)]
okv+=[plane('ceil',[(XL,-7,H),(XL,.1,H),(XR,.1,H),(XR,-7,H)],[(0,0)]*4,box(9,9.1,9,9.1,9,9.1,(.84,.84,.83),.9).data.materials[0])]
okv+=[box(XR,XR+.2,-7,.1,0,H,wl,.9,bev=0)]
okv+=[box(XL-.2,XL,-7,-2.7,0,H,wl,.9,bev=0),box(XL-.2,XL,-.45,.1,0,H,wl,.9,bev=0),box(XL-.2,XL,-2.7,-.45,0,.45,wl,.9,bev=0),box(XL-.2,XL,-2.7,-.45,2.45,H,wl,.9,bev=0)]
for y in(-2.7,-1.6,-.5): okv.append(box(XL-.12,XL-.06,y,y+.055,.45,2.45,(.9,.9,.9),.4))
okv.append(box(XL-.12,XL-.06,-2.7,-.45,1.65,1.70,(.9,.9,.9),.4))
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co
co.location=(0,-D,CZ); co.rotation_euler=(math.radians(90),0,0); cam.sensor_fit='HORIZONTAL'; cam.sensor_width=36; cam.lens=36*D/PW
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bgd=w.node_tree.nodes['Background']; bgd.inputs[0].default_value=(.75,.87,1,1); bgd.inputs[1].default_value=1
sc.view_settings.exposure=-.12
light('SUN',(0,0,0),(60,0,-62),2.6,.014,(1,.92,.80)); light('AREA',(XL-.35,-1.6,1.5),(0,-90,0),105,2.2,(.88,.94,1),2.2); light('AREA',(-.4,-6.3,2.0),(68,0,0),70,3,(1,.97,.93))
def folija():
    import numpy as np
    from mathutils import noise as N, Vector as V
    n=200; x=np.linspace(XL,XR,n); y=np.linspace(-6.6,-.02,int(n*1.77)); X,Y=np.meshgrid(x,y); Z=np.array([[.007*(N.noise(V((p*1.7,q*1.7,0)))+.6)+.004*abs(N.noise(V((p*4,q*4,3)))) for p in x] for q in y])
    me=bpy.data.meshes.new('f'); k=np.arange((X.shape[0]-1)*n).reshape(-1,n)[:,:-1].ravel()
    me.from_pydata(np.c_[X.ravel(),Y.ravel(),Z.ravel()+.003].tolist(),[],np.c_[k,k+1,k+n+1,k+n].tolist()); [setattr(p,'use_smooth',True) for p in me.polygons]
    o=bpy.data.objects.new('f',me); sc.collection.objects.link(o)
    m=bpy.data.materials.new('f'); m.use_nodes=True; nn=m.node_tree.nodes; l=m.node_tree.links; b=nn['Principled BSDF']; b.inputs['Base Color'].default_value=(.80,.83,.85,1); b.inputs['Roughness'].default_value=.13; b.inputs['Specular IOR Level'].default_value=.9
    tc=nn.new('ShaderNodeTexCoord'); pr=None
    for sk,ja,di in((1.6,.9,.09),(4.5,.85,.04),(12,.6,.012)):
        z=nn.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value=sk; z.inputs['Detail'].default_value=2; z.inputs['Distortion'].default_value=.9; l.new(tc.outputs['Object'],z.inputs[0])
        q=nn.new('ShaderNodeMath'); q.operation='SUBTRACT'; q.inputs[1].default_value=.5; l.new(z.outputs[0],q.inputs[0]); ab=nn.new('ShaderNodeMath'); ab.operation='ABSOLUTE'; l.new(q.outputs[0],ab.inputs[0]); pw=nn.new('ShaderNodeMath'); pw.operation='POWER'; pw.inputs[1].default_value=.6; l.new(ab.outputs[0],pw.inputs[0])
        bu=nn.new('ShaderNodeBump'); bu.invert=True; bu.inputs['Strength'].default_value=ja; bu.inputs['Distance'].default_value=di; l.new(pw.outputs[0],bu.inputs['Height']); pr and l.new(pr.outputs[0],bu.inputs['Normal']); pr=bu
    l.new(pr.outputs[0],b.inputs['Normal'])
    t=nn.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value=(.93,.95,.96,1); x_=nn.new('ShaderNodeMixShader'); x_.inputs[0].default_value=.36; l.new(t.outputs[0],x_.inputs[1]); l.new(b.outputs[0],x_.inputs[2]); l.new(x_.outputs[0],nn['Material Output'].inputs[0]); me.materials.append(m)
    return [o,box(XL,XR-.018,-.026,-.0,.085,.135,(1,.60,.01),.55),box(XR-.026,XR,-6.6,-.02,.085,.135,(1,.60,.01),.55)]
def tkm(col,r,tk=0):
    m=bpy.data.materials.new('t'); m.use_nodes=True; n=m.node_tree.nodes;l=m.node_tree.links; b=n['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=r
    if tk:
        tc=n.new('ShaderNodeTexCoord'); pr=None; b.inputs['Sheen Weight'].default_value=.35
        for sk,ja,di in((9,.35,.02),(260,.55,.0016)):
            z=n.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value=sk; z.inputs['Detail'].default_value=3; l.new(tc.outputs['Object'],z.inputs[0]); bu=n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=ja; bu.inputs['Distance'].default_value=di; l.new(z.outputs[0],bu.inputs['Height']); pr and l.new(pr.outputs[0],bu.inputs['Normal']); pr=bu
        l.new(pr.outputs[0],b.inputs['Normal'])
    return m
def jastuk(cx,cy,cz,sx,sy,sz,m,e=5,rot=(0,0,0),puh=.10):
    # zaobljeni jastuk: superelipsoid s blago ispupcenim stranicama
    bpy.ops.mesh.primitive_cube_add(size=2); o=bpy.context.object; b=o.modifiers.new('s','SUBSURF'); b.subdivision_type='SIMPLE'; b.levels=6; bpy.ops.object.modifier_apply(modifier='s')
    for v in o.data.vertices:
        x,y,z=v.co; d=(abs(x)**e+abs(y)**e+abs(z)**e)**(1/e); x,y,z=x/d,y/d,z/d; p=1+puh*((1-x*x)*(1-z*z)+(1-x*x)*(1-y*y))*.5; v.co=(x*sx/2,y*sy/2*p,z*sz/2*p)
    for p in o.data.polygons: p.use_smooth=True
    o.location=(cx,cy,cz); o.rotation_euler=[math.radians(q) for q in rot]; o.data.materials.append(m); return o
def kauc(cx):
    T=tkm((.70,.68,.63),.95,1); C=tkm((.03,.03,.032),.9,1); Z=tkm((.90,.52,.015),.9,1); G=tkm((.02,.02,.02),.4); W2=.80
    jastuk(cx,-.50,.225,2*W2,.80,.19,T,12,puh=.0)
    for q in(-1,1):
        jastuk(cx+q*.335,-.56,.385,.67,.70,.17,T,7,puh=.12); jastuk(cx+q*.335,-.245,.61,.67,.22,.44,T,5,(-10,0,0),puh=.16); jastuk(cx+q*(W2-.065),-.50,.36,.15,.82,.42,T,9,puh=.02)
        for y in(-.84,-.16): box(cx+q*(W2-.08)-.018,cx+q*(W2-.08)+.018,y-.018,y+.018,0,.14,(.02,.02,.02),.4)
    jastuk(cx,-.14,.44,2*W2,.14,.60,T,10,puh=.0)
    jastuk(cx-.47,-.44,.62,.40,.15,.40,C,3.2,(-18,8,14),puh=.10); jastuk(cx+.50,-.44,.61,.38,.15,.38,Z,3.2,(-18,-9,-12),puh=.10)
def djeca(e): return [e]+[k for x in e.children for k in djeca(x)]
def stvar(k):
    n0=set(bpy.data.objects)
    if k=='kauc': kauc(-.17)
    if k=='stol':
        bpy.ops.mesh.primitive_cylinder_add(radius=.36,depth=.03,vertices=160,location=(-.02,-1.62,.385)); q=bpy.context.object; q.data.materials.append(tkm((.86,.86,.84),.25)); v=q.modifiers.new('b','BEVEL'); v.width=.008; v.segments=4
        bpy.ops.mesh.primitive_cylinder_add(radius=.15,depth=.37,vertices=160,location=(-.02,-1.62,.185)); q=bpy.context.object; q.data.materials.append(tkm((.02,.02,.021),.4)); v=q.modifiers.new('b','BEVEL'); v.width=.006; v.segments=3
        for p in list(q.data.polygons): p.use_smooth=len(p.vertices)==4
        put('decor.vase-ceramic',-.12,-1.60,.40,s=.72)
    if k=='biljka': put('plant.floor-tall',.70,-.50,s=.88)
    if k=='slike':
        for x0,x1,kr in((-.58,-.08,0),(.04,.54,1)):
            box(x0,x1,-.03,0,1.32,2.0,(.015,.015,.015),.4); box(x0+.02,x1-.02,-.032,-.02,1.34,1.98,(.88,.88,.86),.7,bev=0); u=(x0+x1)/2
            if kr: box(u-.13,u+.13,-.0335,-.02,1.47,1.64,(.02,.02,.02),.7,bev=0); box(u-.13,u+.02,-.0335,-.02,1.67,1.85,(.95,.55,.01),.7,bev=0)
            else:
                bpy.ops.mesh.primitive_cylinder_add(radius=.12,depth=.004,vertices=96,location=(u,-.032,1.72),rotation=(math.pi/2,0,0)); q=bpy.context.object; q.data.materials.append(box(9,9.1,9,9.1,9,9.1,(.95,.55,.01),.7).data.materials[0]); box(u-.13,u+.13,-.0335,-.02,1.47,1.53,(.02,.02,.02),.7,bev=0)
    if k=='lampa': put('light.pendant-modern',-.84,-.80,1.70,s=.8); box(-.844,-.836,-.804,-.796,2.4,H,(.02,.02,.02),bev=0)
    return [o for o in bpy.data.objects if o not in n0]
sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_depth='16'
def R(n): sc.render.filepath=f'{out}/{n}.png'; bpy.ops.render.render(write_still=True)
for z in zad:
    if z in wm: wall.data.materials[0]=wm[z]; f=folija() if z=='glet' else []; R(z); [bpy.data.objects.remove(o) for o in f]
    elif z=='sve': wall.data.materials[0]=wm['boja']; wm['boja'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.85,.52,.02,1); [stvar(k) for k in('kauc','stol','biljka','slike','lampa')]; R('sve')
    elif z[0]=='s':
        wall.data.materials[0]=wm['boja']; n=stvar(z[3:]); assert n,z
        if z[1]=='s': [setattr(o,'visible_camera',False) for o in n]; R(z)
        else:
            for o in okv+[wall]: o.visible_camera=False
            sc.render.film_transparent=True; sc.render.image_settings.color_mode='RGBA'; R(z); sc.render.film_transparent=False; sc.render.image_settings.color_mode='RGB'
            for o in okv+[wall]: o.visible_camera=True
        [bpy.data.objects.remove(o) for o in n]

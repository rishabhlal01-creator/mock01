"""Original artwork for the app: balanced stones on still water in low, warm light.
Run with a Python that has bpy: python stones.py sage|sand out.png [width] [samples] [wide]
"wide" makes the panorama used by desktop cards: same height, more water at the sides.
The app ships these as WebP in src/assets; the sand one is warmed a little
afterwards (red x1.045, green x0.975, blue x0.89)."""
import sys, math, random, bpy
from mathutils import Vector
mood, out = sys.argv[1], sys.argv[2]; W = int(sys.argv[3]) if len(sys.argv) > 3 else 600; SPP = int(sys.argv[4]) if len(sys.argv) > 4 else 32
WIDE = len(sys.argv) > 5 and sys.argv[5] == 'wide'
P = {'sage': dict(top=(.050,.066,.046), hor=(.285,.290,.195), water=(.030,.036,.028), stone=((.11,.105,.085),(.27,.25,.20)), sun=(1,.82,.56), s=5.2, w=.75, leaf=(.10,.14,.055)),
     'sand': dict(top=(.62,.53,.43), hor=(.90,.82,.71), water=(.20,.155,.115), stone=((.23,.17,.125),(.52,.42,.33)), sun=(1,.86,.68), s=4.6, w=.95, leaf=(.27,.20,.10))}[mood]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
random.seed(4)
def mat(name): 
    m = bpy.data.materials.new(name); m.use_nodes = True; return m, m.node_tree.nodes, m.node_tree.links
# stone material
m, N, L = mat('stone'); b = N['Principled BSDF']; b.inputs['Roughness'].default_value = .62
tc = N.new('ShaderNodeTexCoord'); n1 = N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 2.2; n1.inputs['Detail'].default_value = 12; n1.inputs['Roughness'].default_value = .68
r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .34; r.color_ramp.elements[1].position = .7
r.color_ramp.elements[0].color = (*P['stone'][0], 1); r.color_ramp.elements[1].color = (*P['stone'][1], 1)
n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 26; n2.inputs['Detail'].default_value = 8
bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .28; bp.inputs['Distance'].default_value = .05
L.new(tc.outputs['Object'], n1.inputs['Vector']); L.new(tc.outputs['Object'], n2.inputs['Vector']); L.new(n1.outputs[0], r.inputs[0]); L.new(r.outputs[0], b.inputs['Base Color']); L.new(n2.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
tex = bpy.data.textures.new('lump', 'CLOUDS'); tex.noise_scale = 1.1; tex.noise_depth = 2
def stone(loc, scale, rot=(0,0,0), seed=0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=160, ring_count=80, radius=1, location=loc, rotation=rot); o = bpy.context.object; o.scale = scale
    bpy.ops.object.shade_smooth(); e = bpy.data.objects.new('e', None); e.location = (seed*3.1, seed*1.7, seed*.9); sc.collection.objects.link(e)
    d = o.modifiers.new('d', 'DISPLACE'); d.texture = tex; d.strength = .2; d.texture_coords = 'OBJECT'; d.texture_coords_object = e; o.data.materials.append(m); return o
X = 1.55
stone((X,0,.40),(1.55,1.2,.66),(0,.03,.2),1); stone((X-.10,.02,1.36),(1.08,.92,.44),(0,-.06,.9),2); stone((X+.07,0,2.05),(.76,.68,.33),(0,.08,.3),3); stone((X-.03,0,2.60),(.47,.43,.26),(0,-.1,1.2),4); stone((X+.03,0,3.02),(.25,.24,.19),(0,.1,0),5)
stone((X-2.35,-.35,.06),(.62,.5,.30),(0,0,.5),6); stone((X+2.2,1.5,.12),(1.0,.8,.46),(0,0,.2),7); stone((-3.9,5,.1),(1.5,1,.5),(0,0,.1),8)
# water
bpy.ops.mesh.primitive_plane_add(size=160, location=(0,40,0)); w, N, L = mat('water'); b = N['Principled BSDF']; b.inputs['Base Color'].default_value = (*P['water'],1); b.inputs['Roughness'].default_value = .06; b.inputs['Specular IOR Level'].default_value = .8
tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.55,1.7,1); nn = N.new('ShaderNodeTexNoise'); nn.inputs['Scale'].default_value = 1.5; nn.inputs['Detail'].default_value = 3
bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .16; bp.inputs['Distance'].default_value = .12
L.new(tc.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], nn.inputs['Vector']); L.new(nn.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal']); bpy.context.object.data.materials.append(w)
# branch with leaves, close to camera and out of focus
lm, N, L = mat('leaf'); b = N['Principled BSDF']; b.inputs['Base Color'].default_value = (*P['leaf'],1); b.inputs['Roughness'].default_value = .5
def leaf(p, ang, tilt, s):
    n = 14; vs, fs = [], []
    for i in range(n+1):
        t = i/n; hw = .23*math.sin(math.pi*t**.8)*(1-.25*t); z = -.35*t*t
        vs += [(t,-hw,z+.07*(hw/.23)),(t,0,z),(t,hw,z+.07*(hw/.23))]
        if i: a=(i-1)*3; fs += [(a,a+1,a+4,a+3),(a+1,a+2,a+5,a+4)]
    me = bpy.data.meshes.new('l'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('l', me); sc.collection.objects.link(o); o.location = p; o.rotation_euler = (tilt, random.uniform(-.3,.5), ang); o.scale = (s,)*3; me.materials.append(lm)
    for f in me.polygons: f.use_smooth = True
    o.modifiers.new('s','SUBSURF').levels = 1
for i in range(11):
    t = i/10; p = Vector(((3.9 if WIDE else 2.75)-1.25*t, -3.6+.15*t, 2.55+.75*t+.1*math.sin(5*t))); leaf(p, math.pi+(.7 if i%2 else -.6), random.uniform(.9,1.7), .56-.2*t)
# light
def area(loc, tgt, size, e, col):
    l = bpy.data.lights.new('a','AREA'); l.size = size; l.energy = e; l.color = col; o = bpy.data.objects.new('a', l); o.location = loc; o.rotation_euler = (Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o); o.visible_glossy = False
s = bpy.data.lights.new('sun','SUN'); s.energy = P['s']; s.angle = .06; s.color = P['sun']; so = bpy.data.objects.new('sun', s); so.rotation_euler = (math.radians(66), 0, math.radians(-74)); sc.collection.objects.link(so)
area((4,-5,5),(1.5,0,1),5,30,(.8,.88,1))
wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; N, L = wd.node_tree.nodes, wd.node_tree.links; tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); r = N.new('ShaderNodeValToRGB')
r.color_ramp.interpolation = 'EASE'; r.color_ramp.elements[0].position = 0; r.color_ramp.elements[0].color = (*P['hor'],1); r.color_ramp.elements[1].position = .42; r.color_ramp.elements[1].color = (*P['top'],1)
bg = N.get('Background') or N.new('ShaderNodeBackground'); L.new(tc.outputs['Generated'], sp.inputs[0]); L.new(sp.outputs['Z'], r.inputs[0]); L.new(r.outputs[0], bg.inputs['Color']); bg.inputs['Strength'].default_value = P['w']
o = N.get('World Output') or N.new('ShaderNodeOutputWorld'); L.new(bg.outputs[0], o.inputs[0])
# camera
c = bpy.data.cameras.new('c'); c.lens = 58; c.dof.use_dof = True; c.dof.focus_distance = 10.4; c.dof.aperture_fstop = .45; co = bpy.data.objects.new('c', c); cx = -.6 if WIDE else 0
if WIDE: c.sensor_fit = 'VERTICAL'; c.sensor_height = 24
co.location = (cx,-10.6,2.15); co.rotation_euler = (Vector((cx,0,1.42))-co.location).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(co); sc.camera = co
sc.render.engine = 'CYCLES'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.render.threads_mode = 'FIXED'; sc.render.threads = 2; sc.render.resolution_x = W; sc.render.resolution_y = int(W*(.375 if WIDE else 2/3)); sc.view_settings.view_transform = 'AgX'; sc.render.filepath = out; sc.render.image_settings.file_format = 'PNG'
bpy.ops.render.render(write_still=True)

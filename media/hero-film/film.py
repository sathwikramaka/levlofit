# Levlofit hero film: three phones on a balance, the app's own recordings on their screens. Everything loops in 12 s.
import bpy, math, sys, os
a = sys.argv[sys.argv.index('--')+1:]; T, OUT, KIND, FR = a[0], a[1], a[2], a[3]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; N = 720  # 12 s at 60 frames a second
lin = lambda h: tuple(((c/255+0.055)/1.055)**2.4 if c/255 > 0.04045 else c/255/12.92 for c in bytes.fromhex(h)) + (1,)
ORANGE, INK, CHALK = lin('FF6A1A'), lin('0E0E10'), lin('F0EEE9')
def mat(name, base, rough, metal=0.0, coat=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = base; p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal; p.inputs['Coat Weight'].default_value = coat; return m
ink, frame, chalk, black = mat('ink', lin('17171A'), 0.42), mat('frame', lin('2A2A2E'), 0.26, 1.0), mat('chalk', CHALK, 0.55), mat('black', (0, 0, 0, 1), 0.2)
def screen(name, path, seq):
    m = mat(name, (0, 0, 0, 1), 0.06); nt = m.node_tree; p = nt.nodes['Principled BSDF']; t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(path); t.interpolation = 'Cubic'; t.extension = 'EXTEND'
    if seq: t.image.source = 'SEQUENCE'; t.image_user.frame_duration = N; t.image_user.frame_start = 1; t.image_user.frame_offset = 0; t.image_user.use_auto_refresh = True; t.image_user.use_cyclic = True
    nt.links.new(t.outputs['Color'], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = 1.0; p.inputs['Specular IOR Level'].default_value = 0.25; return m
def rrect(name, w, h, r, z, depth, bev, m, parent):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; s = c.splines.new('POLY'); pts = []
    for cx, cy, a0 in ((w/2-r, h/2-r, 0), (-w/2+r, h/2-r, 90), (-w/2+r, -h/2+r, 180), (w/2-r, -h/2+r, 270)):
        pts += [(cx+r*math.cos(math.radians(a0+i*90/20)), cy+r*math.sin(math.radians(a0+i*90/20))) for i in range(21)]
    s.points.add(len(pts)-1); [setattr(q, 'co', (x, y, 0, 1)) for q, (x, y) in zip(s.points, pts)]; s.use_cyclic_u = True
    c.extrude = depth/2; c.bevel_depth = bev; c.bevel_resolution = 6; c.offset = -bev; o = bpy.data.objects.new(name, c); sc.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target='MESH'); o = bpy.context.object; o.select_set(False)
    o.data.materials.clear(); o.data.materials.append(m); o.parent = parent; o.location = (0, 0, z)
    if bev: [setattr(f, 'use_smooth', True) for f in o.data.polygons]; o.modifiers.new('n', 'WEIGHTED_NORMAL')
    return o
def empty(name, parent=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    e = bpy.data.objects.new(name, None); sc.collection.objects.link(e); e.parent = parent; e.location = loc; e.rotation_euler = [math.radians(v) for v in rot]; return e
W, H = 0.78, 1.732
def phone(name, m, parent, loc, yaw, lean):
    e = empty(name, parent, loc, (90 - lean, 0, yaw))
    rrect(name+'body', W+0.05, H+0.05, 0.125, 0, 0.045, 0.018, frame, e); rrect(name+'glass', W+0.028, H+0.028, 0.114, 0.0412, 0.0, 0, black, e)
    s = rrect(name+'screen', W, H, 0.1, 0.0424, 0.0, 0, m, e); uv = s.data.uv_layers.new(name='uv') if not s.data.uv_layers else s.data.uv_layers[0]
    for l in s.data.loops: v = s.data.vertices[l.vertex_index].co; uv.data[l.index].uv = (v.x/W+0.5, v.y/H+0.5)
    c = rrect(name+'cam', 0.044, 0.044, 0.0219, 0.0434, 0, 0, black, e); c.location.y = H/2-0.05
    for y, h in ((0.36, 0.22), (0.10, 0.12)): k = rrect(name+'key', 0.014, h, 0.0069, 0, 0.02, 0.003, frame, e); k.location = ((W+0.05)/2+0.003, y, 0)
    return e
beam = empty('beam', None, (0, 0, 0.42)); half = 1.4
plank = rrect('plank', half*2, 0.92, 0.09, 0, 0.05, 0.02, ink, beam)
stand = (H+0.05)/2 + 0.045
phone('A', screen('A', T+'/A/0001.png', True), beam, (-0.05, 0.02, stand), -7, 5)
phone('B', screen('B', T+'/B/0001.png', True), beam, (0.80, 0.24, stand), -20, 5)
phone('C', screen('C', T+'/C/0001.png', True), beam, (-0.88, 0.26, stand), 11, 5)
bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=0.36, depth=0.70, rotation=(math.pi/2, 0, 0), location=(0, 0, 0.0)); piv = bpy.context.object; piv.data.materials.append(mat('pivot', lin('08080A'), 0.55)); [setattr(f, 'use_smooth', len(f.vertices) == 4) for f in piv.data.polygons]
cp = chalk.node_tree.nodes['Principled BSDF']; cp.inputs['Emission Color'].default_value = CHALK; cp.inputs['Emission Strength'].default_value = 0.16
R = 0.13; bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=R); ball = bpy.context.object; bpy.ops.object.shade_smooth(); ball.data.materials.append(chalk); ball.parent = beam
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -0.02)); floor = bpy.context.object; floor.data.materials.append(mat('floor', ORANGE, 1.0)); floor.is_shadow_catcher = True; floor.visible_diffuse = False  # black stays black: no orange light thrown back on the beam
# light: one big window from the upper left front, a slim edge light from the back right
def area(loc, tgt, size, power, col=(1, 1, 1)):
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = power; l.color = col; o = bpy.data.objects.new('a', l); sc.collection.objects.link(o); o.location = loc
    from mathutils import Vector as V; o.rotation_euler = (V(tgt)-V(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
area((-3.6, -3.6, 5.6), (0, 0, 0.8), (4.2, 4.2), 420); area((3.8, 2.6, 2.6), (0, 0, 1.2), (0.7, 3.0), 170, (1, 0.93, 0.86)).data.use_shadow = False
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = ORANGE; w.node_tree.nodes['Background'].inputs[1].default_value = 0.3
nt = w.node_tree; lp = nt.nodes.new('ShaderNodeLightPath'); mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = 0.07; mr.inputs['To Max'].default_value = 0.08; nt.links.new(lp.outputs['Is Glossy Ray'], mr.inputs['Value']); nt.links.new(mr.outputs['Result'], nt.nodes['Background'].inputs[1])
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; look = empty('look'); con = cam.constraints.new('TRACK_TO'); con.target = look; con.track_axis = 'TRACK_NEGATIVE_Z'; con.up_axis = 'UP_Y'
wide = KIND == 'wide'; sc.render.resolution_x, sc.render.resolution_y = (2560, 1440) if wide else (1440, 2000)
cam.data.lens = 62; cam.data.sensor_width = 36; D = 9.5 if wide else 8.3
if wide: cam.data.shift_x = -0.25; cam.data.shift_y = 0.015
if not wide: cam.data.shift_y = 0.2
# no lens blur: every screen has to be readable
for f in range(1, N+1):  # the scene moves on whole turns of one circle, so frame 361 is frame 1
    t = (f-1)/N*2*math.pi; e = (0.5+0.5*math.cos(t))**1.4; s = e*math.cos(4*t)  # each swing is smaller, until it rests level; then it is set off again
    x = 1.08*s; beam.rotation_euler = (0, -math.radians(2.8)*s, 0); beam.keyframe_insert('rotation_euler', frame=f)
    ball.location = (x, -0.30, 0.045+R); ball.keyframe_insert('location', frame=f); ball.rotation_euler = (0, x/R, 0); ball.keyframe_insert('rotation_euler', frame=f)
    y = math.radians(-9+8*math.sin(t)); d = D-0.35*math.cos(t); cam.location = (d*math.sin(y), -d*math.cos(y), 1.55+0.22*math.cos(t)); cam.keyframe_insert('location', frame=f)
look.location = (0, 0, 1.12 if wide else 1.05)
sc.frame_start, sc.frame_end = 1, N; r = sc.render; r.engine = 'CYCLES'; r.film_transparent = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '8'; r.image_settings.compression = 0; sc.view_settings.view_transform = 'Standard'; r.use_persistent_data = True; r.fps = 60
pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in pr.devices]
c = sc.cycles; c.device = 'GPU'; c.samples = int(os.environ.get('SPP', 56)); c.use_denoising = True; c.denoiser = 'OPTIX'; c.denoising_use_gpu = True; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.max_bounces = 5; c.adaptive_threshold = 0.015; c.sample_clamp_indirect = 4
r.use_motion_blur = False
if '-' in FR: sc.frame_start, sc.frame_end = map(int, FR.split('-')); r.filepath = OUT+'/'; bpy.ops.render.render(animation=True)
else:
    for f in map(int, FR.split(',')): sc.frame_set(f); r.filepath = f'{OUT}/{f:04d}.png'; bpy.ops.render.render(write_still=True)

import bpy,bmesh,json,math
from pathlib import Path
out={}
def loft(name,rings):
    vs=[];fs=[]
    for i,(y,w,d,offset,cut) in enumerate(rings):
        for x,z in [(-1+cut,-1),(1-cut,-1),(1,-1+cut),(1,1-cut),(1-cut,1),(-1+cut,1),(-1,1-cut),(-1,-1+cut)]:
            vs.append((x*w*.5,-(z*d*.5+offset),y))
        if i:
            for j in range(8):
                a=(i-1)*8+j;b=(i-1)*8+(j+1)%8
                fs.append([a,b,b+8,a+8])
    fs+= [list(range(8)),list(range(len(vs)-8,len(vs)))]
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vs,[],fs);mesh.update()
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    bm.to_mesh(mesh);bm.free()
    assert not mesh.validate()
    out[name]=dict(v=[round(v,5) for p in mesh.vertices for v in (p.co.x,p.co.z,-p.co.y)],i=[v for f in mesh.polygons for v in f.vertices])
    print(name,len(mesh.polygons))
loft("helmet",[(-.5,.69,.73,.04,.53),(-.15,1,1,0,.43),(.19,.97,.99,-.005,.41),(.39,.78,.84,.028,.56),(.5,.46,.59,.04,.46)])
loft("guard",[(-.5,.64,.7,.09,.27),(-.29,.91,.93,.035,.31),(.14,1,1,0,.34),(.42,.86,.84,-.016,.38),(.5,.56,.6,-.04,.28)])
loft("boot",[(-.5,.96,1,0,.23),(-.16,1,.99,.005,.29),(.05,.89,.92,.04,.32),(.5,.74,.57,.18,.4)])
loft("plate",[(-.5,.67,.7,.07,.4),(-.18,.82,.95,-.025,.44),(.36,1,1,0,.34),(.5,.85,.8,.04,.29)])
loft("rail",[(-.5,.74,.9,0,.13),(-.29,1,1,0,.12),(.32,1,1,0,.12),(.5,.68,.93,.005,.12)])
Path('client/src/armor.json').write_text(json.dumps(out,separators=(',',':')))

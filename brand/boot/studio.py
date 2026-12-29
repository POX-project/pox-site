"""Ray-marched POX mark: three rounded slabs in front of a navy wall. No noise, so frames never flicker."""
import moderngl, numpy as np
import mark as m
U = 1 / m.HALF
SPAN = 1390.9 * U                                         # width of the mark in world units
FS = '''
#version 330
uniform vec2 center; uniform float px;          // px = world units per pixel
uniform vec2 P[32]; uniform int start[4], cnt[4];    // outlines: mint, coral, O, hole (origin on each slab's axis)
uniform vec3 pos[3]; uniform float rot[3], roll[3], glow[3], lit[3], level[3]; uniform vec3 col[3];
uniform float th, bev, wallz, camz, sweep, sweepA, wallk; uniform vec3 navy; uniform vec2 half2;
out vec4 O;
float poly(vec2 p,int s,int n){ if(n==0) return 1e3; vec2 v0=P[s]; float d=dot(p-v0,p-v0),sg=1.; int j=n-1;
 for(int i=0;i<n;j=i,i++){ vec2 a=P[s+i],b=P[s+j],e=b-a,w=p-a; vec2 q=w-e*clamp(dot(w,e)/max(dot(e,e),1e-9),0.,1.); d=min(d,dot(q,q));
  bvec3 c=bvec3(p.y>=a.y,p.y<b.y,e.x*w.y>e.y*w.x); if(all(c)||all(not(c))) sg=-sg; } return sg*sqrt(d); }
float shape(int k,vec2 p){ float d=poly(p,start[k],cnt[k]); if(k==2) d=max(d,-poly(p,start[3],cnt[3])); return d; }
vec3 tol(int k,vec3 p){ p-=pos[k]; float a=cos(roll[k]),b=sin(roll[k]); p.xy=vec2(a*p.x+b*p.y,a*p.y-b*p.x); float c=cos(rot[k]),s=sin(rot[k]); return vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z); }
float slab(int k,vec3 p){ vec3 q=tol(k,p); float d=shape(k,q.xy)+bev, z=abs(q.z)-th*.5+bev; return min(max(d,z),0.)+length(max(vec2(d,z),0.))-bev; }
vec2 map(vec3 p){ vec2 r=vec2(1e3,-1); for(int k=0;k<3;k++){ if(lit[k]<0.) continue; float d=slab(k,p); if(d<r.x) r=vec2(d,k);} return r; }
vec3 nrm(int k,vec3 p){ vec2 e=vec2(.0012,-.0012); return normalize(e.xyy*slab(k,p+e.xyy)+e.yyx*slab(k,p+e.yyx)+e.yxy*slab(k,p+e.yxy)+e.xxx*slab(k,p+e.xxx)); }
// soft rectangular lights seen in the reflection
float box(vec3 rd,vec3 d,vec3 up,vec2 sz,float soft){ vec3 r=normalize(cross(up,d)),u=cross(d,r); float z=dot(rd,d); if(z<=0.) return 0.; vec2 q=abs(vec2(dot(rd,r),dot(rd,u))/z)-sz; return smoothstep(soft,-soft,max(q.x,q.y)); }
vec3 env(vec3 r){ vec3 c=mix(vec3(.02,.015,.16),vec3(.10,.10,.42),smoothstep(-.6,.9,r.y));
 c+=vec3(1.)*3.2*box(r,normalize(vec3(-.75,.62,.55)),vec3(0,1,0),vec2(.42,.55),.16);
 c+=vec3(.55,.62,1.)*2.2*box(r,normalize(vec3(.95,.05,.28)),vec3(0,1,0),vec2(.16,1.4),.12);
 c+=vec3(.7,.75,1.)*.8*box(r,normalize(vec3(.1,-.95,.3)),vec3(1,0,0),vec2(.3,1.),.2);
 return c; }
float shadow(int k,vec2 q,float cs){ // outline of a turned slab; both sides are blended as it passes edge-on
 float w=max(abs(cs),.3); vec2 u=vec2(q.x/w,q.y), v=vec2(-u.x,u.y); float m=smoothstep(-.3,.3,cs);
 float d= m>.999?shape(k,u): m<.001?shape(k,v): mix(shape(k,v),shape(k,u),m); return d*mix(.45,1.,w); }
vec3 wall1(vec2 p){ vec3 c=vec3(0); for(int k=0;k<3;k++){ float cs=cos(rot[k]); vec2 o=p-pos[k].xy*1.03; float ra=cos(roll[k]),rb=sin(roll[k]); o=vec2(ra*o.x+rb*o.y,ra*o.y-rb*o.x);
  float a=max(shadow(k,o,cs),0.);
  float g=.55*exp(-a*a*14.)+.45*exp(-a*4.2); c+=col[k]*glow[k]*g*mix(.55,1.,abs(cs))*smoothstep(.16,-.16,o.y-level[k]); } return c; }
vec3 wall(vec2 p){ vec3 c=vec3(0); for(int i=0;i<10;i++){ float r=.115*sqrt((float(i)+.5)/10.),t=float(i)*2.39996; c+=wall1(p+r*vec2(cos(t),sin(t))); }
 c/=10.; return c*vec3(.24,.32,1.)*1.15+max(c-.4,0.)*.05; }
vec3 shade(vec2 frag){ vec2 s=(frag-center)*px; vec3 ro=vec3(0,0,camz), rd=normalize(vec3(s,-camz)); 
 float tw=(camz-wallz)/-rd.z; vec2 wp=(ro+rd*tw).xy, b=abs(wp)-half2; float o=length(max(b,0.))+min(max(b.x,b.y),0.);
 if(o>.62) return navy;                                 // nothing but background out here
 float t=camz-1.9; vec2 h; bool hit=false;
 if(o<.45) for(int i=0;i<200;i++){ h=map(ro+rd*t); if(h.x<.0006){hit=true;break;} t+=h.x*.92; if(t>tw) break; }
 if(!hit) return navy+wall(wp)*wallk*smoothstep(.62,-.12,o);
 int k=int(h.y+.5); vec3 p=ro+rd*t,n=nrm(k,p),r=reflect(rd,n); float f=.04+.96*pow(1.-max(dot(n,-rd),0.),5.);
 vec3 L=normalize(vec3(-.5,.75,.8)); float df=pow(max(dot(n,L),0.),1.3), bk=max(dot(n,vec3(0,0,-1)),0.);
 vec3 q=tol(k,p); float grad=mix(.62,1.12,smoothstep(-1.15,1.05,p.y-.22*p.x));
 vec3 amb=vec3(.16,.17,.30)+.92*df; 
 // light from the neighbours on the side walls
 vec3 bounce=vec3(0); for(int j=0;j<3;j++) if(j!=k&&lit[j]>0.){ vec3 d=pos[j]-p; d.y=0.; float a=length(d); bounce+=col[j]*glow[j]*max(dot(n,d/a),0.)*.30/(.25+a*a*3.); }
 vec3 c=col[k]*(amb*grad+glow[k]*.16)*lit[k]+bounce*col[k]*1.0+bounce*.05*col[k].b;
 c+=mix(vec3(1),col[k],.55)*env(r)*(f+.035)*lit[k]*(k==2?.8:1.);
 float band=(p.x+.32*p.y-sweep)/.17; c+=mix(vec3(1),col[k],.35)*sweepA*exp(-band*band)*(.16+.6*step(.02,1.-abs(q.z)/(th*.5)));
 if(q.y>level[k]) c=c*.045+navy*.9+env(r)*(f+.02)*.5*col[k];               // an unlit bar is dark glass
 else c+=col[k]*.5*smoothstep(.03,0.,level[k]-q.y)*step(level[k],.99);  // bright line where the light ends
 return mix(navy,c,smoothstep(0.,.8,lit[k])); }
vec3 srgb(vec3 c){ c=max(c,0.); return mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); }
void main(){ vec3 c=vec3(0); const int N=AA; for(int i=0;i<N;i++)for(int j=0;j<N;j++) c+=min(shade(gl_FragCoord.xy-.5+(vec2(i,j)+.5)/float(N)),vec3(1.)); O=vec4(srgb(c/float(N*N)),1); }
'''
lin = lambda c: tuple(((v/255)/12.92 if v/255 <= .04045 else ((v/255+.055)/1.055)**2.4) for v in c)


class Studio:
    def __init__(s, size, width=.48, aa=3):
        """width: the mark's width as a share of the picture width"""
        s.ctx, s.size = moderngl.create_standalone_context(backend='egl'), size
        s.p = s.ctx.program(vertex_shader='#version 330\nin vec2 v;void main(){gl_Position=vec4(v,0,1);}', fragment_shader=FS.replace('AA;', f'{aa};'))
        s.vao = s.ctx.vertex_array(s.p, s.ctx.buffer(np.array([-1, -1, 3, -1, -1, 3], 'f4')), 'v')
        s.fbo = s.ctx.framebuffer([s.ctx.texture(size, 4, dtype='f4')]); s.fbo.use(); s.width = width
        s.arr('col', [lin(c) for c in (m.MINT, m.CORAL, m.LIGHT)])

    def set(s, **k):
        for n, v in k.items(): s.p[n].value = v

    def arr(s, name, v, kind='f4'): s.p[name].write(np.array(v, kind).tobytes())

    def render(s, slide=0., rot=(0,) * 3, roll=(0,) * 3, x=(0,) * 3, y=(0,) * 3, z=(0,) * 3, glow=(1,) * 3, lit=(1,) * 3, level=(9,) * 3,
               sweep=0., sweepA=0., wall=.36, bg=m.NAVY, width=None, centre=None, h=(1,) * 3, rows=None):
        """One picture as an array of 0..1 sRGB. centre: where the mark sits, in pixels from the top left."""
        W, H = s.size; cx, cy = centre or (W / 2, H / 2)
        outer, hole = m.ring(slide, h[2]); shapes = [m.bar(531.5, h[0]), m.bar(803.5, h[1]), outer, hole or []]
        oc = (min(p[0] for p in outer) + max(p[0] for p in outer)) / 2; axis = [637.5, 909.5, oc, oc]
        pts, first, count = [], [], []
        for ps, a in zip(shapes, axis):
            first.append(len(pts)); count.append(len(ps)); pts += [((px - a) * U, -(py - m.CY) * U) for px, py in ps]
        s.arr('P', pts + [(0, 0)] * (32 - len(pts))); s.arr('start', first, 'i4'); s.arr('cnt', count, 'i4')
        s.arr('pos', [((axis[i] - m.CX + m.RECENTRE * slide) * U + x[i], y[i], z[i]) for i in range(3)])
        for n, v in (('rot', rot), ('roll', roll), ('glow', glow), ('lit', lit), ('level', level)): s.arr(n, v)
        s.set(center=(cx, H - cy), px=SPAN / (W * (width or s.width)), th=.28, bev=.030, wallz=-.55, camz=9., sweep=sweep, sweepA=sweepA,
              wallk=wall, navy=lin(bg), half2=(1.13 - .70 * max(0, slide) + max(map(abs, x)), 1. + max(map(abs, y))))
        s.vao.render()
        return np.frombuffer(s.fbo.read(components=3, dtype='f4'), 'f4').reshape(H, W, 3)[::-1]


def image(a):
    from PIL import Image
    return Image.fromarray((a.clip(0, 1) * 255 + .5).astype('u1'))

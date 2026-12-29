"""Motion of the POX mark, 60 fps. Every function returns the arguments for Studio.render()."""
from math import sin, cos, pi, radians as R
clamp = lambda u: max(0., min(1., u))
def ease(u, p=3.): u = clamp(u); return .5*(2*u)**p if u < .5 else 1-.5*(2-2*u)**p
out = lambda u, p=3.: 1-(1-clamp(u))**p
bump = lambda u: sin(pi*clamp(u))**2
def back(u, k=1.1): u = clamp(u)-1; return 1+(k+1)*u**3+k*u**2
FPS = 60
REST = R(-13)
HOLD, INTRO, LOOP, OUTRO, OFF = 12, 76, 108, 138, 102

def rest(): return dict(slide=0., rot=(REST,)*3)

def intro(f):
    """The O closes into a third bar while the three bars lean into the first turn."""
    f -= HOLD
    if f < 0: return rest()
    s = ease((f-6)/54, 3.)-.05*bump(f/22)
    lean = [R(-34)*bump((f-d)/50) for d in (10, 5, 0)]
    return dict(slide=s, rot=[REST+l for l in lean], z=[.10*bump((f-d)/50) for d in (10, 5, 0)], glow=[1+.35*bump((f-d)/50) for d in (10, 5, 0)])

def loop(f):
    """One full turn each, right to left. Starts and ends at rest."""
    u = [(f-d)/76 for d in (32, 16, 0)]
    return dict(slide=1., rot=[REST-2*pi*ease(x, 2.5) for x in u], z=[.13*bump(x) for x in u], glow=[1+.55*bump(x) for x in u])

def outro(f):
    """The O opens again, a light runs over the finished mark, then the blades turn edge-on and go dark."""
    s = 1-back(f/44, .9) if f < 44 else 0.
    swing = [R(30)*bump((f-d)/52) for d in (0, 5, 10)]
    v = [(f-92-d)/28 for d in (0, 4, 8)]
    g = ease((f-26)/62, 1.6)
    return dict(slide=s, rot=[REST+w-R(77)*ease(x, 2.2) for w, x in zip(swing, v)], z=[-.25*ease(x, 2.) for x in v],
                glow=[(1+.5*bump((f-30-d)/56))*(1-out(x, 2.)) for x, d in zip(v, (0, 6, 14))], lit=[1-ease(x-.3, 1.8) for x in v],
                sweep=-1.6+3.2*g, sweepA=bump((f-26)/62))

def off(f):
    """Shutdown: the O closes, then the lights go out one by one."""
    s = ease((f-4)/46, 3.); v = [(f-46-d)/26 for d in (16, 8, 0)]
    lean = [R(-30)*bump((f-d)/46) for d in (8, 4, 0)]
    return dict(slide=s, rot=[REST+l-R(77)*ease(x, 2.2) for l, x in zip(lean, v)], z=[-.25*ease(x, 2.) for x in v],
                glow=[1-out(x, 2.) for x in v], lit=[1-ease(x-.3, 1.8) for x in v])

PARTS = dict(intro=(intro, INTRO), loop=(loop, LOOP), outro=(outro, OUTRO), off=(off, OFF))

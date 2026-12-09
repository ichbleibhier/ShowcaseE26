"""New signed-distance shapes for the per-screen heads (lane RS).

`Shape` is a glass3d.Obj that knows the extra kinds below and hands every old kind
(capsule, torus, sphere, x, jack, star, blob, rbox) back to glass3d, so old and new
objects mix in one scene and go through the same clear-glass shader.

Sizes are CSS px like glass3d (multiplied by glass3d.S inside). `size` is the overall
extent of the object. Every kind sets:
  r      a body radius: used for the z placement (z * r in front of the word) and for
         how far the interior ray may travel, so keep it near the object's thickness;
  bound  a sphere that fully contains the object (the ray-march starts there).
Distances that are only approximate are scaled down (`lip`) so the marcher never
steps through the surface.

New kinds:
  drop       teardrop, round end down, tip up
  hourglass  two round cones meeting at a narrow waist
  lens       biconvex lens (disc), optical axis = local z
  plate      weight plate: flat annulus with a raised outer lip and hub, axis = local z
  coin       rounded flat disc, axis = local z
  dumbbell   bar along local x with two plates a side
  mobius     band twisted `twist` half-turns around a ring in the xy plane
  arc        torus cut to a fraction `frac` of a full turn, round ends
  coil       helical spring along local z, `turns` (odd), round ends
  knot       trefoil knot tube
  crystal    hexagonal bipyramid gem, long axis = local y
  star5      puffy five-point star in the xy plane (five merged round cones)
  meta       smooth union of spheres `pts` [(x, y, z, radius)] in units of size

Lane GS (Body ring shapes):
  tdrop      drop with `lobes` soft flutes twisted `twist` turns from base to tip
  heart      two round lobes running down into one tip, depth squashed by `depth`
  pebble     smooth river stone: an ellipsoid `radii` softly merged with a smaller one (`lobe`)
  tknot      (p, q) torus knot tube
  scube      rounded cube, corner radius `rr` (fraction of size); stand it on a point with tilt
  gem        round brilliant with `n` soft crown and pavilion facets, table up (local -y)
  shell      planispiral shell: a tube that grows along a log spiral, whorls merged
  glyph      rounded extruded type (`text`, Inter Display ExtraBold), face = local xy
"""
import numpy as np
from scipy.spatial import cKDTree

import glass3d as G

NEW = {'drop', 'hourglass', 'lens', 'plate', 'coin', 'dumbbell', 'mobius', 'arc', 'coil',
       'knot', 'crystal', 'star5', 'meta',
       'tdrop', 'heart', 'pebble', 'tknot', 'scube', 'gem', 'shell', 'glyph'}


def smax(a, b, k):
    return -G.smin(-a, -b, k)


def box2(u, v, cu, hu, hv, rr):
    """Rounded 2-D box in the (u, v) plane centred at (cu, 0), half sizes hu, hv."""
    du = np.abs(u - cu) - (hu - rr)
    dv = np.abs(v) - (hv - rr)
    return (np.sqrt(np.maximum(du, 0) ** 2 + np.maximum(dv, 0) ** 2)
            + np.minimum(np.maximum(du, dv), 0) - rr)


def round_cone(rho, y, r1, r2, h):
    """iq's round cone: big sphere r1 at y=0, small r2 at y=h, along +y."""
    b = (r1 - r2) / h
    a = np.sqrt(1 - b * b)
    k = -b * rho + a * y
    d0 = np.sqrt(rho ** 2 + y ** 2) - r1
    d1 = np.sqrt(rho ** 2 + (y - h) ** 2) - r2
    d2 = a * rho + b * y - r1
    return np.where(k < 0, d0, np.where(k > a * h, d1, d2))


class Shape(G.Obj):
    def __init__(self, kind, center, size, tilt, z=None, **kw):
        if kind not in NEW:
            super().__init__(kind, center, size, tilt, z=z, **kw)
            return
        self.kind = kind
        s = size * G.S
        self.s = s
        self.R = G.rot(*tilt)
        self.Rinv = self.R.T
        self.lip = 1.0
        if kind in ('drop', 'tdrop'):
            self.r1, self.r2 = s * kw.get('r1', 0.34), s * kw.get('tip', 0.035)
            self.lobes, self.tw, self.amp = kw.get('lobes', 3), kw.get('twist', 0.6), kw.get('amp', 0.16)
            if kind == 'tdrop':
                self.lip = 0.6
            self.h = s - self.r1 - self.r2
            self.r = self.r1
        elif kind == 'hourglass':
            self.r1, self.r2 = s * 0.21, s * 0.06
            self.h = s * 0.5 - self.r1
            self.r = self.r1
        elif kind == 'lens':
            self.a = s * 0.5
            t = s * kw.get('thick', 0.26)
            self.Rs = (self.a ** 2 + (t / 2) ** 2) / t
            self.off = self.Rs - t / 2
            self.r = t * 0.8
        elif kind == 'plate':
            self.r = s * 0.13
        elif kind == 'coin':
            self.hz = s * kw.get('thick', 0.07)
            self.r = s * 0.16
        elif kind == 'dumbbell':
            self.r = s * 0.16
        elif kind == 'mobius':
            self.Rt = s * 0.36
            self.hu, self.hv = s * kw.get('width', 0.13), s * kw.get('thin', 0.035)
            self.tw = kw.get('twist', 1)
            self.r = self.hu
            self.lip = 0.6
        elif kind == 'arc':
            self.r = s * kw.get('thick', 0.12)
            self.Rt = s * 0.5 - self.r
            self.alpha = np.pi * kw.get('frac', 1.0)
        elif kind == 'coil':
            self.r = s * kw.get('thick', 0.055)
            self.Rc = s * 0.5 - self.r
            n = kw.get('turns', 5)
            self.n = n if n % 2 else n + 1
            self.p = s * kw.get('pitch', 0.17)
            self.Hh = self.n * self.p / 2
            self.lip = 0.85
        elif kind == 'knot':
            self.r = s * kw.get('thick', 0.075)
            t = np.linspace(0, 2 * np.pi, 720, endpoint=False)
            c = np.stack([np.sin(t) + 2 * np.sin(2 * t), np.cos(t) - 2 * np.cos(2 * t),
                          -1.1 * np.sin(3 * t)], 1)
            c *= (s * 0.5 - self.r) / np.abs(c[:, :2]).max()
            self.curve = c
            self.tree = cKDTree(c)
        elif kind == 'crystal':
            self.A, self.B = s * kw.get('width', 0.26), s * 0.5
            self.rr = s * 0.015
            self.r = self.A
            self.lip = 0.9
        elif kind == 'star5':
            self.r1 = s * kw.get('puff', 0.25)
            self.r2 = s * 0.085
            self.h = s * 0.5 - self.r2
            self.r = self.r1
        elif kind == 'meta':
            self.pts = np.array(kw['pts'], float)
            self.k = s * kw.get('k', 0.18)
            self.r = s * self.pts[:, 3].max()
        elif kind == 'heart':
            self.r1, self.r2 = s * 0.27, s * 0.05
            self.dz = kw.get('depth', 0.72)
            self.r = self.r1 * self.dz
            self.lip = 0.85
        elif kind == 'pebble':
            self.ra = np.array(kw.get('radii', (0.5, 0.27, 0.38))) * s
            self.lobe = kw.get('lobe', True)
            self.r = self.ra.min()
            self.lip = 0.9
        elif kind == 'tknot':
            self.r = s * kw.get('thick', 0.07)
            pp, qq = kw.get('p', 2), kw.get('q', 5)
            t = np.linspace(0, 2 * np.pi, 1600, endpoint=False)
            rr = np.cos(qq * t) + 2.2
            c = np.stack([rr * np.cos(pp * t), rr * np.sin(pp * t), -np.sin(qq * t)], 1)
            c *= (s * 0.5 - self.r) / np.abs(c[:, :2]).max()
            self.curve = c
            self.tree = cKDTree(c)
        elif kind == 'scube':
            self.rr = s * kw.get('rr', 0.2)
            self.b = s * 0.5 / np.sqrt(3) * 1.15 - self.rr
            self.r = s * 0.3
        elif kind == 'gem':
            self.n = kw.get('n', 8)
            self.rg = s * 0.5
            self.rr = s * kw.get('soft', 0.025)
            self.r = s * 0.3
            self.lip = 0.9
        elif kind == 'shell':
            tm = kw.get('turns', 2.6) * 2 * np.pi
            t = np.linspace(0, tm, 2400)
            g = kw.get('grow', 0.2)
            a = np.exp(g * (t - tm))
            c = np.stack([a * np.cos(t), a * np.sin(t), kw.get('cone', 0.25) * (1 - a)], 1)
            rad = a * kw.get('tube', 0.42)
            ext = np.abs(c[:, :2]).max() + rad.max()
            k = s * 0.5 / ext
            self.curve, self.rad = c * k, rad * k
            self.tree = cKDTree(self.curve)
            self.r = self.rad.max()
            self.lip = 0.9
        elif kind == 'glyph':
            self._glyph_setup(kw.get('text', '26'), s, kw.get('depth', 0.13), kw.get('round', 0.06))
        self.lip = kw.get('lip', self.lip)
        self.bound = s * kw.get('bound', 0.56) + 4 * G.S
        if kind == 'meta':
            ext = np.linalg.norm(self.pts[:, :3], axis=1) + self.pts[:, 3]
            self.bound = s * (ext.max() + 0.05) + 4 * G.S
        zz = (z if z is not None else 2.2) * self.r
        self.c = np.array([center[0] * G.S, center[1] * G.S, zz])

    def sdf(self, p):
        if self.kind not in NEW:
            return super().sdf(p)
        q = (p - self.c) @ self.Rinv.T
        return getattr(self, '_' + self.kind)(q, self.s) * self.lip

    # ---- kinds -------------------------------------------------------
    def _drop(self, q, s):
        y = -(q[:, 1] - (s * 0.5 - self.r1))          # up from the round end's centre
        rho = np.sqrt(q[:, 0] ** 2 + q[:, 2] ** 2)
        return round_cone(rho, y, self.r1, self.r2, self.h)

    def _tdrop(self, q, s):
        y = -(q[:, 1] - (s * 0.5 - self.r1))
        rho = np.sqrt(q[:, 0] ** 2 + q[:, 2] ** 2)
        ph = np.arctan2(q[:, 2], q[:, 0])
        f = np.clip((y + self.r1) / (self.h + self.r1 + self.r2), 0, 1)
        env = np.sin(np.pi * f) ** 2                      # smooth from the base to the tip
        rho = rho * (1 + self.amp * env * np.cos(self.lobes * (ph - 2 * np.pi * self.tw * f)))
        return round_cone(rho, y, self.r1, self.r2, self.h)

    def _heart(self, q, s):
        q = q * np.array([1, 1, 1 / self.dz])
        tip = np.array([0, s * 0.5 - self.r2, 0])
        d = None
        for sg in (-1, 1):
            c = np.array([sg * s * 0.2, -s * 0.12, 0])
            u = tip - c
            h = np.linalg.norm(u)
            u = u / h
            w = q - c
            y = w @ u
            rho = np.linalg.norm(w - y[:, None] * u[None], axis=1)
            e = round_cone(rho, y, self.r1, self.r2, h)
            d = e if d is None else G.smin(d, e, s * 0.06)
        return d * self.dz

    def _pebble(self, q, s):
        def ell(p, r):
            k0 = np.linalg.norm(p / r, axis=1)
            k1 = np.linalg.norm(p / (r * r), axis=1)
            return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
        a = ell(q, self.ra)
        if not self.lobe:
            return a
        b = ell(q - np.array([0.16, -0.05, 0.04]) * s, self.ra * np.array([0.72, 0.9, 0.85]))
        return G.smin(a, b, s * 0.12)

    def _tknot(self, q, s):
        return self._knot(q, s)

    def _scube(self, q, s):
        dq = np.abs(q) - self.b
        return np.linalg.norm(np.maximum(dq, 0), axis=1) + np.minimum(dq.max(1), 0) - self.rr

    def _gem(self, q, s):
        R, rr = self.rg - self.rr, self.rr
        x, y, z = q[:, 0], q[:, 1], q[:, 2]
        Rb = self.rg * 3.4                        # facets are slightly domed so each catches light

        def facet(n, off):
            n = np.asarray(n, float)
            return np.linalg.norm(q - (off - Rb) * n[None], axis=1) - Rb
        d = facet((0, -1, 0), R * 0.36)           # table (top, local -y)
        crown, pav = np.radians(34), np.radians(42)
        for i in range(self.n):
            a = 2 * np.pi * (i + 0.5) / self.n
            d = np.maximum(d, facet((np.cos(a) * np.cos(crown), -np.sin(crown), np.sin(a) * np.cos(crown)),
                                    R * np.cos(crown) * 0.98))
            a2 = 2 * np.pi * i / self.n
            d = np.maximum(d, facet((np.cos(a2) * np.sin(pav), np.cos(pav), np.sin(a2) * np.sin(pav)),
                                    R * np.sin(pav) * 0.97))
            d = np.maximum(d, facet((np.cos(a2), 0, np.sin(a2)), R))    # girdle
        return d - rr

    def _shell(self, q, s):
        dd, ii = self.tree.query(q, k=12)
        c = self.curve[ii]
        e = np.linalg.norm(q[:, None, :] - c, axis=2) - self.rad[ii]
        return e.min(1)

    def _glyph_setup(self, text, s, depth, rnd):
        from PIL import Image, ImageDraw, ImageFont
        from scipy import ndimage
        import os
        font = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonts', 'InterDisplay-ExtraBold.otf')
        N = 900
        fnt = ImageFont.truetype(font, 640)
        img = Image.new('L', (N * 2, N), 0)
        dr = ImageDraw.Draw(img)
        dr.text((N, N // 2), text, font=fnt, fill=255, anchor='mm')
        m = np.asarray(img) > 127
        ys, xs = np.where(m)
        m = m[ys.min() - 60:ys.max() + 60, xs.min() - 60:xs.max() + 60]
        inside = ndimage.distance_transform_edt(m)
        outside = ndimage.distance_transform_edt(~m)
        sd = outside - inside                    # px, negative inside
        w = m.shape[1] - 120                     # glyph width in px
        self.px = (s * 0.92) / w                 # world units per grid px
        self.g2 = ndimage.gaussian_filter(sd, 2.0) * self.px
        self.gh, self.gw = m.shape
        self.hz = s * depth
        self.rnd = s * rnd
        self.r = self.hz
        self.lip = 0.85

    def _glyph(self, q, s):
        from scipy import ndimage
        gx = q[:, 0] / self.px + self.gw / 2
        gy = q[:, 1] / self.px + self.gh / 2
        cx, cy = np.clip(gx, 0, self.gw - 1), np.clip(gy, 0, self.gh - 1)
        d2 = ndimage.map_coordinates(self.g2, [cy, cx], order=1)
        d2 = d2 + np.hypot(gx - cx, gy - cy) * self.px
        # pillowy extrusion: the face bulges, every edge is round
        wx = d2 + self.rnd
        wz = np.abs(q[:, 2]) - self.hz + self.rnd
        return (np.sqrt(np.maximum(wx, 0) ** 2 + np.maximum(wz, 0) ** 2)
                + np.minimum(np.maximum(wx, wz), 0) - self.rnd)

    def _hourglass(self, q, s):
        rho = np.sqrt(q[:, 0] ** 2 + q[:, 2] ** 2)
        y = np.abs(q[:, 1])
        return round_cone(rho, (s * 0.5 - self.r1) - y, self.r1, self.r2, self.h)

    def _lens(self, q, s):
        z = q[:, 2]
        d1 = np.sqrt(q[:, 0] ** 2 + q[:, 1] ** 2 + (z - self.off) ** 2) - self.Rs
        d2 = np.sqrt(q[:, 0] ** 2 + q[:, 1] ** 2 + (z + self.off) ** 2) - self.Rs
        return smax(d1, d2, s * 0.02)

    def _plate(self, q, s):
        rho = np.sqrt(q[:, 0] ** 2 + q[:, 1] ** 2)
        z = q[:, 2]
        R, hole = s * 0.5, s * 0.1
        body = box2(rho, z, (R + hole) / 2, (R - hole) / 2, s * 0.045, s * 0.03)
        lip = np.sqrt((rho - (R - s * 0.065)) ** 2 + z ** 2) - s * 0.065
        hub = box2(rho, z, hole + s * 0.06, s * 0.06, s * 0.085, s * 0.03)
        return G.smin(G.smin(body, lip, s * 0.03), hub, s * 0.03)

    def _coin(self, q, s):
        rho = np.sqrt(q[:, 0] ** 2 + q[:, 1] ** 2)
        return box2(rho, q[:, 2], 0, s * 0.5, self.hz, min(self.hz * 0.9, s * 0.06))

    def _dumbbell(self, q, s):
        x = q[:, 0]
        rho = np.sqrt(q[:, 1] ** 2 + q[:, 2] ** 2)
        bar = G.seg(q, np.array([1.0, 0, 0]), s * 0.47, s * 0.04)
        ax = np.abs(x)
        d1 = _disc(ax, rho, s * 0.27, s * 0.045, s * 0.21, s * 0.035)
        d2 = _disc(ax, rho, s * 0.36, s * 0.035, s * 0.15, s * 0.03)
        return G.smin(bar, np.minimum(d1, d2), s * 0.02)

    def _mobius(self, q, s):
        rho = np.sqrt(q[:, 0] ** 2 + q[:, 1] ** 2)
        th = np.arctan2(q[:, 1], q[:, 0])
        u, v = rho - self.Rt, q[:, 2]
        ph = th * self.tw / 2
        c, sn = np.cos(ph), np.sin(ph)
        u2, v2 = c * u + sn * v, -sn * u + c * v
        return box2(u2, v2, 0, self.hu, self.hv, self.hv * 0.95)

    def _arc(self, q, s):
        rho = np.sqrt(q[:, 0] ** 2 + q[:, 1] ** 2)
        th = np.abs(np.arctan2(q[:, 1], q[:, 0]))
        tor = np.sqrt((rho - self.Rt) ** 2 + q[:, 2] ** 2) - self.r
        if self.alpha >= np.pi - 1e-6:
            return tor
        e = np.array([self.Rt * np.cos(self.alpha), self.Rt * np.sin(self.alpha), 0])
        qa = q.copy()
        qa[:, 1] = np.abs(qa[:, 1])
        cap = np.linalg.norm(qa - e, axis=1) - self.r
        return np.where(th <= self.alpha, tor, cap)

    def _coil(self, q, s):
        rho = np.sqrt(q[:, 0] ** 2 + q[:, 1] ** 2)
        th = np.arctan2(q[:, 1], q[:, 0])
        z0 = self.p * th / (2 * np.pi)
        k = np.round((q[:, 2] - z0) / self.p)
        kmin = np.ceil((-self.Hh - z0) / self.p - 1e-9)
        kmax = np.floor((self.Hh - z0) / self.p + 1e-9)
        k = np.clip(k, kmin, kmax)
        zh = z0 + k * self.p
        d = np.sqrt((rho - self.Rc) ** 2 + (q[:, 2] - zh) ** 2) - self.r
        for sg in (-1, 1):
            e = np.array([-self.Rc, 0, sg * self.Hh])
            d = np.minimum(d, np.linalg.norm(q - e, axis=1) - self.r)
        return d

    def _knot(self, q, s):
        _, i = self.tree.query(q)
        c, n = self.curve, len(self.curve)
        best = None
        for j in (-1, 0):
            a, b = c[(i + j) % n], c[(i + j + 1) % n]
            ab = b - a
            t = np.clip(((q - a) * ab).sum(1) / (ab * ab).sum(1), 0, 1)
            d = np.linalg.norm(q - a - ab * t[:, None], axis=1)
            best = d if best is None else np.minimum(best, d)
        return best - self.r

    def _crystal(self, q, s):
        y = np.abs(q[:, 1])
        A, B = self.A - self.rr, self.B - self.rr
        nrm = np.sqrt(1 / A ** 2 + 1 / B ** 2)
        d = None
        for a in (0, 60, 120):
            t = np.radians(a)
            h = np.abs(q[:, 0] * np.cos(t) + q[:, 2] * np.sin(t))
            f = (h / A + y / B - 1) / nrm
            d = f if d is None else np.maximum(d, f)
        return d - self.rr

    def _star5(self, q, s):
        # five round cones from a fat middle to small round tips, smoothly merged:
        # curved everywhere, so the glass never shows a flat dead face
        d = None
        for i in range(5):
            a = np.radians(-90 + 72 * i)
            u = np.array([np.cos(a), np.sin(a), 0])
            y = q @ u
            rho = np.linalg.norm(q - y[:, None] * u[None], axis=1)
            e = round_cone(rho, y, self.r1, self.r2, self.h)
            d = e if d is None else G.smin(d, e, s * 0.07)
        return d

    def _meta(self, q, s):
        d = None
        for x, y, z, r in self.pts:
            e = np.linalg.norm(q - np.array([x, y, z]) * s, axis=1) - r * s
            d = e if d is None else G.smin(d, e, self.k)
        return d


def _disc(ax, rho, cx, hx, hr, rr):
    """Rounded disc around the x axis: thickness 2*hx at |x|=cx, radius hr."""
    dx = np.abs(ax - cx) - (hx - rr)
    dr = rho - (hr - rr)
    return (np.sqrt(np.maximum(dx, 0) ** 2 + np.maximum(dr, 0) ** 2)
            + np.minimum(np.maximum(dx, dr), 0) - rr)

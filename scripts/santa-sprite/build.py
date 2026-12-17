import numpy as np, math, json
from PIL import Image

q = np.asarray(Image.open('santa-top.png').convert('RGBA')).copy()
H0, W0 = q.shape[:2]

# ---- the upper body: above the coat's hem, no poles, no snow -------------
up = q.copy()
yy, xx = np.mgrid[0:H0, 0:W0]
up[yy >= 52] = 0
up[(xx < 31) & (yy >= 42)] = 0          # the left pole and snow
up[(xx >= 64) & (yy >= 47)] = 0         # the right pole under the glove
up[xx < 12] = 0                          # loose snow pixels
# the coat's cut hem gets the sprite's dark outline, so it reads finished
for x in range(W0):
    col = np.where(up[:52, x, 3] > 0)[0]
    if len(col) and col.max() >= 49:
        up[col.max(), x] = (105, 23, 22, 255)

def mask(cond):
    return cond & (up[..., 3] > 0)

green = np.zeros((H0, W0), bool)
for c in [(34, 86, 55), (38, 46, 35), (81, 102, 87)]:
    green |= (up[..., :3] == c).all(-1)
sack = mask(((xx < 34) & (yy < 44)) | ((xx < 42) & (yy < 21) & (yy > 8)))
pom = mask((xx >= 27) & (xx <= 39) & (yy <= 9))
gloveL = mask(green & (xx >= 33) & (xx <= 47) & (yy >= 30) & (yy <= 42))
gloveR = mask(green & (xx >= 62))
body = mask(np.ones((H0, W0), bool)) & ~sack & ~pom & ~gloveL & ~gloveR

# ---- palette (Santa's own) ------------------------------------------------
RED = (211, 45, 36); RED_D = (157, 28, 30); RED_DD = (120, 24, 24)
OUT = (105, 23, 22); OUT_B = (24, 18, 16)
FUR = (250, 238, 225)
BOOT = (53, 27, 23); BOOT_D = (33, 26, 22); BOOT_L = (77, 48, 38)
BLADE = (205, 214, 222); BLADE_L = (247, 250, 252); HOLD = (110, 116, 124)

FW, FHH = 84, 71          # frame size, art px
OX = 6                    # upper body x offset in the frame
ICE = 68                  # the ice line (blade bottom), art px
HIP_Y = 50
L1, L2 = 9.3, 8.9       # thigh, shin

def seg_dist(px, py, ax, ay, bx, by):
    vx, vy = bx - ax, by - ay
    L2_ = vx * vx + vy * vy or 1e-9
    t = np.clip(((px - ax) * vx + (py - ay) * vy) / L2_, 0, 1)
    cx, cy = ax + t * vx, ay + t * vy
    return np.hypot(px - cx, py - cy), (px - cx), (py - cy), vx, vy

def ik(hx, hy, ax, ay):
    dx, dy = ax - hx, ay - hy
    d = min(math.hypot(dx, dy), L1 + L2 - 0.05)
    base = math.atan2(dy, dx)
    cosA = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)
    A = math.acos(max(-1, min(1, cosA)))
    # knee forward (+x): of the two bends take the one with the larger x
    k1 = (hx + L1 * math.cos(base - A), hy + L1 * math.sin(base - A))
    k2 = (hx + L1 * math.cos(base + A), hy + L1 * math.sin(base + A))
    return k1 if k1[0] > k2[0] else k2

def foot_path(th):
    """ankle (relative to the hip) and blade tilt for one leg at cycle phase
    th in [0,1). Four phases (the other leg runs half a cycle behind):
    0-.25 PUSH: on the ice, out and back, the blade on its edge;
    .25-.5 RETURN: skims back under him (lifts 1px at most), then settles;
    .5-.75 GLIDE: planted, sliding forward while the other leg pushes;
    .75-1 TOGETHER: both skates glide side by side."""
    sole = ICE - 2 - HIP_Y
    if th < 0.25:
        t = th / 0.25
        e = 1 - (1 - t) ** 2
        return 1 - 12 * e, sole - (0.9 if t > 0.85 else 0), 0.16 * t
    if th < 0.5:
        t = (th - 0.25) / 0.25
        if t < 0.6:
            u = t / 0.6
            e = u * u * (3 - 2 * u)
            return -11 + 11 * e, sole - 1.0 * math.sin(math.pi * u), 0.16 * (1 - e)
        return 0, sole, 0.0
    if th < 0.75:
        t = (th - 0.5) / 0.25
        return 2 * t, sole, 0.0
    t = (th - 0.75) / 0.25
    return 2 - t, sole, 0.0

def draw_leg(img, hx, hy, fx, depth, turn, far):
    """fx: ankle x from the hip; depth: px nearer (+, lower) or farther (−);
    turn 0..1: the blade turned outward (foreshortened) for a push"""
    tilt = 0.0
    ax, ay = hx + fx, hy + (ICE - 2 - HIP_Y) + depth
    kx, ky = ik(hx, hy, ax, ay)
    Y, X = np.mgrid[0:FHH, 0:FW]
    PX, PY = X + 0.5, Y + 0.5
    r = 2.9
    d1, ox1, oy1, vx1, vy1 = seg_dist(PX, PY, hx, hy, kx, ky)
    d2, ox2, oy2, vx2, vy2 = seg_dist(PX, PY, kx, ky, ax, ay)
    leg = (d1 <= r) | (d2 <= r)
    rim = ((d1 <= r + 1) | (d2 <= r + 1)) & ~leg
    # shade the back of the leg: the side away from the knee's bend
    def back(ox, oy, vx, vy):
        n = math.hypot(vx, vy) or 1
        return (ox * (-vy / n) + oy * (vx / n))
    sh = np.where(d1 <= d2, back(ox1, oy1, vx1, vy1), back(ox2, oy2, vx2, vy2))
    base, shade = (RED_D, RED_DD) if far else (RED, RED_D)
    # boot: from the ankle a shaft up 3 and a foot forward 4, tilted
    ca, sa = math.cos(tilt), math.sin(tilt)
    def rot(x, y):  # about the ankle
        return ax + x * ca - y * sa, ay + x * sa + y * ca
    boot = np.zeros((FHH, FW), bool)
    for bx_ in np.arange(-2.6, 5.4, 0.25):
        for by_ in np.arange(-3.4, 1.6, 0.25):
            if bx_ > 2.4 and by_ < -1.0:
                continue        # the instep slopes
            px, py = rot(bx_, by_)
            iy, ix = int(math.floor(py)), int(math.floor(px))
            if 0 <= iy < FHH and 0 <= ix < FW:
                boot[iy, ix] = True
    bootrim = np.zeros_like(boot)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            bootrim |= np.roll(np.roll(boot, dy, 0), dx, 1)
    bootrim &= ~boot
    # the blade: holders under heel and toe, the runner below, toe curl
    blade, blade_l, hold = [], [], []
    k = 1 - 0.45 * turn      # a turned-out blade looks shorter
    for bx_ in np.arange(-3.5 * k, 7.1 * k, 0.5):
        blade.append(rot(bx_, 3.0))
    blade_l.append(rot(7.5 * k, 2.0))
    for bx_ in (-1.5, 3.5):
        hold.append(rot(bx_, 2.0))

    def put(pts, col):
        for px, py in pts:
            iy, ix = int(math.floor(py)), int(math.floor(px))
            if 0 <= iy < FHH and 0 <= ix < FW:
                img[iy, ix] = (*col, 255)
    o = OUT_B if far else OUT
    img[rim & (img[..., 3] == 0)] = (*o, 255)
    m = leg
    img[m] = (*base, 255)
    img[m & (sh > 0.8)] = (*shade, 255)
    # white fur cuff where the trouser meets the boot
    cuff = (d2 <= r) & (np.abs((PY - (ay - 4.0))) <= 0.9)
    img[cuff] = (*(FUR if not far else (205, 192, 186)), 255)
    img[bootrim & (img[..., 3] == 0)] = (*OUT_B, 255)
    img[boot] = (*(BOOT_D if far else BOOT), 255)
    # one light pixel on the toe
    tx, ty = rot(3.5, -0.5)
    if 0 <= int(ty) < FHH and 0 <= int(tx) < FW and not far:
        img[int(ty), int(tx)] = (*BOOT_L, 255)
    put(hold, HOLD)
    put(blade, BLADE if not far else (150, 158, 166))
    put(blade_l, BLADE_L if not far else (170, 178, 186))
    return rot(1.5, 3.0)  # the blade's middle on the ice

def stamp(img, src, m, dx, dy, union=False):
    ys, xs = np.where(m)
    for (y, x) in zip(ys, xs):
        for (ddx, ddy) in ([(dx, dy), (0, 0)] if union and (dx or dy) else [(dx, dy)]):
            Y, X = y + ddy, x + OX + ddx
            if 0 <= Y < FHH and 0 <= X < FW:
                img[Y, X] = src[y, x]


# poses: (near ankle x, near depth, near turn), (far …), body shift, glove swing
POSES = [((1, 0, 0), (-1, 0, 0), 0, 0)]      # 0 glide: skates side by side
STEPS = 6
for i in range(1, STEPS + 1):                # 1-6: the left (near) skate slides out and back
    e = i / STEPS
    POSES.append(((1 - 14 * e, 1.2 * e, e), (-1 + 1.5 * e, 0, 0), 1 if e > 0.3 else 0, 1 if e > 0.5 else 0))
for i in range(1, STEPS + 1):                # 7-12: the right (far) skate
    e = i / STEPS
    POSES.append(((1 + 0.5 * e, 0, 0), (-1 - 13 * e, -1.2 * e, e), 1 if e > 0.3 else 0, -1 if e > 0.5 else 0))
frames, meta = [], []
for (nx, nd, nt), (fx_, fd, ft), shift, sw in POSES:
    img = np.zeros((FHH, FW, 4), np.uint8)
    hx_far, hx_near = 42 + OX + shift, 46 + OX + shift
    hy = HIP_Y
    draw_leg(img, hx_far, hy, fx_, fd, ft, True)
    # the sack and pompom sway a pixel the other way from the weight (follow-through)
    # sack, body and pompom move as one (a counter-sway opened a 1px seam)
    stamp(img, up, sack, shift, 0)
    stamp(img, up, body, shift, 0)
    stamp(img, up, pom, shift, 0)
    stamp(img, up, gloveL, shift - sw, 0, union=True)
    stamp(img, up, gloveR, shift + sw, 0, union=True)
    near = np.zeros_like(img)
    draw_leg(near, hx_near, hy, nx, nd, nt, False)
    coat = img[..., 3] > 0
    put_mask = (near[..., 3] > 0) & ~(coat & (np.mgrid[0:FHH, 0:FW][0] < HIP_Y + 2))
    img[put_mask] = near[put_mask]
    frames.append(img)
    meta.append({'nearX': hx_near + nx, 'farX': hx_far + fx_})
strip = np.concatenate(frames, axis=1)
Image.fromarray(strip).save('santa-skate-orig.png', optimize=True)
json.dump({'fw': FW, 'fh': FHH, 'frames': meta}, open('skate-meta.json', 'w'))
sheet = Image.new('RGB', (FW * 6 * len(frames), FHH * 6))
for i, fr in enumerate(frames):
    b = Image.new('RGBA', (FW, FHH), (12, 12, 12, 255)); b.alpha_composite(Image.fromarray(fr))
    sheet.paste(b.convert('RGB').resize((FW * 6, FHH * 6), Image.NEAREST), (i * FW * 6, 0))
sheet.save('pose_grid.png')
a = strip[..., 3]; print('ok', strip.shape, 'lowest', np.where(a.any(1))[0].max(), meta)

"""Fundaluri aeriene ilustrate (provizorii, până intră fotografiile reale)."""
import numpy as np
from PIL import Image

W, H = 1920, 1080


def noise(n, beta, seed):
    rng = np.random.default_rng(seed)
    fx = np.fft.fftfreq(n)[None, :]
    fy = np.fft.fftfreq(n)[:, None]
    f = np.sqrt(fx * fx + fy * fy)
    f[0, 0] = 1
    spec = np.exp(2j * np.pi * rng.random((n, n))) / f ** beta
    spec[0, 0] = 0
    a = np.real(np.fft.ifft2(spec))
    return (a - a.min()) / (a.max() - a.min())


def ramp(v, stops):
    xs = [s[0] for s in stops]
    return np.stack([np.interp(v, xs, [s[1][i] for s in stops]) for i in range(3)], -1)


def render(kind, seed, path):
    n = 1024
    h = noise(n, 2.2, seed)
    detail = noise(n, 1.2, seed + 1)
    patch = noise(n, 1.7, seed + 2)
    water = None
    if kind == "iarna":
        h = h ** 1.7 * 260 + detail * 6
        water = 34
        col = ramp(h, [(34, (70, 82, 92)), (60, (58, 70, 66)), (95, (120, 128, 138)),
                       (135, (222, 230, 240)), (260, (255, 255, 255))])
        col[(patch > .56) & (h < 100)] = (34, 52, 46)
        sky, haze, cam = ((82, 122, 170), (206, 222, 238)), (196, 212, 230), 175
    elif kind == "desert":
        x, y = np.meshgrid(np.arange(n), np.arange(n))
        warp = noise(n, 2.6, seed + 3) * 34
        s = (2 * np.pi * (x * 5 + y * 3) / n + warp) % (2 * np.pi) / (2 * np.pi)
        dune = np.where(s < .72, (s / .72) ** 1.4, ((1 - s) / .28) ** 1.1)
        h = dune * (20 + patch * 62) + h * 46
        col = ramp(h + detail * 6, [(0, (150, 84, 44)), (45, (196, 122, 62)),
                                    (90, (226, 164, 92)), (135, (244, 204, 138))])
        sky, haze, cam = ((88, 140, 196), (244, 220, 186)), (236, 206, 168), 170
    elif kind == "toamna":
        h = h ** 1.4 * 170
        trees = noise(n, .55, seed + 4)
        col = ramp(patch * .72 + trees * .28, [(.2, (44, 66, 38)), (.4, (112, 108, 36)),
                   (.52, (196, 128, 28)), (.64, (178, 70, 26)), (.8, (110, 34, 22))])
        col *= (.55 + trees * .9)[..., None]
        h = h + trees * 7
        water = 30
        sky, haze, cam = ((110, 138, 170), (236, 214, 196)), (206, 186, 176), 185
    else:  # coasta tropicala
        h = (h - .47) * 330 + detail * 5
        water = 0
        col = ramp(h, [(0, (232, 214, 164)), (7, (232, 214, 164)), (12, (52, 128, 66)),
                       (60, (30, 94, 52)), (160, (92, 108, 84))])
        col *= (.75 + noise(n, .7, seed + 4) * .5)[..., None]
        sky, haze, cam = ((40, 126, 206), (190, 230, 244)), (170, 212, 230), 120

    if water is not None:
        under = h <= water
        depth = water - h
        h = np.where(under, water, h)
        if kind == "tropic":
            wc = ramp(depth, [(0, (120, 220, 204)), (14, (36, 176, 190)),
                              (45, (10, 108, 156)), (160, (6, 56, 108))])
        else:
            wc = ramp(depth, [(0, (90, 128, 138)), (20, (38, 70, 90)), (80, (20, 40, 62))])
        wc *= (.94 + detail * .12)[..., None]
        col = np.where(under[..., None], wc, col)

    gx = np.roll(h, -1, 1) - np.roll(h, 1, 1)
    gy = np.roll(h, -1, 0) - np.roll(h, 1, 0)
    light = np.clip(1 - gx * .075 - gy * .045, .5, 1.35)
    col = np.clip(col * light[..., None], 0, 255)

    # proiectie in perspectiva, rand cu rand
    zs = 8 * (1400 / 8) ** np.linspace(0, 1, 620)
    cols = np.arange(W)
    off = (cols - W / 2) / (W / 2)
    ix = (512 + off[None, :] * zs[:, None] * .95).astype(int) % n
    iy = np.broadcast_to((zs[:, None] + 40).astype(int) % n, ix.shape)
    cam_h = max(cam, float(h[40:110, 420:600].max()) + 55)
    horizon = H * .36
    ys = (cam_h - h[iy, ix]) / zs[:, None] * 720 + horizon
    cm = np.minimum.accumulate(ys, axis=0)
    rows = np.arange(H)
    t = (rows / horizon).clip(0, 1) ** 1.6
    img = np.array(sky[0]) * (1 - t[:, None]) + np.array(sky[1]) * t[:, None]
    img = np.repeat(img[:, None, :], W, 1)
    clouds = noise(2048, 2.1, seed + 9)[:H, :W]
    a = np.clip((clouds - .52) * 2.2, 0, .75) * np.clip((horizon * 1.05 - rows) / horizon, 0, 1)[:, None]
    img = img * (1 - a[..., None]) + 250 * a[..., None]
    for c in range(W):
        idx = np.searchsorted(-cm[:, c], -rows)
        hit = idx < len(zs)
        i = idx[hit]
        fog = np.clip((zs[i] - 180) / 1150, 0, .92)[:, None]
        img[hit, c] = col[iy[i, c], ix[i, c]] * (1 - fog) + np.array(haze) * fog
    Image.fromarray(img.clip(0, 255).astype(np.uint8)).save(path, quality=88)

# Home-screen / bookmark icons: pixel-art "Always." wordmark over a warm sunset and a grassy rock ledge.
# 45x45 design, integer-scaled (crisp): 180 = x4, 192 = x4 + pad, 512 = x11 + pad. Also the 1200x630 share card.
from PIL import Image
N = 45
H = lambda c: tuple(int(c[i:i+2], 16) for i in (1, 3, 5))
img = [[None] * N for _ in range(N)]
sky = ['#5a4a9a', '#7a5aa8', '#a866aa', '#d87aa8', '#f096a0', '#ffb08e', '#ffc88a', '#ffdca0']
for y in range(N):
    for x in range(N): img[y][x] = sky[min(7, y * 8 // 34)]
for (x, y) in [(3, 3), (10, 6), (17, 2), (25, 5), (6, 9), (21, 8), (40, 11), (14, 10)]: img[y][x] = '#fff6e0'
for yy in range(-3, 4):                     # crescent moon
    for xx in range(-3, 4):
        if xx * xx + yy * yy <= 10 and (xx - 2) ** 2 + (yy + 1) ** 2 > 6: img[6 + yy][37 + xx] = '#fff1c8'
# rolling hills + ledge
import math
for x in range(N):
    hh = 31 + round(math.sin(x / 5) * 1.4)
    for y in range(hh, N): img[y][x] = '#8a6ab8' if y < 35 else img[y][x]
for x in range(N):
    for y in range(35, N): img[y][x] = '#a8693e' if (x * 7 + y * 3) % 9 else '#c98a54'
    img[35][x] = '#a6e36e'; img[36][x] = '#69bf48'; img[37][x] = '#3d8a3c' if x % 3 else '#69bf48'
    img[44][x] = '#7a4a2a'
for x in (4, 5, 15, 27, 28, 39): img[34][x] = '#69bf48'   # grass tufts
for (x, c) in [(9, '#5aa8ff'), (33, '#5aa8ff')]: img[40][x] = c; img[41][x] = '#c8ecff'   # blue gems in the rock
# wordmark glyphs (rows 0-7, x-height rows 3-6, descender row 7)
G = {
 'A': ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#', '.....'],
 'l': ['##', '##', '##', '##', '##', '##', '##', '..'],
 'w': ['.....', '.....', '.....', '#...#', '#.#.#', '#.#.#', '.#.#.', '.....'],
 'a': ['....', '....', '....', '.###', '#..#', '#..#', '.###', '....'],
 'y': ['....', '....', '....', '#..#', '#..#', '.###', '...#', '###.'],
 's': ['....', '....', '....', '.###', '##..', '..##', '###.', '....'],
 '.': ['..', '..', '..', '..', '..', '##', '##', '..'],
}
word = 'Always.'; gap = 2
width = sum(len(G[c][0]) for c in word) + gap * (len(word) - 1)
x0, y0 = (N - width) // 2, 15
mask = set()
x = x0
for c in word:
    for r, row in enumerate(G[c]):
        for i, ch in enumerate(row):
            if ch == '#': mask.add((x + i, y0 + r))
    x += len(G[c][0]) + gap
dark = '#2a1428'
for (mx, my) in mask:                       # drop shadow (1 down, 1 right)
    for (dx, dy) in [(1, 1), (1, 2), (0, 2)]:
        if (mx + dx, my + dy) not in mask: img[my + dy][mx + dx] = '#5a2a48'
for (mx, my) in mask:                       # outline
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            p = (mx + dx, my + dy)
            if p not in mask and 0 <= p[0] < N and 0 <= p[1] < N: img[p[1]][p[0]] = dark
for (mx, my) in mask:                       # letters: cream, top light, lower warm shade
    top = (mx, my - 1) not in mask; bot = (mx, my + 1) not in mask
    img[my][mx] = '#ffffff' if top else ('#ffc870' if bot else '#fff1c8')
def render(size, pad, path):
    s = (size - pad * 2) // N; off = (size - s * N) // 2
    im = Image.new('RGB', (size, size), H(sky[0]))
    px = im.load()
    for yy in range(size):
        for xx in range(size):
            gx, gy = (xx - off) // s, (yy - off) // s
            if 0 <= gx < N and 0 <= gy < N: px[xx, yy] = H(img[gy][gx])
            else: px[xx, yy] = H(img[min(N - 1, max(0, gy))][min(N - 1, max(0, gx))])
    im.save(path)
render(180, 0, 'public/icons/icon-180.png'); render(192, 0, 'public/icons/icon-192.png'); render(512, 0, 'public/icons/icon-512.png')
render(32, 0, 'public/icons/favicon-32.png') if False else None
# favicon 32: just the design downsampled by nearest is muddy; render the 36 design 1:1 and crop to 32 around the word
im = Image.new('RGB', (N, N)); im.putdata([H(img[y][x]) for y in range(N) for x in range(N)]); im.crop((2, 6, 43, 47)).resize((64, 64), Image.NEAREST).save('public/icons/favicon-64.png')
# share card 1200x630: design x17 centered on the sunset
card = Image.new('RGB', (1200, 630), H(sky[3])); big = im.resize((585, 585), Image.NEAREST); card.paste(big, (307, 22)); card.save('public/icons/og.png')
print('icons written', width, 'px wordmark')

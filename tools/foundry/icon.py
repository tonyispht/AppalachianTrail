"""The app icon: ridges at dusk and a trunk with a white blaze. usage: python3 icon.py <out dir>"""
import cairocffi as C, math, sys
def draw(n, mask):
    s = C.ImageSurface(C.FORMAT_ARGB32, n, n); c = C.Context(s); c.scale(n / 512, n / 512)
    if not mask:
        r = 96; c.new_path()
        for x, y, a in ((512 - r, r, -90), (512 - r, 512 - r, 0), (r, 512 - r, 90), (r, r, 180)): c.arc(x, y, r, math.radians(a), math.radians(a + 90))
        c.close_path(); c.clip()
    def grad(x0, y0, x1, y1, st):
        g = C.LinearGradient(x0, y0, x1, y1)
        for o, k in st: g.add_color_stop_rgb(o, *k)
        c.set_source(g)
    grad(0, 0, 0, 512, ((0, (.16, .25, .36)), (.36, (.86, .55, .36)), (.55, (.97, .82, .55)))); c.paint(); c.set_source_rgba(1, .93, .72, .9); c.arc(392, 172, 34, 0, 7); c.fill()
    def ridge(pts, col):
        c.move_to(0, 512); c.line_to(0, pts[0][1])
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]): c.curve_to((x0 + x1) / 2, y0, (x0 + x1) / 2, y1, x1, y1)
        c.line_to(512, 512); c.close_path(); c.set_source_rgb(*col); c.fill()
    ridge([(0, 262), (90, 214), (190, 268), (300, 196), (410, 262), (512, 226)], (.47, .50, .55)); ridge([(0, 322), (120, 268), (230, 330), (350, 258), (512, 322)], (.27, .38, .37)); ridge([(0, 372), (150, 338), (280, 388), (400, 330), (512, 378)], (.13, .25, .19)); ridge([(0, 440), (200, 408), (360, 446), (512, 420)], (.06, .13, .09))
    c.move_to(192, -10); c.line_to(320, -10); c.curve_to(322, 250, 326, 420, 352, 522); c.line_to(160, 522); c.curve_to(186, 420, 190, 250, 192, -10); c.close_path(); grad(176, 0, 336, 0, ((0, (.13, .09, .06)), (.4, (.36, .26, .18)), (1, (.10, .07, .05)))); c.fill()
    c.set_line_width(5); c.set_line_cap(C.LINE_CAP_ROUND); c.set_source_rgba(.04, .03, .02, .55)
    for x in (206, 224, 290, 304, 314): c.move_to(x, -5); c.curve_to(x + 6, 140, x - 7, 300, x + (x - 256) * .18, 520); c.stroke()
    c.set_source_rgb(.97, .97, .94); c.rectangle(228, 150, 56, 158); c.fill(); return s
for n in (192, 512): draw(n, False).write_to_png(f'{sys.argv[1]}/icon-{n}.png')
draw(512, True).write_to_png(f'{sys.argv[1]}/mask-512.png')

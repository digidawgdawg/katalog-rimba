"""Render the invitation artwork in order using Cairo, librsvg, GdkPixbuf, and WebP.

Run python3 render-assets.py. Use --corner, --cluster, --seal, --spray, or
--plain-seal to import illustrations. Subsequent runs reuse their saved PNGs.
Use --start and --end to render a contiguous part of the set.
"""

from argparse import ArgumentParser
import ctypes as C
from ctypes.util import find_library
from pathlib import Path
from random import Random
from tempfile import TemporaryDirectory
import struct
import zlib


OUT = Path(__file__).resolve().parent
GOLD = "#C5A059"
BROWN = "#5C4738"
ICON_OUTLINE = 3.3
ICON_DETAIL = 2.5

DEFS = """
<linearGradient id="gold" x2="0.88" y2="1">
  <stop stop-color="#927041"/><stop offset=".33" stop-color="#C5A059"/>
  <stop offset=".56" stop-color="#DCC087"/><stop offset=".76" stop-color="#C5A059"/>
  <stop offset="1" stop-color="#997448"/>
</linearGradient>
<linearGradient id="leaf" x2="0.8" y2="1">
  <stop stop-color="#5E7158"/><stop offset=".58" stop-color="#7A8B74"/>
  <stop offset="1" stop-color="#ACB39A"/>
</linearGradient>
<radialGradient id="petal">
  <stop stop-color="#BD9F87"/><stop offset=".55" stop-color="#E7DAC9"/>
  <stop offset="1" stop-color="#FAF7F2"/>
</radialGradient>
"""


def path(d, stroke=GOLD, width=1, fill="none", opacity=1):
    return (f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{width}" '
            f'opacity="{opacity}"/>')


def group(markup, transform="", opacity=1):
    return f'<g transform="{transform}" opacity="{opacity}">{markup}</g>'


def dot(x, y, radius, color=GOLD):
    return f'<circle cx="{x}" cy="{y}" r="{radius}" fill="{color}"/>'


def ring(x, y, radius, stroke=BROWN, width=ICON_OUTLINE):
    return (f'<circle cx="{x}" cy="{y}" r="{radius}" fill="none" '
            f'stroke="{stroke}" stroke-width="{width}"/>')


def leaf(length, breadth, color, vein, twist=0):
    silhouette = (f"M0 0 C{length*.27} {-breadth} {length*.72} {-breadth*.95+twist} "
                  f"{length} {twist} C{length*.68} {breadth*.46+twist} "
                  f"{length*.25} {breadth*.43} 0 0Z")
    return (path(silhouette, "none", fill=color)
            + path(f"M0 0 Q{length*.49} {-breadth*.25} {length*.9} {twist*.88}",
                   vein, .55, opacity=.65))


def placed_leaf(x, y, angle, length, breadth, color="url(#leaf)", twist=0):
    return group(leaf(length, breadth, color, "#E5D5A6", twist),
                 f"translate({x} {y}) rotate({angle})")


def acanthus():
    gold = "url(#gold)"
    return "".join([
        path("M0 0 C14 -17 32 -23 50 -20 C70 -17 78 1 70 10 C64 17 54 14 53 7 "
             "C52 2 57 -1 61 1 C64 2 64 6 61 7", gold, 1.4),
        path("M8 -8 C24 -22 29 -38 44 -45 C39 -37 42 -32 36 -28 C44 -32 49 -31 55 -30 "
             "C46 -24 34 -20 22 -17Z", gold, .65, gold),
        path("M17 -14 C22 -29 14 -41 23 -49 C22 -42 31 -38 27 -31 "
             "C35 -41 39 -47 45 -48", gold, .9),
        path("M32 -20 C48 -22 61 -31 69 -28 C75 -26 74 -20 70 -20", gold, 1),
        path("M28 -17 C40 -14 42 -3 38 2 C35 6 30 4 31 0 M6 -4 C14 -8 20 -6 24 -2", gold, .8),
        path("M73 9 C85 1 89 -14 99 -14 C104 -14 105 -8 101 -6 C98 -5 96 -8 97 -10 "
             "M78 6 C88 4 95 6 100 10", gold, 1),
        placed_leaf(70, 11, 18, 24, 4.9, gold, 1),
        placed_leaf(44, -19, 18, 19, 4.1, gold),
        placed_leaf(88, -7, -80, 15, 3.4, gold),
        dot(105, 13, 1.3), dot(110, 11, 1), dot(114, 9, .65),
    ])


def anthemion():
    gold = "url(#gold)"
    petal = path("M0 0 C-9 -11 -5 -23 0 -30 C6 -21 9 -11 0 0Z", gold, 1.25)
    return (petal + group(petal, "rotate(32) scale(.8)") + group(petal, "rotate(-32) scale(.8)")
            + group(petal, "rotate(58) scale(.59)") + group(petal, "rotate(-58) scale(.59)")
            + path("M0 -3 V-24", gold, .78) + dot(0, -33, 1.55))


def cover():
    gold = "url(#gold)"
    outer = "M44 870 V329 A226 226 0 0 1 270 103 A226 226 0 0 1 496 329 V870 Q496 898 468 898 H72 Q44 898 44 870Z"
    inner = "M51 869 V329 A219 219 0 0 1 270 110 A219 219 0 0 1 489 329 V869 Q489 891 467 891 H73 Q51 891 51 869Z"
    crown = acanthus()
    foot = acanthus()
    return (path(outer, gold, 1.85) + path(inner, GOLD, .8)
            + group(crown, "translate(272 105) rotate(8) scale(1.18)")
            + group(crown, "translate(268 105) scale(-1 1) rotate(8) scale(1.18)")
            + group(anthemion(), "translate(270 93) scale(1.13)")
            + path("M264 102 L270 97 L276 102 L270 107Z", gold, .8, "#DDC285")
            + group(foot, "translate(45 894) rotate(-67) scale(.82)")
            + group(foot, "translate(45 894) scale(1 -1) rotate(-8) scale(.91)")
            + group(foot, "translate(495 894) scale(-1 1) rotate(-67) scale(.82)")
            + group(foot, "translate(495 894) scale(-1 -1) rotate(-8) scale(.91)")
            + group(anthemion(), "translate(270 896) rotate(180) scale(.65)")
            + path("M249 898 Q258 898 270 907 Q282 898 291 898", gold, .95)
            + dot(270, 920, 1.7))


def olive_spray():
    leaves = [
        (15, -12, -110, 37, 7), (22, -17, 4, 36, 6.7),
        (34, -30, -114, 42, 7.5), (40, -34, -8, 39, 7),
        (54, -48, -102, 38, 7.2), (59, -51, -10, 34, 6),
        (67, -63, -62, 36, 6.2),
    ]
    return (path("M0 0 Q44 -25 69 -68", "#67785F", 1.5)
            + "".join(placed_leaf(*parameters) for parameters in leaves))


def rose():
    rims = [
        "M-21 1 C-27 -11 -15 -24 -3 -19 C7 -24 20 -19 22 -8 C32 1 18 20 9 18 "
        "C-4 28 -24 16 -21 1Z",
        "M-19 0 C-14 -10 -6 -4 1 -6 C4 -14 16 -16 21 -7 C26 1 15 5 13 10 "
        "C7 21 -13 17 -19 0Z",
        "M-15 -1 C-19 -10 -10 -18 -2 -14 C3 -18 13 -10 10 -4 C5 3 -5 0 -6 6 "
        "C-12 9 -17 5 -15 -1Z",
        "M-8 1 C-14 -8 -2 -12 5 -7 C14 -4 11 7 4 9 C0 12 -8 9 -8 1Z",
    ]
    return ("".join(path(rim, "#B79F87", .72, "url(#petal)") for rim in rims)
            + path("M-5 0 C-4 -4 5 -5 6 0 C7 4 0 6 -1 2 C-2 0 1 -1 3 0",
                   "#9E7D67", .8))


def couple():
    oval = '<ellipse cx="225" cy="288" rx="{rx}" ry="{ry}" fill="none" stroke="{ink}" stroke-width="{width}"/>'
    return (oval.format(rx=171, ry=246, ink="url(#gold)", width=2.15)
            + oval.format(rx=165, ry=240, ink=GOLD, width=.82)
            + group(olive_spray(), "translate(129 501) rotate(-87) scale(1.02)")
            + group(olive_spray(), "translate(99 502) rotate(34) scale(1.16)")
            + group(olive_spray(), "translate(91 478) rotate(-114) scale(.64)")
            + group(rose(), "translate(84 475) rotate(-8) scale(1.13)")
            + group(rose(), "translate(112 507) rotate(22) scale(.90)")
            + group(rose(), "translate(66 508) rotate(-30) scale(.62)"))


def rounded_border(x, y, width, height, radius, stroke, stroke_width):
    return (f'<rect x="{x}" y="{y}" width="{width}" height="{height}" rx="{radius}" '
            f'fill="none" stroke="{stroke}" stroke-width="{stroke_width}"/>')


def filigree_corner():
    return (path("M0 59 C4 40 11 14 31 8 C42 5 49 10 46 17 C44 20 39 20 38 16 "
                 "M10 36 C17 19 27 14 41 9 C53 5 63 7 72 0 M13 28 C9 16 18 6 26 6 "
                 "M20 21 C24 28 29 26 31 22", "url(#gold)", 1.25)
            + placed_leaf(16, 33, -48, 17, 3.1, "url(#gold)")
            + placed_leaf(36, 11, -9, 15, 3.1, "url(#gold)")
            + dot(51, 15, 1.5) + dot(28, 32, 1.2))


def event():
    corner = filigree_corner()
    return (rounded_border(36, 36, 408, 588, 42, "url(#gold)", 1.85)
            + rounded_border(43, 43, 394, 574, 36, GOLD, .73)
            + group(corner, "translate(43 43)")
            + group(corner, "translate(437 43) scale(-1 1)")
            + group(corner, "translate(43 617) scale(1 -1)")
            + group(corner, "translate(437 617) scale(-1 -1)")
            + path("M229 36 L240 30 L251 36 L240 42Z M229 624 L240 618 L251 624 L240 630Z",
                   GOLD, .9))


def landscape_frame():
    corner = filigree_corner()
    crown = anthemion()
    return (rounded_border(30, 34, 660, 412, 36, "url(#gold)", 2)
            + rounded_border(37, 41, 646, 398, 29, GOLD, .85)
            + group(corner, "translate(37 41) scale(1.35 1.12)")
            + group(corner, "translate(683 41) scale(-1.35 1.12)")
            + group(corner, "translate(37 439) scale(1.35 -1.12)")
            + group(corner, "translate(683 439) scale(-1.35 -1.12)")
            + group(crown, "translate(360 34) scale(.68)")
            + group(crown, "translate(360 446) rotate(180) scale(.68)")
            + path("M344 34 Q351 32 360 39 Q369 32 376 34 "
                   "M344 446 Q351 448 360 441 Q369 448 376 446", GOLD, 1.15))


def blossom():
    return ('<path d="M0-9 C5-12 7-8 6-4 C11-4 12 1 8 3 C10 8 4 10 1 7 '
            'C-2 12-7 8-6 4 C-12 3-12-3-6-5 C-9-10-3-13 0-9Z" '
            'fill="url(#petal)" stroke="#B29778" stroke-width=".65"/>'
            + dot(0, 0, 2, GOLD) + dot(-2, -1, .7, BROWN) + dot(2, 1, .6, BROWN))


def wildflowers():
    stems = path("M0 0 Q47 -1 73 -65 Q87 -95 86 -132 M48 -24 Q72 -41 106 -50 "
                 "M64 -49 Q65 -73 58 -89 M74 -65 Q97 -72 112 -93 M81 -85 Q81 -103 70 -116 "
                 "M29 -8 Q60 -11 87 -22 M16 -2 Q39 -34 32 -54", "#6D7E64", 1.4)
    leaves = [(24, -6, -51, 25, 5), (40, -17, 12, 31, 5.5), (53, -32, -104, 27, 6),
              (65, -48, -31, 22, 4), (78, -77, -126, 22, 4), (84, -101, -41, 20, 4),
              (69, -35, 3, 23, 4), (36, -17, -104, 19, 4), (57, -12, 9, 19, 3)]
    heads = [(86, -132, .88), (106, -50, .91), (58, -89, .67), (112, -93, .75),
             (70, -116, .48), (87, -22, .6), (32, -54, .54)]
    return (stems + "".join(placed_leaf(*item) for item in leaves)
            + "".join(group(blossom(), f"translate({x} {y}) scale({scale})")
                      for x, y, scale in heads))


def save_the_date():
    border = ('<rect x="114" y="44" width="572" height="192" rx="76" fill="none" '
              'stroke="url(#gold)" stroke-width="1.6"/>')
    spray = wildflowers()
    return (border + group(spray, "translate(153 227) scale(-1.05 1.21)")
            + group(spray, "translate(647 53) scale(1.05 -1.21)")
            + group(spray, "translate(125 75) rotate(-118) scale(.54)", .92)
            + group(spray, "translate(675 205) rotate(62) scale(.54)", .92)
            + path("M389 44 L400 40 L411 44 L400 48Z M389 236 L400 232 L411 236 L400 240Z",
                   GOLD, .85, "#E5C996"))


def divider():
    curl = path("M0 5 C-22 -18 -54 -28 -75 -20 C-93 -14 -90 1 -78 4 "
                "C-68 6 -63 -2 -68 -7 C-71 -10 -76 -8 -77 -5 M-5 -4 "
                "C-15 11 -40 21 -55 15 C-65 11 -64 4 -60 1 "
                "M-72 -17 C-104 -6 -117 12 -145 10 C-165 9 -166 0 -175 0 H-363",
                GOLD, 1.65)
    return (group(curl, "translate(380 44)") + group(curl, "translate(380 44) rotate(180)")
            + path("M380 32 C378 37 375 40 370 44 C375 48 378 51 380 56 "
                   "C382 51 385 48 390 44 C385 40 382 37 380 32Z", GOLD, 1.35)
            + dot(380, 44, 2) + dot(13, 44, 2.2) + dot(747, 44, 2.2))


def suit():
    return (path("M88 45 L61 61 L43 69 Q38 71 35 81 L23 166 Q29 172 45 171 L53 113 "
                 "L51 195 Q68 201 99 192 Q130 201 149 195 L147 113 L155 171 "
                 "Q170 172 177 166 L164 81 Q162 73 157 69 L139 61 L112 45Z", BROWN, 2.6)
            + path("M87 45 L75 63 L83 76 L76 83 L99 139 L123 83 L116 76 L124 63 L112 45 "
                   "M87 45 L99 139 L112 45 M99 139 V192 M54 110 L56 89 M146 110 L144 89 "
                   "M65 159 H84 M116 159 H135 M118 115 L136 113", BROWN, 2.05)
            + path("M94 59 L99 65 L105 59 L102 69 L105 103 L100 119 L95 103 L98 69Z",
                   GOLD, 1.3, GOLD)
            + path("M120 114 L126 104 L132 113 M25 158 Q34 163 46 162 M154 162 Q166 163 175 158",
                   GOLD, 1.65) + dot(103, 151, 1.75, GOLD) + dot(103, 173, 1.75, GOLD))


def dress():
    return (path("M76 41 C80 59 88 69 100 72 C112 69 120 59 124 41 L139 49 "
                 "Q143 62 153 79 L141 92 Q130 87 126 78 Q120 91 116 112 "
                 "C123 132 146 162 155 189 Q134 193 126 198 Q111 197 100 201 "
                 "Q89 197 74 198 Q66 193 45 189 C54 162 77 132 84 112 "
                 "Q80 91 74 78 Q70 87 59 92 L47 79 Q57 62 61 49Z", BROWN, 2.6)
            + path("M61 50 Q60 66 74 78 M139 50 Q140 66 126 78 "
                   "M85 79 Q93 94 94 109 M115 79 Q107 94 106 109 "
                   "M89 116 Q79 160 74 198 M111 116 Q121 160 126 198 "
                   "M100 122 Q102 173 100 200", BROWN, 1.63)
            + path("M83 109 Q100 112 117 109 M83 115 Q100 118 117 115 "
                   "M60 87 Q66 80 70 73 M140 87 Q134 80 130 73", GOLD, 1.65)
            + group(blossom(), "translate(100 112) scale(.54)"))


def gift():
    return (path("M38 93 H162 Q165 93 165 97 V117 H35 V97 Q35 93 38 93Z "
                 "M43 117 V180 Q43 184 47 184 H153 Q157 184 157 180 V117",
                 BROWN, 2.6)
            + path("M91 94 V184 M109 94 V184 M100 94 C71 93 56 79 59 64 "
                   "C61 52 78 54 85 64 C92 72 96 84 100 94 "
                   "C129 93 144 79 141 64 C139 52 122 54 115 64 C108 72 104 84 100 94 "
                   "M91 84 C77 80 66 73 69 66 C73 61 82 71 87 78 "
                   "M109 84 C123 80 134 73 131 66 C127 61 118 71 113 78 "
                   "M91 94 Q83 105 65 107 L70 102 L64 99 Q76 100 86 94 "
                   "M109 94 Q117 105 135 107 L130 102 L136 99 Q124 100 114 94",
                   GOLD, 2.3)
            + path("M49 125 V174 M151 125 V174", BROWN, .85, opacity=.62))


def map_icon():
    return (path("M73 82 L32 98 V169 L77 152 L123 169 L168 152 V81 L132 95 "
                 "M77 152 V108 M123 169 V122", BROWN, ICON_OUTLINE)
            + path("M100 125 C92 115 77 99 77 84 A23 23 0 1 1 123 84 "
                   "C123 99 108 115 100 125Z", GOLD, ICON_OUTLINE)
            + ring(100, 84, 7.8, GOLD, ICON_DETAIL)
            + path("M46 148 L54 145 M62 142 L68 140 M138 145 L145 142 M151 140 L157 138",
                   BROWN, 2))


def calendar_icon():
    return (rounded_border(37, 69, 126, 111, 10, BROWN, ICON_OUTLINE)
            + path("M37 97 H163 M67 61 V80 M133 61 V80", BROWN, ICON_OUTLINE)
            + path("M60 117 H67 M96 117 H103 M132 117 H139 "
                   "M60 137 H67 M132 137 H139 M60 156 H67 M96 156 H103 M132 156 H139",
                   BROWN, ICON_DETAIL)
            + ring(100, 137, 9, GOLD, ICON_DETAIL)
            + dot(100, 137, 2.1))


def clock_icon():
    return (ring(100, 120, 61)
            + path("M100 72 V78 M100 162 V168 M52 120 H58 M142 120 H148 "
                   "M100 91 V120 L123 133", GOLD, ICON_OUTLINE)
            + path("M65 85 L69 89 M135 85 L131 89 M65 155 L69 151 M135 155 L131 151",
                   BROWN, 2)
            + dot(100, 120, 3.2, BROWN))


def car_icon():
    return (path("M39 115 L49 86 Q52 78 60 77 H140 Q148 78 151 86 L161 115 "
                 "M33 131 Q33 121 39 115 H161 Q167 121 167 131 V152 Q167 160 160 160 "
                 "H40 Q33 160 33 152Z "
                 "M40 160 V172 Q40 176 44 176 H54 Q58 176 58 172 V160 "
                 "M142 160 V172 Q142 176 146 176 H156 Q160 176 160 172 V160 "
                 "M83 146 H117", BROWN, ICON_OUTLINE)
            + path("M47 133 Q54 127 63 133 L70 140 H47Z "
                   "M153 133 Q146 127 137 133 L130 140 H153Z "
                   "M56 108 L63 89 H137 L144 108", GOLD, ICON_DETAIL))


def hotel_icon():
    return (path("M32 181 H168 M46 181 V88 H66 V64 H134 V88 H154 V181 "
                 "M84 181 V155 Q84 143 100 143 Q116 143 116 155 V181 "
                 "M66 114 V104 H76 V114Z M95 114 V104 H105 V114Z "
                 "M124 114 V104 H134 V114Z M63 148 V131 H72 V148Z "
                 "M128 148 V131 H137 V148Z", BROWN, ICON_OUTLINE)
            + path("M88 72 H112 V89 H88Z M96 76 V85 M104 76 V85 M96 81 H104 "
                   "M81 181 H119", GOLD, 2))


def note_icon():
    return (path("M119 62 H55 Q50 62 50 67 V173 Q50 178 55 178 H145 Q150 178 150 173 "
                 "V93Z M119 62 V93 H150 M78 112 H125 M78 133 H125 M78 154 H115",
                 BROWN, ICON_OUTLINE)
            + path("M65 108 L68 112 L73 106 M65 129 L68 133 L73 127 "
                   "M65 150 L68 154 L73 148", GOLD, ICON_DETAIL))


def camera_icon():
    return (path("M64 88 L74 74 H126 L136 88 H159 Q166 88 166 95 V156 Q166 163 159 163 "
                 "H41 Q34 163 34 156 V95 Q34 88 41 88Z M46 88 V80 H59 V88", BROWN, ICON_OUTLINE)
            + ring(100, 125, 26)
            + ring(100, 125, 19, GOLD, ICON_DETAIL)
            + path("M92 113 Q98 108 105 110 M142 102 H154 V111 H142Z", GOLD, ICON_DETAIL))


def envelope_icon():
    return (rounded_border(33, 79, 134, 82, 8, BROWN, ICON_OUTLINE)
            + path("M36 155 L77 120 M164 155 L123 120", BROWN, ICON_DETAIL)
            + path("M36 86 L94 132 Q100 137 106 132 L164 86", GOLD, ICON_OUTLINE))


def library(name, signatures):
    soname = find_library(name)
    if soname is None:
        raise RuntimeError(f"System library required: {name}")
    loaded = C.CDLL(soname)
    for name, result, arguments in signatures:
        function = getattr(loaded, name)
        function.restype, function.argtypes = result, arguments
    return loaded


POINTER, INTEGER, STRING, SIZE = C.c_void_p, C.c_int, C.c_char_p, C.c_size_t


class Viewport(C.Structure):
    _fields_ = [(field, C.c_double) for field in ("x", "y", "width", "height")]


GOBJECT = library("gobject-2.0", [("g_object_unref", None, [POINTER])])


def render_svg(output, drawing, width, height, view_width, view_height, view_x=0, view_y=0):
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view_x} {view_y} {view_width} {view_height}">'
           f'<defs>{DEFS}</defs><g stroke-linecap="round" stroke-linejoin="round">{drawing}</g></svg>')
    cairo = library("cairo", [
        ("cairo_image_surface_create", POINTER, [INTEGER, INTEGER, INTEGER]),
        ("cairo_surface_write_to_png", INTEGER, [POINTER, STRING]),
        ("cairo_surface_destroy", None, [POINTER]), ("cairo_create", POINTER, [POINTER]),
        ("cairo_destroy", None, [POINTER]),
    ])
    rsvg = library("rsvg-2", [
        ("rsvg_handle_new_from_data", POINTER, [STRING, SIZE, POINTER]),
        ("rsvg_handle_render_document", INTEGER, [POINTER, POINTER, C.POINTER(Viewport), POINTER]),
    ])
    encoded = svg.encode()
    handle = rsvg.rsvg_handle_new_from_data(encoded, len(encoded), None)
    if not handle:
        raise ValueError(f"Invalid SVG artwork for {output.name}")
    surface = cairo.cairo_image_surface_create(0, width, height)
    context = cairo.cairo_create(surface)
    try:
        bounds = Viewport(0, 0, width, height)
        if not rsvg.rsvg_handle_render_document(handle, context, C.byref(bounds), None):
            raise RuntimeError(f"Unable to render {output.name}")
        if cairo.cairo_surface_write_to_png(surface, str(output).encode()):
            raise RuntimeError(f"Unable to save {output.name}")
    finally:
        cairo.cairo_destroy(context)
        cairo.cairo_surface_destroy(surface)
        GOBJECT.g_object_unref(handle)


def read_png(source):
    pixbuf = library("gdk_pixbuf-2.0", [
        ("gdk_pixbuf_new_from_file", POINTER, [STRING, POINTER]),
        ("gdk_pixbuf_read_pixels", POINTER, [POINTER]),
        *[(f"gdk_pixbuf_get_{name}", INTEGER, [POINTER])
          for name in ("width", "height", "n_channels", "rowstride")],
    ])
    image = pixbuf.gdk_pixbuf_new_from_file(str(source).encode(), None)
    if not image:
        raise ValueError(f"Unable to decode {source}")
    try:
        width = pixbuf.gdk_pixbuf_get_width(image)
        height = pixbuf.gdk_pixbuf_get_height(image)
        channels = pixbuf.gdk_pixbuf_get_n_channels(image)
        stride = pixbuf.gdk_pixbuf_get_rowstride(image)
        address = pixbuf.gdk_pixbuf_read_pixels(image)
        rows = [C.string_at(address + y * stride, width * channels) for y in range(height)]
        return width, height, channels, rows
    finally:
        GOBJECT.g_object_unref(image)


def write_rgba(output, width, height, rows):
    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))

    header = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    filtered = (b"\1" + row[:4] + bytes((p - q) % 256 for p, q in zip(row[4:], row))
                for row in rows)
    data = zlib.compress(b"".join(filtered), 8)
    output.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header)
                       + chunk(b"IDAT", data) + chunk(b"IEND", b""))


def remove_white(rows, channels):
    for row in rows:
        result = bytearray()
        for index in range(0, len(row), channels):
            pixel = row[index:index + 3]
            neutral = max(pixel) - min(pixel) < 11
            alpha = max(0, min(255, round((254 - min(pixel)) * 255 / 37))) if neutral else 255
            color = [max(0, round(255 - (255 - value) * 255 / alpha)) for value in pixel] if alpha else [0, 0, 0]
            result.extend((*color, alpha))
        yield bytes(result)


def tighten_alpha(rows, floor, ceiling):
    levels = bytes(max(0, min(255, round((alpha - floor) * 255 / (ceiling - floor))))
                   for alpha in range(256))
    for row in rows:
        sharpened = bytearray(row)
        sharpened[3::4] = row[3::4].translate(levels)
        yield bytes(sharpened)


def import_cutout(output, source, alpha_floor, alpha_ceiling):
    if source is None:
        if not output.is_file():
            raise ValueError(f"Provide a source illustration for {output.name}")
        return

    width, height, channels, rows = read_png(source)
    has_alpha = channels == 4 and any(0 in row[3::4] for row in rows)
    if has_alpha:
        rows = list(tighten_alpha(rows, alpha_floor, alpha_ceiling))
    else:
        corners = [rows[y][x:x+3] for y in (0, -1) for x in (0, (width - 1) * channels)]
        if any(min(pixel) < 240 or max(pixel) - min(pixel) > 10 for pixel in corners):
            raise ValueError(f"{source} needs real alpha or a white matte")
        rows = list(remove_white(rows, channels))

    bounds = alpha_bounds(rows)
    if bounds is None:
        raise ValueError(f"No visible artwork in {source}")
    left, top, right, bottom = bounds
    padding = max(8, round(max(right - left, bottom - top) * .024))
    content_width = right - left
    output_width = content_width + padding * 2
    clear_row = bytes(output_width * 4)
    inset = bytes(padding * 4)
    cropped = [inset + row[left * 4:right * 4] + inset for row in rows[top:bottom]]
    write_rgba(output, output_width, len(cropped) + padding * 2,
               [clear_row] * padding + cropped + [clear_row] * padding)


def alpha_bounds(rows):
    left, top, right, bottom = len(rows[0]) // 4, len(rows), 0, 0
    for y, row in enumerate(rows):
        alpha = row[3::4]
        if max(alpha) < 8:
            continue
        left = min(left, next(x for x, value in enumerate(alpha) if value >= 8))
        right = max(right, len(alpha) - next(x for x, value in enumerate(reversed(alpha)) if value >= 8))
        top = min(top, y)
        bottom = y + 1
    return (left, top, right, bottom) if bottom else None


def rotate_corner(output):
    width, height, channels, rows = read_png(OUT / "orn-corner-tl.png")
    if channels != 4:
        raise ValueError("The top-left ornament needs an alpha channel")
    rotated = (b"".join(row[i:i + 4] for i in range(len(row) - 4, -1, -4)) for row in reversed(rows))
    write_rgba(output, width, height, rotated)


def draw_paper(output):
    random = Random(14231)
    size = 2048
    field = [0] * (size * size)
    for _ in range(42000):
        x, y = random.randrange(size), random.randrange(size)
        tint = random.choice((-7, -5, -3, 2, 3))
        length = random.randrange(2, 18)
        dx, dy = random.choice(((3, 1), (2, 1), (2, -1), (1, 2), (0, 1), (1, -2)))
        for index in range(length):
            xx = (x + index * dx // 3) % size
            yy = (y + index * dy // 3) % size
            strength = min(index + 1, length - index, 3)
            field[yy * size + xx] += tint * strength // 3

    # The periodic lattice keeps the low-frequency wash continuous across tile edges.
    cells = 32
    step = size // cells
    lattice = [[random.uniform(-1.65, 1.65) for _ in range(cells)] for _ in range(cells)]
    weights = [(n / step) ** 2 * (3 - 2 * n / step) for n in range(step)]
    pixels = bytearray()
    background = (250, 247, 242)
    for y in range(size):
        cell_y, off_y = divmod(y, step)
        row = lattice[cell_y]
        next_row = lattice[(cell_y + 1) % cells]
        wash = [top + (bottom - top) * weights[off_y] for top, bottom in zip(row, next_row)]
        for cell_x, start in enumerate(wash):
            end = wash[(cell_x + 1) % cells]
            for x, weight in enumerate(weights):
                fiber = max(-10, min(6, field[y * size + step * cell_x + x]))
                offset = fiber + round(start + (end - start) * weight + random.triangular(-2, 2))
                pixels.extend(min(255, channel + offset) for channel in background)

    webp = library("webp", [
        ("WebPEncodeLosslessRGB", SIZE, [STRING, INTEGER, INTEGER, INTEGER, C.POINTER(POINTER)]),
        ("WebPFree", None, [POINTER]),
    ])
    encoded = POINTER()
    count = webp.WebPEncodeLosslessRGB(bytes(pixels), size, size, size * 3, C.byref(encoded))
    if not count:
        raise RuntimeError("Unable to encode the paper texture")
    try:
        output.write_bytes(C.string_at(encoded, count))
    finally:
        webp.WebPFree(encoded)


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--start", type=int, default=1)
    parser.add_argument("--end", type=int)
    for name in ("corner", "cluster", "seal", "spray", "plain-seal"):
        parser.add_argument(f"--{name}", type=Path)
    args = parser.parse_args()

    icon_dimensions = (512, 512, 200, 240)
    action_icon_dimensions = (512, 512, 164, 164, 18, 38)
    assets = [
        ("frame-cover.png", cover, (1080, 1920, 540, 960)),
        ("frame-couple.png", couple, (900, 1160, 450, 580)),
        ("frame-event.png", event, (960, 1320, 480, 660)),
        ("frame-sd.png", save_the_date, (1600, 560, 800, 280)),
        ("orn-corner-tl.png", import_cutout, (args.corner, 112, 234)),
        ("orn-corner-br.png", rotate_corner, ()),
        ("orn-floral-cluster-1.png", import_cutout, (args.cluster, 85, 235)),
        ("orn-gold-swirl.png", divider, (1520, 176, 760, 88)),
        ("orn-click-badge.png", import_cutout, (args.seal, 82, 234)),
        ("ic-dress-man.png", suit, icon_dimensions),
        ("ic-dress-woman.png", dress, icon_dimensions),
        ("ic-gift-box.png", gift, icon_dimensions),
        ("bg-paper-texture.webp", draw_paper, ()),
        ("orn-floral-spray.png", import_cutout, (args.spray, 108, 234)),
        ("ic-map.png", map_icon, action_icon_dimensions),
        ("ic-calendar.png", calendar_icon, action_icon_dimensions),
        ("ic-clock.png", clock_icon, action_icon_dimensions),
        ("ic-car.png", car_icon, action_icon_dimensions),
        ("ic-hotel.png", hotel_icon, action_icon_dimensions),
        ("ic-note.png", note_icon, action_icon_dimensions),
        ("ic-camera.png", camera_icon, action_icon_dimensions),
        ("ic-envelope.png", envelope_icon, action_icon_dimensions),
        ("orn-plain-seal.png", import_cutout, (args.plain_seal, 82, 234)),
        ("frame-landscape.png", landscape_frame, (1440, 960, 720, 480)),
    ]
    end = args.end if args.end is not None else len(assets)
    if not 1 <= args.start <= end <= len(assets):
        parser.error(f"Expected 1 <= --start <= --end <= {len(assets)}")

    with TemporaryDirectory(prefix=".render-", dir=OUT) as scratch:
        for number, (name, drawing, parameters) in enumerate(assets, start=1):
            if not args.start <= number <= end:
                continue
            final = OUT / name
            temporary = Path(scratch) / name
            if drawing is import_cutout and parameters[0] is None:
                drawing(final, *parameters)
            else:
                if drawing in (import_cutout, rotate_corner, draw_paper):
                    drawing(temporary, *parameters)
                else:
                    render_svg(temporary, drawing(), *parameters)
                temporary.replace(final)
            print(f"{number:02d}  {name}", flush=True)


if __name__ == "__main__":
    main()

"""Makes the slim Anek files in this folder from Google's full ones.

    python slim.py <latin.woff2> <devanagari.woff2>     (needs fonttools, brotli)

Keeps only the weights and widths the site uses, puts the rupee sign in a file
of its own (English pages would otherwise fetch all of Devanagari for it),
centres capitals in the line, and gives the middle dot back its width.
"""

import sys
from io import BytesIO
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

HERE = Path(__file__).parent


def slim(source, name, widths, unicodes=None):
    font = TTFont(source)
    font = instancer.instantiateVariableFont(font, {"wght": (400, 400, 800), "wdth": widths})
    font.flavor = None
    whole = BytesIO()
    font.save(whole)
    whole.seek(0)
    font = TTFont(whole)
    options = subset.Options(layout_features=["*"], flavor="woff2", hinting=False)
    cut = subset.Subsetter(options)
    cut.populate(unicodes=unicodes or list(font.getBestCmap()))
    cut.subset(font)
    # As much room above the capitals as below the baseline: text sits level with icons.
    up, down = 2344, 1067
    font["hhea"].ascent = font["OS/2"].sTypoAscender = font["OS/2"].usWinAscent = up
    font["hhea"].descent = font["OS/2"].sTypoDescender = -down
    font["OS/2"].usWinDescent = down
    dot = font.getBestCmap().get(0xB7)
    if dot and "GDEF" in font and font["GDEF"].table.GlyphClassDef:
        font["GDEF"].table.GlyphClassDef.classDefs[dot] = 1  # a letter, not an accent
    font.flavor = "woff2"
    font.save(HERE / name)
    print(name, (HERE / name).stat().st_size)


latin, devanagari = sys.argv[1:]
slim(latin, "anek-latin.woff2", (100, 100, 110))
slim(devanagari, "anek-devanagari.woff2", 100)
slim(devanagari, "anek-rupee.woff2", 100, [0x20B9])

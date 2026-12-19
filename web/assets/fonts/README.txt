Locally bundled fonts for President.
Cormorant Garamond: https://github.com/google/fonts/tree/main/ofl/cormorantgaramond
Golos Text: https://github.com/google/fonts/tree/main/ofl/golostext
Original variable TTF files, downloaded 2026-11-05. No modifications.
SIL Open Font License 1.1 texts are included alongside the font files.

WOFF2 web subsets retain Cyrillic, basic Latin, punctuation and game symbols,
including all variable weights. Generated with fontTools from the adjacent
unmodified TTF sources. Both versions use the corresponding SIL OFL licenses.

The -core.woff2 files are smaller variable subsets of the adjacent WOFF2
files. They keep Russian, ASCII, common punctuation, symbols and numeric
features (tnum, lnum, onum, pnum). Full web fonts remain available for other
scripts and characters. Same SIL OFL licenses. To rebuild with fontTools:
pyftsubset FONT.woff2 --flavor=woff2 --output-file=FONT-core.woff2 --unicodes=U+0020-007E,U+00A0,U+00AB,U+00B0,U+00BB,U+00D7,U+0401,U+0410-044F,U+0451,U+2009,U+2011,U+2013-2014,U+2018-2019,U+201C-201E,U+2022,U+2026,U+202F,U+20BD,U+2116,U+2190-2199,U+2212,U+00B7 --layout-features+=calt,locl,kern,tnum,lnum,onum,pnum --no-recalc-bounds

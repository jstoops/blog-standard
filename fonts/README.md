# Fonts

The site's fonts, kept here so that a build doesn't need to download them. Both are under the SIL Open Font License, whose text is next to them.

| File | Made from |
|---|---|
| `DMSans.woff2` | `ofl/dmsans/DMSans[opsz,wght].ttf`, version 4.004, with the optical size fixed at 14. All weights |
| `DMSerifDisplay-Regular.woff2` | `ofl/dmserifdisplay/DMSerifDisplay-Regular.ttf`, version 5.200 |

The originals are in [google/fonts](https://github.com/google/fonts). The files here only have the characters of Google's `latin` and `latin-ext`
sets. To make them again, with `pip install fonttools brotli`:

```bash
CHARS='U+0000-00FF,U+0100-02BA,U+02BB-02D7,U+02DA,U+02DC-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2000-206F,U+20A0-20C4,U+2113,U+2122,U+2191,U+2193,U+2212,U+2215,U+2C60-2C7F,U+A720-A7FF,U+FEFF,U+FFFD'
fonttools varLib.instancer 'DMSans[opsz,wght].ttf' opsz=14 -o DMSans.ttf
pyftsubset DMSans.ttf --unicodes="$CHARS" --flavor=woff2 --output-file=DMSans.woff2
pyftsubset DMSerifDisplay-Regular.ttf --unicodes="$CHARS" --no-hinting --flavor=woff2 --output-file=DMSerifDisplay-Regular.woff2
```

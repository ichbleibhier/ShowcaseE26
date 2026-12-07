# Pull every user-facing string out of index.html.
# Two passes: (1) JS string literals, (2) text inside HTML template literals.
import io, re, json, sys, os

# The app next to this file, so it runs from any clone (it used to name one machine's path).
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "index.html")
src = io.open(SRC, encoding="utf-8").read()
lines = src.split("\n")

# --- where does each <script> block live, and where do CSS/<style> blocks live
def spans(tag):
    out=[]
    for m in re.finditer(r"<"+tag+r"[^>]*>", src):
        e = src.find("</"+tag+">", m.end())
        out.append((m.end(), e if e>0 else len(src)))
    return out
js_spans = spans("script")
css_spans = spans("style")

def in_spans(i, sp): return any(a <= i < b for a,b in sp)

def line_of(i): return src.count("\n", 0, i) + 1

# --- section headings: the big banner comments, used to name an area
sections = []
for m in re.finditer(r"/\*[=\s]*\n?\s*([A-Z][A-Z0-9 ,'\"/&\-\(\)\.]{6,})\n", src):
    sections.append((m.start(), " ".join(m.group(1).split())))
# also function names
funcs = []
for m in re.finditer(r"\nfunction\s+([A-Za-z0-9_$]+)\s*\(", src):
    funcs.append((m.start(), m.group(1)))
def nearest(lst, i, default=""):
    best = default
    for pos, name in lst:
        if pos <= i: best = name
        else: break
    return best

# ---------- tokenizer: walk the JS blocks, collecting string literals ----------
# A small JS lexer. It used to be a flat scan that (a) skipped every string inside a ${...}
# of a template literal, so `${ok ? "Saved" : "Nothing \u2014 yet"}` was never read; (b)
# lost its place on a regex literal holding a quote or a backtick and on a template nested
# in a ${...}, after which it read code as text and text as code for the rest of the
# block; and (c) handed the rules the source spelling, so "\u2014" was never a dash.
# Strings inside ${...} are now lexed as code in their own right, regex literals are
# skipped, and every literal carries its decoded text (what a person sees).
literals = []   # (start_index, quote, raw_inner)
KW_BEFORE_REGEX = {"return","typeof","case","in","of","new","delete","void","throw","else",
                   "do","yield","await","instanceof"}
def regex_ok(i, a):
    """Is a '/' at i the start of a regex literal (rather than division)?"""
    k = i - 1
    while k >= a and src[k] in " \t\r\n": k -= 1
    if k < a: return True
    c = src[k]
    if c in "(,=:[!&|?{};+-*%<>~^": return True
    if c.isalnum() or c in "_$":
        e = k + 1
        while k >= a and (src[k].isalnum() or src[k] in "_$"): k -= 1
        return src[k+1:e] in KW_BEFORE_REGEX
    return False       # ) ] identifier/number: division

def skip_regex(i, n):
    j = i + 1; cls = False
    while j < n:
        c = src[j]
        if c == "\\": j += 2; continue
        if c == "\n": return i + 1          # not a regex after all
        if cls:
            if c == "]": cls = False
        elif c == "[": cls = True
        elif c == "/": break
        j += 1
    j += 1
    while j < n and (src[j].isalpha()): j += 1
    return j

def lex(i, n, a, brace_stop=False):
    """Collect literals from src[i:n]. With brace_stop, stop at the '}' closing a ${...}
    and return its index."""
    depth = 0
    while i < n:
        c = src[i]
        if c == "/" and i+1 < n and src[i+1] == "/":
            j = src.find("\n", i, n);  i = n if j < 0 else j+1;  continue
        if c == "/" and i+1 < n and src[i+1] == "*":
            j = src.find("*/", i, n);  i = n if j < 0 else j+2;  continue
        if c == "/" and regex_ok(i, a):
            i = skip_regex(i, n); continue
        if brace_stop:
            if c == "{": depth += 1
            elif c == "}":
                if depth == 0: return i
                depth -= 1
        if c in "'\"":
            j = i+1
            while j < n:
                if src[j] == "\\": j += 2; continue
                if src[j] == c: break
                if src[j] == "\n": break          # unterminated: bail
                j += 1
            if j < n and src[j] == c:
                literals.append((i, c, src[i+1:j]))
                i = j+1; continue
            i += 1; continue
        if c == "`":
            j = i+1
            while j < n:
                if src[j] == "\\": j += 2; continue
                if src[j] == "`": break
                if src[j] == "$" and j+1 < n and src[j+1] == "{":
                    j = lex(j+2, n, a, brace_stop=True) + 1
                    continue
                j += 1
            literals.append((i, "`", src[i+1:j]))
            i = j+1; continue
        i += 1
    return n

for a, b in js_spans:
    lex(a, b, a)
literals.sort()

# ---------- escapes: what the source spells, as a person sees it ----------
ESC = {"n":"\n","t":"\t","r":"","b":"","f":"","v":"","0":"","\n":""}
def unescape(raw):
    out = []; i = 0; n = len(raw)
    while i < n:
        c = raw[i]
        if c != "\\" or i+1 >= n:
            out.append(c); i += 1; continue
        d = raw[i+1]
        if d == "u" and raw[i+2:i+3] == "{":
            e = raw.find("}", i+3)
            try: out.append(chr(int(raw[i+3:e], 16))); i = e+1; continue
            except Exception: pass
        if d == "u" and re.match(r"[0-9a-fA-F]{4}", raw[i+2:i+6]):
            out.append(chr(int(raw[i+2:i+6], 16))); i += 6; continue
        if d == "x" and re.match(r"[0-9a-fA-F]{2}", raw[i+2:i+4]):
            out.append(chr(int(raw[i+2:i+4], 16))); i += 4; continue
        out.append(ESC.get(d, d)); i += 2
    return "".join(out)

# ---------- filters ----------
CODE_RE = [
    re.compile(r"^[a-z][a-zA-Z0-9_]*$"),                 # identifiers / keys
    re.compile(r"^[A-Z][A-Z0-9_]*$"),                    # CONSTS
    re.compile(r"^[a-z0-9_\-]+$"),                       # css class / data key
    re.compile(r"^[#\.\[]"),                             # selectors
    re.compile(r"^https?://|^data:|^blob:|^/[a-z]"),     # urls / paths
    re.compile(r"^\S+\.(js|json|html|png|webmanifest|css|svg)$", re.I),
    re.compile(r"^[\d\s\.,:%\-\+/×·]+$"),                # pure numbers/punct
    re.compile(r"^(px|em|rem|vh|vw|%)$"),
]
CSSISH = re.compile(r"(?:^|;)\s*[a-z\-]+\s*:\s*[^;]+;?\s*$")
HAS_WORD = re.compile(r"[A-Za-z]{2,}")
SVGISH = re.compile(r"^[MmLlHhVvCcSsQqTtAaZz0-9\.\-,\s]+$")

CODEY = re.compile(r"=>|\bfunction\b|\breturn\b|\bconst \b|\blet \b|\bvar \b|\.push\(|\.length|document\.|querySelector|classList|\bnull\b|\bundefined\b|\)\{|\}\)|;\s*$|\|\||&&")
def looks_code(t):
    s = t.strip()
    if s.startswith("var(--"): return True
    if "</svg>" in s or s.startswith('"/>') or s.startswith("/>"): return True
    if "viewBox=" in s or "charset" in s or s in ("use strict",) or re.match(r"^gemini-[\d.]", s): return True
    if s.startswith("<path") or 'd="M' in s or s.startswith("<circle") or s.startswith("<svg"): return True
    if CODEY.search(s): return True
    if s.count("${") != s.count("}"): return True
    if s.endswith("(") or s.startswith(")") or s.startswith("="): return True
    if re.match(r"^[a-z\-]+\s*:\s*[\w\s\.%#\-,()]+;?$", s): return True      # inline css
    if "showModal(" in s or s.startswith("`") or s.endswith("`"): return True
    if re.match(r"^\$\{[^{}]*(\{[^{}]*\}[^{}]*)*\}$", s): return True          # a lone expression
    if s.startswith("e26.") or s.startswith("ironlog"): return True
    if not s: return True
    if not HAS_WORD.search(s): return True
    if len(s) < 2: return True
    for r in CODE_RE:
        if r.match(s): return True
    if CSSISH.match(s) and " " not in s.strip(";"): return True
    if SVGISH.match(s) and len(s) > 8: return True
    if s.count(":") and s.count(";") >= 2 and "  " not in s: return True   # inline css
    if re.match(r"^[a-z]+([A-Z][a-z]+)+$", s): return True                 # camelCase key
    return False

# ---------- pull display text out of a template literal ----------
INLINE = {"b","i","em","strong","span","br","small","u","a","sup","sub","code"}
TAGRE = re.compile(r"</?([A-Za-z][A-Za-z0-9]*)\b[^>]*>|<[^>]*>", re.S)
ATTR_TEXT = re.compile(r'\b(placeholder|aria-label|title|alt)\s*=\s*"([^"]*)"', re.I)

def texts_from_template(t):
    """Split a template on STRUCTURAL tags only, so a sentence carrying <b> stays whole."""
    out = []
    for m in ATTR_TEXT.finditer(t):
        v = m.group(2).strip()
        if v and not looks_code(v): out.append(("attr:"+m.group(1).lower(), v))
    chunks, last = [], 0
    for m in TAGRE.finditer(t):
        name = (m.group(1) or "").lower()
        if name in INLINE:      # keep it inside the sentence
            continue
        chunks.append(t[last:m.start()])
        last = m.end()
    chunks.append(t[last:])
    for pt in chunks:
        v = " ".join(pt.split())
        if not v: continue
        bare = re.sub(r"\$\{[^{}]*(\{[^{}]*\}[^{}]*)*\}", "", v)
        bare = re.sub(r"</?[A-Za-z][^>]*>", "", bare).strip()
        if not bare or looks_code(bare) or not HAS_WORD.search(bare): continue
        out.append(("text", v))
    return out

# ---------- ranges that are data, not copy ----------
def const_range(name):
    m = re.search(r"\nconst "+name+r"\s*=", src)
    if not m: return (0,0)
    j = src.find("\n};", m.end())
    if j < 0: j = src.find("\n];", m.end())
    return (m.start(), j if j>0 else m.end())
CATALOG = const_range("EX_CATALOG")
LIB1 = const_range("EX_LIBRARY"); LIB2 = const_range("EX_LIBRARY_EXTRA")

KEY_BEFORE = re.compile(r"([A-Za-z_$][\w$]*)\s*:\s*$")
def key_of(pos):
    back = src[max(0,pos-40):pos]
    m = KEY_BEFORE.search(back)
    return m.group(1) if m else ""

DROP_KEYS = {"name","gear","slot","id","k","v","key","cls","icon","color","tag","g","href","src"}

# ---------- ${...} inside a template ----------
def close_of(t, j):
    """t[j:j+2] == '${': the index of the '}' that closes it, skipping nested literals."""
    d = 0; k = j + 2; n = len(t)
    while k < n:
        c = t[k]
        if c == "\\": k += 2; continue
        if c in "'\"":
            k += 1
            while k < n and t[k] != c:
                k += 2 if t[k] == "\\" else 1
        elif c == "`":
            k += 1
            while k < n and t[k] != "`":
                if t[k] == "\\": k += 2; continue
                if t[k] == "$" and t[k+1:k+2] == "{": k = close_of(t, k) + 1; continue
                k += 1
        elif c == "{": d += 1
        elif c == "}":
            if d == 0: return k
            d -= 1
        k += 1
    return n

def fold(t):
    """Keep a simple ${expr} as it is; one holding strings or templates of its own becomes
    ${\u2026}: those strings are read as rows of their own, and the rules skip ${...}."""
    out = []; i = 0
    while True:
        j = t.find("${", i)
        while j > 0 and t[j-1] == "\\": j = t.find("${", j+2)
        if j < 0: out.append(t[i:]); break
        e = close_of(t, j)
        out.append(t[i:j])
        expr = t[j+2:e]
        out.append("${" + expr + "}" if not re.search(r"[`'\"{}]", expr) else "${\u2026}")
        i = e + 1
    return "".join(out)

def decode(t):
    """Escapes outside ${...}, decoded: \\u2014 is a dash, \\n a line break."""
    parts = re.split(r"(\$\{[^{}]*\})", t)
    return "".join(p if p.startswith("${") else unescape(p) for p in parts)

# ---------- static HTML outside the scripts: the page shell ----------
def html_rows():
    out = []
    a = src.find("<body")
    for m in re.finditer(r">([^<]+)<", src[a:]):
        pos = a + m.start(1)
        if in_spans(pos, js_spans) or in_spans(pos, css_spans): continue
        if src.rfind("<!--", 0, pos) > src.rfind("-->", 0, pos): continue
        v = " ".join(unescape_html(m.group(1)).split())
        if v and HAS_WORD.search(v) and not looks_code(v): out.append((pos, "html", v))
    for m in re.finditer(r'\b(placeholder|aria-label|title|alt|content)\s*=\s*"([^"]*)"', src[:a] + src[a:]):
        pos = m.start()
        if in_spans(pos, js_spans) or in_spans(pos, css_spans): continue
        if src.rfind("<!--", 0, pos) > src.rfind("-->", 0, pos): continue
        if m.group(1).lower() == "content" and not re.search(r'name="(description|apple-mobile-web-app-title|application-name)"', src[src.rfind("<", 0, pos):pos]): continue
        v = " ".join(unescape_html(m.group(2)).split())
        if v and HAS_WORD.search(v) and not looks_code(v): out.append((pos, "html:" + m.group(1).lower(), v))
    return out

def unescape_html(t):
    import html as _h
    return _h.unescape(t)

rows = []
seen = set()
for pos, q, raw in literals:
    ln = line_of(pos)
    if CATALOG[0] <= pos <= CATALOG[1]: continue
    # A message for the browser console is for whoever has dev tools open, not the person
    # using the app (the self-test line "Element 26 self-test \u2014 n movements").
    if re.search(r"console\.(log|warn|error|info|debug)\(\s*$", src[max(0, pos-40):pos]): continue
    k = key_of(pos)
    inlib = (LIB1[0] <= pos <= LIB1[1]) or (LIB2[0] <= pos <= LIB2[1])
    if inlib and k != "cue": continue
    if k in DROP_KEYS and q != "`": continue
    sec = nearest(sections, pos)
    fn  = nearest(funcs, pos)
    if q == "`":
        raw = decode(fold(raw))
        if "<" in raw and ">" in raw:
            for kind, v in texts_from_template(raw):
                key = (v, ln)
                if key in seen: continue
                seen.add(key)
                rows.append(dict(line=ln, kind=kind, text=v, fn=fn, sec=sec, key=k))
        else:
            v = " ".join(raw.split())
            if v and not looks_code(re.sub(r"\$\{[^{}]*\}", "", v)):
                key = (v, ln)
                if key not in seen:
                    seen.add(key); rows.append(dict(line=ln, kind="tpl", text=v, fn=fn, sec=sec, key=k))
    else:
        v = unescape(raw)
        # " \u2014 " on its own joins two runtime values (home.name + " \u2014 " + said):
        # no words, so looks_code would drop it, but a person reads it as a dash joint.
        joint = bool(re.fullmatch(r"\s*[\u2014\u2013]\s*", v)) and v.strip() != v
        v = " ".join(v.split()) if not joint else v
        if looks_code(v) and not joint: continue
        key = (v, ln)
        if key in seen: continue
        seen.add(key)
        rows.append(dict(line=ln, kind="str", text=v, fn=fn, sec=sec, key=k))

for pos, kind, v in html_rows():
    ln = line_of(pos)
    if (v, ln) in seen: continue
    seen.add((v, ln))
    rows.append(dict(line=ln, kind=kind, text=v, fn="", sec=nearest(sections, pos), key=""))

rows.sort(key=lambda r: r["line"])
json.dump(rows, io.open(sys.argv[1] if len(sys.argv)>1 else "/tmp/copy.json","w",encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(rows), "strings")

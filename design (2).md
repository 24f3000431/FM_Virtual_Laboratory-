# Design System — "Instrument Sheet" / Vintage Lab Aesthetic

A blueprint-paper, brass-and-mercury industrial lab look, styled like a technical
instrument data sheet from an engineering handbook. Used for the Orifice Meter
Flow Coefficient simulator.

---

## 1. Fonts

Loaded from Google Fonts:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@600;700;800&family=IBM+Plex+Mono:wght@400;500;600&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
```

| Font | Role | Usage |
|---|---|---|
| **Big Shoulders Display** (700/800) | Display / headline | `h1`, panel headers (`h2`), section titles, gauge value text — always uppercase, tight `line-height` |
| **IBM Plex Mono** (400–600) | Technical / data | Labels, eyebrow text, readouts, buttons, table text, footnotes — anything "instrumented" |
| **Inter** (400–700) | Body | Default body font, running/theory text |

---

## 2. Color Palette (CSS Variables)

```css
:root{
  --paper:#F1ECE0;        /* page background, warm cream */
  --paper-dim:#e7e0cf;    /* recessed surfaces (readout chips, plate label) */
  --ink:#1B2A4A;          /* primary text / borders, deep navy-ink */
  --ink-soft:#4a5a7a;     /* secondary text, muted labels */
  --brass:#A8763E;        /* accent metal — ticks, slider track, rivets */
  --brass-dark:#7c5527;   /* brass shading */
  --copper:#B5502D;       /* hot accent — eyebrow text, hover states, needles */
  --mercury:#8B8F96;      /* manometer liquid */
  --mercury-dark:#6b6f76; /* manometer shading */
  --water:#3E7CB1;        /* water/fluid fill */
  --water-light:#8FBEE0;  /* water highlight / droplets */
  --grid:rgba(27,42,74,0.08); /* faint graph-paper grid + hairline borders */
  --good:#2f6f4e;         /* success / average-value highlight (green) */
}
```

Panel surface color (not a variable): `#fff8ec` — a lighter cream than the page,
so panels sit visibly "on top of" the paper.

---

## 3. Page Background — Graph Paper

```css
html,body{ margin:0; padding:0; background:var(--paper); color:var(--ink); font-family:'Inter',sans-serif; }
body{
  background-image:
    linear-gradient(var(--grid) 1px, transparent 1px),
    linear-gradient(90deg, var(--grid) 1px, transparent 1px);
  background-size: 28px 28px;
  padding: 28px 20px 60px;
}
.wrap{ max-width:1180px; margin:0 auto; }
```

A faint 28px×28px graph grid over the cream paper color runs the whole page —
this is the signature "lab notebook" background.

---

## 4. Header ("Masthead")

Layout: eyebrow + big title on the left, a bordered "plate" label on the right,
separated from the content by a heavy 3px bottom rule.

```css
.masthead{
  display:flex; justify-content:space-between; align-items:flex-end;
  border-bottom:3px solid var(--ink); padding-bottom:14px; margin-bottom:22px;
  flex-wrap:wrap; gap:10px;
}
.masthead .eyebrow{
  font-family:'IBM Plex Mono',monospace; font-size:11px; letter-spacing:.18em;
  text-transform:uppercase; color:var(--copper); font-weight:600;
}
h1{
  font-family:'Big Shoulders Display',sans-serif; font-weight:800;
  font-size:clamp(34px,5vw,54px); line-height:0.95; margin:2px 0 0; letter-spacing:0.01em;
  text-transform:uppercase;
}
.plate-no{
  font-family:'IBM Plex Mono',monospace; font-size:12px; text-align:right; color:var(--ink-soft);
  border:1px solid var(--ink); padding:6px 10px; border-radius:2px; background:var(--paper-dim);
}
.plate-no b{ color:var(--ink); display:block; font-size:14px; }
```

Markup pattern:
```html
<div class="masthead">
  <div>
    <div class="eyebrow">Category · Subcategory</div>
    <h1>Big Title</h1>
  </div>
  <div class="plate-no"><b>Instrument Sheet</b>Subtitle detail</div>
</div>
```

### Intro / theory blurb
A left-bordered pull-quote style paragraph directly under the masthead:
```css
.theory{
  font-size:14.5px; line-height:1.65; color:var(--ink-soft); max-width:900px; margin:0 0 26px;
  border-left:3px solid var(--brass); padding-left:16px;
}
.theory b{ color:var(--ink); }
```

---

## 5. Layout Grid

Two-column responsive grid (main content ~58% / side content ~42%), collapsing
to one column under 940px:

```css
.grid{ display:grid; grid-template-columns: 1.4fr 1fr; gap:22px; }
@media (max-width:940px){ .grid{ grid-template-columns:1fr; } }
```

---

## 6. Panel Component ("Instrument Plate")

The core reusable container. Cream card, dark hairline border, hard offset
drop-shadow (no blur — flat/graphic, not soft), with four decorative brass
"rivets" pinned in each corner and a dark header bar.

```css
.panel{
  background:#fff8ec; border:1px solid var(--ink); border-radius:3px;
  box-shadow: 4px 4px 0 rgba(27,42,74,0.10);
  position:relative;
}
.panel-head{
  display:flex; align-items:center; justify-content:space-between;
  padding:10px 16px; border-bottom:1px solid var(--ink); background:var(--ink); color:var(--paper);
}
.panel-head h2{
  font-family:'Big Shoulders Display',sans-serif; font-size:19px; margin:0; letter-spacing:.04em;
  text-transform:uppercase; font-weight:700;
}
.rivet{
  width:9px; height:9px; border-radius:50%;
  background:radial-gradient(circle at 35% 30%, #e4c99a, var(--brass) 60%, var(--brass-dark));
  position:absolute;
}
.r1{top:8px;left:8px;} .r2{top:8px;right:8px;} .r3{bottom:8px;left:8px;} .r4{bottom:8px;right:8px;}
```

Markup pattern (every panel repeats the 4 rivet divs):
```html
<div class="panel">
  <div class="rivet r1"></div><div class="rivet r2"></div>
  <div class="rivet r3"></div><div class="rivet r4"></div>
  <div class="panel-head"><h2>Panel Title</h2></div>
  <div class="schem-body"><!-- panel content --></div>
</div>
```

---

## 7. Readout Chips (data display)

Small monospace "digital gauge" chips, arranged in a 4-column grid, used to
surface live computed values.

```css
.readouts{
  display:grid; grid-template-columns:repeat(4,1fr); gap:8px; padding:10px 16px 16px;
  font-family:'IBM Plex Mono',monospace;
}
.ro{
  background:var(--paper-dim); border:1px solid var(--grid); border-radius:2px; padding:8px 10px;
  text-align:center;
}
.ro .lab{ font-size:9.5px; letter-spacing:.06em; text-transform:uppercase; color:var(--ink-soft); display:block; margin-bottom:3px; }
.ro .val{ font-size:16px; font-weight:600; color:var(--ink); }
```

```html
<div class="readouts">
  <div class="ro"><span class="lab">Label</span><span class="val">0.000</span></div>
</div>
```

---

## 8. Controls (sliders)

Label row shows the control name on the left and the live value (bold, ink
color) on the right, monospace throughout.

```css
.controls{ padding:14px 16px 18px; }
.ctrl-row{ margin-bottom:14px; }
.ctrl-row label{
  display:flex; justify-content:space-between; font-family:'IBM Plex Mono',monospace;
  font-size:12px; color:var(--ink-soft); margin-bottom:5px;
}
.ctrl-row label span.v{ color:var(--ink); font-weight:600; }

input[type=range]{
  width:100%; -webkit-appearance:none; height:5px; border-radius:3px;
  background: linear-gradient(90deg, var(--brass), var(--grid));
  outline:none;
}
input[type=range]::-webkit-slider-thumb{
  -webkit-appearance:none; width:16px; height:16px; border-radius:50%;
  background:var(--copper); border:2px solid var(--paper); box-shadow:0 0 0 1px var(--ink);
  cursor:pointer;
}
.two-col{ display:grid; grid-template-columns:1fr 1fr; gap:10px 16px; }
```

```html
<div class="ctrl-row">
  <label>Control name <span class="v">value</span></label>
  <input type="range" min="0" max="100" value="50" step="1">
</div>
```

---

## 9. Buttons

Solid ink-colored default button, copper on hover, tiny press-down animation.
A `.ghost` variant is transparent/outlined and inverts on hover.

```css
button{
  font-family:'IBM Plex Mono',monospace; font-size:12.5px; font-weight:600; letter-spacing:.03em;
  text-transform:uppercase; border:1px solid var(--ink); background:var(--ink); color:var(--paper);
  padding:10px 16px; border-radius:2px; cursor:pointer; transition:transform .08s ease, background .15s;
}
button:hover{ background:var(--copper); border-color:var(--copper); }
button:active{ transform:translateY(1px); }
button.ghost{ background:transparent; color:var(--ink); }
button.ghost:hover{ background:var(--ink); color:var(--paper); }
button:disabled{ opacity:.4; cursor:not-allowed; }
button:disabled:hover{ background:var(--ink); border-color:var(--ink); }

.btnrow{ display:flex; gap:10px; margin-top:6px; flex-wrap:wrap; }
```

```html
<div class="btnrow">
  <button>▶ Primary Action</button>
  <button disabled>＋ Secondary Action</button>
  <button class="ghost">⟲ Tertiary Action</button>
</div>
```

Status text under a button row:
```css
.status-line{
  font-family:'IBM Plex Mono',monospace; font-size:12px; color:var(--ink-soft); margin-top:10px;
  min-height:16px;
}
```

---

## 10. Section Titles (between panel groups)

Big Shoulders Display heading with a heavy bottom rule, optional small
monospace annotation right-aligned on the same line.

```css
.section-title{
  font-family:'Big Shoulders Display',sans-serif; font-size:22px; text-transform:uppercase;
  letter-spacing:.03em; margin:34px 0 10px; border-bottom:2px solid var(--ink); padding-bottom:6px;
  display:flex; justify-content:space-between; align-items:center;
}
.section-title small{
  font-family:'IBM Plex Mono',monospace; font-size:11px; text-transform:none; color:var(--ink-soft); letter-spacing:0;
}
```

```html
<div class="section-title">Section Name <small>Annotation / units note</small></div>
```

---

## 11. Tables (data sheets)

Dark ink header row, hairline grid borders, subtle brass-tinted zebra striping,
monospace throughout. A dedicated "empty state" row style, and a highlighted
"average/result" cell style.

```css
.table-scroll{ overflow-x:auto; padding:0 2px; }
table{
  width:100%; border-collapse:collapse; font-family:'IBM Plex Mono',monospace; font-size:12.5px;
  min-width:620px;
}
thead th{
  background:var(--ink); color:var(--paper); font-weight:600; text-transform:uppercase;
  font-size:10.5px; letter-spacing:.04em; padding:8px 6px; border:1px solid var(--ink);
}
tbody td{ border:1px solid var(--grid); padding:7px 6px; text-align:center; color:var(--ink); }
tbody tr:nth-child(even){ background:rgba(168,118,62,0.06); }
tbody tr.empty td{ color:#b7ae9a; font-style:italic; }
.avgcell{ font-weight:700; color:var(--good); }
```

Footnote / formula key styling under a table:
```css
.foot-note{
  font-family:'IBM Plex Mono',monospace; font-size:11.5px; color:var(--ink-soft); margin-top:10px; line-height:1.6;
}
.tag{
  display:inline-block; background:var(--paper-dim); border:1px solid var(--grid); border-radius:2px;
  padding:1px 6px; margin:0 2px;
}
```

```html
<span class="foot-note">
  Formula = <span class="tag">a·b</span> · <span class="tag">√(2gh)</span>
</span>
```

---

## 12. SVG Illustration Conventions

- All diagrams (schematics, gauges) are inline `<svg>`, built/updated via JS,
  sized responsively with `width:100%; height:auto; display:block;`.
- Color usage inside SVGs mirrors the CSS variables directly as hex (since SVG
  attributes can't read CSS custom properties on all elements): `--ink` (#1B2A4A)
  for structure/needles/text, `--brass` (#A8763E) for ticks/mechanical parts,
  `--copper` (#B5502D) for pointers/hot accents, `--water`/`--water-light`
  (#3E7CB1 / #8FBEE0) for fluid, `--mercury`/`--mercury-dark` for manometer fill.
- Gauges: half-circle dial, brass tick marks (major ticks thicker every 5th),
  copper needle from center pivot, ink center hub dot, Big Shoulders Display
  numeral for the live value below the dial.
- A small monospace caption sits under gauges/diagrams describing what's shown,
  in `--ink-soft`, letter-spacing `.05em`.

---

## 13. Overall Design Principles

1. **Warm/cool contrast**: cream paper + navy ink + brass/copper metal accents,
   evoking a physical brass-and-glass laboratory instrument rather than a modern
   flat UI.
2. **Everything technical is monospace** (IBM Plex Mono): labels, values, table
   data, buttons, footnotes, captions. Everything titular is condensed display
   type (Big Shoulders Display), always uppercase. Body/explanatory prose uses
   Inter.
3. **Hard-edged shadows, not soft blur** — `box-shadow: 4px 4px 0 rgba(...)`
   gives a stamped/engraved paper-cutout feel.
4. **Decorative hardware** — rivets in panel corners reinforce the "mounted
   metal plate" metaphor. Keep them on every `.panel`.
5. **Faint grid everywhere** — the page background and panel dividers use the
   same low-opacity `--grid` ink tone, tying the whole sheet together like
   graph paper.
6. **Restrained accent color** — copper/brass are used sparingly for emphasis
   (hover states, needles, eyebrow labels) against the mostly ink-on-cream
   palette; green (`--good`) is reserved exclusively for a positive/final
   result value.

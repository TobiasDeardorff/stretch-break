"""Render each theme in hooks/themes.ts as an SVG break card for the README. Usage: python3 scripts/render-themes.py hooks/themes.ts docs/themes"""
import re, sys, os
from html import escape
src, out = sys.argv[1], sys.argv[2]
text = open(src).read()
os.makedirs(out, exist_ok=True)
blocks = re.findall(r"\n  (\w+): \{\n(.*?)\n  \},", text, re.S)
EXERCISE = ("Box Breathing", "Inhale 4s · hold 4s · exhale 4s · hold 4s, 4 rounds.", "✦ Lowers cortisol")
PX, PAD = 7, 18
for key, body in blocks:
    get = lambda f: re.search(rf"{f}: '([^']*)'", body).group(1)
    palette = dict(re.findall(r"(\w): '(#[0-9a-f]{6})'", re.search(r"palette: \{(.*?)\}", body).group(1)))
    art = re.findall(r"'([.A-Z]{16})'", re.search(r"art: \[(.*?)\]", body, re.S).group(1))
    headline = re.findall(r"'((?:[^'\\]|\\.)*)'", re.search(r"headlines: \[(.*?)\]", body, re.S).group(1))[0].replace("\\'", "'")
    accent, border, emoji, label = get("accent"), get("border"), get("emoji"), get("label")
    W, H = 640, 16 * PX + 2 * PAD + 34
    tx = PAD + 16 * PX + 22
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace">',
             f'<rect x="1" y="1" width="{W-2}" height="{H-36}" rx="10" fill="#16141f" stroke="{border}" stroke-width="2"/>']
    for y, row in enumerate(art):
        for x, ch in enumerate(row):
            if ch != ".":
                parts.append(f'<rect x="{PAD + x*PX}" y="{PAD + y*PX}" width="{PX}" height="{PX}" fill="{palette[ch]}"/>')
    lines = [(headline, accent, "bold", 0), (EXERCISE[0], "#e8e6f0", "bold", 34), (EXERCISE[1], "#e8e6f0", "normal", 54), (EXERCISE[2], "#8b8799", "normal", 74)]
    for t, color, weight, dy in lines:
        parts.append(f'<text x="{tx}" y="{PAD + 13 + dy}" font-size="14" font-weight="{weight}" fill="{color}">{escape(t)}</text>')
    parts.append(f'<text x="{tx}" y="{PAD + 16*PX - 2}" font-size="14" fill="#b9b4ff"><tspan font-weight="bold">[ Done ✓ ]</tspan>  [ Snooze 10m ]  [ Skip ]</text>')
    parts.append(f'<text x="8" y="{H - 12}" font-size="14" fill="#8b8799">{emoji} {escape(label)} in 12m · 2 today</text>')
    parts.append("</svg>")
    open(os.path.join(out, f"{key}.svg"), "w").write("\n".join(parts) + "\n")
    print(key, len(art), headline)

"""Convert codex-evidence-pack.md into a print-ready PDF using Chrome or Edge.

Usage: python evidence/build-evidence-pdf.py
No third-party dependencies. If no browser is found, writes a print-ready HTML file instead.
"""
from pathlib import Path
import html
import shutil
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
MD = HERE / "codex-evidence-pack.md"
PDF = HERE / "codex-evidence-pack.pdf"
HTML_FALLBACK = HERE / "codex-evidence-pack.html"


def inline(text):
    parts = html.escape(text).split("`")
    return "".join(f"<code>{part}</code>" if i % 2 else part for i, part in enumerate(parts))


def to_html(markdown):
    lines = markdown.splitlines()
    out = []
    i = 0
    while i < len(lines):
        line = lines[i]
        if line.startswith("```"):
            i += 1
            code = []
            while i < len(lines) and not lines[i].startswith("```"):
                code.append(lines[i])
                i += 1
            i += 1
            out.append("<pre><code>" + html.escape("\n".join(code)) + "</code></pre>")
            continue
        if line.startswith("|") and i + 1 < len(lines) and lines[i + 1].lstrip().startswith("|---"):
            header = [c.strip() for c in line.strip().strip("|").split("|")]
            i += 2
            rows = []
            while i < len(lines) and lines[i].startswith("|"):
                rows.append([c.strip() for c in lines[i].strip().strip("|").split("|")])
                i += 1
            th = "".join("<th>" + html.escape(c) + "</th>" for c in header)
            trs = "".join("<tr>" + "".join("<td>" + html.escape(c) + "</td>" for c in r) + "</tr>" for r in rows)
            out.append("<table><thead><tr>" + th + "</tr></thead><tbody>" + trs + "</tbody></table>")
            continue
        if line.startswith("#"):
            level = len(line) - len(line.lstrip("#"))
            level = min(level, 4)
            out.append(f"<h{level}>" + inline(line[level:].strip()) + f"</h{level}>")
            i += 1
            continue
        if line.startswith("- "):
            items = []
            while i < len(lines) and lines[i].startswith("- "):
                items.append("<li>" + inline(lines[i][2:]) + "</li>")
                i += 1
            out.append("<ul>" + "".join(items) + "</ul>")
            continue
        if not line.strip():
            i += 1
            continue
        paragraph = [line]
        i += 1
        while i < len(lines) and lines[i].strip() and not lines[i].startswith(("#", "|", "- ", "```")):
            paragraph.append(lines[i])
            i += 1
        out.append("<p>" + inline(" ".join(paragraph)) + "</p>")
    return "\n".join(out)


def find_browser():
    candidates = [
        shutil.which("chrome"),
        shutil.which("msedge"),
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        "/usr/bin/google-chrome",
        "/usr/bin/chromium",
    ]
    return next((c for c in candidates if c and Path(c).exists()), None)


def main():
    body = to_html(MD.read_text(encoding="utf-8"))
    document = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Codex Evidence Pack - Renewal Radar</title>
<style>
@page {{ size: A4; margin: 16mm 14mm; }}
body {{ font-family: "Segoe UI", Arial, sans-serif; font-size: 10pt; line-height: 1.45; color: #1c2b29; }}
h1 {{ font-size: 20pt; margin: 0 0 6mm; color: #145c50; }}
h2 {{ font-size: 14pt; margin: 7mm 0 3mm; color: #145c50; border-bottom: 1px solid #c9dcd5; padding-bottom: 2mm; }}
h3 {{ font-size: 11pt; margin: 5mm 0 2mm; color: #216858; }}
p, li {{ margin: 1.5mm 0; }}
table {{ border-collapse: collapse; width: 100%; font-size: 8.5pt; margin: 3mm 0; }}
th, td {{ border: 1px solid #c9dcd5; padding: 1.5mm 2mm; text-align: left; vertical-align: top; }}
th {{ background: #e9f4f0; }}
pre {{ background: #f4f7f5; border: 1px solid #dce6e1; padding: 2.5mm; font-size: 7.5pt; line-height: 1.35;
       white-space: pre-wrap; overflow-wrap: anywhere; page-break-inside: auto; }}
code {{ font-family: Consolas, "Courier New", monospace; }}
p code, li code, td code {{ background: #eef3f1; padding: 0 1mm; }}
</style></head><body>{body}</body></html>"""
    browser = find_browser()
    if not browser:
        HTML_FALLBACK.write_text(document, encoding="utf-8")
        print(f"No Chrome/Edge found; wrote print-ready HTML: {HTML_FALLBACK}")
        return
    with tempfile.TemporaryDirectory() as tmp:
        source = Path(tmp) / "evidence.html"
        source.write_text(document, encoding="utf-8")
        cmd = [browser, "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
               f"--print-to-pdf={PDF}", source.as_uri()]
        result = subprocess.run(cmd, capture_output=True, text=True)
        if PDF.exists() and PDF.stat().st_size > 0:
            print(f"Wrote {PDF} ({PDF.stat().st_size} bytes) using {browser}")
        else:
            HTML_FALLBACK.write_text(document, encoding="utf-8")
            print(f"PDF export failed ({result.returncode}): {result.stderr[-500:]}")
            print(f"Wrote fallback HTML: {HTML_FALLBACK}")
            sys.exit(1)


if __name__ == "__main__":
    main()

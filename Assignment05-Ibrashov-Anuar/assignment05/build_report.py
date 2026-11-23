"""Render REPORT.md + SVG architecture diagram + browser screenshots to REPORT.pdf via headless Microsoft Edge."""
from pathlib import Path
from html import escape
import base64
import re
import subprocess
import sys

ROOT = Path(__file__).parent
REPORT_MD = ROOT / "REPORT.md"
REPORT_HTML = ROOT / "_report_render.html"
REPORT_PDF = ROOT / "REPORT.pdf"
MSEDGE = Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe")


def inline_md(text: str) -> str:
    text = escape(text)
    codes: list[str] = []

    def stash_code(match: re.Match[str]) -> str:
        codes.append(f"<code>{match.group(1)}</code>")
        return f"\x00CODE{len(codes) - 1}\x00"

    text = re.sub(r"`([^`]+)`", stash_code, text)
    text = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"\*([^*]+)\*", r"<em>\1</em>", text)
    for idx, html in enumerate(codes):
        text = text.replace(f"\x00CODE{idx}\x00", html)
    return text


def architecture_svg() -> str:
    return """
<figure class="diagram-box">
  <svg viewBox="0 0 760 275" width="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Before and After ExplanationAdapter architecture">
    <defs>
      <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#1b604a"/>
      </marker>
    </defs>

    <!-- BEFORE -->
    <text x="12" y="20" font-family="Segoe UI, Arial, sans-serif" font-size="11" font-weight="700" fill="#1b604a" letter-spacing="0.6">BEFORE (BASELINE)</text>
    <rect x="12" y="32" width="110" height="58" rx="8" fill="#edf5ed" stroke="#1b604a" stroke-width="1.3"/>
    <text x="67" y="57" text-anchor="middle" font-family="Segoe UI, Arial" font-size="11" font-weight="600" fill="#1b604a">App.tsx</text>
    <text x="67" y="74" text-anchor="middle" font-family="Segoe UI, Arial" font-size="9.5" fill="#3a574d">UI + activeRequestId</text>

    <rect x="160" y="28" width="275" height="66" rx="8" fill="#fdf2f2" stroke="#b43c3c" stroke-width="1.3"/>
    <text x="297" y="48" text-anchor="middle" font-family="Segoe UI, Arial" font-size="11" font-weight="600" fill="#8f2929">mockExplanation.ts (159 lines)</text>
    <text x="297" y="64" text-anchor="middle" font-family="Segoe UI, Arial" font-size="9.5" fill="#6b2e2e">env globals + fetch + AbortController +</text>
    <text x="297" y="79" text-anchor="middle" font-family="Segoe UI, Arial" font-size="9.5" fill="#6b2e2e">validation + 5x duplicated fallback blocks</text>

    <rect x="474" y="32" width="128" height="58" rx="8" fill="#edf5ed" stroke="#1b604a" stroke-width="1.3"/>
    <text x="538" y="56" text-anchor="middle" font-family="Segoe UI, Arial" font-size="10.5" font-weight="600" fill="#1b604a">explanationService.ts</text>
    <text x="538" y="73" text-anchor="middle" font-family="Segoe UI, Arial" font-size="9.5" fill="#3a574d">validation + fallback</text>

    <rect x="636" y="32" width="112" height="58" rx="8" fill="#f3f6f4" stroke="#5f7468" stroke-width="1.2" stroke-dasharray="4 3"/>
    <text x="692" y="56" text-anchor="middle" font-family="Segoe UI, Arial" font-size="10.5" font-weight="600" fill="#3a574d">Edge Function</text>
    <text x="692" y="73" text-anchor="middle" font-family="Segoe UI, Arial" font-size="9.5" fill="#5f7468">explain-availability</text>

    <line x1="122" y1="61" x2="156" y2="61" stroke="#1b604a" stroke-width="1.4" marker-end="url(#arrow)"/>
    <line x1="435" y1="61" x2="470" y2="61" stroke="#1b604a" stroke-width="1.4" marker-end="url(#arrow)"/>
    <path d="M 300 94 L 300 112 L 692 112 L 692 94" fill="none" stroke="#b43c3c" stroke-width="1.3" stroke-dasharray="4 3" marker-end="url(#arrow)"/>
    <text x="496" y="108" text-anchor="middle" font-family="Segoe UI, Arial" font-size="9" fill="#8f2929">Hardcoded HTTP fetch directly from orchestrator</text>

    <!-- DIVIDER -->
    <line x1="12" y1="132" x2="748" y2="132" stroke="#d5e2d8" stroke-width="1"/>

    <!-- AFTER -->
    <text x="12" y="152" font-family="Segoe UI, Arial, sans-serif" font-size="11" font-weight="700" fill="#1b604a" letter-spacing="0.6">AFTER (ONE FOCUSED ADAPTER PATTERN + MITIGATIONS M1 &amp; M2)</text>

    <rect x="12" y="168" width="96" height="62" rx="8" fill="#edf5ed" stroke="#1b604a" stroke-width="1.3"/>
    <text x="60" y="194" text-anchor="middle" font-family="Segoe UI, Arial" font-size="11" font-weight="600" fill="#1b604a">App.tsx</text>
    <text x="60" y="211" text-anchor="middle" font-family="Segoe UI, Arial" font-size="9.5" fill="#3a574d">unchanged UI</text>

    <rect x="138" y="164" width="166" height="70" rx="8" fill="#edf5ed" stroke="#1b604a" stroke-width="1.5"/>
    <text x="221" y="185" text-anchor="middle" font-family="Segoe UI, Arial" font-size="10.8" font-weight="600" fill="#1b604a">mockExplanation.ts</text>
    <text x="221" y="201" text-anchor="middle" font-family="Segoe UI, Arial" font-size="9.2" fill="#3a574d">orchestration + output check</text>
    <text x="221" y="216" text-anchor="middle" font-family="Segoe UI, Arial" font-size="9.2" fill="#3a574d">+ single fallback helper (1x)</text>

    <rect x="336" y="162" width="128" height="44" rx="8" fill="#ffffff" stroke="#1b604a" stroke-width="1.4"/>
    <text x="400" y="181" text-anchor="middle" font-family="Segoe UI, Arial" font-size="10" font-weight="700" fill="#1b604a">&lt;&lt;interface&gt;&gt;</text>
    <text x="400" y="196" text-anchor="middle" font-family="Segoe UI, Arial" font-size="9.5" fill="#1b604a">ExplanationAdapter</text>

    <rect x="336" y="216" width="128" height="44" rx="8" fill="#edf5ed" stroke="#1b604a" stroke-width="1.3"/>
    <text x="400" y="235" text-anchor="middle" font-family="Segoe UI, Arial" font-size="10" font-weight="600" fill="#1b604a">explanationService.ts</text>
    <text x="400" y="250" text-anchor="middle" font-family="Segoe UI, Arial" font-size="9" fill="#3a574d">semantic + sanitize (M2)</text>

    <rect x="494" y="162" width="136" height="66" rx="8" fill="#e1f2e8" stroke="#1b604a" stroke-width="1.5"/>
    <text x="562" y="181" text-anchor="middle" font-family="Segoe UI, Arial" font-size="10" font-weight="600" fill="#1b604a">explanationAdapter.ts</text>
    <text x="562" y="196" text-anchor="middle" font-family="Segoe UI, Arial" font-size="9" fill="#264b3d">resolveEdgeEndpoint (M1)</text>
    <text x="562" y="211" text-anchor="middle" font-family="Segoe UI, Arial" font-size="9" fill="#264b3d">fetch + timeout + payload</text>

    <rect x="656" y="162" width="92" height="66" rx="8" fill="#f3f6f4" stroke="#1b604a" stroke-width="1.2" stroke-dasharray="4 3"/>
    <text x="702" y="186" text-anchor="middle" font-family="Segoe UI, Arial" font-size="10" font-weight="600" fill="#1b604a">Edge Handler</text>
    <text x="702" y="201" text-anchor="middle" font-family="Segoe UI, Arial" font-size="8.8" fill="#3a574d">4096 B cap (M2)</text>
    <text x="702" y="214" text-anchor="middle" font-family="Segoe UI, Arial" font-size="8.8" fill="#3a574d">sanitized reason</text>

    <line x1="108" y1="199" x2="134" y2="199" stroke="#1b604a" stroke-width="1.4" marker-end="url(#arrow)"/>
    <line x1="304" y1="184" x2="332" y2="184" stroke="#1b604a" stroke-width="1.4" marker-end="url(#arrow)"/>
    <line x1="304" y1="224" x2="332" y2="236" stroke="#1b604a" stroke-width="1.4" marker-end="url(#arrow)"/>
    <line x1="464" y1="184" x2="490" y2="184" stroke="#1b604a" stroke-width="1.4" marker-end="url(#arrow)"/>
    <line x1="630" y1="195" x2="652" y2="195" stroke="#1b604a" stroke-width="1.4" stroke-dasharray="4 3" marker-end="url(#arrow)"/>
  </svg>
  <figcaption>Figure 1. Before/after module boundary showing extraction of <code>ExplanationAdapter</code> (Task #03) and fail-closed/sanitization hardening (Task #07).</figcaption>
</figure>
"""


def img_data_uri(path: Path) -> str:
    b64 = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:image/png;base64,{b64}"


def markdown_to_html(md_text: str) -> str:
    lines = md_text.splitlines()
    out: list[str] = []
    i = 0
    in_ul = False
    in_ol = False

    def close_lists():
        nonlocal in_ul, in_ol
        if in_ul:
            out.append("</ul>")
            in_ul = False
        if in_ol:
            out.append("</ol>")
            in_ol = False

    while i < len(lines):
        raw = lines[i]
        stripped = raw.strip()

        if not stripped or stripped == "---":
            close_lists()
            i += 1
            continue

        if stripped.startswith("```"):
            close_lists()
            fence = stripped[3:].strip().lower()
            i += 1
            block = []
            while i < len(lines) and not lines[i].strip().startswith("```"):
                block.append(lines[i])
                i += 1
            i += 1
            if fence == "mermaid":
                out.append(architecture_svg())
            else:
                out.append(f"<pre><code>{escape(chr(10).join(block))}</code></pre>")
            continue

        if stripped.startswith("|"):
            close_lists()
            rows = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                cells = [c.strip() for c in lines[i].strip().strip("|").split("|")]
                if not all(re.fullmatch(r"[:\- ]+", c) for c in cells):
                    rows.append(cells)
                i += 1
            if rows:
                ncols = len(rows[0])
                cls = "dense-table" if ncols >= 8 else ""
                out.append(f'<table class="{cls}"><thead><tr>')
                for h in rows[0]:
                    out.append(f"<th>{inline_md(h)}</th>")
                out.append("</tr></thead><tbody>")
                for row in rows[1:]:
                    out.append("<tr>")
                    for cell in row:
                        out.append(f"<td>{inline_md(cell)}</td>")
                    out.append("</tr>")
                out.append("</tbody></table>")
            continue

        if stripped.startswith("# "):
            close_lists()
            out.append(f"<h1>{inline_md(stripped[2:])}</h1>")
            i += 1
            continue

        if stripped.startswith("## "):
            close_lists()
            title = stripped[3:]
            cls = ' class="section-heading"' if re.match(r"^(\d+\.|Appendix)", title) else ' class="subtitle"'
            out.append(f"<h2{cls}>{inline_md(title)}</h2>")
            i += 1
            continue

        if stripped.startswith("### "):
            close_lists()
            out.append(f"<h3>{inline_md(stripped[4:])}</h3>")
            i += 1
            continue

        if re.match(r"^- ", stripped):
            if in_ol:
                out.append("</ol>")
                in_ol = False
            if not in_ul:
                out.append("<ul>")
                in_ul = True
            out.append(f"<li>{inline_md(stripped[2:])}</li>")
            i += 1
            continue

        if re.match(r"^\d+\.\s+", stripped):
            if in_ul:
                out.append("</ul>")
                in_ul = False
            if not in_ol:
                out.append("<ol>")
                in_ol = True
            item = re.sub(r"^\d+\.\s+", "", stripped)
            out.append(f"<li>{inline_md(item)}</li>")
            i += 1
            continue

        close_lists()
        para = [stripped]
        i += 1
        while i < len(lines):
            nxt = lines[i].strip()
            if (
                not nxt
                or nxt == "---"
                or nxt.startswith(("#", "|", "```", "- "))
                or re.match(r"^\d+\.\s+", nxt)
            ):
                break
            para.append(nxt)
            i += 1
        joined = "<br/>".join(inline_md(p) for p in para) if len(para) > 1 and all(p.startswith("**") for p in para) else inline_md(" ".join(para))
        out.append(f"<p>{joined}</p>")

    close_lists()
    return "\n".join(out)


def main():
    md_text = REPORT_MD.read_text(encoding="utf-8")

    # Verify reflection word count strictly within 200-300 words
    m = re.search(
        r"## 10\. AI Reflection[^\n]*\n+(.*?)(?=\n+---|\n+## Appendix)",
        md_text,
        re.S,
    )
    if not m:
        raise RuntimeError("Could not locate Section 10 AI Reflection in REPORT.md")
    reflection_words = len(m.group(1).split())
    print(f"AI Reflection word count: {reflection_words}")
    if not (200 <= reflection_words <= 300):
        raise ValueError(f"AI Reflection word count {reflection_words} outside 200-300 range!")

    body_html = markdown_to_html(md_text)

    avail_uri = img_data_uri(ROOT / "evidence" / "ui-available.png")
    overlap_uri = img_data_uri(ROOT / "evidence" / "ui-overlap.png")
    screenshots_html = f"""
<div class="screenshots-grid">
  <figure class="shot">
    <img src="{avail_uri}" alt="Smart Campus Room Checker Available state with Mock AI deterministic fallback"/>
    <figcaption>Figure 2. Production preview (<code>11:00–12:00</code>): confirmed <strong>Available</strong> verdict rendered separately from the <code>Mock AI</code> deterministic fallback explanation.</figcaption>
  </figure>
  <figure class="shot">
    <img src="{overlap_uri}" alt="Smart Campus Room Checker Overlap state with Mock AI deterministic fallback"/>
    <figcaption>Figure 3. Production preview (<code>10:30–11:30</code>): confirmed <strong>Unavailable</strong> overlap verdict (<code>10:00–11:00</code>) with consistent fallback guidance and zero console errors.</figcaption>
  </figure>
</div>
"""

    full_html = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<title>Software Engineering Assignment #05 - Ibrashov Anuar</title>
<style>
  @page {{
    size: A4 portrait;
    margin: 15mm 14mm 17mm 14mm;
    @bottom-left {{
      content: "IBRASHOV ANUAR  /  SOFTWARE ENGINEERING  /  ASSIGNMENT 05";
      font-family: "Segoe UI", Arial, sans-serif;
      font-size: 7.5pt;
      color: #60766b;
    }}
    @bottom-right {{
      content: "Page " counter(page) " of " counter(pages);
      font-family: "Segoe UI", Arial, sans-serif;
      font-size: 7.5pt;
      color: #60766b;
    }}
  }}
  * {{ box-sizing: border-box; }}
  body {{
    font-family: "Segoe UI", Arial, Helvetica, sans-serif;
    font-size: 9.2pt;
    line-height: 1.45;
    color: #243831;
    margin: 0;
  }}
  h1 {{
    font-size: 20pt;
    color: #1b604a;
    margin: 0 0 4pt 0;
    letter-spacing: -0.2pt;
  }}
  h2.subtitle {{
    font-size: 11.5pt;
    font-weight: 600;
    color: #46655a;
    margin: 0 0 10pt 0;
    padding-bottom: 8pt;
    border-bottom: 1.5pt solid #1b604a;
  }}
  h2.section-heading {{
    font-size: 13pt;
    color: #1b604a;
    margin: 15pt 0 7pt 0;
    padding-bottom: 3pt;
    border-bottom: 0.8pt solid #cbd9cd;
    page-break-after: avoid;
  }}
  h3 {{
    font-size: 10pt;
    color: #1f5443;
    margin: 9pt 0 4pt 0;
    page-break-after: avoid;
  }}
  p {{ margin: 0 0 7pt 0; }}
  ul, ol {{ margin: 0 0 8pt 0; padding-left: 16pt; }}
  li {{ margin-bottom: 3.5pt; }}
  code {{
    font-family: Consolas, "Courier New", monospace;
    font-size: 8.1pt;
    background: #eff5f0;
    color: #174636;
    padding: 0.5pt 2.5pt;
    border-radius: 2.5pt;
    overflow-wrap: anywhere;
  }}
  table {{
    width: 100%;
    border-collapse: collapse;
    margin: 6pt 0 10pt 0;
    font-size: 7.9pt;
    line-height: 1.32;
    page-break-inside: auto;
  }}
  table.dense-table {{
    font-size: 6.4pt;
    line-height: 1.24;
    table-layout: fixed;
  }}
  table.dense-table code {{
    font-size: 6.0pt;
    padding: 0 1.5pt;
  }}
  table.dense-table th:nth-child(1), table.dense-table td:nth-child(1) {{ width: 6.5%; }}
  table.dense-table th:nth-child(2), table.dense-table td:nth-child(2) {{ width: 8.5%; }}
  table.dense-table th:nth-child(3), table.dense-table td:nth-child(3) {{ width: 14.5%; }}
  table.dense-table th:nth-child(4), table.dense-table td:nth-child(4) {{ width: 9.5%; }}
  table.dense-table th:nth-child(5), table.dense-table td:nth-child(5) {{ width: 9.5%; }}
  table.dense-table th:nth-child(6), table.dense-table td:nth-child(6) {{ width: 2.8%; text-align: center; }}
  table.dense-table th:nth-child(7), table.dense-table td:nth-child(7) {{ width: 2.8%; text-align: center; }}
  table.dense-table th:nth-child(8), table.dense-table td:nth-child(8) {{ width: 4.4%; text-align: center; }}
  table.dense-table th:nth-child(9), table.dense-table td:nth-child(9) {{ width: 12.5%; }}
  table.dense-table th:nth-child(10), table.dense-table td:nth-child(10) {{ width: 7.5%; }}
  table.dense-table th:nth-child(11), table.dense-table td:nth-child(11) {{ width: 10.5%; }}
  table.dense-table th:nth-child(12), table.dense-table td:nth-child(12) {{ width: 11.0%; }}
  thead {{ display: table-header-group; }}
  tr {{ page-break-inside: avoid; }}
  th {{
    background: #dfecdf;
    color: #164838;
    text-align: left;
    font-weight: 700;
    padding: 4pt 4.5pt;
    border: 0.5pt solid #bdd0c0;
    vertical-align: top;
  }}
  td {{
    padding: 4pt 4.5pt;
    border: 0.5pt solid #cbd9cd;
    vertical-align: top;
    overflow-wrap: break-word;
    word-break: normal;
  }}
  tbody tr:nth-child(even) td {{ background: #f7faf7; }}
  .diagram-box {{
    margin: 8pt 0 10pt 0;
    padding: 8pt;
    border: 0.7pt solid #cbd9cd;
    border-radius: 6pt;
    background: #fbfdfb;
    page-break-inside: avoid;
  }}
  figcaption {{
    font-size: 7.8pt;
    color: #556b61;
    margin-top: 5pt;
  }}
  .screenshots-grid {{
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10pt;
    margin-top: 8pt;
    page-break-inside: avoid;
  }}
  figure.shot {{
    margin: 0;
    padding: 6pt;
    border: 0.6pt solid #cbd9cd;
    border-radius: 6pt;
    background: #fff;
  }}
  figure.shot img {{
    width: 100%;
    height: auto;
    border: 0.5pt solid #dce6de;
    border-radius: 4pt;
    display: block;
  }}
</style>
</head>
<body>
{body_html}
{screenshots_html}
</body>
</html>
"""
    REPORT_HTML.write_text(full_html, encoding="utf-8")

    if not MSEDGE.exists():
        raise FileNotFoundError(f"Microsoft Edge not found at {MSEDGE}")

    cmd = [
        str(MSEDGE),
        "--headless=new",
        "--disable-gpu",
        "--no-pdf-header-footer",
        f"--print-to-pdf={REPORT_PDF}",
        REPORT_HTML.resolve().as_uri(),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0 or not REPORT_PDF.exists():
        print(res.stdout, res.stderr, file=sys.stderr)
        raise RuntimeError(f"Edge PDF rendering failed with code {res.returncode}")

    REPORT_HTML.unlink(missing_ok=True)
    print(f"Created {REPORT_PDF.name} ({REPORT_PDF.stat().st_size} bytes)")


if __name__ == "__main__":
    main()

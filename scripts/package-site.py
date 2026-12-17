"""Export the three local pages with their fonts, media and scripts embedded."""
import base64
from pathlib import Path
import re
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]


def standalone(page):
    def inline_script(match):
        code = (page.parent / match[1]).read_text(encoding="utf8")
        return "<script>" + code.replace("</script", r"<\/script") + "</script>"

    def inline_style(match):
        stylesheet = page.parent / match[1]
        css = stylesheet.read_text(encoding="utf8")
        def inline_font(font):
            data = (stylesheet.parent / font[1]).read_bytes()
            return "url('data:font/woff2;base64," + base64.b64encode(data).decode() + "')"
        css = re.sub(r"url\('([^']+\.woff2)'\)", inline_font, css)
        return "<style>" + css + "</style>"

    def inline_asset(match):
        item = page.parent / match[1]
        mime = {".woff2": "font/woff2", ".webp": "image/webp", ".mp4": "video/mp4", ".svg": "image/svg+xml"}[item.suffix]
        return "data:" + mime + ";base64," + base64.b64encode(item.read_bytes()).decode()

    html = page.read_text(encoding="utf8")
    # Extracted pages open through file://, where folders have no default index.
    html = re.sub(r'href="((?:\.\./)?(?:lore|ember)/)"', r'href="\1index.html"', html)
    html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', inline_style, html)
    html = re.sub(r"(?<=url\(')((?:\.\./)?assets/[^']+\.woff2)(?='\))", inline_asset, html)
    html = re.sub(r'(?<==")((?:\.\./)?assets/[^"]+\.(?:webp|mp4|svg))(?=")', inline_asset, html)
    return re.sub(r'<script src="([^"]+)" defer></script>', inline_script, html)


if __name__ == "__main__":
    target = ROOT / "output" / "Breaking-Bread-Frontend.zip"
    target.parent.mkdir(exist_ok=True)
    temp = target.with_suffix(".zip.tmp")
    with ZipFile(temp, "w", ZIP_DEFLATED, compresslevel=7) as package:
        for path in ("index.html", "lore/index.html", "ember/index.html"):
            package.writestr(path, standalone(ROOT / path))
        for license_file in sorted((ROOT / "assets").glob("*LICENSE.txt")):
            package.write(license_file, "licences/" + license_file.name)
    temp.replace(target)

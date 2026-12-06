"""Rebuild the offline HTML edition from the files used by index.html."""
import argparse
import base64
import re
from pathlib import Path
from urllib.parse import unquote, urlsplit

TYPES = {
    '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml',
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
    '.opus': 'audio/ogg', '.woff': 'font/woff', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg',
}
FLAGS = re.IGNORECASE | re.DOTALL
CSS_URL = re.compile(r"""url\(\s*(?:(['"])(.*?)\1|([^)]*?))\s*\)""", FLAGS)


def local_resource(base, reference):
    parts = urlsplit(reference)
    if parts.scheme or parts.netloc or parts.query or parts.fragment:
        raise ValueError('単一HTMLに埋め込めない参照です: ' + reference)
    return base / unquote(parts.path)


def data_url(base, reference):
    if reference.startswith(('data:', '#')):
        return reference
    path = local_resource(base, reference)
    encoded = base64.b64encode(path.read_bytes()).decode('ascii')
    return 'data:' + TYPES.get(path.suffix.lower(), 'application/octet-stream') + ';base64,' + encoded


def attribute(tag, name):
    pattern = r"""\s""" + name + r"""\s*=\s*(['"])(.*?)\1"""
    match = re.search(pattern, tag, FLAGS)
    return match.group(2) if match else None


def build(folder):
    html = (folder / 'index.html').read_text(encoding='utf-8')
    html = re.sub(r'<!-- pwa:start -->.*?<!-- pwa:end -->\n?', '', html, flags=FLAGS)

    def style(match):
        tag = match.group(0)
        if attribute(tag, 'rel') != 'stylesheet':
            return tag
        path = local_resource(folder, attribute(tag, 'href'))
        css = path.read_text(encoding='utf-8')
        def replace_url(url):
            value = url.group(2) if url.group(1) else url.group(3).strip()
            return 'url("' + data_url(path.parent, value) + '")'
        css = CSS_URL.sub(replace_url, css)
        return '<style>\n' + css + '\n</style>'

    def image(match):
        tag = match.group(0)
        pattern = r"""(\ssrc\s*=\s*)(['"])(.*?)\2"""
        return re.sub(pattern, lambda m: m.group(1) + '"' + data_url(folder, m.group(3)) + '"', tag, flags=FLAGS)

    def script(match):
        tag = match.group(0)
        reference = attribute(tag, 'src')
        if reference is None:
            return tag
        js = local_resource(folder, reference).read_text(encoding='utf-8')
        js = re.sub(r'</script', lambda m: r'<\/script', js, flags=re.I)
        return '<script>\n' + js + '\n</script>'

    html = re.sub(r'<link\b[^>]*>', style, html, flags=FLAGS)
    html = re.sub(r'<(?:img|audio)\b[^>]*>', image, html, flags=FLAGS)
    return re.sub(r'<script\b[^>]*>\s*</script\s*>', script, html, flags=FLAGS)


def main():
    folder = Path(__file__).resolve().parent
    parser = argparse.ArgumentParser(description='星脈2の分割版から単一HTMLを生成します。')
    parser.add_argument('output', type=Path, nargs='?', default=folder / 'Seimyaku2.html', help='出力先')
    parser.add_argument('--check', action='store_true', help='既存の出力ファイルと照合します。')
    args = parser.parse_args()
    content = build(folder).encode('utf-8')
    if args.check:
        if not args.output.is_file() or args.output.read_bytes() != content:
            parser.exit(1, '出力ファイルと分割版の内容が一致しません。\n')
        print('内容が一致しました。')
    else:
        args.output.write_bytes(content)
        print(args.output)


if __name__ == '__main__':
    main()

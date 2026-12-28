"""Build Learn/Lab additions into explicit slots while preserving existing page chrome.

The published root HTML remains standalone. This build reads only repository
sources, never Downloads; --check reports drift without writing.
"""
import argparse
from pathlib import Path
import re
import json

ROOT = Path(__file__).resolve().parents[1]
LIB = ROOT / 'src/library'


def product_slot(text):
    catalog = []
    for subject in ('biology', 'physics'):
        file = ROOT / 'assets' / ('entelloq-' + subject + '-catalog.json')
        if file.exists():
            payload = json.loads(file.read_text(encoding='utf-8'))
            catalog.extend(payload if isinstance(payload, list) else payload.get('items', []))
    body = '<link rel="stylesheet" href="assets/entelloq-science.css">\n'
    body += '<style>\n' + (ROOT / 'src/product-excellence/biology.css').read_text(encoding='utf-8') + '\n</style>\n'
    body += '<script src="assets/entelloq-science.js"></script>\n<script src="assets/entelloq-classroom.js"></script>\n'
    body += '<script id="entelloq-shared-catalog" type="application/json">' + json.dumps(catalog, ensure_ascii=False).replace('<', '\\u003c') + '</script>\n'
    body += '<script>\n' + (ROOT / 'src/product-excellence/biology.js').read_text(encoding='utf-8') + '\n</script>\n'
    return slot(text, 'product-excellence', body, '</body>')


def source(name):
    return (LIB / name).read_text(encoding='utf-8').rstrip() + '\n'


def extensions():
    """Authored additions share the canonical registry across every entry point."""
    return source('extended-core.js') + source('extended-systems.js')


def slot(text, name, body, before):
    start, end = '<!-- BIO-LIBRARY:' + name + ':START -->', '<!-- BIO-LIBRARY:' + name + ':END -->'
    block = start + '\n' + body + end
    if start in text:
        if text.count(start) != 1 or text.count(end) != 1:
            raise ValueError('Ambiguous library slot: ' + name)
        return re.sub(re.escape(start) + r'[\s\S]*?' + re.escape(end), lambda _: block, text)
    if text.count(before) != 1:
        raise ValueError('Missing or ambiguous insertion boundary: ' + before)
    return text.replace(before, block + '\n' + before)


def render(page):
    path = ROOT / (page + '.html')
    before = path.read_bytes()
    text = before.decode('utf-8').replace('\r\n', '\n')
    if page == 'app':
        text = slot(text, 'app-script', '<script>\n' + source('topics.js') + extensions() + source('visuals.js') + source('app-library.js') + '</script>\n', '</body>')
        return path, before, product_slot(text).encode('utf-8')
    if page == 'me':
        return path, before, product_slot(text).encode('utf-8')
    styles = source('shared.css')
    scripts = source('context.js')
    if page == 'learn':
        styles += source('learn.css') + source('depth-study.css') + source('cell-explorer.css')
        scripts += source('topics.js') + source('learning-cards.js') + source('depth-foundations.js') + source('depth-processes.js') + extensions() + source('depth-study.js') + source('visuals.js') + source('cell-explorer.js') + source('learn.js')
        if '<!-- BIO-LIBRARY:learn-main:START -->' in text:
            text = slot(text, 'learn-main', source('learn-main.html'), '<main id="page">')
        # Mount immediately inside main, before the existing Learn experiences.
        if '<!-- BIO-LIBRARY:learn-main:START -->' not in text:
            mount = '<!-- BIO-LIBRARY:learn-main:START -->\n' + source('learn-main.html') + '<!-- BIO-LIBRARY:learn-main:END -->'
            if text.count('<main id="page">') != 1:
                raise ValueError('Learn main boundary is missing')
            text = text.replace('<main id="page">', '<main id="page">\n' + mount)
        # Preserve the original catalog/cell/microscope and their JS unchanged.
    elif page == 'labs':
        styles += source('notebook.css') + source('experiments.css')
        if (LIB / 'lab-catalog.css').exists():
            styles += source('lab-catalog.css')
        scripts += source('notebook.js') + source('lab-metadata.js') + source('experiments.js') + source('investigations.js')
        # Replace only the existing canonical bench and shell module bodies.
        for name in ('_labs.js', '_lab_bench.js', '_lab_ecology.js', '_lab_molecular.js', '_lab_physiology.js'):
            pattern = re.compile(r'(^/\* ===== ' + re.escape(name) + r' ===== \*/\n)[\s\S]*?(?=^/\* ===== [\w.-]+ ===== \*/|^</script>)', re.M)
            if len(pattern.findall(text)) != 1:
                raise ValueError('Missing canonical lab source slot: ' + name)
            content = (LIB / 'labs.js' if name == '_labs.js' else ROOT / 'src' / name).read_text(encoding='utf-8').rstrip()
            text = pattern.sub(lambda m: m[1] + content + '\n\n', text)
    elif page in ('reason', 'solve'):
        styles += source('practice-bridge.css') + source('depth-study.css') + source('exam-answers.css')
        scripts += source('topics.js') + source('learning-cards.js') + source('depth-foundations.js') + source('depth-processes.js') + extensions() + source('depth-study.js') + source('visuals.js') + source('exam-solve-data.js') + source('exam-reason-data.js') + source('exam-topic-rationales.js') + source('exam-checkpoint-foundations.js') + source('exam-checkpoint-processes.js') + source('exam-extended-core.js') + source('exam-extended-systems.js') + source('exam-answers.js') + source('practice-bridge.js')
    else:
        raise ValueError('Unsupported library build target')
    text = slot(text, page + '-style', '<style>\n' + styles + '</style>\n', '</head>')
    text = slot(text, page + '-script', '<script>\n' + scripts + '</script>\n', '</body>')
    if page == 'labs':
        text = product_slot(text)
    return path, before, text.encode('utf-8')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    results = [render(page) for page in ('learn', 'labs', 'reason', 'solve', 'app', 'me')]
    stale = [p.name for p, before, after in results if before != after]
    if args.check and stale:
        parser.exit(1, 'Library build drift: ' + ', '.join(stale) + '\n')
    if not args.check:
        for p, before, after in results:
            if before != after:
                p.write_bytes(after)
    print('Learn/Lab library source slots are in sync.')


if __name__ == '__main__':
    main()

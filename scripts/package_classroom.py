"""Build the offline downloads and Docker build context from a prepared checkout."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
INSTRUCTIONS = """ReLink {version} | Kalpa classroom exercise

1. Extract this whole folder before opening ReLink.html in a desktop browser.
2. Select Start simulation, then 3D terrain and Follow C1. Press Play.
3. At hour 3 select Overview and Reckong Peo to trace the reopened route.

For a group demo choose Present on the Kalpa home screen. The film pauses at
42 seconds. Leave the video in frontend/public. With no network, use a show
of hands. For live phone voting see docs/PRESENTATION.md for the local server.
Open frontend/dist/guide.html for the illustrated guide.

The simulation uses mapped roads and illustrative disruptions, population
weights and work times. This is a teaching model, not a dispatch service.
See docs/TERRAIN.md and docs/PRESENTATION.md for map, film and data credits.
"""


def version_of(source):
    version = json.loads((source / 'frontend/package.json').read_text())['version']
    if not re.fullmatch(r'[0-9]+\.[0-9]+\.[0-9]+', version):
        raise ValueError('Expected a numbered release version')
    return 'v' + version


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def package(source, output):
    version = version_of(source)
    name = 'ReLink-' + version
    folder = output / name
    folder.mkdir(parents=True, exist_ok=False)
    # Only copy files needed to run the demo. Never archive local databases,
    # virtual environments, developer settings or the full repository.
    files = [
        'LICENSE', 'requirements.txt', 'docs/TERRAIN.md', 'docs/PRESENTATION.md',
        'frontend/dist/vote.html', 'frontend/dist/guide.html',
        'frontend/src/routeAudit.json', 'frontend/public/ReLink_opening.mp4',
        *['backend/' + m + '.py' for m in (
            '__init__', 'api', 'ballots', 'field', 'fixtures', 'network', 'present')],
    ]
    for file in files:
        target = folder / file
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source / file, target)
    shutil.copyfile(source / 'frontend/dist/index.html', folder / 'ReLink.html')
    (folder / 'START-HERE.txt').write_text(INSTRUCTIONS.format(version=version), encoding='utf-8')
    (folder / 'VERSION').write_text(version + '\n', encoding='ascii')
    html = output / (name + '.html')
    shutil.copyfile(folder / 'ReLink.html', html)
    archive = output / (name + '-classroom.zip')
    with ZipFile(archive, 'w') as bundle:
        for item in sorted(folder.rglob('*')):
            if item.is_file():
                entry = ZipInfo(item.relative_to(output).as_posix())
                entry.external_attr = 0o100644 << 16
                bundle.writestr(entry, item.read_bytes(), compress_type=ZIP_DEFLATED)
    with ZipFile(archive) as bundle:
        if bundle.testzip() or bundle.read(name + '/ReLink.html') != html.read_bytes():
            raise ValueError('Classroom archive failed verification')
    (output / 'SHA256SUMS.txt').write_text(''.join(
        f'{digest(asset)}  {asset.name}\n' for asset in (archive, html)), encoding='ascii')
    print(folder)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, default=ROOT)
    parser.add_argument('--output', type=Path, default=ROOT / 'dist' / 'release')
    args = parser.parse_args()
    package(args.source, args.output)

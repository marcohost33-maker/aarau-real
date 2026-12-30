"""Stellt den Ordner für Cloudflare Pages zusammen: web/ aus einem Commit, dazu Kopfzeilen, 404-Seite und version.json.

Aufruf im Repository: python entwicklung/src/bereitstellen.py <Commit> <leerer Ordner>
Der Inhalt kommt aus Git und nicht aus dem Arbeitsordner. So zeigt version.json immer auf genau das, was ausgeliefert wird.
"""
import base64
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

GRENZE = 25 * 1024 * 1024  # Cloudflare Pages, je Datei


def git(*a):
    return subprocess.run(['git', *a], check=True, capture_output=True).stdout


def main(stand, ordner):
    commit = git('rev-parse', '--verify', stand + '^{commit}').decode().strip()
    ziel = Path(ordner)
    assert not ziel.exists() or not any(ziel.iterdir()), 'Ordner ist nicht leer'
    namen = git('ls-tree', '-r', '--name-only', '-z', commit, '--', ':/web').decode().strip('\0').split('\0')
    assert 'web/index.html' in namen and 'web/sw.js' in namen, 'Commit ohne Web-Ausgabe'
    inhalt = {n.removeprefix('web/'): git('show', f'{commit}:{n}') for n in namen}
    seite = inhalt['index.html'].decode('utf-8')
    version = re.search(r'© swisstopo · Aarau Real (R[\d.]+)<', seite).group(1)
    for name, groesse, summe in re.findall(r'\["\w+","([\w.-]+)",(\d+),"([0-9a-f]{64})"\]', seite):
        b = inhalt['daten/' + name]
        assert len(b) == int(groesse) and hashlib.sha256(b).hexdigest() == summe, name
    quelle = Path(__file__).parent / 'cloudflare'
    fehlt = (quelle / '404.html').read_text(encoding='utf-8')
    stil = re.search('<style>(.*?)</style>', fehlt, re.S).group(1)
    fehlt = fehlt.replace('/*STIL*/', 'sha256-' + base64.b64encode(hashlib.sha256(stil.encode('utf-8')).digest()).decode())
    neu = {'_headers': (quelle / '_headers').read_bytes(), '404.html': fehlt.encode('utf-8'),
           'version.json': (json.dumps({'version': version, 'commit': commit, 'seite': hashlib.sha256(inhalt['index.html']).hexdigest()}, indent=1) + '\n').encode()}
    assert not neu.keys() & inhalt.keys()
    inhalt |= neu
    for n, b in inhalt.items():
        assert len(b) <= GRENZE, n + ' ist zu gross'
        (ziel / n).parent.mkdir(parents=True, exist_ok=True)
        (ziel / n).write_bytes(b)
    print(version, commit, len(inhalt), 'Dateien', sum(map(len, inhalt.values())), 'Bytes')


if __name__ == '__main__':
    main(*sys.argv[1:])

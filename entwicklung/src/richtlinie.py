"""Content-Security-Policy für die ausgelieferten Seiten: Erlaubt sind nur die Skripte und Stile, die beim Bau darin stehen."""
import base64
import hashlib
import re


def summen(tag, text):
    """SHA-256 aller ausgeführten Blöcke. Eingebettete Daten (type=application/octet-stream) laufen nicht."""
    b = re.findall(r'<%s>(.*?)</%s>' % (tag, tag), text, re.S)
    assert b
    return ' '.join("'sha256-%s'" % base64.b64encode(hashlib.sha256(x.encode('utf-8')).digest()).decode() for x in b)


def richtlinie(text, web=False):
    netz = "connect-src 'self'; manifest-src 'self'; worker-src 'self'" if web else "connect-src 'none'"
    return ("default-src 'none'; %s; script-src %s; style-src %s; img-src %sdata: blob:; object-src 'none'; "
            "frame-src 'none'; base-uri 'none'; form-action 'none'") % (netz, summen('script', text), summen('style', text), "'self' " if web else '')

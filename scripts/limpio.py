#!/usr/bin/env python3
"""El repositorio es público: falla si algún fichero contiene un secreto, una dirección IP o una ruta del servidor. Mismas reglas que la wiki."""
import pathlib, re, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
RULES = [('ruta del servidor', re.compile(r'(?:/home/[\w.-]+|/mnt/[\w.-]+|~/\.ssh)')),
         ('clave de un servicio', re.compile(r'\b(?:sk-ant-[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{30,}|AKIA[0-9A-Z]{16}|tskey-[\w-]{10,})')),
         ('clave privada', re.compile(r'-----BEGIN [A-Z ]*PRIVATE KEY-----')),
         ('dirección de Tailscale', re.compile(r'\b[\w-]+\.tail[0-9a-f]{4,}\.ts\.net\b'))]
IP = re.compile(r'(?<![\w.-])(?:\d{1,3}\.){3}\d{1,3}(?![\w.-]|\.\d)')
# Las que no dicen nada de ningún equipo: la propia máquina, el móvil emulado, los rangos reservados para ejemplos y los extremos de los rangos privados.
HARMLESS = re.compile(r'^(?:127\.|0\.0\.0\.0$|255\.|10\.0\.2\.2$|192\.0\.2\.|198\.51\.100\.|203\.0\.113\.|1\.1\.1\.1$|(?:10|172\.\d+|192\.168|100\.\d+)(?:\.\d+)*\.0$)')
SKIP = re.compile(r'package-lock\.json$|\.(?:png|jpg|webp|jar|woff2?|svg)$')


def problems(files):
    out = []
    for name, text in files:
        for n, line in enumerate(text.split('\n'), 1):
            out += [f'{name}:{n}: {what}' for what, rule in RULES if rule.search(line)]
            out += [f'{name}:{n}: dirección IP {ip}' for ip in IP.findall(line) if all(int(x) < 256 for x in ip.split('.')) and not HARMLESS.match(ip)]
    return out


def tracked(root=ROOT):
    names = subprocess.run(['git', 'ls-files', '-co', '--exclude-standard'], cwd=root, check=True, capture_output=True, text=True).stdout.split('\n')
    return [(n, (root / n).read_text(encoding='utf8', errors='replace')) for n in names if n and not SKIP.search(n) and (root / n).is_file()]


def main():
    bad = problems(tracked())
    print('\n'.join(bad) or 'OK: ni secretos, ni direcciones, ni rutas del servidor')
    return bool(bad)


if __name__ == '__main__': sys.exit(main())

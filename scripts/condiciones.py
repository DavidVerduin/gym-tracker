#!/usr/bin/env python3
"""Comprueba que cada condición automática de una tarea terminada tiene un test que la nombra, y que ningún test nombra una condición que no existe.

Terminada es la que en docs/progreso.md pone «Hecha». Vale como test: el título de un `test(...)`, el nombre de un método `test_T01_C5_...`
de Python, el de un `@Test` de Kotlin y la línea `prueba T01-C1 ...` de un script. Una mención en un comentario no cuenta."""
import pathlib, re, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
TITLES = [(r'\.(?:test\.m?js|spec\.ts)$', r'\btest(?:\.\w+)?\(\s*([\'"`])(.*?)\1\s*,'), (r'Test\.kt$', r'@Test fun ()`([^`]*)`'), (r'test_\w+\.py$', r'()def (test_\w+)'), (r'\.sh$', r'()(?m:^\s*prueba (.*)$)')]
ID = re.compile(r'(T\d\d)[-_](C\d+)')


def conditions(text):
    """Condiciones automáticas del documento: {'T01-C1', ...}."""
    return set(re.findall(r'^\| (T\d\d-C\d+) \|', text, re.M))


def finished(text):
    return set(re.findall(r'^\| (T\d\d) \|.*\| Hecha\b[^|]*\|$', text, re.M))


def named(files):
    """{condición: [fichero, ...]} según los títulos de los tests."""
    found = {}
    for name, text in files:
        for kind, title in TITLES:
            if not re.search(kind, name): continue
            for m in re.finditer(title, text, re.S if kind.endswith('$') and 'test' in kind else 0):
                for task, c in ID.findall(m[2]): found.setdefault(f'{task}-{c}', []).append(name)
    return found


def problems(doc, progress, files):
    known, tested, done = conditions(doc), named(files), finished(progress)
    out = [f'{c}: su tarea está terminada y ningún test la nombra' for c in sorted(known) if c[:3] in done and c not in tested]
    return out + [f'{c}: la nombra {tested[c][0]}, pero no existe en docs/condiciones.md' for c in sorted(tested) if c not in known]


def tracked(root=ROOT):
    names = subprocess.run(['git', 'ls-files', '-co', '--exclude-standard'], cwd=root, check=True, capture_output=True, text=True).stdout.split('\n')
    return [(n, (root / n).read_text(encoding='utf8')) for n in names if any(re.search(kind, n) for kind, _ in TITLES) and (root / n).is_file()]


def main():
    doc, progress = ((ROOT / 'docs' / n).read_text(encoding='utf8') for n in ('condiciones.md', 'progreso.md'))
    bad = problems(doc, progress, tracked())
    print('\n'.join(bad) or f'OK: {len(finished(progress))} tareas terminadas, todas sus condiciones con test')
    return bool(bad)


if __name__ == '__main__': sys.exit(main())

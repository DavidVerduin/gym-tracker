import pathlib, sys, unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
import condiciones

DOC = '| T01-C1 | Una | x |\n| T01-C2 | Dos | x |\n| T02-C1 | Tres | x |\n| M1.1 | Manual | x |\n'
PROGRESS = '| T01 | Base | Hecha (PR 1) |\n| T02 | Otra | Pendiente |\n'


class Condiciones(unittest.TestCase):
    def test_T01_C5_cada_condicion_terminada_tiene_test(self):
        both = [('a.test.js', "test('T01-C1 · una', () => {})"), ('b.spec.ts', "test(`T01-C2: dos`, async ({ page }) => {})")]
        self.assertEqual(condiciones.problems(DOC, PROGRESS, both), [])
        self.assertEqual(condiciones.problems(DOC, PROGRESS, both[:1]), ['T01-C2: su tarea está terminada y ningún test la nombra'])
        self.assertIn('T02-C1', condiciones.problems(DOC, PROGRESS.replace('Pendiente', 'Hecha'), both)[0])

    def test_un_comentario_no_cuenta(self):
        self.assertEqual(condiciones.named([('a.test.js', "// T01-C1\ntest('otra cosa', () => { x('T01-C1'); });"), ('x.js', "test('T01-C1', f)")]), {})

    def test_python_kotlin_y_scripts(self):
        found = condiciones.named([('ATest.kt', 'x\n    @Test fun `T02-C1 algo`() {'), ('test_a.py', 'def test_T01_C1_algo(self): pass'), ('smoke.sh', 'x=1\n  prueba T01-C2 arranca\n# prueba T02-C1 no\n')])
        self.assertEqual(sorted(found), ['T01-C1', 'T01-C2', 'T02-C1'])

    def test_una_inventada_se_rechaza(self):
        self.assertIn('no existe', condiciones.problems(DOC, '', [('a.test.js', "test('T09-C9 · nada', f)")])[0])

    def test_el_documento_real(self):
        doc = (condiciones.ROOT / 'docs/condiciones.md').read_text(encoding='utf8')
        self.assertIn(f'**{len(condiciones.conditions(doc))} condiciones con prueba automática', doc)


if __name__ == '__main__': unittest.main()

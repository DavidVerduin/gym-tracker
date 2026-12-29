"""`main` solo admite cambios con el CI en verde. Se consulta a GitHub: es un ajuste, no está en el código."""
import json, os, unittest, urllib.request

REPO = 'DavidVerduin/gym-tracker'


class Proteccion(unittest.TestCase):
    def test_T01_C4_main_exige_el_ci(self):
        token = os.environ.get('GH_TOKEN')
        r = urllib.request.Request(f'https://api.github.com/repos/{REPO}/branches/main', headers={'authorization': f'Bearer {token}'} if token else {})
        with urllib.request.urlopen(r, timeout=20) as f: main = json.load(f)
        self.assertTrue(main['protected'])
        checks = main['protection']['required_status_checks']
        self.assertEqual(checks['enforcement_level'], 'everyone', 'tampoco el propietario puede saltárselo sin querer')
        self.assertLessEqual({'listo', 'scope / scope'}, set(checks['contexts']))


if __name__ == '__main__': unittest.main()

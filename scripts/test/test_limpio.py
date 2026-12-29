import pathlib, sys, unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
import limpio

# Partidos para que este mismo fichero pase la comprobación.
BAD = {'una IP privada': 'http://192.168.' + '1.40:4600', 'una de Tailscale': '100.101.' + '102.103', 'una ruta': '/ho' + 'me/ana/x', 'una clave de GitHub': 'gh' + 'p_' + 'a' * 36, 'una clave privada': '-----BEGIN RSA PRIV' + 'ATE KEY-----', 'un equipo de la red': 'casa.tail' + '12ab.ts.net'}
GOOD = ('0.0.0.0:4600:4600', 'http://127.0.0.1:4600', 'http://10.0.2.2:4600', '10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16 y 100.64.0.0/10', 'versión 1.2.3', 'd="M1.5.2.3 4"', 'ejemplo 203.0.113.7')


class Limpio(unittest.TestCase):
    def test_T01_C6_detecta_secretos_direcciones_y_rutas(self):
        for what, text in BAD.items(): self.assertEqual(len(limpio.problems([('a.md', f'bien\n{text}')])), 1, what)
        for text in GOOD: self.assertEqual(limpio.problems([('a.md', text)]), [], text)

    def test_T01_C6_este_repositorio_esta_limpio(self): self.assertEqual(limpio.problems(limpio.tracked()), [])


if __name__ == '__main__': unittest.main()

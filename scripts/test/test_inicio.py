import json, pathlib, re, unittest

ROOT = pathlib.Path(__file__).resolve().parents[2]
RES = ROOT / 'android/app/src/main/res'
OLD = re.compile('gym ?' + 'tracker', re.I)
# Lo que se queda con el nombre anterior a propósito: el identificador de la aplicación, el repositorio, la imagen y el fichero de la APK. No se ve en la aplicación, y cambiarlo rompería las actualizaciones.
INNER = re.compile(r'io\.github\.davidverduin\.gymtracker|(?:DavidVerduin|davidverduin)/gym-tracker|gym-tracker\.apk|\bgym-tracker\b(?=["\'/:.])', re.I)
read = lambda p: (ROOT / p).read_text(encoding='utf8')


def shown():
    """Todo lo que puede acabar en la pantalla: la interfaz, sus ficheros sueltos, los textos de Android y las páginas de ayuda."""
    for base in ('frontend/src', 'frontend/public', 'android/app/src/main', 'shared/src', 'wiki'):
        for p in sorted((ROOT / base).rglob('*')):
            if p.is_file() and p.suffix in {'.ts', '.js', '.html', '.css', '.webmanifest', '.json', '.xml', '.kt', '.md'} and not p.name.endswith(('.spec.ts', '.test.js')): yield p
    yield ROOT / 'frontend/capacitor.config.json'


def css(name, text): return re.search(rf'--{name}:([^;}}]+)', text).group(1)


class Inicio(unittest.TestCase):
    def test_T23_C8_se_llama_ogagym_en_todo_lo_que_se_ve(self):
        files = list(shown()); self.assertGreater(len(files), 60)
        left = [f'{p.relative_to(ROOT)}:{n}: {line.strip()[:120]}' for p in files for n, line in enumerate(p.read_text(encoding='utf8').splitlines(), 1) if OLD.search(INNER.sub('', line).replace('package io.github', '').replace('gym-tracker', ''))]
        self.assertEqual(left, [])
        manifest = json.loads(read('frontend/public/manifest.webmanifest')); self.assertEqual((manifest['name'], manifest['short_name']), ('Ogagym', 'Ogagym'))
        app = json.loads(read('frontend/capacitor.config.json')); self.assertEqual(app['appName'], 'Ogagym'); self.assertIn('<title>Ogagym</title>', read('frontend/src/index.html')); self.assertIn('<string name="app_name">Ogagym</string>', (RES / 'values/strings.xml').read_text(encoding='utf8'))

    def test_T23_C8_conserva_el_identificador_con_el_que_ya_esta_instalada(self):
        self.assertEqual(json.loads(read('frontend/capacitor.config.json'))['appId'], 'io.github.davidverduin.gymtracker'); self.assertIn("applicationId 'io.github.davidverduin.gymtracker'", read('android/app/build.gradle'))

    def test_T23_C9_el_icono_de_arranque_es_el_primer_instante_de_la_animacion(self):
        style, icon = read('frontend/src/inicio.css'), (RES / 'drawable/mancuerna.xml').read_text(encoding='utf8'); wide = float(css('disc', style)[:-2]); radius = float(re.search(r'#inicio i\{[^}]*border-radius:(\d+)px', style).group(1)); want = []
        for name, color, tall in (('big', 'one', 'tall'), ('small', 'three', 'short')):
            at = float(css('from', re.search(rf'#inicio \.{name}\{{([^}}]*)\}}', style).group(1))[:-2]); high = float(css(tall, style)[:-2])
            for side in (-1, 1): want.append((css(color, style), 144 + side * at - wide / 2, 144 - high / 2, wide, high, radius))
        got = []
        for color, d in re.findall(r'android:fillColor="(#\w+)" android:pathData="([^"]+)"', icon):
            x, y, w, r, h = map(float, re.fullmatch(r'M([\d.]+),([\d.]+)h([\d.]+)a([\d.]+),\4 0 0 1 \4,\4v([\d.]+)a.*z', d).groups()); got.append((color, x - r, y, w + 2 * r, h + 2 * r, r))
        self.assertEqual(sorted(got), sorted(want)); self.assertIn('android:width="288dp" android:height="288dp" android:viewportWidth="288" android:viewportHeight="288"', icon) # un punto del dibujo es un punto de la pantalla
        ground = re.search(r'#inicio \.stage\{[^}]*background:(#\w+)', style).group(1); self.assertIn(f'<color name="fondo">{ground}</color>', ''.join(p.read_text(encoding='utf8') for p in RES.glob('values/*.xml')))
        styles = (RES / 'values/styles.xml').read_text(encoding='utf8'); self.assertIn('<item name="windowSplashScreenAnimatedIcon">@drawable/mancuerna</item>', styles); self.assertIn('<item name="windowSplashScreenBackground">@color/fondo</item>', styles)


if __name__ == '__main__': unittest.main()

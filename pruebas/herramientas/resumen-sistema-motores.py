import datetime
import io
import json
import re
import subprocess

import sys
MOTOR = sys.argv[1] if len(sys.argv) > 1 else 'mongo'
ENTRADA = 'evidencia/sistema-playwright-%s.json' % MOTOR
SALIDA = 'evidencia/ejecucion-sistema-%s.txt' % MOTOR

d = json.load(io.open(ENTRADA, encoding='utf-8'))
commit = subprocess.run(['git', 'rev-parse', '--short', 'HEAD'], cwd='..',
                        capture_output=True, text=True).stdout.strip()


def limpiar(texto):
    return re.sub(r'\x1b\[[0-9;]*m', '', texto or '')


def recorrer(suites):
    for s in suites:
        for spec in s.get('specs', []):
            yield spec
        for sub in recorrer(s.get('suites', [])):
            yield sub


out = []
out.append('Evidencia de ejecucion - nivel sistema (Playwright) - alcance Naomi Ilama Gamboa (RF-07, RF-08, RNF-05)')
out.append('Fecha: {:%Y-%m-%d %H:%M}'.format(datetime.datetime.now()))
out.append('Commit del SUT auditado: ' + commit)
out.append('Herramienta: Playwright ' + str(d.get('config', {}).get('version', '')))
out.append('Ambiente: SUT en http://localhost con DB_TYPE=%s, datos sinteticos cargados' % MOTOR)
out.append('')

aprobados = fallidos = 0
for spec in recorrer(d.get('suites', [])):
    for t in spec.get('tests', []):
        r = t['results'][0]
        estado = 'APROBADO' if r['status'] == 'passed' else 'FALLIDO'
        if estado == 'APROBADO':
            aprobados += 1
        else:
            fallidos += 1
        out.append('[%s] %s' % (estado, spec['title']))
        if estado == 'FALLIDO':
            msg = limpiar((r.get('error') or {}).get('message', '')).split('\n')
            detalle = ' '.join(x.strip() for x in msg if x.strip())[:300]
            out.append('    motivo: ' + detalle)
out.append('')
out.append('RESUMEN: %d aprobados, %d fallidos, %d total' % (aprobados, fallidos, aprobados + fallidos))
out.append('')
out.append('Trazas y capturas de los fallos: evidencia/sistema-playwright-trazas/')
out.append('Reporte navegable: evidencia/sistema-playwright-html-<motor>/index.html')

texto = '\n'.join(out)
io.open(SALIDA, 'w', encoding='utf-8').write(texto)
print(texto)

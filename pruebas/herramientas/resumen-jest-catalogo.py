import glob
import io
import json
import os
import re
import subprocess
import sys
import datetime

ENTRADA = sys.argv[1] if len(sys.argv) > 1 else 'evidencia/jest-resultados.json'
SALIDA = sys.argv[2] if len(sys.argv) > 2 else 'evidencia/ejecucion-jest-david.txt'
TITULO = sys.argv[3] if len(sys.argv) > 3 else 'Evidencia de ejecucion'

d = json.load(io.open(ENTRADA, encoding='utf-8'))
commit = subprocess.run(['git', 'rev-parse', '--short', 'HEAD'], cwd='..',
                        capture_output=True, text=True).stdout.strip()

titulos_failing = set()
for f in glob.glob('tests/**/*.test.js', recursive=True):
    src = io.open(f, encoding='utf-8').read()
    for m in re.finditer(r'it\.failing\(\s*"([^"]+)"', src):
        titulos_failing.add(m.group(1))

out = []
out.append(TITULO + ' - alcance David Lopez Murillo (RF-03, RF-05, RNF-02)')
out.append('Fecha: {:%Y-%m-%d %H:%M}'.format(datetime.datetime.now()))
out.append('Commit del SUT auditado: ' + commit)
out.append('')
out.append('Como leer este reporte:')
out.append('  APROBADO  el caso verifico el comportamiento esperado y se cumplio.')
out.append('  FALLIDO   el caso esta declarado con it.failing: afirma el resultado esperado,')
out.append('            el SUT no lo cumple y la falla esperada es la evidencia del defecto.')
out.append('            Jest lo cuenta como "passed" porque la falla era la prediccion.')
out.append('  FALLIDO (no esperado)  el caso afirmaba lo correcto y fallo sin estar previsto.')
out.append('  BLOQUEADO el caso no se ejecuto por falta de ambiente. Jest lo omite.')
out.append('')

estados = {'passed': 'APROBADO', 'failed': 'FALLIDO (no esperado)',
           'pending': 'BLOQUEADO', 'skipped': 'BLOQUEADO'}
conteo = {'APROBADO': 0, 'FALLIDO': 0, 'BLOQUEADO': 0}

for s in sorted(d['testResults'], key=lambda x: x['name']):
    carpeta = os.path.basename(os.path.dirname(s['name']))
    out.append('--- tests/' + carpeta + '/' + os.path.basename(s['name']))
    for t in s['assertionResults']:
        estado = estados.get(t['status'], t['status'].upper())
        if t['status'] == 'passed' and t['title'] in titulos_failing:
            estado = 'FALLIDO'
        clave = 'FALLIDO' if estado.startswith('FALLIDO') else estado
        conteo[clave] = conteo.get(clave, 0) + 1
        out.append('  [' + estado + '] ' + t['title'])
    out.append('')

out.append('RESUMEN POR ESTADO DE CASO')
out.append('  Aprobados : {}'.format(conteo['APROBADO']))
out.append('  Fallidos  : {}  (cada uno con su defecto registrado)'.format(conteo['FALLIDO']))
out.append('  Bloqueados: {}'.format(conteo['BLOQUEADO']))
out.append('  Total     : {}'.format(sum(conteo.values())))

texto = '\n'.join(out)
io.open(SALIDA, 'w', encoding='utf-8').write(texto)
print(texto)

import glob
import io
import json
import os
import statistics

UMBRAL_P95_TOTAL = 500.0
UMBRAL_P95_PARCIAL = 1000.0
UMBRAL_ERR_TOTAL = 1.0
UMBRAL_ERR_PARCIAL = 5.0

ESCENARIOS = [
    ("EP-01", "ep01", "endpoint:restaurants", "GET /api/restaurants autenticado (RF-03, RNF-02)"),
    ("EP-02", "ep02", "endpoint:search", "GET /search/products?q= (RNF-02)"),
]


def clasificar(p95, err_pct):
    if p95 > UMBRAL_P95_PARCIAL or err_pct > UMBRAL_ERR_PARCIAL:
        return "RECHAZO"
    if p95 > UMBRAL_P95_TOTAL or err_pct >= UMBRAL_ERR_TOTAL:
        return "PARCIAL"
    return "TOTAL"


def mediana(valores):
    return statistics.median(valores) if valores else None


def leer(ruta, etiqueta):
    d = json.load(io.open(ruta, encoding="utf-8"))
    m = d["metrics"]
    dur = m.get("http_req_duration{%s}" % etiqueta) or m.get("http_req_duration")
    fail = m.get("http_req_failed{%s}" % etiqueta) or m.get("http_req_failed")
    reqs = m.get("http_reqs", {})
    extra = {k: v for k, v in m.items() if k.startswith("ep0")}
    return {
        "p95": dur.get("p(95)"),
        "med": dur.get("med"),
        "max": dur.get("max"),
        "avg": dur.get("avg"),
        "err_pct": (fail.get("value", 0.0) * 100.0) if fail else None,
        "reqs": reqs.get("count"),
        "rps": reqs.get("rate"),
        "extra": extra,
    }


filas = []
for nombre, prefijo, etiqueta, descripcion in ESCENARIOS:
    rutas = sorted(glob.glob("evidencia/%s-corrida*.json" % prefijo))
    if not rutas:
        print("%s: sin corridas en evidencia/" % nombre)
        continue

    corridas = [leer(r, etiqueta) for r in rutas]
    p95 = mediana([c["p95"] for c in corridas if c["p95"] is not None])
    err = mediana([c["err_pct"] for c in corridas if c["err_pct"] is not None])
    med = mediana([c["med"] for c in corridas if c["med"] is not None])
    mx = mediana([c["max"] for c in corridas if c["max"] is not None])
    rps = mediana([c["rps"] for c in corridas if c["rps"] is not None])
    reqs = mediana([c["reqs"] for c in corridas if c["reqs"] is not None])

    print("=" * 78)
    print("%s  %s" % (nombre, descripcion))
    print("  corridas: %s" % ", ".join(os.path.basename(r) for r in rutas))
    for i, c in enumerate(corridas, 1):
        print("    corrida %d: P95 = %7.2f ms | mediana = %7.2f ms | max = %8.2f ms | errores = %5.2f %% | %d req (%.1f req/s)"
              % (i, c["p95"], c["med"], c["max"], c["err_pct"], c["reqs"], c["rps"]))
    print("  MEDIANA DE LAS 3 CORRIDAS: P95 = %.2f ms | mediana = %.2f ms | max = %.2f ms | errores = %.2f %%"
          % (p95, med, mx, err))
    print("  CLASIFICACION CONTRA LOS UMBRALES DECLARADOS: %s" % clasificar(p95, err))

    for c in corridas:
        for k, v in sorted(c["extra"].items()):
            if isinstance(v, dict) and "p(95)" in v:
                print("      %-28s P95 = %7.2f ms (avg %7.2f ms)" % (k, v["p(95)"], v["avg"]))
        break

    if corridas[0]["extra"]:
        cacheada = [c["extra"].get("ep02_latencia_cacheada", {}).get("p(95)") for c in corridas]
        nocache = [c["extra"].get("ep02_latencia_no_cacheada", {}).get("p(95)") for c in corridas]
        cacheada = [v for v in cacheada if v]
        nocache = [v for v in nocache if v]
        if cacheada and nocache:
            mc, mn = mediana(cacheada), mediana(nocache)
            print("  EFECTO DE LA CACHE (pregunta P3 del GQM): ruta cacheada P95 = %.2f ms frente a no cacheada P95 = %.2f ms (diferencia %+.2f ms)"
                  % (mc, mn, mc - mn))

    filas.append((nombre, p95, err, clasificar(p95, err), reqs, rps))

print("=" * 78)
print("RESUMEN PARA LA FICHA M-02")
print("%-8s %12s %12s %12s %14s" % ("Escenario", "P95 (ms)", "Errores (%)", "Clasif.", "req/s"))
for nombre, p95, err, clasif, reqs, rps in filas:
    print("%-8s %12.2f %12.2f %12s %14.1f" % (nombre, p95, err, clasif, rps))

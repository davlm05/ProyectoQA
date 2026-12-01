# Casos CP-EF-RNF02-09 y CP-EF-RNF02-10.

set -u

ESCENARIO="${1:-ambos}"
CORRIDAS="${2:-3}"
QA_DIR="$(cd "$(dirname "$0")/.." && pwd)"
if command -v cygpath >/dev/null 2>&1; then
    QA_DIR_MONTAJE="$(cygpath -m "$QA_DIR")"
    export MSYS_NO_PATHCONV=1
else
    QA_DIR_MONTAJE="$QA_DIR"
fi
BASE_EN_CONTENEDOR="${QA_BASE_URL_K6:-http://host.docker.internal}"

mkdir -p "$QA_DIR/evidencia"

correr() {
    local id="$1" script="$2" n="$3"
    local salida="evidencia/${id}-corrida${n}.json"
    echo ""
    echo "=================================================================="
    echo "  ${id^^} - corrida ${n} de ${CORRIDAS}   ($(date '+%H:%M:%S'))"
    echo "  umbrales declarados antes de medir: P95 <= 500 ms, errores < 1 %"
    echo "=================================================================="
    docker run --rm \
        -e QA_BASE_URL="$BASE_EN_CONTENEDOR" \
        -e QA_ADMIN_USER="${QA_ADMIN_USER:-}" \
        -e QA_ADMIN_PASSWORD="${QA_ADMIN_PASSWORD:-}" \
        -v "$QA_DIR_MONTAJE:/qa" -w /qa \
        grafana/k6:latest run "$script" --summary-export="$salida"
    echo "[$id corrida $n] codigo de salida de k6: $?  (0 = umbrales cumplidos)"
}

for n in $(seq 1 "$CORRIDAS"); do
    if [ "$ESCENARIO" = "ep01" ] || [ "$ESCENARIO" = "ambos" ]; then
        correr ep01 perf/k6/ep01-restaurants.js "$n"
    fi
    if [ "$ESCENARIO" = "ep02" ] || [ "$ESCENARIO" = "ambos" ]; then
        correr ep02 perf/k6/ep02-search.js "$n"
    fi
done

echo ""
echo "Resumenes guardados en qa/evidencia/. La mediana de las tres corridas es el valor"
echo "que se reporta en la ficha de metrica M-02."

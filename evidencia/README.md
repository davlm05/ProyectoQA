# Evidencia de la auditoría

Salidas en bruto de las corridas que sustentan el informe. Cada archivo se nombra por el
alcance de requerimientos que cubre y, cuando aplica, por el motor de persistencia con
el que se obtuvo. 

| Carpeta | Anexo del informe | Contenido |
| --- | --- | --- |
| `estatico/` | C | SonarQube, ESLint, jscpd y el cálculo de deuda técnica (métrica M-04). |
| `unitarias/` | D, I | Resultados de Jest y sus resúmenes legibles. |
| `integracion/` | I | Corridas contra PostgreSQL y MongoDB reales, con afirmaciones sobre el estado persistido. |
| `sistema/` | I | Reportes, trazas y capturas de Playwright. |
| `seguridad/` | F | Las 6 verificaciones (VS-01 a VS-06), la matriz de controles de acceso y las alertas de OWASP ZAP (métrica M-03). |
| `rendimiento/` | E | Las 6 corridas de k6 de EP-01 y EP-02, el desglose EP-01b y el resumen de la métrica M-02. |
| `equivalencia-motores/` | I | Batería de 20 operaciones en ambos motores, su comparación, el sharding observado y la caché cruzada (métrica M-05). |

## Sufijos de alcance

| Sufijo | Requerimientos | Característica principal |
| --- | --- | --- |
| `rf03-rf05-rnf02` | Gestión de restaurantes, gestión de productos y caché en Redis | Eficiencia de desempeño |
| `rf07-rf08-rnf05` | Reservaciones, pedidos e intercambiabilidad de motor | Flexibilidad y Mantenibilidad |
| (sin sufijo, en `seguridad/`) | RF-01, RF-02 y RNF-01 | Seguridad |

# ProyectoQA

**Escuela:**
Escuela de Ingeniería en Computación

**Curso:**
IC-6831 Aseguramiento de la Calidad del Software

**Profesora:**
Alicia Salazar Hernández

**Estudiantes:** 

* David López Murillo
* Naomi Ilama Gamboa
* Josué Rodríguez Montes

**Fecha:**
30 de noviembre de 2026

---

## Contenido del repositorio

| Ruta | Qué es |
| --- | --- |
| `informe/Informe_Final.pdf` | Informe de auditoría del equipo, con las 18 secciones que exige el enunciado. |
| `informe/Informe Final.xlsx` | Anexo J: casos de prueba, registro de defectos y matriz de trazabilidad. |
| `pruebas/` | Suite de auditoría completa, organizada por nivel y tipo de prueba: unitarias, integración, sistema, seguridad, rendimiento, análisis estático y herramientas de apoyo. |
| `evidencia/` | Salidas en bruto de todas las corridas, organizadas por nivel y tipo, con su correspondencia a los anexos del informe. |
| `proyecto/` | Sistema bajo prueba: *Restaurante E2*, de IC-4302. Es código de terceros que se audita, no se modifica. |

La suite es un único proyecto npm. Se instala y se ejecuta con un solo comando desde `pruebas/`;
el detalle de cada nivel, las variables de entorno y el procedimiento para correrla contra los dos
motores de persistencia están en `pruebas/README.md`. El índice de la evidencia y su mapeo a los
anexos del informe están en `evidencia/README.md`.

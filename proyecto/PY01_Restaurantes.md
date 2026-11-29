UNIDAD DE INGENIERÍA EN COMPUTACIÓN Sede Central Cartago Base de Datos 2 _Profesor: Kenneth Obando Rodríguez_ 

Proyecto 1 (%) 

Fecha de Entrega: 

# **Restaurantes e2** 

## **Objetivo** 

Esta etapa tiene como objetivo implementar una arquitectura profesional que contemple CI/CD, replicación y particionado (sharding) de datos en MongoDB, un servidor de búsqueda con ElasticSearch, un balanceador de carga, cacheo con Redis, pruebas automáticas, escalabilidad de servicios y documentación detallada como si fuera una entrega a cliente final. Además, el sistema debe ser capaz de operar tanto con PostgreSQL como con MongoDB, permitiendo su configuración dinámica sin cambiar el código fuente. 

## **Descripción General** 

Los estudiantes deberán extender la API de la Etapa 1 con los siguientes componentes: 

- Pipeline CI/CD para ejecutar pruebas, construir imágenes Docker y almacenarlas en el Container Registry del repositorio. 

- Persistencia, replicación y sharding en MongoDB. 

- Compatibilidad con PostgreSQL y MongoDB (no simultánea). 

- Microservicio de búsqueda con ElasticSearch. 

- Cacheo de respuestas frecuentes mediante Redis. 

- Balanceador de carga para enrutar solicitudes. 

- Pruebas unitarias, de integración y generación de datos de prueba mediante LLMs. 

- Documentación técnica detallada del sistema y diseño de arquitectura. 

- Posibilidad de escalar horizontalmente los microservicios mediante Kubernetes. 

## **Requerimientos y Casos de Uso** 

### **1. CI/CD** 

- Crear un pipeline CI/CD en GitHub Actions o GitLab CI. 

_Restaurantes e2_ 

- Ejecutar pruebas unitarias y de integración. 

- Construir la imagen Docker y publicarla en el Container Registry. 

- El despliegue final se hará en la computadora local usando `docker-compose` . 

### **2. MongoDB con Replicación y Sharding** 

- Configurar un clúster MongoDB con al menos: 

   - Un conjunto de réplicas (1 primario, 2 secundarios). 

   - Un shard configurado para particionar los datos de productos y reservas. 

- Garantizar persistencia de los datos. 

### **3. Compatibilidad con PostgreSQL y MongoDB** 

- El código debe estar diseñado usando patrones como Repositorio o DAO para permitir cambiar entre PostgreSQL y MongoDB mediante una variable de configuración. 

- No deben existir condiciones específicas para cada tecnología en la lógica de negocio. 

### **4. ElasticSearch como Servidor de Búsqueda** 

- Crear un microservicio que exponga los siguientes endpoints: 

   - `GET /search/products?q=texto` — Búsqueda textual en productos. 

   - `GET /search/products/category/:categoria` — Filtrar por categoría. 

   - `POST /search/reindex` — Reindexar productos manualmente. 

- Indexar productos por nombre, categoría y descripción. 

- Si un producto no tiene descripción, usar ”Producto sin descripción” por defecto. 

### **5. Redis como Caché** 

- Implementar Redis como capa de caché para respuestas de productos, menús y búsquedas frecuentes. 

- Incluir políticas de expiración y limpieza. 

### **6. Balanceador de Carga** 

- Implementar un balanceador con Nginx o HAProxy. 

- Redirigir: 

   - `/api/**` al microservicio principal. 

   - `/search/**` al microservicio de búsqueda. 

2 

_Restaurantes e2_ 

### **7. Escalabilidad de Servicios** 

- Docker Compose debe permitir escalar horizontalmente los contenedores de los servicios de API y búsqueda. 

- Validar que el balanceador distribuya correctamente la carga. 

## **Pruebas y Datos de Prueba** 

- Las pruebas unitarias deben cubrir funcionalidades clave con al menos 90% de cobertura. 

- Las pruebas de integración deben validar el correcto funcionamiento entre los servicios. 

- Se deben generar datos de prueba realistas utilizando LLMs (por ejemplo: productos, menús, descripciones, categorías). 

## **Documentación del Diseño** 

- Describir en un archivo PDF el diseño general del sistema, incluyendo: 

   - Arquitectura lógica y física (diagrama). 

   - Descripción de cada microservicio y sus responsabilidades. 

   - Descripción del flujo de datos y uso del balanceador. 

- Actualizar README.md con pasos detallados para ejecutar el proyecto completo localmente y cambiar entre motores de base de datos. 

## **Evaluación** 

- **CI/CD (20%)** : Construcción automática, pruebas y publicación de imágenes. 

- **MongoDB (20%)** : Replicación y sharding funcionando correctamente. 

- **ElasticSearch (15%)** : Respuestas rápidas y correctas en endpoints de búsqueda. 

- **Redis (10%)** : Cacheo funcional con políticas adecuadas. 

- **Balanceador y Escalabilidad (15%)** : Ruteo correcto y distribución de carga. 

- **Pruebas (10%)** : Cobertura y efectividad de pruebas automatizadas. 

- **Documentación (10%)** : Diseño claro, README completo y comprensible. 

## **Fecha de Entrega** 

Los estudiantes deberán entregar un archivo comprimido con el código, configuraciones, documentación y video demostrativo antes de las 10:00 p.m. del día acordado. Se penalizará con un 5% por cada 24 horas de atraso. 

3 

|**Criterio**|**Excelente (100%)**|**Bueno (75%)**|**Regular (50%)**|**Deficiente (25% o menos)**|
|---|---|---|---|---|
|CI/CD|Pipeline funcional: ejecuta<br>pruebas, construye imagen<br>Docker y publica al registry.<br>Documentado y reproduci-<br>ble.|Publicación<br>de<br>imagen<br>y<br>pruebas<br>parciales.<br>Puede<br>faltar documentación o ro-<br>bustez.|Pipeline incompleto o poco<br>confiable.|No<br>implementado<br>o<br>falla<br>completamente.|
|MongoDB (Replicación y<br>Sharding)|Configuración de clúster fun-<br>cional. Réplicas sincroniza-<br>das y sharding operativo. Va-<br>lidado.|Réplica o shard configura-<br>dos, pero sin validación com-<br>pleta.|Implementación<br>parcial<br>o<br>con errores.|No implementado o falla crí-<br>tica.|
|ElasticSearch|Endpoints<br>de<br>búsqueda<br>completos.<br>Índices<br>bien<br>definidos. Se manejan casos<br>sin descripción.|Endpoints funcionales, pero<br>sin optimización o cobertura<br>total.|Búsqueda<br>parcial<br>o<br>poco<br>efectiva.|No funciona o no se imple-<br>mentó.|
|Balanceador de Carga|Redireccionamiento correc-<br>to con Nginx/HAProxy. Docu-<br>mentación clara.|Ruteo funcional pero con<br>errores menores o falta de<br>configuración óptima.|Configuración incompleta.|Inexistente o falla.|
|Pruebas Automatizadas|Cobertura >= 90%, con uni-<br>tarias e integración. Incluye<br>datos de prueba realistas.|Pruebas<br>funcionales<br>pero<br>cobertura menor o sin prue-<br>bas de integración.|Pruebas superficiales o solo<br>unitarias.|Sin pruebas válidas.|
|Documentación|PDF + README bien estruc-<br>turados, con diagramas y ex-<br>plicación de arquitectura.|Documentación<br>aceptable,<br>pero<br>incompleta<br>o<br>poco<br>clara.|Documentación<br>mínima<br>o<br>confusa.|No hay documentación.|



#### **Cuadro 1 Rúbrica detallada de evaluación - Etapa 2** 


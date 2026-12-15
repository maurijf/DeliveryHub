# DeliveryHub

Despacho de última milla para comercios y equipos de reparto. Un encargado marca el retiro y el destino en el mapa incluso cuando no existe una dirección con numeración. Cada repartidor ve los pedidos disponibles y sus propias asignaciones desde el celular.

**Estado:** prototipo para el hackathon AWS desde Cero. El repositorio incluye una aplicación Java ejecutable y un paquete reproducible para AWS. El despliegue en una cuenta AWS es un paso separado.

## Probar en una computadora

Requisitos: JDK 21 y acceso a Internet para cargar el mapa y descargar dependencias de Maven. No hace falta configurar PostgreSQL ni ejecutar npm.

En Windows PowerShell, desde la raíz:

```powershell
.\mvnw.cmd spring-boot:run
```

En Linux o macOS: `sh mvnw spring-boot:run`. Abrir **http://localhost:8080/**. Si ya tenés el JAR compilado, ejecutá `java -jar deliveryHub-0.0.1-SNAPSHOT.jar` desde la carpeta que lo contiene. El servidor estático de desarrollo por sí solo no ejecuta la API.

## Recorrido funcional

1. Seleccioná **Sofía López**. Creá un pedido, elegí un destino en el mapa y escribí una descripción. El retiro inicial se ubica en el centro de Mendoza, Argentina. Tocá **A · Retiro** para cambiarlo. Podés incluir un teléfono y referencias como el color de la puerta.
2. En otra ventana privada o dispositivo, entrá como **Lucas Ruiz**. Elegí **Ver ubicación** para identificar retiro y destino y **Aceptar pedido** para asignártelo.
3. En **Mis pedidos**, abrí la navegación al retiro. Después de **Confirmar retiro**, la navegación apunta al destino. Google Maps resuelve la ruta desde la ubicación que el conductor autorice. Al iniciar sesión se solicita permiso al navegador para centrar el mapa en tu posición. El punto azul se actualiza con **Mi ubicación**. Requiere HTTPS o localhost. La aplicación no guarda la posición del dispositivo ni la asigna al pedido. Sin permiso, podés usar el mapa manualmente. No hay rastreo continuo.
4. Marcá la entrega o registrá un problema. Una interrupción mantiene la custodia hasta que administración confirme la devolución. Antes del retiro es posible liberar el pedido.
5. Como Sofía, abrí **Actividad**. Cada aceptación registra cuántos pedidos simultáneos tenía el repartidor en ese momento. La vista se actualiza cada 15 segundos mientras está visible. También hay actualización manual.
6. Probá la misma orden con **Ana Díaz** para verificar la asignación exclusiva. **Martín Paz** administra otro negocio y no tiene acceso a los pedidos del primero.

Los botones de ejemplo usan cuentas públicas ficticias. Usá solo datos inventados. En la versión Java también se pueden crear repartidores con nombre, usuario único y contraseña de demostración.

## Arquitectura

```mermaid
flowchart LR
  A[PC o celular] --> B[Interfaz HTML y Leaflet]
  B --> C[Mapa de OpenStreetMap]
  B --> D[Navegación externa]
  B -->|HTTPS| E[Lambda Function URL]
  E --> F[Java 21 · Api y Dispatch]
  F -->|Lectura consistente y escritura condicional| G[(DynamoDB)]
  B -->|Desarrollo local| H[Spring Boot]
  H --> F
```

El backend verifica sesión, empresa, rol y estado antes de modificar pedidos. El negocio se obtiene de la sesión. En AWS, una escritura condicional compara la revisión de la tabla con la que vio el solicitante. Si otro usuario se adelantó, Java vuelve a leer y valida de nuevo. Esto evita duplicar una asignación y guarda el evento junto con el pedido.

**Almacenamiento local:** un solo proceso Java guarda el estado en .deliveryhub.json en su directorio de trabajo. No compartas ese archivo. **AWS:** función Java 21 que sirve archivos y API con una URL pública, más una tabla DynamoDB. [Guía de despliegue, costos y eliminación](deploy/README.md).

## Pruebas y paquete para AWS

```powershell
.\mvnw.cmd test
.\mvnw.cmd package dependency:copy-dependencies "-DincludeScope=runtime" "-DoutputDirectory=target/lib"
python deploy/package.py
```

El script usa Python 3 estándar para generar `target/DeliveryHub-AWS.zip`. Contiene las dependencias de ejecución, los recursos web y los scripts de CloudShell. No incluye credenciales ni el estado local. La prueba de despliegue invoca la función y exige una sesión válida antes de habilitar la URL pública.

## Límites del prototipo

- La vista opcional `/?demo` usa datos simulados de un solo navegador. No autentica usuarios, no sincroniza dispositivos y no utiliza AWS. Para probar la aplicación completa usá la raíz sin parámetros.
- Las cuentas de ejemplo son compartidas. No usar en producción ni con información personal. El prototipo usa un rol por cuenta, dos negocios preconfigurados, sesiones de cuatro horas y almacenamiento acotado en un único documento. Este modelo favorece la demostración pequeña y limita el crecimiento y la escritura concurrente. Se deben separar las particiones por negocio antes de escalar.
- Los campos y enums iniciales del modelo se conservan. El flujo de demostración usa DTOs de Dispatch y no requiere JPA. No se implementan transferencias, fotos, cobros ni optimización de múltiples paradas.
- Mapa: [Leaflet](src/main/resources/static/vendor/LICENSE) y [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Respetar la [política de teselas](https://operations.osmfoundation.org/policies/tiles/). La navegación abre [Google Maps URLs](https://developers.google.com/maps/documentation/urls/get-started).

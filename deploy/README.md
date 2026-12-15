# DeliveryHub en AWS CloudShell

Esta carpeta contiene una versión de demostración. No incluye claves de AWS. La URL será pública y las cuentas son de prueba. No ingreses datos reales.

1. Verificá que tu plan, los créditos disponibles, los permisos y la región cubran el uso. El script solicita confirmación antes de crear recursos. Si no podés confirmar los costos, no ejecutes el despliegue.
2. En la consola de AWS seleccioná una región con Lambda Function URLs y CloudShell, por ejemplo us-east-1. Abrí CloudShell en un entorno público estándar. En Actions > Upload file subí DeliveryHub-AWS.zip.
3. Ejecutá en CloudShell:

```bash
mkdir -p deliveryhub-demo
unzip DeliveryHub-AWS.zip -d deliveryhub-demo
cd deliveryhub-demo
bash deploy.sh
```

4. Revisá la cuenta y la región. Escribí DEMO únicamente si corresponden a tu cuenta de prueba. El script valida el inicio de sesión contra DynamoDB antes de dar acceso público. Al terminar imprime la URL. Si falla, revisá el error y los recursos creados antes de reintentar. Conservá deployment.env en CloudShell.
5. Abrí la URL. Debe aparecer «AWS · Lambda + DynamoDB» al seleccionar Sofía. Creá un pedido, abrí otra pestaña con Lucas y aceptalo. Usá Actualizar como Sofía. Verificá que el pedido se vea asignado y aparezca en Actividad. Compartí únicamente la URL de la aplicación, nunca el archivo de control.
6. Al terminar la evaluación, volvé a la misma carpeta de CloudShell y ejecutá `bash cleanup.sh`. Confirmá el nombre para eliminar la función, la tabla con sus datos y el rol de esta demo. Revisá los recursos en la consola y el panel de facturación.

## Recursos y límites

Una función Java 21 de 768 MB con URL HTTPS pública y tiempo máximo de ejecución de 30 s, un rol con GetItem y PutItem solo sobre la tabla de la demo y una tabla DynamoDB estándar con 10 unidades de lectura y 10 de escritura aprovisionadas. Requiere permisos para crear los recursos, pasar el rol a Lambda y crear una URL pública. No se crea VPC, NAT, EC2, RDS ni API Gateway.

Revisá [Lambda](https://aws.amazon.com/lambda/pricing/), [DynamoDB](https://aws.amazon.com/dynamodb/pricing/provisioned/) y [CloudShell](https://aws.amazon.com/cloudshell/pricing/). El uso de otros proyectos comparte los límites de la cuenta. La duración, las solicitudes y la transferencia pueden generar cargos. El acceso público permite tráfico ajeno y el script no implementa un techo de gasto. No hay garantía de costo cero.

El archivo function.zip contiene las clases y dependencias. No requiere recompilar en CloudShell. Manejador: com.mauriciojf.deliveryHub.Api::handleRequest. Variable: DELIVERY_TABLE. La autenticación de la URL es NONE para permitir el navegador. La API valida las sesiones y el negocio en Java. Usar únicamente para la demostración.

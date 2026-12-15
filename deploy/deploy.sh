#!/usr/bin/env bash
# Run from the unzipped package in AWS CloudShell. No access keys in the bundle.
set -euo pipefail
cd "$(dirname "$0")"
export AWS_PAGER=''
REGION="${AWS_REGION:-us-east-1}"
export AWS_DEFAULT_REGION="$REGION"
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
if [[ -f deployment.env ]]; then echo 'Ya existe un despliegue en este directorio. Revisá deployment.env antes de continuar.'; exit 1; fi
[[ -f function.zip ]] || { echo 'Falta function.zip'; exit 1; }
echo "Cuenta $ACCOUNT · Región $REGION"
echo 'Se creará una URL pública con cuentas de prueba, Lambda Java 21, rol IAM y DynamoDB (10 RCU/10 WCU).'
echo 'Puede haber cargos. Confirmá primero la cobertura de tu plan y créditos. Usá datos ficticios.'
read -rp 'Para desplegar, escribí DEMO: ' consent
[[ "$consent" == DEMO ]] || exit 1
NAME="deliveryhub-$(date +%s)-$RANDOM"
ROLE="$NAME-role"
printf 'NAME=%s\nROLE=%s\nREGION=%s\nACCOUNT=%s\n' "$NAME" "$ROLE" "$REGION" "$ACCOUNT" > deployment.env
echo "Recursos: $NAME. Conservá deployment.env para eliminarlos."
trap 'echo "Despliegue interrumpido. Revisá los recursos de deployment.env. Para eliminarlos: bash cleanup.sh"' ERR
trust='{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]}'
arn=$(aws iam create-role --role-name "$ROLE" --assume-role-policy-document "$trust" --query Role.Arn --output text)
table=$(aws dynamodb create-table --table-name "$NAME" --attribute-definitions AttributeName=pk,AttributeType=S --key-schema AttributeName=pk,KeyType=HASH --provisioned-throughput ReadCapacityUnits=10,WriteCapacityUnits=10 --query TableDescription.TableArn --output text)
aws iam put-role-policy --role-name "$ROLE" --policy-name Dispatch --policy-document "{\"Version\":\"2012-10-17\",\"Statement\":[{\"Effect\":\"Allow\",\"Action\":[\"dynamodb:GetItem\",\"dynamodb:PutItem\"],\"Resource\":\"$table\"}]}"
aws dynamodb wait table-exists --table-name "$NAME"
sleep 10
aws lambda create-function --function-name "$NAME" --runtime java21 --memory-size 768 --timeout 30 --role "$arn" --handler 'com.mauriciojf.deliveryHub.Api::handleRequest' --environment "Variables={DELIVERY_TABLE=$NAME}" --zip-file fileb://function.zip --query FunctionArn --output text
aws lambda wait function-active-v2 --function-name "$NAME"
# Fail before opening public access if the handler, login or DynamoDB fails.
aws lambda invoke --function-name "$NAME" --cli-binary-format raw-in-base64-out --payload '{"rawPath":"/api","requestContext":{"http":{"method":"POST"}},"headers":{"content-type":"application/json"},"body":"{\"action\":\"login\",\"username\":\"sofia\",\"password\":\"demo-sur\"}"}' check.json >/dev/null
python3 -c 'import json; d=json.load(open("check.json")); assert d.get("statusCode")==200 and json.loads(d["body"]).get("token"),"Falló la prueba de Lambda. Revisá check.json sin publicarlo."'
rm -f check.json
url=$(aws lambda create-function-url-config --function-name "$NAME" --auth-type NONE --query FunctionUrl --output text)
aws lambda add-permission --function-name "$NAME" --statement-id PublicUrl --action lambda:InvokeFunctionUrl --principal '*' --function-url-auth-type NONE >/dev/null
aws lambda add-permission --function-name "$NAME" --statement-id UrlOnly --action lambda:InvokeFunction --principal '*' --invoked-via-function-url >/dev/null
echo "URL de la demo: $url"
curl -fsS --retry 5 --retry-all-errors "$url" | grep -q 'DeliveryHub'
echo 'Verificación HTTP correcta. Probá los dos perfiles desde una ventana privada.'

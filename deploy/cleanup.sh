#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
export AWS_PAGER=''
source ./deployment.env
[[ "$NAME" =~ ^deliveryhub-[0-9]+-[0-9]+$ && "$ROLE" == "$NAME-role" ]]
export AWS_REGION="$REGION" AWS_DEFAULT_REGION="$REGION"
[[ "$(aws sts get-caller-identity --query Account --output text)" == "$ACCOUNT" ]]
read -rp "Se eliminarán $NAME y sus datos en $REGION. Escribí el nombre completo del recurso: " confirm
[[ "$confirm" == "$NAME" ]] || exit 1
if aws lambda get-function --function-name "$NAME" >/dev/null; then
    aws lambda delete-function --function-name "$NAME"
fi
if aws dynamodb describe-table --table-name "$NAME" >/dev/null; then
    aws dynamodb delete-table --table-name "$NAME" >/dev/null
fi
if aws iam get-role --role-name "$ROLE" >/dev/null; then
    if aws iam get-role-policy --role-name "$ROLE" --policy-name Dispatch >/dev/null; then
        aws iam delete-role-policy --role-name "$ROLE" --policy-name Dispatch
    fi
    aws iam delete-role --role-name "$ROLE"
fi
echo "Verificá en la consola que no queden recursos de $NAME."

#!/usr/bin/env bash
# Deploy del build estático a S3.
# Requisitos: AWS CLI configurado y un bucket S3 con static website hosting habilitado.
# Uso: BUCKET=mi-bucket ./deploy.sh
set -euo pipefail

if [ -z "${BUCKET:-}" ]; then
  echo "Falta BUCKET. Uso: BUCKET=mi-bucket ./deploy.sh"
  exit 1
fi

pnpm build
aws s3 sync dist/ "s3://${BUCKET}/" --delete

echo "Deploy OK → http://${BUCKET}.s3-website-<region>.amazonaws.com"

#!/usr/bin/env bash
# Activa o bloquea el acceso público al bucket S3 alternando Block Public Access.
# La política de bucket se mantiene intacta — solo se togglea BPA.
# Uso:
#   ./toggle-access.sh --open      # acceso público habilitado (sitio sirve HTTP 200)
#   ./toggle-access.sh --closed    # acceso público bloqueado (sitio sirve HTTP 403)
#   BUCKET=otro-bucket ./toggle-access.sh --closed
set -euo pipefail

BUCKET="${BUCKET:-trivia-christ-web}"
REGION="${REGION:-us-east-1}"

if [ $# -ne 1 ]; then
  echo "Uso: $0 --open | --closed"
  exit 1
fi

case "$1" in
  --open)
    aws s3api put-public-access-block --bucket "$BUCKET" --public-access-block-configuration \
      "BlockPublicAcls=false,IgnorePublicAcls=false,BlockPublicPolicy=false,RestrictPublicBuckets=false"
    STATE="ABIERTO"
    ;;
  --closed)
    aws s3api put-public-access-block --bucket "$BUCKET" --public-access-block-configuration \
      "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true"
    STATE="CERRADO"
    ;;
  *)
    echo "Flag desconocida: $1. Uso: $0 --open | --closed"
    exit 1
    ;;
esac

URL="http://${BUCKET}.s3-website-${REGION}.amazonaws.com"
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" --max-time 10 "$URL" || echo "000")

echo "Bucket: ${BUCKET}"
echo "Estado: ${STATE}"
echo "URL:    ${URL}"
echo "HTTP:   ${HTTP_CODE}"

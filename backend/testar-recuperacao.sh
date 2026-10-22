#!/usr/bin/env bash
set -euo pipefail
BASE_URL="${BASE_URL:-http://localhost:8080}"
EMAIL="${1:-}"
if [[ -z "$EMAIL" ]]; then
  read -r -p "E-mail de um usuario JA CADASTRADO para testar: " EMAIL
fi

response_file="$(mktemp)"
trap 'rm -f "$response_file"' EXIT
status=$(curl -sS -o "$response_file" -w '%{http_code}' \
  -X POST "$BASE_URL/api/v1/auth/password/forgot" \
  -H 'Content-Type: application/json' \
  --data "{\"email\":\"$EMAIL\"}") || {
    echo "Nao foi possivel acessar o backend em $BASE_URL."
    exit 1
  }

echo "HTTP $status"
cat "$response_file"; echo
if [[ "$status" == "202" ]]; then
  echo "Pedido aceito. Confira o terminal do backend por 'SMTP OK', 'E-mail ... enviado' ou 'SMTP ERRO', e confira Caixa de entrada/Spam."
else
  echo "O pedido nao foi aceito; veja a resposta acima."
fi

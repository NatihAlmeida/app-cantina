#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
if [[ ! -f .env ]]; then
  echo "backend/.env nao existe. Execute primeiro: ./configurar-local.sh"
  exit 1
fi
exec mvn spring-boot:run

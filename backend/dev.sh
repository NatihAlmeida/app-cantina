#!/usr/bin/env bash
#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

if [[ ! -f .env ]]; then
  echo "Arquivo .env não encontrado."
  exit 1
fi

while IFS= read -r line || [[ -n "$line" ]]; do
  [[ -z "$line" || "$line" == \#* ]] && continue

  key="${line%%=*}"
  value="${line#*=}"

  if [[ "$key" =~ ^[A-Za-z_][A-Za-z0-9_]*$ && "$line" == *=* ]]; then
    export "$key=$value"
  fi
done < .env

: "${JWT_SECRET:?JWT_SECRET não encontrado no .env}"

exec mvn spring-boot:run

#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if [[ ! -f .env ]]; then
  echo "Arquivo .env nao existe. Execute primeiro: ./configurar-local.sh"
  exit 1
fi
chmod 600 .env

set_value() {
  local key="$1" value="$2"
  python3 - .env "$key" "$value" <<'PY'
from pathlib import Path
import sys
path=Path(sys.argv[1]); key=sys.argv[2]; value=sys.argv[3]
lines=path.read_text(encoding='utf-8').splitlines()
out=[]; replaced=False
for line in lines:
    if line.startswith(key+'='):
        out.append(f'{key}={value}'); replaced=True
    else:
        out.append(line)
if not replaced: out.append(f'{key}={value}')
path.write_text('\n'.join(out)+'\n', encoding='utf-8')
PY
}

echo "1) Trocar somente a senha de app do Google"
echo "2) Gerar novo JWT_SECRET (derruba sessoes atuais)"
echo "3) Trocar ambos"
read -r -p "Escolha [1-3]: " choice

if [[ "$choice" == "1" || "$choice" == "3" ]]; then
  read -r -p "E-mail Gmail remetente: " smtp_user
  read -r -s -p "Nova senha de app (nao aparece na tela): " smtp_password
  echo
  smtp_password="${smtp_password// /}"
  set_value MAIL_ENABLED true
  set_value SMTP_HOST smtp.gmail.com
  set_value SMTP_PORT 587
  set_value SMTP_USERNAME "$smtp_user"
  set_value SMTP_PASSWORD "$smtp_password"
  set_value MAIL_FROM "$smtp_user"
  set_value MAIL_TEST_CONNECTION_ON_STARTUP true
  echo "Senha de app atualizada."
fi

if [[ "$choice" == "2" || "$choice" == "3" ]]; then
  if ! command -v openssl >/dev/null 2>&1; then
    echo "openssl nao encontrado; nao foi possivel gerar o JWT_SECRET."
    exit 1
  fi
  jwt="$(openssl rand -base64 48 | tr -d '\n')"
  set_value JWT_SECRET "$jwt"
  echo "JWT_SECRET atualizado. Todos os access tokens anteriores deixam de ser validos."
fi

echo "Reinicie o backend para aplicar as alteracoes."

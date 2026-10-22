#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

ENV_FILE=.env
EXAMPLE=.env.example

if [[ ! -f "$ENV_FILE" ]]; then
  cp "$EXAMPLE" "$ENV_FILE"
  echo "Criado backend/.env a partir de .env.example."
else
  echo "backend/.env ja existe; vou preservar os valores atuais e atualizar apenas o que voce escolher."
fi
chmod 600 "$ENV_FILE"

set_value() {
  local key="$1" value="$2"
  if grep -q "^${key}=" "$ENV_FILE"; then
    python3 - "$ENV_FILE" "$key" "$value" <<'PY'
from pathlib import Path
import sys
path=Path(sys.argv[1]); key=sys.argv[2]; value=sys.argv[3]
lines=path.read_text(encoding='utf-8').splitlines()
out=[]
replaced=False
for line in lines:
    if line.startswith(key+'='):
        out.append(f'{key}={value}')
        replaced=True
    else:
        out.append(line)
if not replaced:
    out.append(f'{key}={value}')
path.write_text('\n'.join(out)+'\n', encoding='utf-8')
PY
  else
    printf '%s=%s\n' "$key" "$value" >> "$ENV_FILE"
  fi
}

# Banco local (mantem os valores atuais se voce apenas pressionar Enter).
read -r -p "Usuario do PostgreSQL [postgres]: " db_user
db_user="${db_user:-postgres}"
read -r -p "Nome do banco [cantina]: " db_name
db_name="${db_name:-cantina}"
read -r -s -p "Senha do PostgreSQL (Enter mantem a que ja esta no .env): " db_password
echo
set_value DB_URL "jdbc:postgresql://localhost:5432/${db_name}"
set_value DB_USERNAME "$db_user"
if [[ -n "$db_password" ]]; then
  set_value DB_PASSWORD "$db_password"
fi

# O projeto usa Vite na porta 3000.
set_value CORS_ORIGINS 'http://localhost:3000,http://127.0.0.1:3000'
set_value RESET_PASSWORD_URL 'http://localhost:3000/redefinir-senha'

if command -v openssl >/dev/null 2>&1; then
  jwt="$(openssl rand -base64 48 | tr -d '\n')"
  set_value JWT_SECRET "$jwt"
  echo "JWT_SECRET local gerado automaticamente."
else
  echo "AVISO: openssl nao encontrado; mantenha uma chave JWT Base64 de pelo menos 32 bytes."
fi

read -r -p "Configurar envio por Gmail agora? [s/N]: " configure_mail
if [[ "${configure_mail,,}" == "s" || "${configure_mail,,}" == "sim" ]]; then
  read -r -p "E-mail Gmail que enviara as mensagens: " smtp_user
  read -r -s -p "Senha de app do Google (16 caracteres; nao aparece na tela): " smtp_password
  echo
  smtp_password="${smtp_password// /}"
  set_value MAIL_ENABLED true
  set_value SMTP_HOST smtp.gmail.com
  set_value SMTP_PORT 587
  set_value SMTP_USERNAME "$smtp_user"
  set_value SMTP_PASSWORD "$smtp_password"
  set_value MAIL_FROM "$smtp_user"
  set_value MAIL_TEST_CONNECTION_ON_STARTUP true
  echo "Gmail configurado. O backend testara a autenticacao SMTP ao iniciar."
else
  set_value MAIL_ENABLED false
  set_value MAIL_TEST_CONNECTION_ON_STARTUP false
  echo "E-mail ficou desabilitado. Voce pode configurar depois com ./atualizar-segredos.sh."
fi

echo
echo "Configuracao local pronta. Arquivo .env protegido com permissao 600."
echo "Proximo passo: mvn spring-boot:run"

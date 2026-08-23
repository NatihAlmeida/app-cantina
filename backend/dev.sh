#!/usr/bin/env bash
# Sobe o backend carregando as variaveis do .env (mvn spring-boot:run nao le
# o .env sozinho, so tem efeito se vier de docker --env-file ou de um
# "source .env" manual).
set -euo pipefail
cd "$(dirname "$0")"
set -a
source .env
set +a
exec mvn spring-boot:run

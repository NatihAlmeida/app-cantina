#!/usr/bin/env bash
# Painel ao vivo do banco para demonstrar pro professor: mostra as ultimas
# alteracoes em usuarios (aluno/admin), produtos e sessoes (login/logout),
# atualizando sozinho. Roda ate Ctrl+C.
set -euo pipefail
cd "$(dirname "$0")"
set -a
source .env
set +a

export PGPASSWORD="$DB_PASSWORD"
DB_HOST=$(echo "$DB_URL" | sed -E 's#.*//([^:/]+).*#\1#')
DB_NAME=$(echo "$DB_URL" | sed -E 's#.*/([^/?]+)(\?.*)?$#\1#')

watch -n 2 -c "psql -h '$DB_HOST' -U '$DB_USERNAME' -d '$DB_NAME' -P pager=off \
  -c \"\\\\echo '--- USUARIOS (alunos e admin) - ultimos alterados ---'\" \
  -c \"select id, name, email, role, blocked, to_char(updated_at,'HH24:MI:SS') as atualizado from users order by coalesce(updated_at, created_at) desc limit 5;\" \
  -c \"\\\\echo '--- PRODUTOS - ultimos alterados ---'\" \
  -c \"select id, name, price, quantity, status, to_char(updated_at,'HH24:MI:SS') as atualizado from products order by coalesce(updated_at, created_at) desc limit 5;\" \
  -c \"\\\\echo '--- SESSOES (login/logout/refresh) - mais recentes ---'\" \
  -c \"select rt.id, u.email, to_char(rt.expires_at,'HH24:MI:SS') as expira, case when rt.revoked_at is null then 'ativo' else 'revogado' end as status from refresh_tokens rt join users u on u.id = rt.user_id order by rt.id desc limit 5;\" \
  -c \"\\\\echo '--- RECUPERACAO DE SENHA - mais recentes ---'\" \
  -c \"select prt.id, u.email, to_char(prt.expires_at,'HH24:MI:SS') as expira, case when prt.used_at is not null then 'usado' when prt.expires_at < now() then 'expirado' else 'pendente' end as status from password_reset_tokens prt join users u on u.id = prt.user_id order by prt.id desc limit 3;\""

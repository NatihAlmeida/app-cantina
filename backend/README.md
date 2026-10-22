# Cantina do Neném — Backend (Spring Boot 3 + PostgreSQL)

Java 17, Spring Boot 3.3.5, Spring Security (JWT), Spring Data JPA, PostgreSQL, SSE e SMTP para recuperação de senha.

## 1. Execução local

A forma recomendada é:

```bash
cd backend
./configurar-local.sh
mvn spring-boot:run
```

O script cria o `.env`, gera o JWT e pode configurar Gmail com senha de app. O `application.yml` importa o `.env` automaticamente.

O frontend deste projeto roda em `http://localhost:3000`. Portanto o CORS local e o link de recuperação também usam a porta 3000.

### Recuperação de senha

O SMTP configurado é da conta **remetente**. O destinatário pode ser Gmail, Hotmail/Outlook, Yahoo ou outro provedor.

Para Gmail, use uma **senha de app** e não a senha normal da conta. Para verificar a configuração, mantenha `MAIL_TEST_CONNECTION_ON_STARTUP=true`: o log mostra `SMTP OK` ou `SMTP ERRO` sem exibir a senha.

Teste o fluxo completo com o backend aberto:

```bash
./testar-recuperacao.sh usuario-cadastrado@gmail.com
```

Para trocar a senha de app ou o JWT:

```bash
./atualizar-segredos.sh
```

Consulte também `../COMECE_AQUI.md`.

## 2. Architecture

```
com.cantina.api
├── config/       AppProperties (all business rules), CORS, seeding, scheduled jobs
├── domain/       User, Product, Reservation, Notification, tokens + enums
├── repository/   Spring Data JPA interfaces
├── dto/          request/response records (entities never cross the HTTP boundary)
├── service/      business rules; the only place notifications are created
├── security/     JWT issuing/parsing, filter, UserDetails, SecurityFilterChain
├── web/          REST controllers (thin — no logic)
└── exception/    typed exceptions + @RestControllerAdvice returning JSON errors
```

### Key decisions

| Decision | Why |
|---|---|
| **SSE, not WebSocket** | Traffic is one-way (server → client). SSE reconnects automatically, needs no handshake, and passes through proxies untouched. |
| **Stream ticket for SSE** | The browser's `EventSource` cannot send an `Authorization` header. The client requests a 60-second, single-purpose ticket and passes it as a query param. A leaked URL is useless almost immediately and the ticket authorizes nothing else. |
| **Separate `/auth/login` and `/auth/admin/login`** | The role is asserted by the endpoint, not by a field in the request body. A student cannot get into the admin area by tampering with the front end. |
| **Refresh token rotation** | Each refresh revokes the used token and issues a new pair. Reuse of an old token fails. |
| **Reset tokens stored as SHA-256** | A database dump does not let anyone reset another user's password. |
| **`forgot-password` always returns 202** | The current front end says "we couldn't find an account with that email", which lets anyone enumerate registered users. |
| **Products are soft-deleted** | Hard delete would break the `reservations.product_id` foreign key and destroy reporting history. |
| **`ddl-auto: update`** | Ships working on first run. Switch to `validate` + Flyway before production. |

### Business rules moved from the browser to the server

Everything in `ProductContext.jsx` is currently advisory — any student with
devtools open can bypass it. Now enforced in `ReservationService`:

- Reservation cutoff (default 12:00) — configurable via `RESERVATION_DEADLINE`
- Pickup window (default 18:30–21:30) — `PICKUP_START` / `PICKUP_END`
- Cancellation only before the cutoff on the pickup date
- Stock is decremented on reserve and restored on cancel, in one transaction
- Blocked students cannot create reservations
- 3 no-shows → account blocked (`ABSENCE_LIMIT`)
- Expiry runs as a scheduled job at 21:40, not on a `setTimeout` that only fires
  if a student happens to have the tab open

## 3. Notification routing

Three layers enforce the same rule, so no future change can quietly break it:

1. **`NotificationService` is the only writer.** It exposes exactly two methods:
   `notifyAdmins(...)` and `sendCriticalAlertToStudent(...)`. There is no method
   that can address "all students" — that absence is the fix for the current bug.
2. **`Notification#validateRouting()`** runs on `@PrePersist`/`@PreUpdate` and
   rejects any student-addressed row that isn't `CRITICAL` or lacks an individual
   recipient.
3. **Read queries are mutually exclusive.** Admins query `audience = ADMIN`;
   students query `audience = STUDENT AND recipient_id = me`. The role comes from
   the JWT, never from a request parameter.

| Event | Direction | Type |
|---|---|---|
| Reservation created | Student → Admin | `RESERVATION` |
| Reservation cancelled | Student → Admin | `RESERVATION` |
| No-show recorded / expiry | System → Admin | `OPERATIONAL` |
| Account blocked after 3 absences | Admin → Student | `CRITICAL` |
| Account unblocked | Admin → Student | `CRITICAL` |
| Manual alert (`POST /notifications/critical`) | Admin → Student | `CRITICAL` |
| Product created/updated/deleted | Admin only | never reaches students |

## 4. API contract

Base URL: `http://localhost:8080/api/v1` · Auth: `Authorization: Bearer <accessToken>`

### Auth — `/api/v1/auth`

| Method | Path | Access | Body / params | Replaces in front end |
|---|---|---|---|---|
| POST | `/register` | public | `{name, email, matricula, password}` | `AuthContext.registerStudent` |
| POST | `/login` | public | `{identifier, password}` | `AuthContext.login(..., 'student')` |
| POST | `/admin/login` | public | `{identifier, password}` | `AuthContext.login(..., 'admin')` |
| POST | `/refresh` | public | `{refreshToken}` | *(new)* |
| POST | `/logout` | auth | — | `AuthContext.logout` |
| POST | `/password/forgot` | public | `{email}` | `AuthContext.requestPasswordReset` |
| POST | `/password/reset` | public | `{token, password}` | *(new — the reset link)* |
| GET | `/me` | auth | — | session rehydration on boot |
| PUT | `/me` | auth | `{name?, profilePicture?}` | `AuthContext.updateProfile` |
| PUT | `/me/password` | auth | `{currentPassword, newPassword}` | `AuthContext.changePassword` |

`identifier` accepts **email or matrícula** — one field, matching the reference screenshots.

### Products — `/api/v1/products`

| Method | Path | Access | Replaces |
|---|---|---|---|
| GET | `/` | any authenticated | `ProductContext.products` (active only) |
| GET | `/all` | ADMIN | admin product list |
| GET | `/{id}` | any authenticated | `ProductDetailsModal` |
| POST | `/` | ADMIN | `ProductContext.addProduct` |
| PUT | `/{id}` | ADMIN | `ProductContext.updateProduct` |
| PATCH | `/{id}/status?status=ACTIVE\|INACTIVE` | ADMIN | quick toggle |
| DELETE | `/{id}` | ADMIN | `ProductContext.deleteProduct` (soft) |

### Reservations — `/api/v1/reservations`

| Method | Path | Access | Replaces |
|---|---|---|---|
| POST | `/` | STUDENT | `StudentDashboard.handleCheckout` (whole cart, one transaction) |
| GET | `/me` | STUDENT | `MinhasReservas` |
| DELETE | `/{id}` | STUDENT | `ProductContext.cancelReservation` |
| GET | `/?search=&status=&page=&size=` | ADMIN | `ReservationManager` (server-side paging) |
| PATCH | `/{id}/picked-up` | ADMIN | `markPickedUp` |
| PATCH | `/{id}/not-picked-up` | ADMIN | `markNotPickedUp` + absence + auto-block |

### Notifications — `/api/v1/notifications`

| Method | Path | Access | Replaces |
|---|---|---|---|
| GET | `/?page=&size=` | auth | `NotificationContext.notifications` |
| PATCH | `/{id}/read` | auth | `markAsRead` |
| PATCH | `/read-all` | auth | `markAllAsRead` |
| DELETE | `/{id}` | auth | `removeNotification` |
| POST | `/critical` | ADMIN | *(new)* the only Admin → Student channel |
| GET | `/stream-ticket` | auth | *(new)* obtain SSE ticket |
| GET | `/stream?ticket=...` | auth | *(new)* replaces the browser Notification API polling |

### Students & dashboard (admin)

| Method | Path | Replaces |
|---|---|---|
| GET | `/api/v1/admin/students` | `AuthContext.getStudents` |
| PATCH | `/api/v1/admin/students/{id}/unblock` | `AuthContext.unblockStudent` |
| PATCH | `/api/v1/admin/students/{id}/block` | *(new)* manual block |
| GET | `/api/v1/dashboard/stats` | the in-browser `stats` object in `AdminDashboard.jsx` |
| GET | `/api/v1/dashboard/sales-by-product` | relatorio de quantidade vendida e receita por produto |

### Error format

Every error returns the same JSON shape, so the front end can have one handler:

```json
{
  "timestamp": "2026-08-18T14:03:11Z",
  "status": 409,
  "error": "Conflict",
  "message": "As reservas para hoje se encerraram as 12:00.",
  "path": "/api/v1/reservations",
  "fieldErrors": { "email": "E-mail inválido" }
}
```

`400` validation · `401` bad credentials/expired token · `403` wrong role ·
`404` not found · `409` business rule · `422` integrity violation · `500` unexpected.

## 5. Front-end wiring notes for Step 3

- `AdminSetup.jsx` / the `/admin-setup` route must be **deleted**. It currently
  lets any anonymous visitor create an administrator account. Admins now come
  from the seeder only.
- `AuthContext` becomes an API client; keep only the access token in memory and
  the refresh token in storage.
- `NotificationContext` drops `localStorage` and the browser Notification
  permission dance; it opens the SSE stream after login and closes it on logout.
- The reset link needs a new route: `/redefinir-senha?token=...` → `POST /auth/password/reset`.

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Guía para Claude Code al trabajar en este repositorio.

## Stack

| Capa | Tecnología |
|------|-----------|
| Frontend | React 19 + Vite + TypeScript |
| Estilos | Tailwind CSS v4 (plugin Vite, tokens en `src/index.css` con `@theme`) |
| Routing | react-router-dom v7 |
| Backend | Supabase (PostgreSQL + Realtime) |
| Auth | Supabase Anonymous Auth |
| Hosting | S3 static website (sin CloudFront por ahora) |
| Package manager | **pnpm** |
| Arquitectura | DDD + Clean Architecture |

## Comandos

```bash
pnpm dev                  # Servidor de desarrollo (http://localhost:5173)
pnpm build                # tsc -b + vite build → dist/
pnpm lint                 # ESLint sobre todo el repo
pnpm preview              # Servir el build localmente
BUCKET=mi-bucket ./deploy.sh   # Deploy a S3 (requiere AWS CLI)
```

> No hay framework de tests configurado. Si se agrega uno, actualizar esta sección y `package.json`.

Variables de entorno en `.env` (ver [.env.example](.env.example)):
```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

## Origen del proyecto

Migración desde la versión mobile en **React Native + Expo** ubicada en
[`../trivia-christ-pjc/`](../trivia-christ-pjc/). El repo mobile queda como **referencia** —
ya no se desarrolla, pero su lógica de dominio está probada y funciona. Si aparece un
bug nuevo aquí, primero verificar cómo se resolvió en el mobile.

Lo que se portó tal cual (TypeScript puro, sin cambios):
- `src/domain/` entero (entities, repositories, value-objects, game-rules)
- `src/application/usecases/` entero
- `src/infrastructure/supabase/` (solo cambió `supabaseClient.ts` para usar `import.meta.env`)
- `src/infrastructure/logger/`
- `src/config/container.ts`
- `supabase/schema.sql`

Lo que se reescribió para web:
- `src/presentation/` — componentes con Tailwind, hooks con react-router en vez de React Navigation
- `src/main.tsx` + `index.html` — entry point Vite

## Arquitectura

```
src/
  domain/            — entidades y contratos puros, sin dependencias externas
    entities/        — Room, Question, Player
    repositories/    — IRoomRepository, IQuestionRepository, IPlayerRepository
    value-objects/   — RoomCode
    game-rules.ts    — HP_PENALTIES, INITIAL_HP, TOTAL_HEARTS
  application/       — casos de uso (orquestan dominio + repos)
    usecases/        — CreateRoom, JoinRoom, LoadQuestion, RevealHint, SubmitAnswer
  infrastructure/    — implementaciones concretas
    supabase/        — SupabaseRoomRepository, SupabaseQuestionRepository, SupabasePlayerRepository, supabaseClient
    logger/          — logger.ts
  presentation/      — UI React web
    components/      — ActionButton, HpBar, VerseDisplay, TurnBanner, RoomCodeDisplay, InputDialog
    hooks/           — useRoom, useGameActions
    screens/         — HomeScreen, RoomScreen, GameScreen
    session.ts       — persistencia de playerId en sessionStorage por roomId
  config/
    container.ts     — inyección de dependencias (único lugar donde vive Supabase)
  index.css          — Tailwind + tokens de diseño (@theme)
  main.tsx           — entry point + rutas
```

### Regla de dependencias
`domain` ← `application` ← `presentation`
`infrastructure` implementa interfaces de `domain`, no al revés.
Para cambiar de backend: reemplazar `infrastructure/supabase/` y 3 líneas en `container.ts`.

## Mecánica del juego

- Versículo encriptado: letras → `_`, espacios y puntuación visibles
- 3 botones por turno: **Letra** (−20 HP fallo), **Palabra** (−40 HP fallo), **Versículo** (−50 HP fallo)
- Revelar letra/palabra válida: no pasa turno, no resta HP
- Revelar letra/palabra inválida: −HP + pasa turno al rival
- Responder versículo correcto: pasa turno, 0 HP
- Responder versículo incorrecto: −50 HP, pasa turno
- 0 HP = derrota

Constantes en [`src/domain/game-rules.ts`](src/domain/game-rules.ts). Único lugar para cambiar balance.

## Base de datos (Supabase)

```sql
questions: id, full_text, reference
rooms: id, code, status (waiting|playing|finished),
       player1_id, player2_id, player1_hp, player2_hp,
       current_turn, current_question (jsonb), current_revealed, winner_id
```

Schema completo con RLS y RPCs en [supabase/schema.sql](supabase/schema.sql).

### RPCs de Postgres

| Función | Propósito |
|---------|-----------|
| `get_random_question()` | Devuelve 1 pregunta aleatoria — nunca traer N filas para elegir en JS |
| `apply_damage(p_room_id, p_player_id, p_damage)` | Aplica daño con `FOR UPDATE` — operación atómica, sin race conditions |

## Identidad del jugador en el navegador

A diferencia del mobile, en web no hay route params persistentes. El `playerId` se guarda
en `sessionStorage` con la clave `trivia:playerId:{roomId}` ([src/presentation/session.ts](src/presentation/session.ts)).
Esto permite:
- Recargar la pestaña sin perder identidad
- Tener dos pestañas con jugadores distintos en la misma máquina (cada `sessionStorage` es independiente)

Si el `playerId` no está en sessionStorage al entrar a `/room/:roomId` o `/game/:roomId`, se redirige a `/`.

## Principios de implementación (heredados del refactor TRC-08 del mobile)

### Atomicidad en mutaciones de estado de juego
`applyDamage` usa la RPC `apply_damage` con `FOR UPDATE` en Postgres. **Nunca reemplazar con read-modify-write en JavaScript.** Si dos requests llegan casi simultáneos, los dos leerían el mismo HP y escribirían el mismo valor — el daño se aplica solo una vez en lugar de dos.

### Validación de turno en use cases
Todo use case que mute estado de partida valida `room.isMyTurn(playerId)` antes de actuar. Aplica a `RevealHint` y `SubmitAnswer`.

### Repositorios solo persisten, no calculan
La lógica de negocio (calcular HP, determinar ganador, aplicar penalidades) vive en use cases y entidades de dominio. Los repos reciben qué escribir.

### Suscripción antes del snapshot en hooks de realtime
En `useRoom`, el canal de Supabase se suscribe **antes** de hacer el fetch inicial (`subscribe → findById`). Al revés existe un gap donde un update llega entre el fetch y la suscripción y se pierde.

### Fail-fast en infraestructura
Variables de entorno faltantes tiran error claro al arrancar. Ver `supabaseClient.ts`.

### Estados de carga en acciones de usuario
Toda acción async que navegue o mute estado deshabilita el trigger mientras espera respuesta. Evita doble submit.

### useCallback en hooks con funciones retornadas
Funciones retornadas por custom hooks van con `useCallback` y sus dependencias reales.

## Convención de logs

Cada operación loguea con prefijo del módulo:
```
[INFO] [CreateRoom] start { playerName }
[INFO] [RoomRepo] create ok { roomId, code }
[WARN] [JoinRoom] room not found { code }
[ERROR] [RoomRepo] advanceTurn failed { error }
```

Prefijos: `[CreateRoom]` `[JoinRoom]` `[LoadQuestion]` `[RevealHint]` `[SubmitAnswer]` `[RoomRepo]` `[QuestionRepo]` `[PlayerRepo]` `[useRoom]` `[useGameActions]` `[GameScreen]` `[HomeScreen]` `[RoomScreen]`

## Diseño visual

Tokens en `src/index.css` bajo `@theme` (Tailwind v4):
- Paleta cálida sepia (`background: #fdf6e3`, `surface: #fef9f0`, `primary: #b45309`)
- Fuentes: Playfair Display (serif, headers) + Lato (sans, body) cargadas desde Google Fonts en `index.html`
- Border radius, mono font, etc. en el mismo `@theme`

Las clases Tailwind como `bg-primary`, `text-text-warm`, `font-serif` salen automáticamente de esos tokens.

## Deploy

`./deploy.sh` con `BUCKET` en env hace `pnpm build` + `aws s3 sync dist/ s3://$BUCKET/ --delete`.
El bucket debe tener static website hosting habilitado y política pública de lectura.
Para HTTPS / dominio propio agregar CloudFront + ACM más adelante.

`./toggle-access.sh --open|--closed` togglea Block Public Access del bucket (default `BUCKET=trivia-christ-web`, `REGION=us-east-1`) sin tocar la política. Útil para cerrar el sitio temporalmente sin romper config.

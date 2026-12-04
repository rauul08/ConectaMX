# ConectaMX

ConectaMX reúne información pública de empleo, apoyos, educación y negocios locales. La consulta, búsqueda y filtros están disponibles sin iniciar sesión; para guardar publicaciones, reportar contenido o administrar un negocio sí necesitas una cuenta.

## Antes de empezar

- Node.js compatible con Expo SDK 57.
- Una cuenta y un proyecto de [Supabase](https://supabase.com).
- npm y Expo Go para probar en un teléfono.

## Puesta en marcha

1. Instala las dependencias:

   ```bash
   npm install
   ```

2. Crea un archivo `.env` en la raíz del proyecto:

   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=tu-clave-publica
   ```

3. En **SQL Editor** de Supabase, ejecuta estos archivos en este orden:

   1. [`supabase/schema.sql`](supabase/schema.sql): tablas y políticas base del prototipo.
   2. [`supabase/migrations/conectamx_content_model.sql`](supabase/migrations/conectamx_content_model.sql): negocios, vacantes, apoyos, recursos, favoritos, reportes, roles y políticas de acceso.
   3. [`supabase/migrations/conectamx_phase3_interactions.sql`](supabase/migrations/conectamx_phase3_interactions.sql): consentimiento de privacidad y envío seguro de reportes.
   4. Opcional, después de crear al menos una cuenta: [`supabase/seeds/conectamx_sample_data.sql`](supabase/seeds/conectamx_sample_data.sql), para cargar ejemplos de demostración.

   No hay scripts SQL alternativos que debas ejecutar. El seed contiene datos ficticios para revisar las pantallas; no son vacantes vigentes ni una confirmación de elegibilidad para apoyos.

4. En **Authentication → URL Configuration** de Supabase, configura:

   - **Site URL:** `http://localhost:8081`
   - **Redirect URLs** (agrega cada una por separado):

     ```text
     http://localhost:8081/auth/callback
     exp://**/--/auth/callback
     conectamx://auth/callback
     ```

   Expo Go cambia la dirección local del dispositivo; el patrón `exp://**` cubre ese caso. Para un sitio publicado, reemplaza la URL local por el dominio HTTPS y agrega su ruta `/auth/callback`.

5. Inicia el proyecto:

   ```bash
   npx expo start
   ```

   Escanea el código QR con Expo Go o presiona `w` para abrir la versión web. Para revisar tipos y estilo, ejecuta `npx tsc --noEmit` y `npm run lint`.

## Build Android APK con EAS

1. Inicia sesión con la cuenta de Expo que será propietaria del proyecto y vincula el proyecto:

   ```bash
   eas login
   eas init
   eas project:info
   ```

   Confirma la cuenta y el proyecto correctos cuando `eas init` lo solicite. El package Android es `com.conectamx.app`; si ya existe una app publicada, debe coincidir con su package actual.

2. Crea o actualiza las variables del entorno `preview` en EAS. Ejecuta cada comando en una terminal interactiva y escribe el valor cuando lo solicite; no agregues `--value` con la clave en el historial del shell:

   ```bash
   eas env:set --environment preview --name EXPO_PUBLIC_SUPABASE_URL --visibility sensitive
   eas env:set --environment preview --name EXPO_PUBLIC_SUPABASE_ANON_KEY --visibility sensitive
   ```

   Usa la URL del proyecto Supabase y su clave **anon/publishable**, nunca una `service_role`. Las variables `EXPO_PUBLIC_*` se incorporan al bundle del cliente y no son secretos aunque EAS las enmascare.

3. Genera el APK instalable:

   ```bash
   eas build --platform android --profile preview
   ```

   EAS puede pedir credenciales de firma Android la primera vez; acepta la generación/gestión de credenciales de Android si no tienes un keystore existente que debas conservar. Al terminar, descarga el `.apk` desde el enlace del build que muestra la CLI o desde el proyecto en Expo.

## Qué puedes hacer

### Perfiles

- **R1 — Visitante:** consulta, busca y filtra publicaciones sin crear una cuenta.
- **R2 — Usuario:** además puede guardar favoritos y reportar publicaciones.
- **R3 — Negocio:** registra un negocio y edita únicamente sus propios datos.
- **R4 — Administrador:** revisa negocios, publica información y modera reportes.

### Módulos

- **M1 Inicio:** buscador, accesos a categorías y publicaciones recientes.
- **M2 Empleo:** vacantes con municipio, fuente y fecha de vigencia.
- **M3 Apoyos:** programas con dependencia, requisitos, enlace oficial y vigencia.
- **M4 Educación:** cursos y recursos filtrables por tema.
- **M5 Negocios:** directorio de negocios aprobados y opciones de contacto.
- **M6 Cuenta:** perfil, favoritos, consentimiento y acceso a la gestión de negocios.
- **M7 Panel de administración:** revisión de negocios, contenido y reportes.

## Reglas principales

- Las publicaciones usan los estados `draft`, `pending`, `published`, `expired`, `rejected` y `hidden`.
- Un negocio nuevo o editado vuelve a `pending`; solo aparece en el directorio después de aprobarse.
- Vacantes y apoyos necesitan una fuente o enlace y una fecha de vigencia. El contenido vencido no aparece en las consultas públicas.
- Tres reportes de una publicación la ocultan automáticamente para revisión. Una persona solo puede reportar cada elemento una vez.
- La cuenta solicita y guarda consentimiento para el uso de datos mínimos; el teléfono de un negocio puede mostrarse públicamente si se aprueba.
- El dueño de un negocio solo puede editar el suyo. Los permisos importantes también se aplican en Supabase mediante RLS.
- La información de empleo y apoyos se comparte como referencia: ConectaMX no garantiza conseguir empleo ni recibir un apoyo.
- La plataforma no cobra pagos, comisiones ni suscripciones.

Para probar el panel, crea primero una cuenta y después asigna el rol desde el SQL Editor:

```sql
insert into public.user_roles (user_id, role)
select id, 'admin'
from auth.users
where email = 'correo-de-prueba@example.com'
on conflict (user_id)
do update set role = excluded.role;
```

## Despliegue web

El proyecto puede publicarse en Vercel. Configura allí `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_ANON_KEY`, y actualiza las URL de retorno de Supabase para el dominio publicado. La configuración de compilación está en [`vercel.json`](vercel.json).

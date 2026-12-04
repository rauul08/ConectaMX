# ConectaMX

Directorio público de empleo, apoyos, educación y negocios locales. La consulta está disponible sin cuenta en Android, iOS y web.



## Tech stack

- [Expo](https://expo.dev) (SDK 57) + [Expo Router](https://docs.expo.dev/router/introduction/) — file-based routing across native and web
- [React Native](https://reactnative.dev) + [NativeWind](https://www.nativewind.dev) (Tailwind CSS styling)
- [Supabase](https://supabase.com) — authentication, Postgres database with Row Level Security, realtime chat
- [Vercel](https://vercel.com) — web hosting and CI/CD

## Features

- Email/password sign-up and login via Supabase Auth, with persistent sessions
- Client and worker roles selected at sign-up
- Public listings for jobs, programs, educational resources, and approved businesses
- Search, municipality/category filters, paginated results, and public detail views
- **Real job requests** — clients submit service requests that are stored in Postgres
- Workers see open requests and can accept them (moves from *Requested* to *Ongoing*)
- Realtime one-on-one chat between users (Supabase realtime subscriptions)
- Notifications per user, marked read when viewed
- Profile management and settings

## Project structure

```
src/
  app/          # Expo Router screens (file-based routing)
  components/   # Reusable UI components
  lib/          # Supabase client, helpers, static demo data
  constants/    # Theme colours
supabase/
  schema.sql    # Database schema — tables + RLS policies
```

## Running locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file in the project root:

   ```bash
   EXPO_PUBLIC_SUPABASE_URL=your-project-url
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```

3. Create the database schema by running [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor, then apply the SQL migrations in `supabase/migrations/` in filename order.

4. To preview the public screens with sample records, run [`supabase/seeds/conectamx_sample_data.sql`](supabase/seeds/conectamx_sample_data.sql) in the Supabase SQL Editor after creating at least one account. The records are marked as demonstrations and are not current job offers or eligibility guidance.

5. To test the administration panel, create an account first, then replace the email below and run this in the Supabase SQL Editor:

   ```sql
   insert into public.user_roles (user_id, role)
   select id, 'admin'
   from auth.users
   where email = 'correo-de-prueba@example.com'
   on conflict (user_id)
   do update set role = excluded.role;
   ```

   The `user_roles` table is intentionally managed from trusted SQL, not from the application.

6. Configure Supabase Auth redirects under **Authentication → URL Configuration**:

   - Site URL: `http://localhost:8081`
   - Add each Redirect URL as a separate entry:
     - `http://localhost:8081/auth/callback`
     - `exp://**/--/auth/callback`
     - `handyhubmobile://auth/callback`

   Expo Go uses a changing local host, which is covered by the `exp://**` pattern. For a deployed app, set the Site URL to its HTTPS domain and add its callback URL separately.

7. Start the app:

   ```bash
   npx expo start
   ```

   Scan the QR code with [Expo Go](https://expo.dev/go), or press `w` to open the web version.

## Deployment

The web version is deployed on Vercel. Build config lives in `vercel.json`; environment variables (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`) are set in the Vercel project settings. Deploying manually:

```bash
npx vercel --prod
```

## Known limitations

- Employment contacts are currently represented by each vacancy's source because the `jobs` table has no separate contact field.
- Payment methods and saved addresses are placeholder screens.
- Photo upload on the request form is not implemented yet.

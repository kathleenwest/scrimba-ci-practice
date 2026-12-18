# Scrimba CI/CD Practice

This repository is a small example of a continuous integration and continuous
deployment (CI/CD) setup built while following a Scrimba DevOps course. It is
primarily intended as a reference for the basic CI/CD workflow with GitHub,
rather than as a production application.

The project demonstrates:

- Prettier formatting checks
- ESLint linting
- npm dependency auditing for high-severity vulnerabilities
- A Plant Therapist subscription frontend
- A Jest/Supertest API test
- PostgreSQL database access through Drizzle ORM
- Database schema generation and migrations
- A Docker image build
- GitHub Actions for automated CI/CD
- Docker Hub publishing and Render deployment after a successful push to `main`
- Automated database migrations before the application image is deployed

The project scripts are defined in [package.json](package.json), and the
GitHub Actions workflow is defined in
[.github/workflows/ci.yaml](.github/workflows/ci.yaml).

## Scrimba course

Course link: **[Intro to DevOps on Scrimba](https://scrimba.com/intro-to-devops-c0tjgdu6ks)**

## How CI/CD works

The workflow in [.github/workflows/ci.yaml](.github/workflows/ci.yaml) runs on
pushes and pull requests targeting `main`.

The `build-and-test` job:

1. Checks out the repository.
2. Sets up Node.js 24.
3. Installs dependencies with `npm ci`.
4. Audits dependencies with `npm run audit`.
5. Checks formatting with `npm run format:check`.
6. Runs linting with `npm run lint`.
7. Runs the test suite with `npm test`.

The `audit` script runs `npm audit --audit-level=high`. The audit reports
dependency vulnerabilities and fails the CI job when it finds a high- or
critical-severity vulnerability. Lower-severity findings do not fail the job.

### Pull request merge requirement

The GitHub repository is configured to require the `build-and-test` status
check before a pull request can be merged into the default branch, `main`. The
check includes the dependency audit, formatting check, lint, and tests, so a
failure in any of these steps blocks the merge until the checks pass.

The `deploy` job runs only after the `build-and-test` job succeeds on a push to
`main`. It logs in to Docker Hub, sets up Node.js 24, installs dependencies,
applies database migrations, builds and pushes the image with both a `latest`
tag and a commit SHA tag, and then triggers the Render deploy hook.

Docker Hub publishing requires these GitHub repository values:

- `DOCKERHUB_USERNAME` repository variable
- `DOCKERHUB_TOKEN` repository secret

### Configure Docker Hub credentials on GitHub

1. In the GitHub repository, open **Settings > Secrets and variables >
   Actions**.
2. On the **Variables** tab, create a repository variable named
   `DOCKERHUB_USERNAME` and set its value to your Docker Hub username.
3. On the **Secrets** tab, create a repository secret named `DOCKERHUB_TOKEN`
   and set its value to a Docker Hub access token.

The workflow references these values as `vars.DOCKERHUB_USERNAME` and
`secrets.DOCKERHUB_TOKEN`. GitHub exposes repository variables and secrets only
to the workflow; they are not automatically available in a local shell.

### Configure the database connection on GitHub

The deploy job uses `DATABASE_URL` to apply pending Drizzle migrations to the
deployment database before it builds and publishes the application image:

1. In the GitHub repository, open **Settings > Secrets and variables >
   Actions**.
2. On the **Secrets** tab, create a repository secret named `DATABASE_URL`.
3. Set its value to the PostgreSQL connection string for the deployment
   database.

The workflow passes this secret to `npm run db:migrate`. If a migration fails,
the deploy job stops before the Docker image is built or pushed.

## Drizzle database migrations

The Drizzle schema in [src/db/schema.js](src/db/schema.js) defines the current
database structure. [drizzle.config.js](drizzle.config.js) configures Drizzle
Kit to generate PostgreSQL migrations in `drizzle/migrations`.

When the schema changes:

1. Update `src/db/schema.js`.
2. Generate a migration with `npm run db:generate`.
3. Review the generated SQL in `drizzle/migrations` to confirm it makes the
   intended change. Pay particular attention to destructive operations such as
   dropping a column or constraint.
4. Commit the generated SQL and its associated files in
   `drizzle/migrations/meta` with the schema change.
5. Apply pending migrations to your local database with `npm run db:migrate`.

Do not edit migrations that have already been applied to a shared or production
database. Create a new migration for follow-up changes. Drizzle records applied
migrations in the database, so rerunning the migration command applies only
pending migrations.

On a push to `main`, the deploy job applies migrations using the `DATABASE_URL`
secret before it builds or publishes the Docker image and triggers Render. If a
migration fails, the workflow stops and does not continue deployment. Pull
requests run the CI checks but do not apply migrations.

## Continuous deployment to Render

The `deploy` job in [.github/workflows/ci.yaml](.github/workflows/ci.yaml) is a
continuous deployment example. When a branch is merged into `main`, GitHub
creates a push event for `main`:

1. The `build-and-test` job runs the formatting, linting, and test checks.
2. If those checks succeed, the `deploy` job starts in the `production`
   environment.
3. The workflow logs in to Docker Hub, sets up Node.js 24, and installs
   dependencies.
4. It applies pending database migrations using the `DATABASE_URL` repository
   secret.
5. It builds the application image and pushes it to Docker Hub with both a
   `latest` tag and a tag using the commit SHA.
6. It sends the SHA-tagged image URL to the Render deploy hook, which deploys
   that exact image.

Pull requests targeting `main` run the CI checks but do not deploy. A direct push
to `main` or a merged pull request triggers the deployment because both events
are pushes to `main`.

### Get the Render deploy hook URL

The deploy hook URL comes from the Render service that will run the application:

1. Sign in to Render and open the project that contains the application service.
2. Open the application service.
3. Go to **Settings**.
4. Find **Deploy Hook** and copy the hook URL.

The URL is a secret because it allows a caller to trigger a deployment. Keep the
full URL, including its query string, and do not commit it to the repository.

### Add the deploy hook URL to GitHub

Add the Render hook URL as a repository secret named
`RENDER_DEPLOY_HOOK_URL`:

1. In the GitHub repository, open **Settings > Secrets and variables >
   Actions**.
2. On the **Secrets** tab, select **New repository secret**.
3. Enter `RENDER_DEPLOY_HOOK_URL` as the name.
4. Paste the complete Render deploy hook URL as the value.
5. Save the secret.

The workflow reads this value as `secrets.RENDER_DEPLOY_HOOK_URL`. It appends
the SHA-tagged Docker image URL to the hook request so Render deploys the image
produced by the same successful `main` push.

### Configure Docker Hub credentials locally

Set the same values in your local shell before running `docker login`. These
local variables are for reproducing Docker Hub authentication outside GitHub
Actions; the repository's npm scripts do not read them.

For Bash or Zsh:

```bash
export DOCKERHUB_USERNAME="your-dockerhub-username"
export DOCKERHUB_TOKEN="your-dockerhub-access-token"
echo "$DOCKERHUB_TOKEN" | docker login -u "$DOCKERHUB_USERNAME" --password-stdin
```

For PowerShell:

```powershell
$env:DOCKERHUB_USERNAME = "your-dockerhub-username"
$env:DOCKERHUB_TOKEN = "your-dockerhub-access-token"
$env:DOCKERHUB_TOKEN | docker login -u $env:DOCKERHUB_USERNAME --password-stdin
```

The local environment variables remain active only in the current shell session.
Use a Docker Hub access token rather than your account password.

## Local setup

Prerequisites:

- Node.js 24
- npm
- A PostgreSQL database or Neon database
- Docker, if you want to build or run the container

Install the dependencies:

```bash
npm ci
```

Create a `.env` file in the repository root and set your database connection
string:

```dotenv
DATABASE_URL="postgresql://username:password@host/database"
```

The application uses `DATABASE_URL` for database access. In Scrimba browser
sandboxes or WebContainers, it uses Neon's HTTP driver; otherwise, it uses
`pg` with a standard PostgreSQL connection.

Generate and apply the database migrations before starting the application:

```bash
npm run db:generate
npm run db:migrate
```

The generated migrations are written to `drizzle/migrations`.

## Project configuration

The Prettier settings in [.prettierrc](.prettierrc) apply to formatting commands
and editor formatting:

- Semicolons are enabled.
- Single quotes are preferred.
- Indentation uses two spaces.
- Lines wrap at 100 characters.

The VS Code settings in [.vscode/settings.json](.vscode/settings.json) enable
format-on-save and configure the Prettier VS Code extension as the default
formatter for JavaScript, JavaScript React, TypeScript, and TypeScript React
files.

## Local commands

All commands are defined in [package.json](package.json).

### Format code

Apply Prettier formatting:

```bash
npm run format
```

Check formatting without changing files:

```bash
npm run format:check
```

### Lint code

```bash
npm run lint
```

Automatically fix lint issues where possible:

```bash
npm run lint:fix
```

### Audit dependencies

```bash
npm run audit
```

This runs `npm audit --audit-level=high`, returning a failing status when
high- or critical-severity dependency vulnerabilities are found.

### Run tests

```bash
npm test
```

The test in [src/app.test.js](src/app.test.js) sends an invalid email to the
subscriber API and verifies that the app returns a `400` response with an
`Invalid email` error.

### Generate database migrations

```bash
npm run db:generate
```

This uses [drizzle.config.js](drizzle.config.js) to generate migrations from
[src/db/schema.js](src/db/schema.js).

### Apply database migrations

```bash
npm run db:migrate
```

The migration script applies files from `drizzle/migrations` to the database
configured by `DATABASE_URL`.

### Run the app

Start the application locally:

```bash
npm start
```

The server listens on `http://localhost:3000` and serves the Plant Therapist
subscription page from [public/index.html](public/index.html). Submitting the
form sends an email to `POST /api/subscribers`, which validates it and inserts
it into the `subscribers` table. Duplicate emails are ignored.

The `GET /health` endpoint checks database connectivity. It returns
`{"status":"ok"}` with HTTP 200 when the database is available, or a
`{"status":"error","message":"Database unavailable"}` response with HTTP 503
when it is not.

### Build and run with Docker

Build the image:

```bash
npm run docker:build
```

Run the container:

```bash
npm run docker:run
```

The Docker command publishes port 3000 from the container to
`http://localhost:3000`.

## Repository files

- [package.json](package.json) - npm scripts and dependencies
- [.github/workflows/ci.yaml](.github/workflows/ci.yaml) - GitHub Actions CI
  workflow
- [Dockerfile](Dockerfile) - Node.js container image definition
- [drizzle.config.js](drizzle.config.js) - Drizzle schema and migration output
  configuration
- [src/server.js](src/server.js) - application entry point
- [src/app.js](src/app.js) - Express routes, including the database health check,
  and static file handling
- [src/app.test.js](src/app.test.js) - Jest/Supertest API test
- [src/db/index.js](src/db/index.js) - PostgreSQL and Neon database connections
- [src/db/migrate.js](src/db/migrate.js) - database migration runner
- [src/db/schema.js](src/db/schema.js) - Drizzle subscribers table schema
- [public/index.html](public/index.html) - subscription frontend
- [public/scripts.js](public/scripts.js) - frontend form submission handling
- [public/styles.css](public/styles.css) - subscription page styles
- [eslint.config.mjs](eslint.config.mjs) - ESLint configuration

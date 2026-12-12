# Scrimba CI Practice

This repository is a small example of a continuous integration (CI) setup built
while following a Scrimba DevOps course. It is primarily intended as a
reference for the basic CI workflow with GitHub, rather than as a production
application.

The project demonstrates:

- Prettier formatting checks
- ESLint linting
- A basic Jest/Supertest API test
- A Docker image build
- GitHub Actions for automated CI
- Docker Hub publishing after a successful push to `main`

The project scripts are defined in [package.json](package.json), and the
GitHub Actions workflow is defined in
[.github/workflows/ci.yaml](.github/workflows/ci.yaml).

## Scrimba course

Course link: **[Intro to DevOps on Scrimba](https://scrimba.com/intro-to-devops-c0tjgdu6ks)**

## How CI works

The workflow in [.github/workflows/ci.yaml](.github/workflows/ci.yaml) runs on
pushes and pull requests targeting `main`.

The `build-and-test` job:

1. Checks out the repository.
2. Sets up Node.js 24.
3. Installs dependencies with `npm ci`.
4. Checks formatting with `npm run format:check`.
5. Runs linting with `npm run lint`.
6. Runs the test suite with `npm test`.

The `build-and-push` job runs only after the test job succeeds on a push to
`main`. It logs in to Docker Hub and builds and pushes the image with both a
`latest` tag and a commit SHA tag.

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
- Docker, if you want to build or run the container

Install the dependencies:

```bash
npm ci
```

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

### Run tests

```bash
npm test
```

The basic test in [app.test.js](app.test.js) sends a request to the Express app
and verifies that `GET /` returns `Hello World.`.

### Run the app

Start the application locally:

```bash
npm start
```

The server listens on `http://localhost:3000`.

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
- [app.test.js](app.test.js) - basic Jest/Supertest test
- [eslint.config.mjs](eslint.config.mjs) - ESLint configuration

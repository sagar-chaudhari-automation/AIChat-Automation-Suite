# AI Chatbot Quality Assurance Framework

An end-to-end example framework for checking a chatbot's web experience, API contract, and response quality. It combines Playwright and TypeScript with Promptfoo and DeepEval, and includes a small React/Express application that runs locally or in Docker.

## What is included

- **UI automation:** Playwright Page Object Model, Chromium/Firefox/WebKit projects, route-based API mocks, screenshots/video on failure, traces on retry, HTML and Allure result output.
- **API automation:** contract and input-validation coverage for `POST /api/chat`.
- **Prompt evaluations:** Promptfoo sends a batch of CSV test prompts to the chatbot API and grades responses against reference answers.
- **LLM quality evaluations:** DeepEval checks answer relevancy, hallucination, faithfulness, contextual precision/recall, toxicity, and bias.
- **Sample application:** React chat history, loading indicator, timeout and error handling; Express API with mock and OpenAI-backed modes.
- **Delivery:** Docker Compose and GitHub Actions workflow with test/evaluation report artifacts.

> **Scope:** The backend defaults to deterministic mock replies. Its optional AI mode calls the OpenAI Responses API using the configured model.

## Requirements

- Node.js 22+ and npm
- Python 3.11+
- Docker Desktop / Docker Compose plugin (optional)
- An `OPENAI_API_KEY` for live AI mode and model-judged evaluation. It is optional in mock mode; never commit API keys.

## Quick start

Create the ignored local environment file once, then add your API key and enable AI mode:

```powershell
if (-not (Test-Path .env.example.local)) { Copy-Item .env.example .env.example.local }
```

Edit `.env.example.local` and set `OPENAI_API_KEY` to your key and `CHAT_MODE=ai`. Do not commit this file or share the key.

```powershell
npm ci
python -m pip install -r deepeval/requirements.txt
npx playwright install
npm run typecheck
```

All `npm run` development, test, and evaluation commands load settings from `.env.example.local`. Playwright starts the Express API and Vite frontend automatically when `PLAYWRIGHT_BASE_URL` is not set. The test server uses a short request timeout for deterministic timeout coverage; normal app runs use the longer value from `VITE_API_TIMEOUT_MS`.

The sample API runs on `http://127.0.0.1:3001`; the frontend is at `http://127.0.0.1:5173` by default.

Start the app:

```powershell
npm run dev
```

Open `http://127.0.0.1:5173` to chat. Keep the terminal running.

## Live AI mode

The `.env.example` template defaults to mock mode. In your ignored `.env.example.local`, use `CHAT_MODE=ai`, add your `OPENAI_API_KEY`, and leave `OPENAI_MODEL=gpt-5-nano` and `DEEPEVAL_MODEL=gpt-5-nano` (or change them as needed). AI responses and model-judged evaluations use your API account and may incur token charges.

To watch the UI tests run slowly in a visible Chromium browser, open a second terminal and run:

```powershell
npm run test:ui -- --headed --project=chromium --workers=1
```

`PLAYWRIGHT_SLOW_MO=1000` in the env file adds a one-second delay to browser actions. For all Playwright tests, use `npm test`. For model evaluations, run `npm run eval:promptfoo` and `npm run eval:deepeval`; these make additional API calls and may incur charges.

## Quality evaluations

Run the app in one terminal with `npm run dev`, then in another:

```powershell
npm run eval:promptfoo
npm run eval:deepeval
```

Promptfoo reads `prompts/testcases.csv`, calls `POST /api/chat`, and uses an LLM rubric to compare each answer with the row's `expected` reference. Its machine-readable results are written to `reports/promptfoo-results.json`.

DeepEval reads the same CSV's first test row and obtains its actual answer from the running API. Its judge model is configurable through `DEEPEVAL_MODEL` (defaults to `gpt-5-nano`). The metrics are tested with `assert_test`; pytest writes `reports/deepeval-results.json` and `reports/deepeval-results.xml`. Judge-based metrics make additional model calls and may incur provider costs.

To regenerate the Allure HTML report after Playwright finishes:

```powershell
npx allure generate allure-results --clean -o reports/allure
```

Playwright's standalone HTML report is generated at `playwright-report/` and can be opened with `npx playwright show-report`.

## Docker

Set `OPENAI_API_KEY` in your environment if you want the DeepEval service to pass, then run:

```powershell
docker compose up --build
```

Compose starts the frontend and backend, then runs the Playwright, Promptfoo, and DeepEval jobs. The app is available at `http://localhost:5173`, and the API at `http://localhost:3001`. Test/evaluation jobs exit when complete; their HTML, JSON, XML, and raw results are mounted into `playwright-report/`, `allure-results/`, `test-results/`, and `reports/`.

For a persistent app-only session, start `backend` and `frontend` with Compose and omit the evaluation services:

```powershell
docker compose up --build backend frontend
```

## GitHub Actions

`.github/workflows/quality.yml` installs Node/Python dependencies and browser binaries, builds/typechecks, starts both sample services, runs all three test/evaluation suites, generates Allure output, and uploads reports as the `chatbot-quality-reports` artifact.

Add `OPENAI_API_KEY` to the repository's Actions secrets to enable DeepEval's model-judged metrics in CI. Promptfoo and Playwright use deterministic local services and do not require that key.

## Framework map

```text
backend/src/server.ts             Express mock API and health check
frontend/src/                     React chatbot and styles
pages/ChatbotPage.ts               Playwright Page Object
fixtures/chatbot.fixture.ts        Shared Playwright fixture
tests/ui/                          UI workflow and route-mocking scenarios
tests/api/                         API contract tests
prompts/promptfoo.yaml             Promptfoo HTTP provider/evaluation
prompts/testcases.csv              Shared batch prompt dataset
deepeval/                          DeepEval metric tests and shared fixture
docker-compose.yml                 App and evaluation job orchestration
.github/workflows/quality.yml      CI quality pipeline and report artifact
```

## Adapting the framework

- Change `backend/src/server.ts` or connect the frontend to your chatbot service.
- Add rows to `prompts/testcases.csv`; include `message`, `expected`, and `context`.
- Change the DeepEval metric thresholds in the corresponding `deepeval/*_test.py` files to match your acceptance criteria.
- Set `PLAYWRIGHT_BASE_URL`, `API_BASE_URL`, and `CHAT_API_URL` to target a deployed test environment. Keep test credentials in environment secrets and use a non-production target.
- The UI route-mock tests deliberately isolate failure, timeout, malformed-payload, and loading states from the server implementation.

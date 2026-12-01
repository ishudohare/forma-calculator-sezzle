# Forma

A compact React + Go calculator with Standard/Scientific modes, four themes, keyboard input, and local history.

## Preview

![Forma calculator in dark theme showing 6 × 7 = 42 and recent calculation history](assets/forma-calculator.jpg)

## Quick start

**Prerequisite:** Docker with Compose installed and running, supporting `docker compose up --wait`. The tested versions are listed under tooling below. The app builds and tests inside Docker.

<details>
<summary><strong>🐳 Install Docker — prerequisites and version checks · click to expand</strong></summary>

Windows with WinGet:

```powershell
winget install --exact --id Docker.DockerDesktop --source winget
```

Then open Docker Desktop and complete its initial setup. For macOS/other Windows options, use the [official Docker Desktop installer](https://docs.docker.com/get-docker/desktop/). Linux users can install [Docker Engine and the Compose plugin](https://docs.docker.com/engine/install/).

Confirm Docker is ready:

```sh
docker info
docker compose version
```

</details>

### 1. Get the project

Clone the repository, or use **Code → Download ZIP** and extract it. Open a terminal in the project folder, which contains compose.yaml.

```sh
git -c core.autocrlf=false clone https://github.com/ishudohare/forma-calculator-sezzle.git
cd forma-calculator-sezzle
```

ZIP download does not require Git.

### 2. Start everything

```sh
docker compose up --build --wait
```

This installs build dependencies inside Docker, runs the frontend/backend checks, builds both parts, starts one container, and waits for its HTTP health check.

### 3. Open the calculator

Open **http://localhost:3000**. The same Go server serves the compiled React files and /api endpoints. Use **Mobile view / Site view** at the bottom right to preview the narrow layout; actual phone widths adapt automatically.

Review the [visual test dashboard](http://localhost:3000/reports/) for Go and React results, with suite/test drill-down and status filters. No extra server command is needed.

To stop:

```sh
docker compose down
```

The first build needs internet and takes longer; later builds reuse cached layers. If startup fails, check Docker Desktop is running, port 3000 is free, and inspect `docker compose logs`.

<details>
<summary><strong>🧪 Test dashboard and coverage reports · click to expand</strong></summary>

Every image build runs frontend formatting/lint/type checks, frontend tests with coverage, Go formatting/vet/tests with coverage, and production compilation.

Latest measured coverage: React lines **96.96%**, statements **95.08%**, branches **88.7%**; Go calculator statements **100%**, HTTP/API statements **98.1%**, and all Go packages **84.5%**. The Go total includes the startup entry point, which has no unit-test coverage; startup was checked in the live container. Frontend coverage excludes the mount-only entry point and test setup.

| View                                                                       | What it shows                                                                                  |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| [Allure test dashboard](http://localhost:3000/reports/)                    | Combined Go/React test totals, status filters, suites, individual test details, and durations. |
| [React coverage](http://localhost:3000/reports/frontend/)                  | Per-file coverage and highlighted source lines.                                                |
| [Go coverage](http://localhost:3000/reports/backend/backend-coverage.html) | Source coverage by Go file.                                                                    |

These are static results from the image build, not a live test runner. Rebuilding after a source change refreshes the reports; unchanged stages can reuse cached results. Failed checks stop the build, so an already running container continues to show its previous successful build's report.

To export the detailed HTML reports locally:

```sh
docker build --target reports --output type=local,dest=work/coverage .
```

The dashboard is exported to work/coverage/index.html; source coverage remains in work/coverage/frontend and work/coverage/backend.

</details>

## API

| Method | Endpoint       | Purpose                                 | Go handler                                          |
| ------ | -------------- | --------------------------------------- | --------------------------------------------------- |
| POST   | /api/calculate | Run one arithmetic/scientific operation | httpapi.calculate, registered by httpapi.NewHandler |
| GET    | /api/health    | Check that the server is responding     | Health handler registered by httpapi.NewHandler     |

### Calculation request flow

```mermaid
%%{init: {"theme":"base","layout":"dagre","themeVariables":{"fontFamily":"Helvetica, Arial, sans-serif","fontSize":"16px","lineColor":"#64748b","edgeLabelBackground":"#ffffff","clusterBkg":"#f8fafc","clusterBorder":"#cbd5e1","textColor":"#243247","primaryTextColor":"#243247","secondaryTextColor":"#243247","tertiaryTextColor":"#243247","titleColor":"#243247"},"flowchart":{"curve":"linear","nodeSpacing":30,"rankSpacing":48,"padding":16},"fontFamily":"Helvetica, Arial, sans-serif","fontSize":16}}%%
flowchart TB
 User(["👤 User"])
 Screen("<b>React interface</b><br/>Calculator.tsx + useCalculator")
 Client("<b>API client</b><br/>api.ts · calculate()")
 Handler("<b>Go HTTP handler</b><br/>httpapi.calculate")
 Math("<b>Calculation package</b><br/>calculator.Calculate")
 User -->|"click or keyboard"| Screen
 Screen -->|"operation<br/>operands<br/>angleUnit"| Client
 Client -->|"POST /api/calculate"| Handler
 Handler -->|"validated input"| Math
 Math -.->|"result or domain error"| Handler
 Handler -.->|"JSON response"| Client
 Client -.->|"result<br/>or error"| Screen
 class User actor
 class Screen,Client react
 class Handler,Math go
 classDef react fill:#eef2ff,stroke:#818cf8,color:#312e81,stroke-width:1.5px,rx:10,ry:10
classDef go fill:#ecfdf5,stroke:#34a38a,color:#064e3b,stroke-width:1.5px,rx:10,ry:10
classDef store fill:#fff7ed,stroke:#e4a459,color:#7c3f13,stroke-width:1.5px
classDef actor fill:#f5f3ff,stroke:#a78bfa,color:#4c1d95,stroke-width:1.5px
classDef error fill:#fff1f2,stroke:#e999a6,color:#881337,stroke-width:1.5px,rx:10,ry:10
```

Solid arrows show the request; dashed arrows show the response. React displays the result or inline error and saves successful calculations to history. The health endpoint is for startup/manual checks; the calculator UI does not call it.

### Detailed calculator request flow

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Helvetica, Arial, sans-serif","fontSize":"16px","lineColor":"#64748b","edgeLabelBackground":"#ffffff","clusterBkg":"#f8fafc","clusterBorder":"#cbd5e1","textColor":"#243247","primaryTextColor":"#243247","secondaryTextColor":"#243247","tertiaryTextColor":"#243247","titleColor":"#243247"},"flowchart":{"curve":"linear","nodeSpacing":30,"rankSpacing":48,"padding":16},"fontFamily":"Helvetica, Arial, sans-serif","fontSize":16}}%%
flowchart TB
 Person(["👤 User"])
 subgraph Browser["React browser"]
  UI("<b>Calculator.tsx</b><br/>Keypad + result/error display")
  State("<b>useCalculator</b><br/>Input + request lifecycle")
  Client("<b>api.ts · calculate()</b><br/>POST /api/calculate")
  History("<b>History.tsx</b><br/>Display + reuse results")
  Storage[("<b>localStorage</b><br/>model.ts · latest 20")]
  UI -->|"input"| State
  State -->|"request"| Client
  State -->|"successful entries"| History
  History -.->|"reuse result"| State
  State -->|"saveHistory"| Storage
  Storage -.->|"readHistory on startup"| State
 end
 subgraph Backend["Go server (Docker)"]
  Files("<b>Static-file handler</b><br/>Built React + test reports")
  HTTP("<b>httpapi.calculate</b><br/>Validate JSON + operands")
  Math("<b>calculator.Calculate</b><br/>Arithmetic + domain checks")
  HTTP -->|"validated input"| Math
 end
 OK("<b>200 · result</b>")
 Error("<b>400 / 405 / 415 · error</b>")
 Person -->|"click or keyboard"| UI
 Person -->|"GET / + assets"| Files
 Files -.->|"frontend files"| UI
 Client -->|"JSON request"| HTTP
 Math -->|"valid operation"| OK
 HTTP -->|"invalid request"| Error
 Math -->|"invalid domain"| Error
 OK -.->|"JSON response"| State
 Error -.->|"recoverable inline message"| State
 State -.->|"render feedback"| UI
 class Person actor
 class UI,State,Client,History react
 class Files,HTTP,Math,OK go
 class Storage store
 class Error error
 style Browser fill:#f8faff,stroke:#c7d2fe,stroke-width:1.5px
 style Backend fill:#f0fdf8,stroke:#83bca9,stroke-width:1.5px
 classDef react fill:#eef2ff,stroke:#818cf8,color:#312e81,stroke-width:1.5px,rx:10,ry:10
classDef go fill:#ecfdf5,stroke:#34a38a,color:#064e3b,stroke-width:1.5px,rx:10,ry:10
classDef store fill:#fff7ed,stroke:#e4a459,color:#7c3f13,stroke-width:1.5px
classDef actor fill:#f5f3ff,stroke:#a78bfa,color:#4c1d95,stroke-width:1.5px
classDef error fill:#fff1f2,stroke:#e999a6,color:#881337,stroke-width:1.5px,rx:10,ry:10

```

<details>
<summary><strong>↔️ Detailed calculator request flow — horizontal view · click to expand</strong></summary>

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Helvetica, Arial, sans-serif","fontSize":"16px","lineColor":"#64748b","edgeLabelBackground":"#ffffff","clusterBkg":"#f8fafc","clusterBorder":"#cbd5e1","textColor":"#243247","primaryTextColor":"#243247","secondaryTextColor":"#243247","tertiaryTextColor":"#243247","titleColor":"#243247"},"flowchart":{"curve":"linear","nodeSpacing":30,"rankSpacing":48,"padding":16},"fontFamily":"Helvetica, Arial, sans-serif","fontSize":16}}%%
flowchart LR
 Person(["👤 User"])
 subgraph Browser["React browser"]
  UI("<b>Calculator.tsx</b><br/>Keypad + result/error display")
  State("<b>useCalculator</b><br/>Input + request lifecycle")
  Client("<b>api.ts</b><br/>calculate()")
  History("<b>History.tsx</b><br/>Display + reuse results")
  Storage[("<b>localStorage</b><br/>model.ts · latest 20")]
  UI -->|"input"| State
  State -->|"operation + operands + angleUnit"| Client
  State -->|"successful entries"| History
  History -.->|"reuse result"| State
  State -->|"saveHistory"| Storage
  Storage -.->|"readHistory on startup"| State
 end
 subgraph Backend["Go server (Docker)"]
  HTTP("<b>httpapi.calculate</b><br/>POST /api/calculate<br/>Validate JSON + operands")
  Math("<b>calculator.Calculate</b><br/>Arithmetic + domain checks")
  Files("<b>Static-file handler</b><br/>Built React + test reports")
  HTTP -->|"validated request"| Math
  Math -.->|"number or InputError"| HTTP
 end
 Person -->|"click or keyboard"| UI
 Person -->|"GET / + assets"| Files
 Files -.->|"HTML · CSS · JavaScript"| UI
 Client -->|"POST · JSON request"| HTTP
 HTTP -.->|"200 result / 400, 405, 415 error"| Client
 Client -.->|"result or error"| State
 State -.->|"render feedback"| UI
 class Person actor
 class UI,State,Client,History react
 class HTTP,Math,Files go
 class Storage store
 style Browser fill:#f8faff,stroke:#c7d2fe,stroke-width:1.5px
 style Backend fill:#f0fdf8,stroke:#83bca9,stroke-width:1.5px
 classDef react fill:#eef2ff,stroke:#818cf8,color:#312e81,stroke-width:1.5px,rx:10,ry:10
classDef go fill:#ecfdf5,stroke:#34a38a,color:#064e3b,stroke-width:1.5px,rx:10,ry:10
classDef store fill:#fff7ed,stroke:#e4a459,color:#7c3f13,stroke-width:1.5px
classDef actor fill:#f5f3ff,stroke:#a78bfa,color:#4c1d95,stroke-width:1.5px
classDef error fill:#fff1f2,stroke:#e999a6,color:#881337,stroke-width:1.5px,rx:10,ry:10

```

</details>

Successful calculations update the display and bounded local history. Validation/network failures preserve the input for correction and do not enter history. Clear cancels an in-flight request, so a late response cannot overwrite new input.

<details>
<summary><strong>🔌 API examples, operations and response codes · click to expand</strong></summary>

### Try the endpoints

```sh
curl http://localhost:3000/api/health
# {"status":"ok"}

curl -X POST http://localhost:3000/api/calculate \
  -H "Content-Type: application/json" \
  -d '{"operation":"add","operands":[12,8]}'
# {"result":20}
```

<details>
<summary><strong>🪟 PowerShell API commands · click to expand</strong></summary>

```powershell
Invoke-RestMethod -Uri http://localhost:3000/api/health
Invoke-RestMethod -Uri http://localhost:3000/api/calculate -Method Post -ContentType 'application/json' -Body '{"operation":"add","operands":[12,8]}'
```

</details>

### Calculation examples

Send these JSON bodies to **POST /api/calculate**:

| Operation        | Request body                                          | Response                                     |
| ---------------- | ----------------------------------------------------- | -------------------------------------------- |
| Subtraction      | {"operation":"subtract","operands":[12,8]}            | {"result":4}                                 |
| Multiplication   | {"operation":"multiply","operands":[12,8]}            | {"result":96}                                |
| Division         | {"operation":"divide","operands":[12,3]}              | {"result":4}                                 |
| Power            | {"operation":"power","operands":[2,3]}                | {"result":8}                                 |
| Square root      | {"operation":"sqrt","operands":[81]}                  | {"result":9}                                 |
| Percentage       | {"operation":"percent","operands":[25]}               | {"result":0.25}                              |
| Sine in degrees  | {"operation":"sin","operands":[90],"angleUnit":"deg"} | {"result":1}                                 |
| Invalid division | {"operation":"divide","operands":[12,0]}              | HTTP 400: {"error":"Cannot divide by zero."} |

Also supported: reciprocal, square, cos, tan, log (base 10), and ln. Binary operations take two operands; other operations take one. angleUnit is "deg" by default or "rad" for radians.

Responses use JSON: **200** for success; **400** for invalid input or mathematical domains; **405** for a non-POST calculation request; **415** for a calculation request without application/json; **404** for an unknown route. Calculation requests are limited to 1 KB. The browser uses the same /api paths on the container server.

</details>

## Build and runtime overview

| Stage          | Who handles it?                          | What happens?                                                                                                                |
| -------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Frontend build | Node and npm inside Docker               | Install locked dependencies; run formatting, linting, tests, and TypeScript checks; Vite produces HTML, CSS, and JavaScript. |
| Backend build  | Go tools inside Docker                   | Check formatting, run vet and tests, and compile the Go server executable.                                                   |
| Report build   | Allure inside Docker                     | Combine the runners' standard JUnit XML results into an interactive HTML report, alongside native coverage reports.          |
| Running app    | One Go server and the reviewer's browser | Go serves built frontend files and the JSON API. React executes in the browser.                                              |

```mermaid
%%{init: {"theme":"base","layout":"dagre","themeVariables":{"fontFamily":"Helvetica, Arial, sans-serif","fontSize":"16px","lineColor":"#64748b","edgeLabelBackground":"#ffffff","clusterBkg":"#f8fafc","clusterBorder":"#cbd5e1","textColor":"#243247","primaryTextColor":"#243247","secondaryTextColor":"#243247","tertiaryTextColor":"#243247","titleColor":"#243247"},"flowchart":{"curve":"basis","nodeSpacing":30,"rankSpacing":48,"padding":16},"fontFamily":"Helvetica, Arial, sans-serif","fontSize":16}}%%
flowchart TB
 subgraph Sources["Build stages and reviewer"]
  direction TB
  Frontend("<b>React build</b><br/>Node · npm · tests · Vite")
  Backend("<b>Go build</b><br/>gofmt · vet · tests · compiler")
  Person(["👤 Reviewer<br/>Browser"])
 end
 subgraph Container["Docker runtime"]
  Files("<b>Static assets</b><br/>HTML · CSS · JavaScript<br/>Test dashboard + coverage")
  Server("<b>Go executable</b><br/>One HTTP server")
  API("<b>API handler</b><br/>Validation + calculation")
  Static("<b>Static-file handler</b><br/>Page, assets and reports")
  Server --> API
  Server --> Static
  Files --> Static
 end
 Report("<b>Allure report build</b><br/>Go + React test results")
 React("<b>React in the browser</b><br/>Interaction + local history")
 Frontend -->|"frontend files"| Files
 Backend -->|"compiled executable"| Server
 Frontend -.->|"JUnit results"| Report
 Backend -.->|"JUnit results"| Report
 Report -->|"report files"| Files
 Person -->|"open page · GET /"| Static
 Static -->|"frontend files"| React
 API <-->|"POST /api/calculate<br/>JSON result or error"| React
 class Frontend,React react
 class Backend,Server,Static,API go
 class Files,Report store
 class Person actor
 style Sources fill:#ffffff,stroke:#cbd5e1,stroke-dasharray:4 4
 style Container fill:#f0fdf8,stroke:#83bca9,stroke-width:1.5px
 classDef react fill:#eef2ff,stroke:#818cf8,color:#312e81,stroke-width:1.5px,rx:10,ry:10
classDef go fill:#ecfdf5,stroke:#34a38a,color:#064e3b,stroke-width:1.5px,rx:10,ry:10
classDef store fill:#fff7ed,stroke:#e4a459,color:#7c3f13,stroke-width:1.5px
classDef actor fill:#f5f3ff,stroke:#a78bfa,color:#4c1d95,stroke-width:1.5px
classDef error fill:#fff1f2,stroke:#e999a6,color:#881337,stroke-width:1.5px,rx:10,ry:10
```

Build tools and test dependencies stay in the temporary build stages. The final image contains the Go executable, frontend/report assets, and a small Alpine runtime for the health probe. A failing check stops the build; unchanged successful stages can be reused from Docker's build cache. Tests do not run on each calculation. The separate `reports` target exports the same dashboard and coverage files when requested.

## Design decisions and assumptions

- **Docker-first review:** build stages install dependencies, run checks, and compile React/Go. One non-root runtime serves both, with a health check; the reviewer needs Docker only. Docker reuses unchanged build layers; source changes rerun the affected checks.
- **Small Go service:** the standard library provides HTTP, JSON, math, and tests. Two internal packages separate request handling from arithmetic; cmd/server owns startup/shutdown. This follows [Go's server layout guidance](https://go.dev/doc/modules/layout).
- **React + TypeScript:** function components, typed props, and a focused state hook keep interaction logic explicit. The frontend sends calculations to Go through one small API client.
- **Sequential keypad behavior:** operations execute as entered; 2 + 3 × 4 means (2 + 3) × 4 = 20. Percentage means x / 100.
- **Scientific numbers:** Go float64 supports scientific operations. Display formatting is separate from stored results; floating-point limitations and domain errors are handled explicitly.
- **Stateless API:** recent results and theme preferences stay in browser storage. Successful calculations save the latest 20 history entries; errors are excluded, and unavailable/corrupt storage does not stop calculations. History survives container restarts at the same browser address. Different hosts or ports have separate storage. No server-side cache or persistence is needed.
- **Shared theme tokens:** four color palettes reuse the same layout. Motion respects reduced-motion preferences.
- **Established test reporting:** Allure 3 reads JUnit XML from Vitest and gotestsum, leaving the test cases and application code independent of reporting. Native coverage viewers remain separate because passing tests and code coverage measure different things. No custom dashboard or reporting server is added.
- **Defensive boundaries:** the API checks operation names, operand counts, finite values, JSON shape, body size, and mathematical domains. The UI preserves input when a request fails.

<details>
<summary><strong>🧰 Tool versions and why they were chosen · click to expand</strong></summary>

### Tools and versions

Direct frontend dependencies use exact versions, and frontend/package-lock.json captures their resolved transitive dependencies. Dockerfile selects the image tags below. Versions and the working Docker environment were checked on 2 December 2026.

| Tool                              | Version or image tag                                     | Purpose and reason                                                                                                                                                                                     |
| --------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Docker / Compose                  | Tested: Desktop 4.81.0, Engine/CLI 29.6.1, Compose 5.2.0 | Builds isolated stages and starts one healthy container. These are the verified host versions, not an exact-version requirement. Linux Engine with a compatible Compose plugin can also run the setup. |
| Node / npm build image            | node:24.23.0-alpine3.24; bundled npm 11.21.3             | Supported Node LTS line runs frontend tools. npm ci installs the lockfile. Neither is needed in the final runtime.                                                                                     |
| Go build image                    | golang:1.27.4-alpine                                     | Standard-library backend needs no web framework. gofmt, vet, tests, and compilation use the same toolchain. go.mod declares the Go 1.27.0 language baseline.                                           |
| Runtime image                     | alpine:3.24.3                                            | Small non-root runtime; its HTTP probe supports the startup health check. No Node, Vite, or Go compiler is copied into it.                                                                             |
| React / React DOM                 | 19.3.1 / 19.3.1                                          | Matching stable packages; this client-side calculator needs no server-rendering framework.                                                                                                             |
| TypeScript / typescript-eslint    | 6.0.3 / 8.74.0                                           | Type safety and typed lint integration; TypeScript fits the selected lint tool's peer range (<6.1).                                                                                                    |
| Vite / React plugin               | 8.4.0 / 6.3.0                                            | Compatible frontend build tools produce browser assets. Vite is not a production server here.                                                                                                          |
| Vitest / V8 coverage              | 5.1.2 / 5.1.2                                            | Matching test runner and coverage versions integrate with Vite.                                                                                                                                        |
| Testing Library                   | React 16.3.3; user-event 14.6.13; jest-dom 8.0.0         | Tests exercise accessible controls, user interactions, and DOM assertions.                                                                                                                             |
| jsdom                             | 29.1.1                                                   | Browser-like test environment verified with the selected Node and testing tools.                                                                                                                       |
| ESLint / core rules / Hooks rules | 10.16.0 / @eslint/js 10.0.1 / 7.1.1                      | Checks coding rules and React hook usage; complements TypeScript and tests.                                                                                                                            |
| globals                           | 17.15.0                                                  | Declares browser and tooling globals for linting.                                                                                                                                                      |
| Type definitions                  | Node 24.19.4; React 19.3.3; React DOM 19.3.0             | Supplies compile-time types aligned with the selected runtime and React major versions.                                                                                                                |
| Prettier                          | 3.10.1                                                   | Consistent frontend and documentation formatting. Go uses its own gofmt.                                                                                                                               |
| Allure Report                     | 3.33.0                                                   | Existing multi-framework HTML dashboard; its Node >=22.18 requirement fits the Node 24 build image. Build-only dependency, locked with npm.                                                            |
| gotestsum                         | 1.13.0                                                   | Established wrapper around go test, installed at an exact version only in the build stage. Exports JUnit XML without adding a library to the backend or changing test cases; requires Go >=1.24.       |

Release references: [Go](https://go.dev/dl/), [Node support](https://github.com/nodejs/Release), [Vite support](https://vite.dev/releases).

Reporting references: [Allure configuration](https://allurereport.org/docs/v3/configure/), [Allure's JUnit XML reader](https://github.com/allure-framework/allure3/tree/main/packages/reader/src/junitxml), [Vitest reporters](https://vitest.dev/guide/reporters), [gotestsum](https://github.com/gotestyourself/gotestsum).

</details>

## AI prompts

The requested AI prompt summary is available in [AI_PROMPTS.md](AI_PROMPTS.md).

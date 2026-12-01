# AI prompt summary

These prompts consolidate the project instructions and technical decisions discussed during development.

## 1. Project scope and stack

Build a full-stack calculator with a **React and TypeScript** frontend, **Vite for the frontend build**, and a **Go backend** exposing a JSON HTTP API. The frontend must call the backend to perform calculations. Support addition, subtraction, multiplication, and division, followed by powers, square root, and percentage. Prioritize **correctness, readability, and maintainability** over adding features. Keep the implementation compact and avoid unnecessary abstraction.

## 2. Versions and dependency choices

Choose compatible, supported versions of Go, Node, React, TypeScript, and the build/test tools. Use an appropriate **Node LTS** release and explain compatibility constraints rather than selecting the latest major automatically. Record **exact dependency versions** and retain the lockfile. Explain each dependency's purpose in the README. Prefer **Go's standard library** for this small API; add libraries only where they provide a clear benefit.

## 3. Idiomatic structure and readable code

Keep frontend and backend code separate. In Go, place server startup in cmd/server and separate HTTP handling from the calculation package under internal. Use small typed request/response structures and keep **arithmetic independent of HTTP**. In React, use **function components, typed props**, focused state logic, and a small API client. Use descriptive names and **purposeful comments** for exported Go declarations and non-obvious rules. Apply **gofmt, Prettier, TypeScript checks, and linting** consistently.

## 4. Calculation rules and recoverable errors

Use a **sequential keypad calculator** and document its operation order, percentage semantics, numeric precision, and scientific angle units. **Validate inputs in the interface and again in Go**. Handle division by zero, invalid scientific domains, incorrect operand counts, malformed JSON, and non-finite results. Show clear **inline errors without losing the user's input**. Keep requests bounded, handle network failures, and ensure clearing the calculator cancels a pending request so a late response cannot replace new input.

## 5. Interface, themes, and responsive behavior

Show the proposed screen and component flow before building out the interface. Create a polished layout with **Standard and Scientific modes**, keyboard support, accessible controls, and clear result/error states. Provide **light, dark, sage, and sand themes** through shared styling variables. Keep transitions subtle, including mode changes and error feedback, and respect **reduced-motion preferences**. Adapt automatically to phone widths **without horizontal overflow**. Add Mobile view and Site view controls _without resetting the calculation_.

## 6. Browser history and persistence

Keep calculation history on the client using **browser storage**; a small history does not need a cache library or database. Restore valid saved entries at startup, add **successful calculations only**, and retain the **latest 20 entries**. Support reusing a result and clearing history. Validate stored data and continue calculating if storage is _corrupt, unavailable, or full_. Keep persistence separate from the API and document that different browser addresses have separate storage.

## 7. Docker setup and reviewer experience

Make **Docker the single reviewer setup path**. Use **separate build stages** for Node/npm/Vite and Go so checks and compilation run with consistent tools. Serve the built frontend and calculation API from **one Go server** in the final container. Keep compilers and test tools out of the runtime image. Run as a **non-root user**, include an HTTP health check, and provide one Compose startup command with one local application address. Remove superseded startup wrappers and scratch files after verifying the replacement setup.

## 8. Tests, coverage, and visual reporting

Use **table-driven Go tests and React interaction tests** for normal and invalid calculations, API validation, error recovery, keyboard input, and request cancellation. Cover history save/restore, successful results only, the 20-entry limit, corrupted data, and storage failures. Generate **coverage for both layers** and _state its scope honestly_. Use an established reporting tool rather than inventing a dashboard: combine **Vitest and gotestsum JUnit exports in Allure**, with test/suite drill-down and native coverage views. Keep reporting out of the application logic and test bodies.

## 9. Documentation and final verification

Keep the **README self-contained** and quick to use: obtaining the project, Docker prerequisites, starting/stopping both parts, API examples, **design decisions, assumptions, and version rationale**. Include a colored build/runtime overview, a stage/responsibility matrix, and **request-flow diagrams** with a person representing the client, explicit API calls/handlers, and history/error paths. Keep agent guidance separate. Verify the running container, narrow layout, view toggle, errors, and history after reload.

## Project documentation

See [README.md](README.md) for setup instructions, architecture, API usage, and test reports.

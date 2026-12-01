# Development conventions

- Keep the calculation package independent of HTTP and React.
- Perform mathematical operations in Go; frontend formatting and input editing stay in React.
- Prefer Go's standard library, function components, typed props, and small focused functions.
- Use gofmt for Go and Prettier for frontend/documentation formatting.
- Explain exported Go declarations and non-obvious decisions. Avoid comments that repeat code.
- Test behavior and edge cases. Use table-driven Go tests and accessible React interaction tests.
- Run docker compose up --build --wait before completing a change; report actual results and limitations.
- Keep all setup, run commands, API examples, and design rationale in [README.md](README.md).

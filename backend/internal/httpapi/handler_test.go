package httpapi

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestAPI(t *testing.T) {
	tests := []struct {
		name, method, path, contentType, body string
		status                                int
		result                                float64
	}{
		{"add", "POST", "/api/calculate", "application/json", `{"operation":"add","operands":[2,3]}`, 200, 5},
		{"unary", "POST", "/api/calculate", "application/json; charset=utf-8", `{"operation":"sqrt","operands":[81]}`, 200, 9},
		{"degrees", "POST", "/api/calculate", "application/json", `{"operation":"sin","operands":[90],"angleUnit":"deg"}`, 200, 1},
		{"method", "GET", "/api/calculate", "", "", 405, 0},
		{"media type", "POST", "/api/calculate", "text/plain", "2+3", 415, 0},
		{"malformed", "POST", "/api/calculate", "application/json", "{", 400, 0},
		{"unknown field", "POST", "/api/calculate", "application/json", `{"operation":"add","operands":[2,3],"extra":true}`, 400, 0},
		{"multiple objects", "POST", "/api/calculate", "application/json", `{}{}`, 400, 0},
		{"null operand", "POST", "/api/calculate", "application/json", `{"operation":"add","operands":[null,2]}`, 400, 0},
		{"string operand", "POST", "/api/calculate", "application/json", `{"operation":"add","operands":["2",3]}`, 400, 0},
		{"missing operand", "POST", "/api/calculate", "application/json", `{"operation":"add","operands":[2]}`, 400, 0},
		{"zero division", "POST", "/api/calculate", "application/json", `{"operation":"divide","operands":[2,0]}`, 400, 0},
		{"oversized request", "POST", "/api/calculate", "application/json", strings.Repeat(" ", 1025), 400, 0},
		{"not found", "GET", "/missing", "", "", 404, 0},
	}
	handler := NewHandler("")
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			req := httptest.NewRequest(tt.method, tt.path, strings.NewReader(tt.body))
			if tt.contentType != "" {
				req.Header.Set("Content-Type", tt.contentType)
			}
			res := httptest.NewRecorder()
			handler.ServeHTTP(res, req)
			if res.Code != tt.status {
				t.Fatalf("status %d; want %d: %s", res.Code, tt.status, res.Body.String())
			}
			if !strings.HasPrefix(res.Header().Get("Content-Type"), "application/json") {
				t.Fatal("expected JSON response")
			}
			var body struct {
				Result float64 `json:"result"`
				Error  string  `json:"error"`
			}
			if err := json.Unmarshal(res.Body.Bytes(), &body); err != nil {
				t.Fatal(err)
			}
			if tt.status == 200 && body.Result != tt.result {
				t.Errorf("result %v; want %v", body.Result, tt.result)
			}
			if tt.status >= 400 && body.Error == "" {
				t.Error("expected actionable error")
			}
			if tt.status == 405 && res.Header().Get("Allow") != "POST" {
				t.Error("missing Allow header")
			}
		})
	}
}
func TestHealth(t *testing.T) {
	res := httptest.NewRecorder()
	NewHandler("").ServeHTTP(res, httptest.NewRequest(http.MethodGet, "/api/health", nil))
	if res.Code != 200 || strings.TrimSpace(res.Body.String()) != `{"status":"ok"}` {
		t.Fatalf("unexpected health: %s", res.Body.String())
	}
}

func TestFrontendAndAPIShareOneServer(t *testing.T) {
	webDir := t.TempDir()
	if err := os.WriteFile(filepath.Join(webDir, "index.html"), []byte("<h1>Forma</h1>"), 0644); err != nil {
		t.Fatal(err)
	}
	handler := NewHandler(webDir)
	for _, tt := range []struct {
		method, path string
		status       int
		contains     string
	}{
		{"GET", "/", 200, "<h1>Forma</h1>"},
		{"HEAD", "/", 200, ""},
		{"GET", "/api/health", 200, "ok"},
		{"GET", "/api/missing", 404, "Route not found."},
		{"POST", "/", 405, "Use GET"},
		{"GET", "/missing.js", 404, "404"},
	} {
		t.Run(tt.method+tt.path, func(t *testing.T) {
			response := httptest.NewRecorder()
			handler.ServeHTTP(response, httptest.NewRequest(tt.method, tt.path, nil))
			if response.Code != tt.status || !strings.Contains(response.Body.String(), tt.contains) {
				t.Fatalf("unexpected response: %d %s", response.Code, response.Body.String())
			}
		})
	}
}

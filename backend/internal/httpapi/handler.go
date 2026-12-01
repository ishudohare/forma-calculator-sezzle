// Package httpapi exposes calculator operations through a small JSON API.
package httpapi

import (
	"encoding/json"
	"errors"
	"io"
	"mime"
	"net/http"
	"strings"

	"example.com/forma/internal/calculator"
)

// NewHandler builds API routes and optionally serves a compiled frontend directory.
func NewHandler(webDir string) http.Handler {
	mux := http.NewServeMux()
	var frontend http.Handler
	if webDir != "" {
		frontend = http.FileServer(http.Dir(webDir))
	}
	mux.HandleFunc("GET /api/health", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
	})
	mux.HandleFunc("/api/calculate", calculate)
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		// Unknown API paths remain JSON errors, even when frontend files are enabled.
		if frontend != nil && !strings.HasPrefix(r.URL.Path, "/api/") {
			if r.Method != http.MethodGet && r.Method != http.MethodHead {
				w.Header().Set("Allow", "GET, HEAD")
				writeError(w, http.StatusMethodNotAllowed, "Use GET for frontend files.")
				return
			}
			frontend.ServeHTTP(w, r)
			return
		}
		writeError(w, http.StatusNotFound, "Route not found.")
	})
	return mux
}

func calculate(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		w.Header().Set("Allow", http.MethodPost)
		writeError(w, http.StatusMethodNotAllowed, "Use POST for calculations.")
		return
	}
	mediaType, _, err := mime.ParseMediaType(r.Header.Get("Content-Type"))
	if err != nil || mediaType != "application/json" {
		writeError(w, http.StatusUnsupportedMediaType, "Send an application/json request.")
		return
	}
	r.Body = http.MaxBytesReader(w, r.Body, 1024)
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()
	var body struct {
		Operation string     `json:"operation"`
		Operands  []*float64 `json:"operands"`
		AngleUnit string     `json:"angleUnit,omitempty"`
	}
	if err := decoder.Decode(&body); err != nil {
		writeError(w, http.StatusBadRequest, "Send a valid calculation request.")
		return
	}
	// A second JSON value must not silently bypass request validation.
	if err := decoder.Decode(&struct{}{}); err != io.EOF {
		writeError(w, http.StatusBadRequest, "Send exactly one JSON object.")
		return
	}
	req := calculator.Request{Operation: body.Operation, AngleUnit: body.AngleUnit}
	for _, operand := range body.Operands {
		// encoding/json otherwise accepts null as a float64 zero.
		if operand == nil {
			writeError(w, http.StatusBadRequest, "Operands must be numbers.")
			return
		}
		req.Operands = append(req.Operands, *operand)
	}
	result, err := calculator.Calculate(req)
	if err != nil {
		var inputError *calculator.InputError
		if errors.As(err, &inputError) {
			writeError(w, http.StatusBadRequest, inputError.Message)
		} else {
			writeError(w, http.StatusInternalServerError, "Calculation failed.")
		}
		return
	}
	writeJSON(w, http.StatusOK, struct {
		Result float64 `json:"result"`
	}{Result: result})
}

func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}

func writeJSON(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(value)
}

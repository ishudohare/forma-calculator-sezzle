// Package calculator implements finite, real-number arithmetic without HTTP dependencies.
package calculator

import (
	"fmt"
	"math"
)

// Request describes an operation and its operands. Angles default to degrees.
type Request struct {
	Operation string    `json:"operation"`
	Operands  []float64 `json:"operands"`
	AngleUnit string    `json:"angleUnit,omitempty"`
}

// InputError reports a safe, actionable message for an invalid calculation.
type InputError struct{ Message string }

func (e *InputError) Error() string { return e.Message }

func invalid(message string) error { return &InputError{Message: message} }

// Calculate returns a finite float64 result or an InputError.
func Calculate(req Request) (float64, error) {
	arity := 1
	switch req.Operation {
	case "add", "subtract", "multiply", "divide", "power":
		arity = 2
	case "sqrt", "percent", "reciprocal", "square", "sin", "cos", "tan", "log", "ln":
	default:
		return 0, invalid("Choose a supported operation.")
	}
	if len(req.Operands) != arity {
		return 0, invalid(fmt.Sprintf("This operation needs %d operand(s).", arity))
	}
	for _, operand := range req.Operands {
		if math.IsNaN(operand) || math.IsInf(operand, 0) {
			return 0, invalid("Enter finite numbers.")
		}
	}
	if req.AngleUnit != "" && req.AngleUnit != "deg" && req.AngleUnit != "rad" {
		return 0, invalid("Angle unit must be deg or rad.")
	}
	a := req.Operands[0]
	var b float64
	if arity == 2 {
		b = req.Operands[1]
	}
	angle := a
	if req.AngleUnit != "rad" {
		angle = a * (math.Pi / 180)
	}
	var result float64
	switch req.Operation {
	case "add":
		result = a + b
	case "subtract":
		result = a - b
	case "multiply":
		result = a * b
	case "divide":
		if b == 0 {
			return 0, invalid("Cannot divide by zero.")
		}
		result = a / b
	case "power":
		if a == 0 && b <= 0 {
			return 0, invalid("Zero needs a positive exponent.")
		}
		result = math.Pow(a, b)
	case "sqrt":
		if a < 0 {
			return 0, invalid("Square root needs a non-negative number.")
		}
		result = math.Sqrt(a)
	case "percent":
		result = a / 100
	case "reciprocal":
		if a == 0 {
			return 0, invalid("Zero has no reciprocal.")
		}
		result = 1 / a
	case "square":
		result = a * a
	case "sin":
		result = math.Sin(angle)
	case "cos":
		result = math.Cos(angle)
	case "tan":
		// Floating-point cosine is near zero, rather than exactly zero, at odd quarter turns.
		if math.Abs(math.Cos(angle)) < 1e-12 {
			return 0, invalid("Tangent is undefined at this angle.")
		}
		result = math.Tan(angle)
	case "log", "ln":
		if a <= 0 {
			return 0, invalid("Logarithms need a positive number.")
		}
		if req.Operation == "log" {
			result = math.Log10(a)
		} else {
			result = math.Log(a)
		}
	}
	if math.IsNaN(result) {
		return 0, invalid("This calculation has no real-number result.")
	}
	if math.IsInf(result, 0) {
		return 0, invalid("The result is too large.")
	}
	if result == 0 {
		result = 0
	} // Normalize negative zero for JSON and display.
	return result, nil
}

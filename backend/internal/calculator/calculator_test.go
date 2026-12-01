package calculator

import (
	"errors"
	"math"
	"testing"
)

func TestCalculate(t *testing.T) {
	tests := []struct {
		name, operation string
		operands        []float64
		unit            string
		want            float64
		invalid         bool
	}{
		{"addition", "add", []float64{12, 8}, "", 20, false},
		{"decimal addition", "add", []float64{0.1, 0.2}, "", 0.3, false},
		{"negative subtraction", "subtract", []float64{2, 8}, "", -6, false},
		{"multiplication", "multiply", []float64{-3, 4}, "", -12, false},
		{"division", "divide", []float64{7, 2}, "", 3.5, false},
		{"power", "power", []float64{2, 10}, "", 1024, false},
		{"negative exponent", "power", []float64{2, -2}, "", 0.25, false},
		{"root", "sqrt", []float64{81}, "", 9, false},
		{"zero root", "sqrt", []float64{0}, "", 0, false},
		{"percentage", "percent", []float64{25}, "", 0.25, false},
		{"reciprocal", "reciprocal", []float64{4}, "", 0.25, false},
		{"square", "square", []float64{-3}, "", 9, false},
		{"degree sine", "sin", []float64{30}, "deg", 0.5, false},
		{"radian sine", "sin", []float64{math.Pi / 2}, "rad", 1, false},
		{"cosine", "cos", []float64{60}, "", 0.5, false},
		{"tangent", "tan", []float64{45}, "", 1, false},
		{"logarithm", "log", []float64{100}, "", 2, false},
		{"natural logarithm", "ln", []float64{math.E}, "", 1, false},
		{"unknown", "eval", []float64{1}, "", 0, true},
		{"missing operands", "add", nil, "", 0, true},
		{"extra operands", "sqrt", []float64{1, 2}, "", 0, true},
		{"zero division", "divide", []float64{1, 0}, "", 0, true},
		{"negative zero division", "divide", []float64{1, math.Copysign(0, -1)}, "", 0, true},
		{"negative root", "sqrt", []float64{-1}, "", 0, true},
		{"zero reciprocal", "reciprocal", []float64{0}, "", 0, true},
		{"zero logarithm", "log", []float64{0}, "", 0, true},
		{"negative logarithm", "ln", []float64{-2}, "", 0, true},
		{"tangent asymptote", "tan", []float64{90}, "", 0, true},
		{"zero exponent", "power", []float64{0, 0}, "", 0, true},
		{"negative fractional power", "power", []float64{-1, 0.5}, "", 0, true},
		{"overflow", "multiply", []float64{math.MaxFloat64, 2}, "", 0, true},
		{"infinite input", "sqrt", []float64{math.Inf(1)}, "", 0, true},
		{"nan input", "sqrt", []float64{math.NaN()}, "", 0, true},
		{"unknown angle unit", "sin", []float64{90}, "turns", 0, true},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got, err := Calculate(Request{Operation: tt.operation, Operands: tt.operands, AngleUnit: tt.unit})
			if tt.invalid {
				var inputError *InputError
				if !errors.As(err, &inputError) || inputError.Error() == "" {
					t.Fatalf("expected actionable InputError, got %v", err)
				}
				return
			}
			if err != nil {
				t.Fatal(err)
			}
			if math.Abs(got-tt.want) > 1e-12*math.Max(1, math.Abs(tt.want)) {
				t.Errorf("got %v; want %v", got, tt.want)
			}
		})
	}
}

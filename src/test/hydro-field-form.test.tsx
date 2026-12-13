import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FieldMeasurementForm } from "@/components/hydro/FieldMeasurementForm";
import { fieldOutcome, type FieldMeasurement } from "@/lib/hydro/field-measurements";

afterEach(cleanup);
const m: FieldMeasurement = { plant_id: "a", measured_on: "2026-12-12", reference: "Field report", depth_m: 5, velocity_ms: 1.31, velocity_share_pct: 50, zone_width_m: 10, zone_length_m: 20, low_water_confirmed: false, duration_confirmed: false };
function submit() {
  const form = screen.getByRole("button", { name: /^Spara fältresultat$/ }).closest("form");
  if (!form) throw new Error("Missing measurement form");
  fireEvent.submit(form);
}
describe("field form rules", () => {
  it("saves a spot observation without falsely marking it as confirmed", () => {
    const save = vi.fn<(measurement: FieldMeasurement) => void>();
    render(<FieldMeasurementForm plantId="a" initial={m} saving={false} onSave={save} />);
    submit();
    expect(save).toHaveBeenCalledWith(m);
    expect(fieldOutcome(m)).toBe("unknown");
  });
  it("only includes confirmation when the operator explicitly checks both boxes", () => {
    const save = vi.fn<(measurement: FieldMeasurement) => void>();
    render(<FieldMeasurementForm plantId="a" initial={m} saving={false} onSave={save} />);
    fireEvent.click(screen.getByLabelText("Djupet är korrigerat till vattennivån som överskrids 95 % av tiden."));
    fireEvent.click(screen.getByLabelText("Tidsandel och driftlägen är styrkta med mätserie eller driftdata, inte en ögonblicksmätning."));
    submit();
    expect(save).toHaveBeenCalledWith({ ...m, low_water_confirmed: true, duration_confirmed: true });
    expect(fieldOutcome({ ...m, low_water_confirmed: true, duration_confirmed: true })).toBe("pass");
  });
  it("rejects missing inputs instead of coercing empty measurements into zero", () => {
    const save = vi.fn();
    render(<FieldMeasurementForm plantId="a" initial={undefined} saving={false} onSave={save} />);
    submit();
    expect(save).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
  it("prevents duplicate submission while saving", () => {
    render(<FieldMeasurementForm plantId="a" initial={m} saving={true} onSave={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Sparar fältresultat…" })).toBeDisabled();
  });
});

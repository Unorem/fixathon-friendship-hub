import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { measurementSchema, type FieldMeasurement } from "@/lib/hydro/field-measurements";
import { useLanguage } from "./LanguageProvider";

const numericFields = [
  { key: "depth_m", label: "Djup vid lågvatten (m)", max: 1000 },
  { key: "velocity_ms", label: "Djupmedelvärdesbildad hastighet (m/s)", max: 100 },
  { key: "velocity_share_pct", label: "Andel tid med hastighet > 1,3 m/s (%)", max: 100 },
  { key: "zone_width_m", label: "Sammanhängande zon: bredd (m)", max: 100000 },
  { key: "zone_length_m", label: "Sammanhängande zon: längd (m)", max: 100000 },
] as const;

export function FieldMeasurementForm({ plantId, initial, saving, onSave }: {
  plantId: string; initial: FieldMeasurement | undefined; saving: boolean; onSave: (m: FieldMeasurement) => void;
}) {
  const { t } = useLanguage();
  const [invalid, setInvalid] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const parsed = measurementSchema.safeParse({
      plant_id: plantId, measured_on: form.get("measured_on"), reference: form.get("reference"),
      ...Object.fromEntries(numericFields.map(({ key }) => [key, form.get(key) === "" ? undefined : Number(form.get(key))])),
      low_water_confirmed: form.get("low_water_confirmed") === "on",
      duration_confirmed: form.get("duration_confirmed") === "on",
    });
    setInvalid(!parsed.success);
    if (parsed.success) onSave(parsed.data);
  }
  return <form onSubmit={submit} className="space-y-3">
    <fieldset disabled={saving} className="space-y-3">
      <legend className="mb-2 text-sm font-semibold">{t("Fältmätning · observation")}</legend>
      <label className="block text-xs">{t("Mätdatum")}<Input name="measured_on" type="date" required defaultValue={initial?.measured_on} /></label>
      <label className="block text-xs">{t("Källreferens eller mätrapport")}<Input name="reference" required maxLength={1000} defaultValue={initial?.reference} /></label>
      <div className="grid grid-cols-2 gap-3">{numericFields.map(({ key, label, max }) => <label key={key} className="block text-xs">{t(label)}<Input name={key} type="number" required min={key.startsWith("zone_") ? 0.01 : 0} max={max} step="any" defaultValue={initial?.[key]} /></label>)}</div>
      <label className="flex items-start gap-2 text-xs"><input type="checkbox" name="low_water_confirmed" defaultChecked={initial?.low_water_confirmed} className="mt-0.5" />{t("Djupet är korrigerat till vattennivån som överskrids 95 % av tiden.")}</label>
      <label className="flex items-start gap-2 text-xs"><input type="checkbox" name="duration_confirmed" defaultChecked={initial?.duration_confirmed} className="mt-0.5" />{t("Tidsandel och driftlägen är styrkta med mätserie eller driftdata, inte en ögonblicksmätning.")}</label>
      <p className="text-xs text-muted-foreground">{t("Utan båda bekräftelserna visas otillräckligt underlag. Beslutsregeln är samma som i fältplanen: zon ≥ 10 × 20 m, djup ≥ 5 m och hastighet > 1,3 m/s under ≥ 50 % av tiden.")}</p>
      {invalid ? <p role="alert" className="text-sm text-destructive">{t("Kontrollera datum, källreferens och mätvärden.")}</p> : null}
      <Button type="submit">{t(saving ? "Sparar fältresultat…" : "Spara fältresultat")}</Button>
      <p className="text-xs text-muted-foreground">{t("Ett resultat per verk och person. Ny sparning ersätter ditt tidigare resultat för verket.")}</p>
    </fieldset>
  </form>;
}

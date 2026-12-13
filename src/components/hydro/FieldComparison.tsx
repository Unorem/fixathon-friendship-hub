import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { fieldComparison, fieldOutcomeLabels, type FieldMeasurement } from "@/lib/hydro/field-measurements";
import { readFieldMeasurements, saveFieldMeasurement } from "@/lib/hydro/field-measurements.functions";
import type { Plant } from "@/lib/hydro/types";
import { useLanguage } from "./LanguageProvider";
import { useFieldSession } from "./FieldSession";
import { FieldSignIn } from "./FieldSignIn";
import { FieldMeasurementForm } from "./FieldMeasurementForm";
import { Chip } from "./bits";

function SignedFieldComparison({ list, plants, userId }: { list: ReadonlyArray<Plant>; plants: ReadonlyArray<Plant>; userId: string }) {
  const { t, f } = useLanguage();
  const [search, setSearch] = useState("");
  const [plantId, setPlantId] = useState(list[0]?.id ?? plants[0]?.id ?? "");
  const [saved, setSaved] = useState(false);
  const [signOutError, setSignOutError] = useState(false);
  const client = useQueryClient();
  const read = useServerFn(readFieldMeasurements);
  const save = useServerFn(saveFieldMeasurement);
  const ids = useMemo(() => [...new Set([...list.map((p) => p.id), plantId].filter(Boolean))], [list, plantId]);
  const results = useQuery({
    queryKey: ["hydro-field", userId, ids],
    queryFn: async () => {
      const rows: FieldMeasurement[] = [];
      for (let i = 0; i < ids.length; i += 100) rows.push(...await read({ data: { plantIds: ids.slice(i, i + 100) } }));
      return rows;
    },
    staleTime: 30_000,
    retry: false,
  });
  const mutation = useMutation({ mutationFn: save, onSuccess: async () => {
    await client.invalidateQueries({ queryKey: ["hydro-field", userId] });
    setSaved(true);
  } });
  const comparison = fieldComparison(list, results.data ?? []);
  const selected = plants.find((p) => p.id === plantId);
  const options = plants.filter((p) => `${p.n} ${p.id} ${p.c}`.toLocaleLowerCase().includes(search.toLocaleLowerCase())).slice(0, 50);
  const initial = results.data?.find((m) => m.plant_id === plantId);
  async function signOut() {
    setSignOutError(false);
    await client.cancelQueries({ queryKey: ["hydro-field"] });
    client.removeQueries({ queryKey: ["hydro-field"] });
    const { error } = await supabase.auth.signOut();
    if (error) setSignOutError(true);
  }
  return <div className="space-y-4">
    <div className="flex items-center justify-between gap-3"><p className="text-xs text-muted-foreground">{t("Dina privata resultat · sparade i Lovable Cloud")}</p><Button type="button" variant="outline" size="sm" disabled={mutation.isPending} onClick={signOut}>{t("Logga ut")}</Button></div>
    {signOutError ? <p role="alert">{t("Utloggningen misslyckades. Försök igen.")}</p> : null}
    <div className="rounded-lg border border-border bg-muted p-3 text-sm space-y-2">
      <h3 className="font-semibold">{t("Prognos mot utfall · aktuellt urval")}</h3>
      {results.isPending ? <p role="status">{t("Laddar fältresultat…")}</p> : results.isError ? <><p role="alert">{t("Fältresultaten kunde inte laddas. Inga jämförelsetal visas.")}</p><Button type="button" variant="outline" onClick={() => results.refetch()}>{t("Försök igen")}</Button></> : <>
        {comparison.assessed ? <>
          <p><Chip kind="observation">{t("observation")}</Chip> {t("{{0}} av {{1}} undersökta verk uppfyller fältkriterierna.", [comparison.observed, comparison.assessed])}</p>
          <p><Chip kind="model">{t("modell")}</Chip> {t("För samma {{0}} verk: ≈ {{1}} förväntade träffar vid ×2.", [comparison.assessed, f(comparison.expected, 1)])}</p>
          <p>{t("Skillnad, observation minus modell: {{0}} träffar.", [f(comparison.observed - comparison.expected, 1)])}</p>
        </> : <p>{t("Inga fullständigt styrkta fältresultat i aktuellt urval.")}</p>}
        <p><Chip kind="unknown">{t("okänt")}</Chip> {t("{{0}} sparade resultat har otillräckligt underlag och ingår inte i jämförelsetalen.", [comparison.unknown])}</p>
        {comparison.rows.length ? <ul className="space-y-2 border-t border-border pt-2">{comparison.rows.map(({ plant, measurement, outcome }) => <li key={plant.id} className="text-xs"><b>{t(plant.n)}</b> · {measurement.measured_on}<br />{t(fieldOutcomeLabels[outcome])} · {t("Modell ×2: {{0}} %", [f(plant.p2 * 100, 1)])}<br /><span className="break-words text-muted-foreground">{measurement.reference}</span></li>)}</ul> : null}
      </>}
      <p className="text-xs text-muted-foreground">{t("Endast samma undersökta verk jämförs. Urvalet är inte slumpmässigt; resultatet bevisar inte modellens träffsäkerhet för övriga verk. Sannolikheter, rangordning och granskningsstatus ändras inte.")}</p>
    </div>
    <label className="block text-xs">{t("Sök verk för fältresultat")}<Input value={search} onChange={(e) => setSearch(e.target.value)} /></label>
    <label className="block text-xs">{t("Verk för fältresultat")}<select className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2 text-sm" value={plantId} disabled={mutation.isPending} onChange={(e) => { setPlantId(e.target.value); setSaved(false); mutation.reset(); }}>
      {selected && !options.some((p) => p.id === plantId) ? <option value={plantId}>{t(selected.n)} · {selected.c} · {selected.id}</option> : null}
      {options.map((p) => <option key={p.id} value={p.id}>{t(p.n)} · {p.c} · {p.id}</option>)}
    </select></label>
    <p className="text-xs text-muted-foreground">{t("Sökningen visar högst 50 verk. Den väljer inget verk på kartan och startar ingen AI-analys.")}</p>
    {selected && !list.some((p) => p.id === selected.id) ? <p className="text-xs">{t("Det valda verket ligger utanför aktuellt kandidat­urval. Resultatet sparas men ingår inte i jämförelsen ovan.")}</p> : null}
    {selected && results.isSuccess ? <FieldMeasurementForm key={`${userId}|${plantId}|${results.dataUpdatedAt}`} plantId={plantId} initial={initial} saving={mutation.isPending} onSave={(m) => { setSaved(false); mutation.mutate({ data: m }); }} /> : null}
    {mutation.isError ? <p role="alert" className="text-destructive">{t("Fältresultatet kunde inte sparas. Kontrollera datumet och försök igen; framtida mätdatum tillåts inte.")}</p> : null}
    {saved ? <p role="status" className="text-sm text-primary">{t("Fältresultatet är sparat.")}</p> : null}
  </div>;
}

export function FieldComparison({ list, plants }: { list: ReadonlyArray<Plant>; plants: ReadonlyArray<Plant> }) {
  const { t } = useLanguage();
  const userId = useFieldSession();
  const [open, setOpen] = useState(false);
  return <section className="border-b border-border px-5 py-3">
    <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button type="button" variant="outline" className="w-full">{t("Fältresultat · jämför med modellen")}</Button></DialogTrigger><DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl"><DialogHeader><DialogTitle>{t("Fältresultat · separat jämförelse")}</DialogTitle><DialogDescription>{t("Spara mätningar och jämför med modellens prognos. Ingen omkalibrering eller AI-körning.")}</DialogDescription></DialogHeader>
      {userId ? <SignedFieldComparison key={userId} userId={userId} list={list} plants={plants} /> : <FieldSignIn />}
    </DialogContent></Dialog>
  </section>;
}

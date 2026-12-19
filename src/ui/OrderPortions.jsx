import { useState } from "react";
import { calculateOrderTotal } from "../domain/pricing.js";
import { PaymentControls, ToggleSwitch } from "./OrderStatus";
import { buttonClass, inputClass, secondaryButtonClass } from "./ui";

function blankPortion() {
  return { key: crypto.randomUUID(), name: "", bagsOfTen: 0, bagsOfTwenty: 0 };
}

const bagFields = [[10, "bagsOfTen"], [20, "bagsOfTwenty"]];

export default function OrderPortions({ buyer, onUpdate, disabled }) {
  const [draft, setDraft] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const portions = buyer.portions ?? [];
  const availableBags = buyer.bagsOfTen + buyer.bagsOfTwenty;

  async function save(patch, showError = true) {
    setError("");
    setIsSaving(true);
    try {
      await onUpdate(patch);
      setDraft(null);
    } catch (error) {
      if (showError) setError(String(error.message ?? error));
      throw error;
    } finally {
      setIsSaving(false);
    }
  }

  const remaining = {
    name: buyer.buyerName.trim() || "Comprador principal",
    bagsOfTen: buyer.bagsOfTen - (draft ?? []).reduce((sum, part) => sum + part.bagsOfTen, 0),
    bagsOfTwenty: buyer.bagsOfTwenty - (draft ?? []).reduce((sum, part) => sum + part.bagsOfTwenty, 0),
  };
  const hasRemainingBags = remaining.bagsOfTen + remaining.bagsOfTwenty > 0;
  const allocation = [...(hasRemainingBags ? [remaining] : []), ...(draft ?? [])];
  const valid = remaining.bagsOfTen >= 0 && remaining.bagsOfTwenty >= 0 && allocation.length >= 2 &&
    allocation.every((part) => part.name.trim() && part.bagsOfTen + part.bagsOfTwenty > 0);

  function changePart(key, patch) {
    setDraft((current) => current.map((part) => part.key === key ? { ...part, ...patch } : part));
  }

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 p-4 sm:p-5">
      <h3 className="font-semibold">{portions.length ? "Partes del pedido" : "Dividir pedido"}</h3>
      {portions.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {portions.map((part) => (
            <section key={part.id} aria-label={part.name} className="space-y-4 rounded-xl border border-slate-200 p-4">
              <div>
                <h4 className="break-words font-semibold">{part.name}</h4>
                <p className="text-sm text-slate-600">
                  {part.bagsOfTen} × 10 kg · {part.bagsOfTwenty} × 20 kg · {calculateOrderTotal(part.bagsOfTen, part.bagsOfTwenty)} €
                </p>
              </div>
              <ToggleSwitch
                label="Naranjas recogidas"
                checked={Boolean(part.orangesPicked)}
                disabled={isSaving}
                onChange={(orangesPicked) => save({ portionId: part.id, orangesPicked }).catch(() => {})}
              />
              <PaymentControls
                order={part}
                disabled={isSaving}
                onUpdate={(patch) => save({ portionId: part.id, ...patch }, false)}
              />
            </section>
          ))}
        </div>
      ) : draft ? (
        <form className="space-y-3" onSubmit={(event) => {
          event.preventDefault();
          if (!valid || disabled || isSaving) return;
          void save({ portions: allocation }).catch(() => {});
        }}>
          <fieldset className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-[2fr_1fr_1fr]">
            <legend className="px-1 text-sm font-medium">Comprador principal</legend>
            <label className="text-sm">
              A nombre de
              <input readOnly className={inputClass} value={remaining.name} />
            </label>
            {bagFields.map(([weight, field]) => (
              <label key={field} className="text-sm">
                Bolsas de {weight} kg restantes
                <input readOnly className={inputClass} value={remaining[field]} />
              </label>
            ))}
          </fieldset>
          {!hasRemainingBags && draft.length === 1 ? (
            <p className="text-sm text-slate-600">Reparte las bolsas entre al menos dos partes para guardar la división.</p>
          ) : null}
          {buyer.orangesPicked || buyer.orangesPaid ? (
            <p className="text-sm text-slate-600">Cada parte hereda el estado de recogida y pago del pedido.</p>
          ) : null}
          {draft.map((part, index) => (
            <fieldset key={part.key} disabled={disabled || isSaving} className="grid gap-2 rounded-xl border border-slate-200 p-3 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end">
              <legend className="px-1 text-sm font-medium">Parte {index + 1}</legend>
              <label className="text-sm">
                A nombre de
                <input required className={inputClass} value={part.name} onChange={(event) => changePart(part.key, { name: event.target.value })} />
              </label>
              {bagFields.map(([weight, field]) => {
                const max = remaining[field] + part[field];
                return (
                  <label key={field} className="text-sm">
                    Bolsas de {weight} kg
                    <input type="number" min="0" max={max} step="1" className={inputClass} value={part[field]}
                      onChange={(event) => {
                        const count = Math.trunc(Number(event.target.value) || 0);
                        changePart(part.key, { [field]: Math.max(0, Math.min(max, count)) });
                      }} />
                  </label>
                );
              })}
              <button type="button" className={secondaryButtonClass} onClick={() => setDraft(draft.filter((row) => row.key !== part.key))}>
                Quitar
              </button>
            </fieldset>
          ))}
          <div className="flex flex-wrap gap-2">
            {draft.length < availableBags ? (
              <button type="button" className={secondaryButtonClass} disabled={disabled || isSaving} onClick={() => setDraft([...draft, blankPortion()])}>
                Añadir parte
              </button>
            ) : null}
            <button type="button" className={secondaryButtonClass} disabled={isSaving} onClick={() => { setDraft(null); setError(""); }}>
              Cancelar
            </button>
            <button type="submit" className={buttonClass} disabled={!valid || disabled || isSaving}>
              {isSaving ? "Guardando…" : "Guardar división"}
            </button>
          </div>
        </form>
      ) : (
        <button type="button" className={buttonClass} disabled={disabled || availableBags < 2}
          onClick={() => setDraft([blankPortion()])}>
          Dividir pedido
        </button>
      )}
      {!portions.length && availableBags < 2 ? (
        <p className="text-sm text-slate-600">Se necesitan al menos dos bolsas para dividir un pedido.</p>
      ) : null}
      {!portions.length && availableBags >= 2 && disabled ? (
        <p className="text-sm text-slate-600">Guarda los cambios del pedido antes de dividirlo.</p>
      ) : null}
      {error ? <p role="alert" className="break-words text-sm text-rose-700">{error}</p> : null}
    </section>
  );
}

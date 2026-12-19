import { useId, useRef, useState } from "react";
import { secondaryButtonClass } from "./ui";

export function ToggleSwitch({
  checked,
  onChange,
  disabled = false,
  label,
  description,
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="text-sm font-medium text-slate-900">{label}</div>
        {description ? (
          <div className="mt-0.5 text-xs text-slate-500">{description}</div>
        ) : null}
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={[
          "relative inline-flex h-9 w-16 shrink-0 items-center rounded-full border transition",
          "focus:outline-none focus:ring-2 focus:ring-brand-500/20",
          disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer",
          checked
            ? "bg-brand-500 border-brand-600"
            : "bg-slate-200 border-slate-300",
        ].join(" ")}
      >
        <span
          className={[
            "inline-block h-7 w-7 transform rounded-full bg-white shadow-sm transition",
            checked ? "translate-x-8" : "translate-x-1",
          ].join(" ")}
        />
      </button>
    </div>
  );
}

function SegmentedToggle({
  leftLabel,
  rightLabel,
  value,
  onChange,
  disabled = false,
  label,
  helper,
}) {
  function optionButton(optionValue, optionLabel) {
    const isActive = value === optionValue;

    return (
      <button
        type="button"
        disabled={disabled}
        aria-pressed={isActive}
        onClick={() => onChange(optionValue)}
        className={[
          "flex-1 sm:flex-none px-4 py-2 rounded-xl text-sm font-medium transition",
          "focus:outline-none focus:ring-2 focus:ring-brand-500/20",
          disabled ? "cursor-not-allowed" : "cursor-pointer",
          isActive
            ? "bg-brand-500 text-white shadow-sm"
            : "text-slate-700 hover:bg-white",
        ].join(" ")}
      >
        {optionLabel}
      </button>
    );
  }

  return (
    <div className="space-y-2">
      <div>
        <div className="text-sm font-medium text-slate-900">{label}</div>
        {helper ? (
          <div className="mt-0.5 text-xs text-slate-500">{helper}</div>
        ) : null}
      </div>

      <div
        className={[
          "flex w-full sm:w-auto gap-1 rounded-2xl border border-slate-200 bg-slate-50 p-1",
          disabled ? "opacity-60" : "",
        ].join(" ")}
      >
        {optionButton("left", leftLabel)}
        {optionButton("right", rightLabel)}
      </div>
    </div>
  );
}

export function PaymentControls({ order, onUpdate, disabled = false }) {
  const titleId = useId();
  const [isSavingPayment, setIsSavingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const paymentDialogRef = useRef(null);

  async function savePayment(patch) {
    setPaymentError("");
    setIsSavingPayment(true);
    try {
      await onUpdate(patch);
    } catch {
      setPaymentError("No se pudo guardar el cambio de pago. Inténtalo de nuevo.");
    } finally {
      setIsSavingPayment(false);
    }
  }

  function choosePaymentMethod(paidMethod) {
    paymentDialogRef.current.close();
    void savePayment({ orangesPaid: true, paidMethod });
  }

  const paidMethodValue =
    order.paidMethod === "cash" ? "left" :
    order.paidMethod === "bizum" ? "right" : null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
      <ToggleSwitch
        checked={order.orangesPaid}
        disabled={disabled || isSavingPayment}
        onChange={(nextValue) => {
          if (nextValue) {
            setPaymentError("");
            paymentDialogRef.current.showModal();
          } else {
            void savePayment({ orangesPaid: false, paidMethod: null });
          }
        }}
        label="Naranjas pagadas"
        description="Marca si el pedido ya está pagado"
      />

      <SegmentedToggle
        label="Método de pago"
        helper={
          order.orangesPaid
            ? "Elige cómo se ha realizado el pago"
            : "Márcalo como pagado para seleccionar un método"
        }
        leftLabel="Efectivo"
        rightLabel="Bizum"
        value={paidMethodValue}
        disabled={!order.orangesPaid || disabled || isSavingPayment}
        onChange={(next) =>
          savePayment({
            paidMethod: next === "left" ? "cash" : "bizum",
          })
        }
      />
      {paymentError ? (
        <p role="alert" className="text-sm text-rose-700">{paymentError}</p>
      ) : null}

      <dialog
        ref={paymentDialogRef}
        aria-labelledby={titleId}
        className="m-auto w-11/12 max-w-sm rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-lg backdrop:bg-slate-900/40"
      >
        <h3 id={titleId} className="font-semibold">
          Elige el método de pago
        </h3>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" className={secondaryButtonClass} onClick={() => choosePaymentMethod("cash")}>
            Efectivo
          </button>
          <button type="button" className={secondaryButtonClass} onClick={() => choosePaymentMethod("bizum")}>
            Bizum
          </button>
        </div>
        <button type="button" className={`${secondaryButtonClass} mt-4`} onClick={() => paymentDialogRef.current.close()}>
          Cancelar
        </button>
      </dialog>
    </div>
  );
}

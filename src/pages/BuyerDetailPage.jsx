import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { calculateOrderTotal } from "../domain/pricing.js";
import { bagPricesEuros } from "../pricing.config.js";
import { PaymentControls, ToggleSwitch } from "../ui/OrderStatus";
import OrderPortions from "../ui/OrderPortions";
import { orderProgress } from "../domain/orderProgress.js";
import { useBuyers } from "../state/useBuyers";
import {
  buttonClass,
  dangerButtonClass,
  inputClass,
  secondaryButtonClass,
} from "../ui/ui";

function StatusPill({ ok, labelOk, labelNo }) {
  return (
    <span
      className={[
        "inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border",
        ok
          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
          : "bg-slate-50 text-slate-600 border-slate-200",
      ].join(" ")}
    >
      {ok ? labelOk : labelNo}
    </span>
  );
}

export default function BuyerDetailPage() {
  const { buyerId } = useParams();
  const navigate = useNavigate();
  const {
    buyersById,
    updateBuyer,
    removeBuyer,
    refresh,
    isLoading,
    loadError,
  } = useBuyers();

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const buyer = useMemo(() => buyersById.get(buyerId), [buyersById, buyerId]);

  const [buyerName, setBuyerName] = useState("");
  const [bagsOfTen, setBagsOfTen] = useState(0);
  const [bagsOfTwenty, setBagsOfTwenty] = useState(0);
  const [isSaving, setIsSaving] = useState(false);

  const savedName = buyer?.buyerName ?? "";
  const savedBagsOfTen = Number(buyer?.bagsOfTen ?? 0);
  const savedBagsOfTwenty = Number(buyer?.bagsOfTwenty ?? 0);

  useEffect(() => {
    setBuyerName(savedName);
    setBagsOfTen(savedBagsOfTen);
    setBagsOfTwenty(savedBagsOfTwenty);
  }, [buyerId, savedName, savedBagsOfTen, savedBagsOfTwenty]);

  if (loadError) {
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-800 text-sm">
          Error al cargar: {String(loadError.message ?? loadError)}
        </div>
        <Link className="text-sm text-slate-700 hover:underline" to="/">
          Volver a la lista
        </Link>
      </div>
    );
  }

  if (!buyer) {
    return (
      <div className="space-y-2">
        <p className="text-slate-700">
          {isLoading ? "Cargando…" : "Comprador no encontrado."}
        </p>
        <Link className="text-sm text-slate-700 hover:underline" to="/">
          Volver a la lista
        </Link>
      </div>
    );
  }

  const totalPrice = calculateOrderTotal(bagsOfTen, bagsOfTwenty);
  const isSplit = Boolean(buyer.portions?.length);
  const progress = orderProgress(buyer);

  async function saveEdits() {
    setIsSaving(true);
    try {
      await updateBuyer(buyer.id, {
        buyerName: buyerName.trim(),
        bagsOfTen: Number(bagsOfTen) || 0,
        bagsOfTwenty: Number(bagsOfTwenty) || 0,
      });
    } finally {
      setIsSaving(false);
    }
  }

  const hasUnsavedChanges =
    buyerName !== (buyer.buyerName ?? "") ||
    Number(bagsOfTen) !== Number(buyer.bagsOfTen ?? 0) ||
    Number(bagsOfTwenty) !== Number(buyer.bagsOfTwenty ?? 0);

  const paymentMethodLabel =
    buyer.paidMethod === "cash" ? "Efectivo" :
    buyer.paidMethod === "bizum" ? "Bizum" : "Método sin indicar";


  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            {buyer.buyerName || "(no name)"}
          </h2>
          <div className="mt-2 flex flex-wrap gap-2">
            <StatusPill
              ok={progress.allPicked}
              labelOk="Recogido"
              labelNo={isSplit ? `${progress.pickedKilos}/${savedBagsOfTen * 10 + savedBagsOfTwenty * 20} kg recogidos` : "No recogido"}
            />
            <StatusPill ok={progress.allPaid} labelOk="Pagado"
              labelNo={isSplit ? `${progress.paid}/${progress.paid + progress.unpaid} € cobrados` : "No pagado"} />
            {!isSplit && buyer.orangesPaid ? (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border bg-brand-50 text-brand-700 border-brand-200">
                {paymentMethodLabel}
              </span>
            ) : null}
          </div>
        </div>

        <Link className="text-sm text-slate-700 hover:underline" to="/">
          Volver a la lista
        </Link>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Bolsas de 10
          </div>
          <div className="mt-1 text-2xl font-semibold">{bagsOfTen}</div>
          <div className="mt-1 text-sm text-slate-600">{bagPricesEuros[10]} € cada una</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Bolsas de 20
          </div>
          <div className="mt-1 text-2xl font-semibold">{bagsOfTwenty}</div>
          <div className="mt-1 text-sm text-slate-600">{bagPricesEuros[20]} € cada una</div>
        </div>

        <div className="rounded-2xl border border-brand-200 bg-brand-500 p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-white">
            Total
          </div>
          <div className="mt-1 text-2xl font-semibold text-white">€{totalPrice}</div>
          <div className="mt-1 text-sm text-white">
            Calculado a partir del número de bolsas
          </div>
        </div>
      </div>

      {/* Edit card */}
      <div className="rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm font-semibold text-slate-900">
            Detalles del pedido
          </div>
          {hasUnsavedChanges ? (
            <span className="text-xs font-medium rounded-full border border-brand-200 bg-brand-50 text-brand-700 px-2 py-1">
              Cambios sin guardar
            </span>
          ) : null}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-1">
            <label className="block text-sm font-medium text-slate-700">
              Nombre del comprador
            </label>
            <input
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              className={`${inputClass} mt-1`}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Bolsas de 10 ({bagPricesEuros[10]} €)
            </label>
            <input
              type="number"
              min="0"
              value={bagsOfTen}
              disabled={isSplit}
              onChange={(e) => setBagsOfTen(e.target.value)}
              className={`${inputClass} mt-1`}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Bolsas de 20 ({bagPricesEuros[20]} €)
            </label>
            <input
              type="number"
              min="0"
              value={bagsOfTwenty}
              disabled={isSplit}
              onChange={(e) => setBagsOfTwenty(e.target.value)}
              className={`${inputClass} mt-1`}
            />
          </div>
        </div>

        {/* Status switches */}
        {!isSplit ? <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <ToggleSwitch
              checked={buyer.orangesPicked}
              onChange={(nextValue) =>
                updateBuyer(buyer.id, { orangesPicked: nextValue })
              }
              label="Naranjas recogidas"
              description="Marca si el pedido ya se ha recogido"
            />
          </div>

          <PaymentControls order={buyer} onUpdate={(patch) => updateBuyer(buyer.id, patch)} />
        </div> : null}

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="text-xs text-slate-500">
            {isSplit
              ? "Las cantidades quedan fijadas al dividir el pedido. La recogida y el pago se gestionan por parte."
              : "Los cambios de estado se guardan al momento. Los detalles del pedido requieren guardar."}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              className={secondaryButtonClass}
              onClick={() => {
                setBuyerName(buyer.buyerName ?? "");
                setBagsOfTen(Number(buyer.bagsOfTen ?? 0));
                setBagsOfTwenty(Number(buyer.bagsOfTwenty ?? 0));
              }}
              disabled={!hasUnsavedChanges || isSaving}
            >
              Restablecer
            </button>

            <button
              type="button"
              className={buttonClass}
              onClick={saveEdits}
              disabled={!hasUnsavedChanges || isSaving}
            >
              {isSaving ? "Guardando…" : "Guardar"}
            </button>
          </div>
        </div>
      </div>

      <OrderPortions key={buyer.id} buyer={buyer} disabled={hasUnsavedChanges || isSaving}
        onUpdate={(patch) => updateBuyer(buyer.id, patch)} />

      {/* Danger zone */}
      <div className="flex justify-end">
        <button
          type="button"
          className={dangerButtonClass}
          onClick={async () => {
            await removeBuyer(buyer.id);
            navigate("/");
          }}
        >
          Borrar comprador
        </button>
      </div>
    </div>
  );
}

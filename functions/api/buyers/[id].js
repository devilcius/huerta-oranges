import { insertPortions, validatePortions } from "../../_shared/orderPortions.js";

export async function onRequest(context) {
  const { request, env, params } = context;
  const buyerId = String(params.id);

  if (request.method === "PATCH") {
    const body = await request.json();

    if (body.portions !== undefined) {
      const portions = validatePortions(body.portions);
      if (!portions) {
        return json({ error: "Indica un nombre y al menos una bolsa en cada parte." }, 400);
      }

      const result = await insertPortions(env.DB, buyerId, portions, true).run();
      if (!result.meta.changes) {
        return json({ error: "El pedido ya está dividido o las bolsas no coinciden." }, 409);
      }
      return new Response(null, { status: 204 });
    }

    // Optional patch fields
    const patchBuyerName = body.buyerName != null ? String(body.buyerName).trim() : null;
    const patchBagsOfTen = body.bagsOfTen != null ? clampNonNegativeInteger(body.bagsOfTen) : null;
    const patchBagsOfTwenty = body.bagsOfTwenty != null ? clampNonNegativeInteger(body.bagsOfTwenty) : null;

    const patchPicked = body.orangesPicked != null ? (body.orangesPicked ? 1 : 0) : null;
    const patchPaid = body.orangesPaid != null ? (body.orangesPaid ? 1 : 0) : null;

    const patchPaidMethod = normalizePaidMethod(body.paidMethod);

    if (patchPaid === 1 && patchPaidMethod === null) {
      return json({ error: "Elige Efectivo o Bizum para marcar el pedido como pagado." }, 400);
    }

    if (body.paidMethod != null && patchPaidMethod === null) {
      return json({ error: "El método de pago debe ser Efectivo o Bizum." }, 400);
    }

    if (body.portionId !== undefined) {
      const result = await env.DB.prepare(`
        UPDATE order_portions SET
          oranges_picked = COALESCE(?3, oranges_picked),
          oranges_paid = COALESCE(?4, oranges_paid),
          paid_method = CASE
            WHEN ?4 = 0 THEN NULL
            WHEN COALESCE(?4, oranges_paid) = 1 THEN COALESCE(?5, paid_method)
          END
        WHERE buyer_id = ?1 AND id = ?2
      `).bind(buyerId, body.portionId, patchPicked, patchPaid, patchPaidMethod).run();
      return result.meta.changes
        ? new Response(null, { status: 204 })
        : json({ error: "No se encontró la parte del pedido." }, 404);
    }

    const result = await env.DB.prepare(
      `
      UPDATE buyers SET
        buyer_name      = COALESCE(?2, buyer_name),
        bags_of_ten     = COALESCE(?3, bags_of_ten),
        bags_of_twenty  = COALESCE(?4, bags_of_twenty),
        oranges_picked  = COALESCE(?5, oranges_picked),
        oranges_paid    = COALESCE(?6, oranges_paid),
        paid_method     = CASE
          WHEN ?6 = 0 THEN NULL
          WHEN COALESCE(?6, oranges_paid) = 1 THEN COALESCE(?7, paid_method)
          ELSE paid_method
        END
      WHERE id = ?1
        AND (
          NOT EXISTS (SELECT 1 FROM order_portions WHERE buyer_id = buyers.id)
          OR ((?3 IS NULL OR ?3 = bags_of_ten) AND (?4 IS NULL OR ?4 = bags_of_twenty)
            AND ?5 IS NULL AND ?6 IS NULL AND ?7 IS NULL)
        )
      `
    )
      .bind(buyerId, patchBuyerName, patchBagsOfTen, patchBagsOfTwenty, patchPicked, patchPaid, patchPaidMethod)
      .run();

    const row = await env.DB.prepare(
      `
      SELECT
        id,
        buyer_name as buyerName,
        bags_of_ten as bagsOfTen,
        bags_of_twenty as bagsOfTwenty,
        oranges_picked as orangesPicked,
        oranges_paid as orangesPaid,
        paid_method as paidMethod,
        created_at_iso as createdAtIso
      FROM buyers
      WHERE id = ?1
      `
    )
      .bind(buyerId)
      .first();

    if (!row) return new Response("Not Found", { status: 404 });
    if (!result.meta.changes) {
      return json({ error: "Gestiona las bolsas y el estado de este pedido en sus partes." }, 409);
    }
    return json(row);
  }

  if (request.method === "DELETE") {
    await env.DB.prepare(`DELETE FROM buyers WHERE id = ?1`).bind(buyerId).run();
    return new Response(null, { status: 204 });
  }

  return new Response("Method Not Allowed", { status: 405 });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function clampNonNegativeInteger(value) {
  const numberValue = Number(value);
  if (!Number.isFinite(numberValue)) return 0;
  return Math.max(0, Math.trunc(numberValue));
}

function normalizePaidMethod(value) {
  const normalized = String(value ?? "").trim().toLowerCase();
  if (normalized === "cash") return "cash";
  if (normalized === "bizum") return "bizum";

  return null;
}


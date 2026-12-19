export function validatePortions(portions) {
  if (!Array.isArray(portions) || portions.length < 2) return null;

  const result = [];
  for (const portion of portions) {
    const name = typeof portion?.name === "string" ? portion.name.trim() : "";
    const { bagsOfTen, bagsOfTwenty } = portion ?? {};
    if (!name || !Number.isSafeInteger(bagsOfTen) || !Number.isSafeInteger(bagsOfTwenty) ||
        bagsOfTen < 0 || bagsOfTwenty < 0 || bagsOfTen + bagsOfTwenty < 1) return null;

    const orangesPaid = portion.orangesPaid === true;
    result.push({
      id: crypto.randomUUID(),
      name,
      bagsOfTen,
      bagsOfTwenty,
      orangesPicked: portion.orangesPicked === true,
      orangesPaid,
      paidMethod: orangesPaid && ["cash", "bizum"].includes(portion.paidMethod)
        ? portion.paidMethod : null,
    });
  }
  return result;
}

export function sumPortionBags(portions, field) {
  return portions.reduce((sum, portion) => sum + portion[field], 0);
}

export function insertPortions(db, buyerId, portions, inheritStatus = false) {
  // Compare the allocation and read the original status in the same write.
  return db.prepare(`
    INSERT INTO order_portions
      (id, buyer_id, name, bags_of_ten, bags_of_twenty, oranges_picked, oranges_paid, paid_method)
    SELECT p.value ->> 'id', b.id, p.value ->> 'name',
      p.value ->> 'bagsOfTen', p.value ->> 'bagsOfTwenty',
      CASE WHEN ?3 THEN b.oranges_picked ELSE p.value ->> 'orangesPicked' END,
      CASE WHEN ?3 THEN b.oranges_paid ELSE p.value ->> 'orangesPaid' END,
      CASE WHEN ?3 THEN
        CASE WHEN b.oranges_paid = 1 AND b.paid_method IN ('cash', 'bizum') THEN b.paid_method END
      ELSE p.value ->> 'paidMethod' END
    FROM buyers b CROSS JOIN json_each(?2) p
    WHERE b.id = ?1 AND b.bags_of_ten = ?4 AND b.bags_of_twenty = ?5
      AND NOT EXISTS (SELECT 1 FROM order_portions WHERE buyer_id = b.id)
  `).bind(
    buyerId, JSON.stringify(portions), Number(inheritStatus),
    sumPortionBags(portions, "bagsOfTen"), sumPortionBags(portions, "bagsOfTwenty")
  );
}

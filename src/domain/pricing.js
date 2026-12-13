import { bagPricesEuros } from "../pricing.config.js";

export function calculateOrderTotal(bagsOfTen, bagsOfTwenty) {
  return (
    (Number(bagsOfTen) || 0) * bagPricesEuros[10] +
    (Number(bagsOfTwenty) || 0) * bagPricesEuros[20]
  );
}

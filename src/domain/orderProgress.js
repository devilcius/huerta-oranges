import { calculateOrderTotal } from "./pricing.js";

export function orderProgress(buyer) {
  const portions = buyer.portions?.length ? buyer.portions : [buyer];
  const progress = {
    allPicked: true,
    allPaid: true,
    pickedKilos: 0,
    paid: 0,
    unpaid: 0,
    paidCash: 0,
    paidBizum: 0,
  };

  for (const portion of portions) {
    const total = calculateOrderTotal(portion.bagsOfTen, portion.bagsOfTwenty);
    if (portion.orangesPicked) {
      progress.pickedKilos += portion.bagsOfTen * 10 + portion.bagsOfTwenty * 20;
    } else {
      progress.allPicked = false;
    }

    if (portion.orangesPaid) {
      progress.paid += total;
      if (portion.paidMethod === "cash") progress.paidCash += total;
      if (portion.paidMethod === "bizum") progress.paidBizum += total;
    } else {
      progress.allPaid = false;
      progress.unpaid += total;
    }
  }
  return progress;
}

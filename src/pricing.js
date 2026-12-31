export const SERVICE_PRICES = {
  wash: 15000,
  wash_dry: 20000,
  wash_iron: 30000,
};

export const BULK_DISCOUNT_MIN_KG = 5;
export const BULK_DISCOUNT_RATE = 0.1;
export const EXPRESS_SURCHARGE_RATE = 0.3;

export function calculateOrderTotal(service, weight, express = false) {
  const unitPrice = SERVICE_PRICES[service] || 0;
  const numericWeight = Number(weight);
  if (!(unitPrice > 0 && Number.isFinite(numericWeight) && numericWeight > 0)) return 0;

  let total = unitPrice * numericWeight;
  if (numericWeight >= BULK_DISCOUNT_MIN_KG) {
    total = total * (1 - BULK_DISCOUNT_RATE);
  }
  if (express === true) {
    total = total * (1 + EXPRESS_SURCHARGE_RATE);
  }
  return Math.round(total);
}

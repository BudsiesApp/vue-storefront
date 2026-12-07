/** Convert a decimal number's string representation to an exact fraction. */
function fraction (value: number): [bigint, bigint] {
  const [mantissa, exponent = '0'] = String(value).split('e');
  const [whole, decimal = ''] = mantissa.split('.');
  const scale = decimal.length - Number(exponent);
  const digits = BigInt(whole + decimal);
  return scale >= 0
    ? [digits, BigInt(10) ** BigInt(scale)]
    : [digits * BigInt(10) ** BigInt(-scale), BigInt(1)];
}

function ceilDivide (numerator: bigint, denominator: bigint): number {
  return Number((numerator + denominator - BigInt(1)) / denominator);
}

export function constructorTax (items: number, shipping: number, goodsRate: number, shippingRate: number): number {
  const [goodsNumerator, goodsDenominator] = fraction(goodsRate);
  const [shippingNumerator, shippingDenominator] = fraction(shippingRate);
  return ceilDivide(
    BigInt(items) * goodsNumerator * shippingDenominator + BigInt(shipping) * shippingNumerator * goodsDenominator,
    BigInt(100) * goodsDenominator * shippingDenominator
  );
}

export function wholeUnit (price: number): number {
  return Math.ceil(Math.round(price * 100) / 100);
}

const FIAT_FRACTION_DIGITS = 2;
// Below one cent, two decimals round a live coin to "$0.00", which reads as zero.
const SUB_CENT_THRESHOLD = 0.01;
const SUB_CENT_SIGNIFICANT_DIGITS = 4;

export function formatAssetPrice(price: number | undefined): string {
  if (price === undefined) return '$—';
  const options: Intl.NumberFormatOptions = price !== 0 && Math.abs(price) < SUB_CENT_THRESHOLD
    ? { maximumSignificantDigits: SUB_CENT_SIGNIFICANT_DIGITS }
    : { minimumFractionDigits: FIAT_FRACTION_DIGITS, maximumFractionDigits: FIAT_FRACTION_DIGITS };
  return `$${price.toLocaleString('en-US', options)}`;
}

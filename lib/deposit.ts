/** Compute Stripe online amount vs remainder to pay on-site. */
export function computeDepositAmounts(
  totalPrice: number,
  depositEnabled?: boolean | null,
  depositPercent?: number | null,
): {
  totalPrice: number;
  useDeposit: boolean;
  depositPercent: number | null;
  onlineAmount: number;
  onSiteAmount: number;
} {
  const pct = Number(depositPercent);
  const useDeposit =
    depositEnabled === true &&
    !Number.isNaN(pct) &&
    pct >= 10 &&
    pct < 100;

  const onlineAmount = useDeposit
    ? Math.round(totalPrice * pct) / 100
    : totalPrice;

  const onSiteAmount = useDeposit
    ? Math.round((totalPrice - onlineAmount) * 100) / 100
    : 0;

  return {
    totalPrice,
    useDeposit,
    depositPercent: useDeposit ? pct : null,
    onlineAmount,
    onSiteAmount,
  };
}

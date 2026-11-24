export default function StockStatus({
  quantity,
}: {
  quantity: number | null | undefined;
}) {
  return (
    <span className="pw-stock-status">
      {quantity == null
        ? "Stock unavailable"
        : quantity > 0
          ? `${quantity} in stock`
          : "Out of stock"}
    </span>
  );
}

export function money(value) {
  return `S/ ${Number(value || 0).toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function fallbackImage(name = "Producto") {
  const label = encodeURIComponent(name.slice(0, 28));
  return `https://placehold.co/600x450/f5f7fb/1f2937?text=${label}`;
}

export function getDiscountPercent(product) {
  if (!product) return 0;
  const regular = Number(product.regularPrice || product.salePrice);
  const sale = Number(product.salePrice);
  if (Number(product.discountPercent) > 0) return Number(product.discountPercent);
  if (regular > sale && regular > 0) return Math.round(((regular - sale) / regular) * 100);
  return 0;
}

export function sortAvailableFirst(list, comparator) {
  return [...list].sort((a, b) => {
    const stockDiff = (b.stock > 0 ? 1 : 0) - (a.stock > 0 ? 1 : 0);
    if (stockDiff !== 0) return stockDiff;
    return comparator ? comparator(a, b) : 0;
  });
}

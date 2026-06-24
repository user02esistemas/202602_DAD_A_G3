export function money(value) {
  return `S/ ${Number(value || 0).toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function fallbackImage(name = "Producto") {
  const label = encodeURIComponent(name.slice(0, 28));
  return `https://placehold.co/600x450/f5f7fb/1f2937?text=${label}`;
}

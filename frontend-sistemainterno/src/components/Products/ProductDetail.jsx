import { useState, useEffect } from "react";
import { ArrowLeft, Barcode, CheckCircle2, Edit3, Plus, Trash2, Truck } from "lucide-react";
import { getImageUrl } from "@/utils/imageUrl";
import {
  getUnitsByProduct,
  registerProductUnits,
  updateUnitStatus,
} from "@/services/productUnitService";

const UNIT_STATUS_STYLES = {
  DISPONIBLE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  VENDIDO: "bg-blue-50 text-blue-700 border-blue-200",
  DEVUELTO: "bg-amber-50 text-amber-800 border-amber-200",
  EN_GARANTIA_PROVEEDOR: "bg-purple-50 text-purple-700 border-purple-200",
  DANADO: "bg-rose-50 text-rose-700 border-rose-200",
};

function ProductDetail({
  product,
  onBack,
  onEdit,
  onActivate,
  onDeactivate,
  onRefreshProduct,
}) {
  const [activeImage, setActiveImage] = useState(product.imageUrl);
  const [units, setUnits] = useState([]);
  const [loadingUnits, setLoadingUnits] = useState(false);
  const [serialInput, setSerialInput] = useState("");
  const [increaseStock, setIncreaseStock] = useState(false);
  const [unitNotes, setUnitNotes] = useState("");
  const [unitError, setUnitError] = useState("");
  const [unitSuccess, setUnitSuccess] = useState("");
  const [savingUnits, setSavingUnits] = useState(false);

  const loadUnits = async () => {
    setLoadingUnits(true);
    try {
      const data = await getUnitsByProduct(product.id);
      setUnits(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingUnits(false);
    }
  };

  useEffect(() => {
    setActiveImage(product.imageUrl);
    loadUnits();
  }, [product]);

  const handleRegisterUnits = async (e) => {
    e.preventDefault();
    const list = serialInput
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (list.length === 0) {
      setUnitError("Ingresa al menos un número de serie.");
      return;
    }
    setSavingUnits(true);
    setUnitError("");
    setUnitSuccess("");
    try {
      await registerProductUnits(product.id, {
        serialNumbers: list,
        notes: unitNotes.trim() || null,
        increaseStock,
      });
      setSerialInput("");
      setUnitNotes("");
      setUnitSuccess(`${list.length} unidad(es) registrada(s) con su número de serie.`);
      await loadUnits();
      onRefreshProduct?.();
    } catch (err) {
      setUnitError(err?.response?.data?.message || "No se pudieron registrar las series.");
    } finally {
      setSavingUnits(false);
    }
  };

  const handleGenerateMissingSerials = () => {
    const missing = Math.max(1, (product.stock || 0) - units.filter((u) => u.status === "DISPONIBLE").length);
    const prefix = `SN-${product.id}`;
    const stamp = Date.now().toString().slice(-4);
    const generated = Array.from({ length: missing }, (_, idx) => `${prefix}-${stamp}${String(idx + 1).padStart(2, "0")}`);
    setSerialInput(generated.join("\n"));
    setIncreaseStock(false);
  };

  const handleStatusChange = async (unitId, newStatus) => {
    setUnitError("");
    setUnitSuccess("");
    try {
      await updateUnitStatus(unitId, newStatus);
      await loadUnits();
      onRefreshProduct?.();
    } catch (err) {
      setUnitError(err?.response?.data?.message || "No se pudo cambiar el estado de la unidad.");
    }
  };
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <ArrowLeft size={18} />
          Volver a la tabla
        </button>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={() => onEdit(product)}
            className="inline-flex items-center gap-2 rounded-3xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            <Edit3 size={16} />
            Editar
          </button>

          {product.active ? (
            <button
              type="button"
              onClick={() => onDeactivate(product)}
              className="inline-flex items-center gap-2 rounded-3xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-rose-700"
            >
              <Trash2 size={16} />
              Desactivar
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onActivate(product)}
              className="inline-flex items-center gap-2 rounded-3xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              <CheckCircle2 size={16} />
              Activar producto
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_0.9fr]">
        <div className="rounded-4xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="overflow-hidden rounded-4xl border border-slate-200 bg-slate-50">
            <img
              src={getImageUrl(activeImage)}
              alt={product.name}
              className="h-full min-h-[320px] w-full object-cover transition-all duration-300"
            />
          </div>

          {/* Miniaturas de imágenes adicionales */}
          {product.images && product.images.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2.5">
              {product.images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImage(img.imageUrl)}
                  className={`relative h-16 w-16 overflow-hidden rounded-2xl border bg-white transition hover:scale-105 ${
                    activeImage === img.imageUrl ? "border-slate-800 ring-2 ring-slate-100" : "border-slate-200"
                  }`}
                >
                  <img
                    src={getImageUrl(img.imageUrl)}
                    alt="Miniatura"
                    className="h-full w-full object-cover"
                  />
                  {img.isPrimary && (
                    <span className="absolute bottom-0 left-0 right-0 bg-slate-900/80 text-[8px] font-bold text-white text-center py-0.5 uppercase tracking-wider">
                      Portada
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}

          <div className="mt-6 space-y-4">
            <div>
              <p className="text-sm font-semibold text-slate-500">
                Nombre
              </p>

              <h2 className="mt-1 text-3xl font-semibold text-slate-900">
                {product.name}
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm text-slate-500">SKU (Interno)</p>

                <p className="mt-2 text-lg font-semibold text-slate-900 font-mono">
                  {product.sku}
                </p>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Código Fabricante</p>

                <p className="mt-2 text-lg font-semibold text-slate-900 font-mono">
                  {product.factoryCode || "—"}
                </p>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Estado</p>

                <p className="mt-2 text-lg font-semibold text-slate-900">
                  {product.active
                    ? "Activo"
                    : "Inactivo"}
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm text-slate-500">
                Descripción
              </p>

              <p className="mt-2 text-slate-700">
                {product.description ||
                  "No hay descripción disponible."}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-4xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-xl font-semibold text-slate-900">
            Detalles del producto
          </h3>

          <div className="mt-6 space-y-4 text-sm text-slate-700">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-slate-500">
                  Categoría
                </p>

                <p className="mt-1 font-semibold text-slate-900">
                  {product.categoryName || "-"}
                </p>
              </div>

              <div>
                <p className="text-slate-500">
                  Marca
                </p>

                <p className="mt-1 font-semibold text-slate-900">
                  {product.brandName || "-"}
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-slate-500">Stock</p>

                <p className="mt-1 font-semibold text-slate-900">
                  {product.stock}
                </p>
              </div>

              <div>
                <p className="text-slate-500">
                  Stock mínimo
                </p>

                <p className="mt-1 font-semibold text-slate-900">
                  {product.minimumStock}
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-slate-500">
                  Precio venta
                </p>

                <p className="mt-1 font-semibold text-slate-900">
                  S/ {product.regularPrice || product.salePrice}
                  {product.discountPercent > 0 && (
                    <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full ml-2">
                      S/ {product.salePrice} (-{product.discountPercent}%)
                    </span>
                  )}
                </p>
              </div>

              <div>
                <p className="text-slate-500">
                  Precio costo
                </p>

                <p className="mt-1 font-semibold text-slate-900">
                  S/ {product.costPrice}
                </p>
              </div>
            </div>

            <div>
              <p className="text-slate-500">
                Proveedor
              </p>

              <p className="mt-1 font-semibold text-slate-900">
                {product.supplierName ||
                  "Sin proveedor"}
              </p>
            </div>

            {/* Shipping info */}
            <div className={`flex items-center gap-3 rounded-3xl border p-4 ${
              product.freeShipping
                ? "border-emerald-200 bg-emerald-50"
                : Number(product.shippingCost) > 0
                  ? "border-amber-200 bg-amber-50"
                  : "border-slate-200 bg-slate-50"
            }`}>
              <Truck size={20} className={product.freeShipping ? "text-emerald-600" : Number(product.shippingCost) > 0 ? "text-amber-600" : "text-slate-400"} />
              <div>
                <p className="text-slate-500 text-xs">Costo de Envío</p>
                {product.freeShipping ? (
                  <p className="mt-0.5 font-semibold text-emerald-700">Envío Gratis</p>
                ) : Number(product.shippingCost) > 0 ? (
                  <p className="mt-0.5 font-semibold text-amber-700">S/ {Number(product.shippingCost).toFixed(2)}</p>
                ) : (
                  <p className="mt-0.5 font-semibold text-slate-500">No configurado</p>
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Barcode size={18} className="text-slate-600" />
                <span className="text-xs font-semibold text-slate-600">Trazabilidad S/N</span>
              </div>
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                product.requiresSerial
                  ? "bg-slate-900 text-white"
                  : "bg-slate-200 text-slate-600"
              }`}>
                {product.requiresSerial ? "Activa (por unidad)" : "Opcional (por cantidad)"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Unidades Físicas / Números de Serie (S/N) */}
      <div className="rounded-4xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-xl font-semibold text-slate-900 flex items-center gap-2">
              <Barcode size={20} />
              Unidades físicas y Números de Serie (S/N)
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Identifica cada unidad física repetida (proveedor de ingreso, venta asignada y estado de garantía).
            </p>
          </div>
          {product.stock > units.filter((u) => u.status === "DISPONIBLE").length && (
            <button
              type="button"
              onClick={handleGenerateMissingSerials}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <Plus size={14} />
              Generar series para stock actual
            </button>
          )}
        </div>

        <form onSubmit={handleRegisterUnits} className="grid gap-3 md:grid-cols-[1.5fr_1fr_auto] items-start rounded-3xl border border-slate-100 bg-slate-50/70 p-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 block">
              Registrar nuevos Números de Serie (uno por línea o separados por coma)
            </label>
            <textarea
              rows={2}
              value={serialInput}
              onChange={(e) => setSerialInput(e.target.value)}
              placeholder="Ej: SN-MSI-24G-001, SN-MSI-24G-002"
              className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-900 outline-none focus:border-slate-400"
            />
          </div>

          <div className="space-y-2">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Nota (opcional)</label>
              <input
                type="text"
                value={unitNotes}
                onChange={(e) => setUnitNotes(e.target.value)}
                placeholder="Ej: Lote inicial en tienda"
                className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-400"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={increaseStock}
                onChange={(e) => setIncreaseStock(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-slate-900"
              />
              Sumar unidades registradas al stock del producto
            </label>
          </div>

          <button
            type="submit"
            disabled={savingUnits}
            className="md:mt-5 inline-flex items-center justify-center gap-1.5 rounded-2xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
          >
            <Plus size={15} />
            {savingUnits ? "Guardando..." : "Agregar S/N"}
          </button>
        </form>

        {unitError && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
            {unitError}
          </div>
        )}
        {unitSuccess && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700">
            {unitSuccess}
          </div>
        )}

        {loadingUnits ? (
          <p className="text-xs text-slate-500 py-4 text-center">Cargando unidades registradas...</p>
        ) : units.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">
            Aún no hay números de serie individuales registrados para este producto.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 uppercase font-bold tracking-wider">
                  <th className="py-2.5 px-3">Número de Serie (S/N)</th>
                  <th className="py-2.5 px-3">Estado</th>
                  <th className="py-2.5 px-3">Origen Proveedor</th>
                  <th className="py-2.5 px-3">Venta / Cliente</th>
                  <th className="py-2.5 px-3 text-right">Cambiar Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {units.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-900">{u.serialNumber}</td>
                    <td className="py-2.5 px-3">
                      <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${UNIT_STATUS_STYLES[u.status] || "bg-slate-100 text-slate-700 border-slate-200"}`}>
                        {u.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">
                      {u.supplierOrderId ? (
                        <span>
                          {u.supplierName || "Proveedor"} ·{" "}
                          <strong className="font-mono">ORD-{String(u.supplierOrderId).padStart(6, "0")}</strong>
                        </span>
                      ) : (
                        <span className="text-slate-400">{u.notes || "Registro directo"}</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">
                      {u.saleId ? (
                        <span>
                          {u.clientName || "Cliente"} ·{" "}
                          <strong className="font-mono">{u.receiptCode || `#${u.saleId}`}</strong>
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {u.status !== "VENDIDO" ? (
                        <select
                          value={u.status}
                          onChange={(e) => handleStatusChange(u.id, e.target.value)}
                          className="rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                        >
                          <option value="DISPONIBLE">DISPONIBLE</option>
                          <option value="DEVUELTO">DEVUELTO</option>
                          <option value="EN_GARANTIA_PROVEEDOR">EN_GARANTIA_PROVEEDOR</option>
                          <option value="DANADO">DANADO</option>
                        </select>
                      ) : (
                        <span className="text-[11px] text-slate-400">Vendido</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default ProductDetail;
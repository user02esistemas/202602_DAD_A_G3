import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Save, Package, X } from "lucide-react";
import { getImageUrl } from "@/utils/imageUrl";
import { SelectPickerButton } from "@/components/common/SelectPickerModal";

function ProductFormModal({
  selectedProduct,
  form,
  categories,
  brands,
  suppliers,
  error,
  saving,
  onChange,
  onImageChange,
  imageFile,
  additionalImageFiles = [],
  deleteImageIds = [],
  onAdditionalImagesChange,
  onRemoveNewAdditionalImage,
  onDeleteExistingImage,
  onClose,
  onSubmit,
}) {
  const selectedCategory = categories.find((c) => Number(c.id) === Number(form.categoryId));
  const filteredBrands = selectedCategory
    ? brands.filter((b) => selectedCategory.brandIds?.includes(b.id))
    : brands;

  const filteredSuppliers = selectedCategory
    ? suppliers.filter((s) => s.categoryIds?.includes(selectedCategory.id))
    : suppliers;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.32 }}
        className="relative max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-4xl border border-slate-200 bg-white shadow-[0_32px_120px_rgba(15,23,42,0.22)]"
      >
        <div className="relative bg-linear-to-br from-slate-950 via-slate-900 to-slate-800 px-6 py-7 text-white sm:px-8">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-white/10 text-white shadow-lg shadow-slate-950/20">
              <Package size={30} />
            </div>
            <div>
              <p className="text-2xl font-semibold tracking-tight">
                {selectedProduct ? "Editar producto" : "Crear producto"}
              </p>
              <p className="mt-1 text-sm leading-6 text-slate-300">
                Registra el producto con categoría, marca y proveedor.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center text-white transition hover:text-slate-100"
            aria-label="Cerrar modal"
          >
            <X size={18} />
          </button>
        </div>

        <div className="bg-white px-6 py-7 sm:px-8 sm:pb-9">
          {error && (
            <div className="mb-4 rounded-3xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={onSubmit} className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-2 lg:col-span-2">
              <label className="text-sm font-semibold text-slate-700">
                Nombre
              </label>
              <input
                name="name"
                value={form.name}
                onChange={onChange}
                placeholder="Nombre del producto"
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <div className="space-y-2 lg:col-span-2">
              <label className="text-sm font-semibold text-slate-700">
                Descripción
              </label>
              <textarea
                name="description"
                value={form.description}
                onChange={onChange}
                rows={3}
                placeholder="Descripción breve del producto"
                className="w-full resize-none rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-slate-700">
                  SKU / Código de Barras
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const barcode = generateEAN13();
                    onChange({ target: { name: "sku", value: barcode } });
                  }}
                  className="text-xs font-semibold text-violet-600 hover:text-violet-500 transition"
                >
                  Generar EAN-13
                </button>
              </div>
              <input
                name="sku"
                value={form.sku}
                onChange={onChange}
                placeholder="SKU único o de barras"
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
              {form.sku && <BarcodeSVG value={form.sku} />}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-slate-700">
                  Código de Fabricante (MPN)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const code = generateFactoryCode();
                    onChange({ target: { name: "factoryCode", value: code } });
                  }}
                  className="text-xs font-semibold text-violet-600 hover:text-violet-500 transition"
                >
                  Generar Alfanumérico
                </button>
              </div>
              <input
                name="factoryCode"
                value={form.factoryCode || ""}
                onChange={onChange}
                placeholder="Código original del fabricante (opcional)"
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            {/* Imagen Principal */}
            <div className="space-y-3 rounded-3xl border border-slate-100 bg-slate-50/50 p-4">
              <label className="text-sm font-semibold text-slate-800">
                Imagen Principal (Portada)
              </label>

              <input
                type="file"
                accept="image/*"
                onChange={onImageChange}
                className="w-full text-xs text-slate-500 file:mr-3 file:rounded-2xl file:border-0 file:bg-slate-900 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-slate-800"
              />

              {imageFile ? (
                <div className="relative h-28 w-28 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <img
                    src={URL.createObjectURL(imageFile)}
                    alt="Nueva portada"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-slate-950/20 flex items-center justify-center">
                    <span className="text-[10px] font-bold text-white uppercase tracking-wider bg-violet-600/90 px-2 py-0.5 rounded-full">Nueva</span>
                  </div>
                </div>
              ) : selectedProduct?.imageUrl ? (
                <div className="relative h-28 w-28 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <img
                    src={getImageUrl(selectedProduct.imageUrl)}
                    alt="Portada actual"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-slate-950/20 flex items-center justify-center">
                    <span className="text-[10px] font-bold text-white uppercase tracking-wider bg-slate-900/80 px-2 py-0.5 rounded-full">Actual</span>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Imágenes Adicionales */}
            <div className="space-y-3 rounded-3xl border border-slate-100 bg-slate-50/50 p-4">
              <label className="text-sm font-semibold text-slate-800">
                Imágenes Adicionales (Otros Ángulos)
              </label>

              <input
                type="file"
                accept="image/*"
                multiple
                onChange={onAdditionalImagesChange}
                className="w-full text-xs text-slate-500 file:mr-3 file:rounded-2xl file:border-0 file:bg-violet-900 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-violet-800"
              />

              <div className="grid grid-cols-4 gap-3 mt-3">
                {/* Imágenes existentes en el servidor */}
                {selectedProduct?.images
                  ?.filter((img) => !img.isPrimary)
                  ?.map((img) => {
                    const isDeleted = deleteImageIds.includes(img.id);
                    return (
                      <div
                        key={img.id}
                        className={`group relative h-20 w-20 overflow-hidden rounded-2xl border border-slate-200 bg-white transition ${
                          isDeleted ? "opacity-35 scale-90 border-red-300" : ""
                        }`}
                      >
                        <img
                          src={getImageUrl(img.imageUrl)}
                          alt="Ángulo secundario"
                          className="h-full w-full object-cover"
                        />
                        {isDeleted ? (
                          <div className="absolute inset-0 flex items-center justify-center bg-red-50/40">
                            <span className="text-[9px] font-bold text-red-600 bg-white border border-red-200 px-1.5 py-0.5 rounded-full">Eliminar</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onDeleteExistingImage(img.id)}
                            className="absolute -right-2 -top-2 opacity-0 group-hover:opacity-100 transition inline-flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-white shadow-md hover:bg-red-700"
                          >
                            <X size={10} />
                          </button>
                        )}
                      </div>
                    );
                  })}

                {/* Nuevas imágenes seleccionadas localmente */}
                {additionalImageFiles.map((file, idx) => {
                  const localUrl = URL.createObjectURL(file);
                  return (
                    <div
                      key={idx}
                      className="group relative h-20 w-20 overflow-hidden rounded-2xl border border-slate-200 bg-white"
                    >
                      <img
                        src={localUrl}
                        alt="Nueva imagen"
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute left-1 top-1">
                        <span className="text-[8px] font-bold text-violet-700 bg-violet-50 px-1 py-0.2 rounded-md">Nuevo</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveNewAdditionalImage(idx)}
                        className="absolute right-1 top-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-900/80 text-white hover:bg-slate-950"
                      >
                        <X size={10} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                Precio de venta
              </label>
              <input
                name="salePrice"
                value={form.salePrice}
                onChange={onChange}
                placeholder="0.00"
                type="number"
                step="0.01"
                min="0"
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                Precio de costo
              </label>
              <input
                name="costPrice"
                value={form.costPrice}
                onChange={onChange}
                placeholder="0.00"
                type="number"
                step="0.01"
                min="0"
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                Descuento (%)
              </label>
              <input
                name="discountPercent"
                value={form.discountPercent || 0}
                onChange={onChange}
                placeholder="0"
                type="number"
                min="0"
                max="99"
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <div className="space-y-3 lg:col-span-2">
              <div className="flex items-center gap-3">
                <input
                  name="freeShipping"
                  id="freeShipping"
                  type="checkbox"
                  checked={form.freeShipping === true || form.freeShipping === "true"}
                  onChange={(e) => {
                    onChange({ target: { name: "freeShipping", value: e.target.checked } });
                    if (e.target.checked) {
                      onChange({ target: { name: "shippingCost", value: 0 } });
                    }
                  }}
                  className="h-5 w-5 rounded border-slate-200 text-slate-900 focus:ring-slate-100"
                />
                <label htmlFor="freeShipping" className="text-sm font-semibold text-slate-700 cursor-pointer select-none">
                  ¿Ofrece Envío Gratis?
                </label>
              </div>

              {!(form.freeShipping === true || form.freeShipping === "true") && (
                <div className="space-y-1">
                  <label className="text-sm font-semibold text-slate-700">
                    Costo de Envío (S/)
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-semibold text-sm">S/</span>
                    <input
                      name="shippingCost"
                      value={form.shippingCost ?? ""}
                      onChange={onChange}
                      placeholder="0.00"
                      type="number"
                      step="0.01"
                      min="0"
                      className="w-full rounded-3xl border border-amber-300 bg-amber-50 pl-10 pr-4 py-3 text-slate-900 outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
                    />
                  </div>
                  <p className="text-xs text-slate-500">
                    Este costo se sumará al total del pedido en el e-commerce cuando el cliente compre este producto.
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                Stock
              </label>
              <input
                name="stock"
                value={form.stock}
                onChange={onChange}
                placeholder="0"
                type="number"
                min="0"
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">
                Stock mínimo
              </label>
              <input
                name="minimumStock"
                value={form.minimumStock}
                onChange={onChange}
                placeholder="0"
                type="number"
                min="0"
                className="w-full rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <div className="lg:col-span-2 rounded-3xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <label htmlFor="requiresSerial" className="flex items-start gap-3 cursor-pointer select-none">
                <input
                  id="requiresSerial"
                  name="requiresSerial"
                  type="checkbox"
                  checked={form.requiresSerial === true || form.requiresSerial === "true"}
                  onChange={(e) => onChange({ target: { name: "requiresSerial", value: e.target.checked } })}
                  className="mt-1 h-5 w-5 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                />
                <div>
                  <span className="text-sm font-semibold text-slate-900 block">
                    Activar control por Número de Serie (S/N)
                  </span>
                  <span className="text-xs text-slate-500">
                    Marcado por defecto para productos de tecnología (computadoras, CPUs, RAM, procesadores, laptops). Desmárquelo solo en accesorios o cables simples sin serie de fábrica.
                  </span>
                </div>
              </label>

              {!selectedProduct && (form.requiresSerial === true || form.requiresSerial === "true") && Number(form.stock) > 0 && (() => {
                const qty = Number(form.stock);
                const parsed = String(form.initialSerialNumbersText || "")
                  .split(/[\n,;]+/)
                  .map((s) => s.trim())
                  .filter(Boolean);
                const skuClean = (form.sku || "SKU")
                  .replace(/[^A-Za-z0-9]/g, "")
                  .slice(0, 6)
                  .toUpperCase();
                return (
                  <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-800">
                          Números de Serie del Stock Inicial
                        </span>
                        <span className={`rounded-md px-2 py-0.5 text-[11px] font-mono font-bold ${
                          parsed.length === qty
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}>
                          {parsed.length} / {qty}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const stamp = Date.now().toString(36).toUpperCase().slice(-4);
                          const generated = Array.from({ length: qty }, (_, idx) =>
                            `SN-${skuClean}-${stamp}-${String(idx + 1).padStart(2, "0")}`
                          ).join("\n");
                          onChange({ target: { name: "initialSerialNumbersText", value: generated } });
                        }}
                        className="rounded-xl bg-slate-900 hover:bg-slate-800 px-3 py-1 text-[11px] font-bold text-white transition cursor-pointer"
                      >
                        Generar S/N ({qty})
                      </button>
                    </div>
                    <textarea
                      name="initialSerialNumbersText"
                      rows={Math.min(Math.max(qty, 2), 5)}
                      value={form.initialSerialNumbersText || ""}
                      onChange={onChange}
                      placeholder={`Ingresa ${qty} número(s) de serie iniciales (uno por línea o separados por coma)...`}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-900 outline-none focus:border-slate-400 focus:bg-white"
                    />
                  </div>
                );
              })()}
            </div>

            <SelectPickerButton
              label="Categoría"
              items={categories}
              value={form.categoryId}
              getItemId={(c) => c.id}
              getItemLabel={(c) => c.name}
              placeholder="Selecciona una categoría"
              emptyText="Sin categoría"
              onChange={(val) => onChange({ target: { name: "categoryId", value: val } })}
            />

            <SelectPickerButton
              label="Marca"
              items={filteredBrands}
              value={form.brandId}
              getItemId={(b) => b.id}
              getItemLabel={(b) => b.name}
              placeholder="Selecciona una marca"
              emptyText="Sin marca"
              onChange={(val) => onChange({ target: { name: "brandId", value: val } })}
            />

            <SelectPickerButton
              label="Proveedor"
              items={filteredSuppliers}
              value={form.supplierId || ""}
              getItemId={(s) => s.id}
              getItemLabel={(s) => s.businessName}
              placeholder="Sin proveedor (opcional)"
              emptyText="Sin proveedor"
              onChange={(val) => onChange({ target: { name: "supplierId", value: val } })}
            />

            <div className="flex flex-col gap-3 lg:col-span-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-500">
                {selectedProduct
                  ? "Actualiza los datos del producto y guárdalos"
                  : "Crea un producto para que se pueda vender y relacionar con inventario"}
              </p>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-3xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-xl shadow-slate-900/20 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
              >
                <Save size={18} />
                {saving
                  ? "Guardando..."
                  : selectedProduct
                    ? "Actualizar"
                    : "Guardar"}
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
}

function generateFactoryCode() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "FAB-";
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

function generateEAN13() {
  let barcode = "";
  for (let i = 0; i < 12; i++) {
    barcode += Math.floor(Math.random() * 10).toString();
  }
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    let digit = parseInt(barcode[i]);
    if (i % 2 === 0) {
      sum += digit * 1;
    } else {
      sum += digit * 3;
    }
  }
  let checkDigit = (10 - (sum % 10)) % 10;
  return barcode + checkDigit.toString();
}

function BarcodeSVG({ value }) {
  if (!value) return null;
  const hash = Array.from(value).reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const bars = [];
  let offset = 10;
  for (let i = 0; i < 40; i++) {
    const barWidth = ((hash + i) % 3 === 0) ? 3 : ((hash + i) % 2 === 0) ? 2 : 1;
    bars.push(<rect key={i} x={offset} y={5} width={barWidth} height={35} fill="#0f172a" />);
    offset += barWidth + (((hash * i) % 4 === 0) ? 3 : 1);
  }
  return (
    <div className="mt-2 flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50 p-3" style={{ width: "fit-content" }}>
      <svg width={offset + 10} height={45} className="overflow-visible">
        {bars}
      </svg>
      <span className="mt-1 font-mono text-xs tracking-widest text-slate-600">{value}</span>
    </div>
  );
}

export default ProductFormModal;

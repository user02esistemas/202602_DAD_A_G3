import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Search, ChevronLeft, ChevronRight, Check, Plus } from "lucide-react";

const ITEMS_PER_PAGE = 10;

/* ── Modal de selección múltiple (ventana extra) ───────────────────── */
function MultiSelectPickerModal({ label, items, selectedIds, getItemId, getItemLabel, onToggle, onClose }) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    if (!items) return [];
    return items.filter((item) =>
      getItemLabel(item).toLowerCase().includes(search.toLowerCase())
    );
  }, [items, search, getItemLabel]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paged = useMemo(() => {
    const start = (page - 1) * ITEMS_PER_PAGE;
    return filtered.slice(start, start + ITEMS_PER_PAGE);
  }, [filtered, page]);

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 16 }}
        transition={{ duration: 0.22 }}
        className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white shadow-[0_32px_80px_rgba(15,23,42,0.28)] overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between bg-slate-950 px-6 py-5 text-white">
          <div>
            <p className="text-lg font-semibold tracking-tight">Seleccionar {label}</p>
            <p className="text-xs text-slate-400 mt-0.5">
              {selectedIds.length} seleccionado{selectedIds.length !== 1 ? "s" : ""} · {items?.length || 0} disponibles
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Buscador */}
        <div className="px-5 pt-5">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
            <input
              type="text"
              autoFocus
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder={`Buscar ${label.toLowerCase()}...`}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>
        </div>

        {/* Lista */}
        <div className="px-5 pt-3 pb-2 space-y-1.5 max-h-72 overflow-y-auto">
          {paged.length > 0 ? paged.map((item) => {
            const id = getItemId(item);
            const isSelected = selectedIds.includes(id);
            return (
              <button
                key={id}
                type="button"
                onClick={() => onToggle(id)}
                className={`w-full flex items-center gap-3 rounded-2xl px-4 py-3 text-sm transition text-left border ${
                  isSelected
                    ? "bg-slate-900 text-white border-slate-900 font-medium"
                    : "border-slate-100 hover:bg-slate-50 text-slate-700 hover:border-slate-200"
                }`}
              >
                <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                  isSelected ? "bg-white/20 border-white/30 text-white" : "border-slate-300 bg-white"
                }`}>
                  {isSelected && <Check size={13} />}
                </span>
                <span className="truncate">{getItemLabel(item)}</span>
              </button>
            );
          }) : (
            <p className="text-xs text-slate-400 text-center py-6">No se encontraron resultados.</p>
          )}
        </div>

        {/* Paginación + botón listo */}
        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4">
          {totalPages > 1 ? (
            <>
              <span className="text-xs text-slate-500">Página {page} de {totalPages}</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page === 1}
                  onClick={() => setPage(p => p - 1)}
                  className="flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 disabled:opacity-40 hover:bg-slate-50 transition"
                >
                  <ChevronLeft size={14} /> Anterior
                </button>
                <button
                  type="button"
                  disabled={page === totalPages}
                  onClick={() => setPage(p => p + 1)}
                  className="flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 disabled:opacity-40 hover:bg-slate-50 transition"
                >
                  Siguiente <ChevronRight size={14} />
                </button>
              </div>
            </>
          ) : (
            <span className="text-xs text-slate-400">{filtered.length} resultado{filtered.length !== 1 ? "s" : ""}</span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 rounded-2xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition"
          >
            <Check size={14} /> Listo
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/* ── Botón disparador del selector múltiple ─────────────────────────── */
export function MultiSelectPickerButton({ label, items, selectedIds, getItemId, getItemLabel, onToggle, onClear }) {
  const [pickerOpen, setPickerOpen] = useState(false);

  const selectedLabels = selectedIds
    .map((id) => {
      const item = items?.find((i) => String(getItemId(i)) === String(id));
      return item ? getItemLabel(item) : null;
    })
    .filter(Boolean);

  return (
    <div className="space-y-1.5">
      <label className="text-sm font-semibold text-slate-700 block">{label}</label>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className={`flex-1 flex items-center justify-between gap-2 rounded-3xl border px-4 py-3 text-sm transition ${
            selectedLabels.length > 0
              ? "border-slate-900 bg-slate-900 text-white"
              : "border-slate-200 bg-slate-50 text-slate-500 hover:border-slate-400"
          }`}
        >
          <span className="truncate">
            {selectedLabels.length > 0
              ? selectedLabels.length === 1
                ? selectedLabels[0]
                : `${selectedLabels.length} seleccionados`
              : `Agregar ${label}`}
          </span>
          <Plus size={14} className="shrink-0 opacity-70" />
        </button>

        {selectedLabels.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-500 hover:bg-red-50 hover:border-red-200 hover:text-red-500 transition"
            title="Quitar todas las selecciones"
          >
            <X size={15} />
          </button>
        )}
      </div>

      {/* Chips de los seleccionados */}
      {selectedLabels.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {selectedLabels.map((lbl, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700"
            >
              {lbl}
            </span>
          ))}
        </div>
      )}

      <AnimatePresence>
        {pickerOpen && (
          <MultiSelectPickerModal
            label={label}
            items={items}
            selectedIds={selectedIds}
            getItemId={getItemId}
            getItemLabel={getItemLabel}
            onToggle={onToggle}
            onClose={() => setPickerOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

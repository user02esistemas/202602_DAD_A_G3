import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Search, ChevronLeft, ChevronRight, Check } from "lucide-react";

const ITEMS_PER_PAGE = 10;

/* ── Modal de selección única (ventana extra) ──────────────────────── */
/* ── Modal de selección única (ventana extra) ──────────────────────── */
function SelectPickerModal({ label, items, value, getItemId, getItemLabel, getItemDisabled, onSelect, onClose }) {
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
              {items?.length || 0} opciones disponibles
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
          {/* Opción vacía */}
          <button
            type="button"
            onClick={() => { onSelect(""); onClose(); }}
            className={`w-full flex items-center gap-3 rounded-2xl px-4 py-3 text-sm transition text-left ${
              !value
                ? "bg-slate-900 text-white font-medium"
                : "border border-slate-100 hover:bg-slate-50 text-slate-500"
            }`}
          >
            {!value && <Check size={15} className="shrink-0" />}
            <span className="italic">Sin {label.toLowerCase()}</span>
          </button>

          {paged.length > 0 ? paged.map((item) => {
            const id = getItemId(item);
            const isSelected = String(value) === String(id);
            const isDisabled = getItemDisabled ? getItemDisabled(item) : false;
            return (
              <button
                key={id}
                type="button"
                disabled={isDisabled}
                onClick={() => { if (!isDisabled) { onSelect(String(id)); onClose(); } }}
                className={`w-full flex items-center gap-3 rounded-2xl px-4 py-3 text-sm transition text-left ${
                  isSelected
                    ? "bg-slate-900 text-white font-medium"
                    : isDisabled
                    ? "bg-slate-50 border border-slate-100/50 text-slate-450 opacity-40 cursor-not-allowed"
                    : "border border-slate-100 hover:bg-slate-50 text-slate-700"
                }`}
              >
                {isSelected && <Check size={15} className="shrink-0" />}
                <span className="truncate">{getItemLabel(item)}</span>
              </button>
            );
          }) : (
            <p className="text-xs text-slate-400 text-center py-6">No se encontraron resultados.</p>
          )}
        </div>

        {/* Paginación */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4">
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
          </div>
        )}
      </motion.div>
    </div>
  );
}

/* ── Botón compacto que dispara el modal ───────────────────────────── */
export function SelectPickerButton({ label, items, value, getItemId, getItemLabel, getItemDisabled, placeholder, onChange, noLabel }) {
  const [pickerOpen, setPickerOpen] = useState(false);

  const selectedItem = value ? items?.find((item) => String(getItemId(item)) === String(value)) : null;
  const selectedLabel = selectedItem ? getItemLabel(selectedItem) : null;

  return (
    <div className={noLabel ? "w-full" : "space-y-1.5"}>
      {!noLabel && <label className="text-sm font-semibold text-slate-700 block">{label}</label>}

      <div className="flex items-center gap-2 w-full">
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className={`w-full flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2 text-xs transition ${
            selectedLabel
              ? "border-slate-900 bg-slate-900 text-white font-semibold"
              : "border-slate-200 bg-slate-50 text-slate-500 hover:border-slate-400"
          }`}
        >
          <span className="truncate">{selectedLabel || placeholder}</span>
          <Search size={13} className="shrink-0 opacity-60" />
        </button>

        {selectedLabel && !noLabel && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-500 hover:bg-red-50 hover:border-red-200 hover:text-red-500 transition"
            title="Quitar selección"
          >
            <X size={15} />
          </button>
        )}
      </div>

      <AnimatePresence>
        {pickerOpen && (
          <SelectPickerModal
            label={label}
            items={items}
            value={value}
            getItemId={getItemId}
            getItemLabel={getItemLabel}
            getItemDisabled={getItemDisabled}
            onSelect={onChange}
            onClose={() => setPickerOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

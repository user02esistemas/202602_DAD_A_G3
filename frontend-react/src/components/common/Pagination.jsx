function Pagination({
  page,
  totalPages,
  onPageChange,
}) {
  return (
    <div className="flex items-center justify-end gap-3">
      <button
        type="button"
        disabled={page === 0}
        onClick={() => onPageChange(page - 1)}
        className="
          rounded-xl
          border
          border-slate-300
          px-4
          py-2
          text-sm
          font-medium
          transition
          disabled:cursor-not-allowed
          disabled:opacity-50
        "
      >
        Anterior
      </button>

      <span className="text-sm text-slate-600">
        Página {page + 1} de {Math.max(totalPages, 1)}
      </span>

      <button
        type="button"
        disabled={page + 1 >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="
          rounded-xl
          border
          border-slate-300
          px-4
          py-2
          text-sm
          font-medium
          transition
          disabled:cursor-not-allowed
          disabled:opacity-50
        "
      >
        Siguiente
      </button>
    </div>
  );
}

export default Pagination;
import { useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Plus, Search, ArrowUpDown } from "lucide-react";

import PageHeader from "@/components/common/PageHeader";
import BrandsTable from "@/components/Brands/BrandsTable";
import BrandFormModal from "@/components/Brands/BrandFormModal";
import BrandStatusModal from "@/components/Brands/BrandStatusModal";
import {
  activateBrand,
  createBrand,
  deactivateBrand,
  getBrands,
  updateBrand,
} from "@/services/brandService";
import Pagination from "@/components/common/Pagination";

const initialForm = {
  name: "",
};

const getErrorMessage = (error, fallback) => {
  const data = error.response?.data;

  if (!data) return fallback;
  if (data.message) return data.message;

  const firstValidationMessage = Object.values(data)[0];
  return firstValidationMessage || fallback;
};

function BrandsPage() {
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState("");
  const [formError, setFormError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [selectedBrand, setSelectedBrand] = useState(null);
  const [brandToChange, setBrandToChange] = useState(null);
  const [statusMode, setStatusMode] = useState("deactivate");
  const [form, setForm] = useState(initialForm);

  // Search and client-side pagination
  const [searchQuery, setSearchQuery] = useState(
    () => sessionStorage.getItem("brands_searchQuery") || ""
  );
  const [sortOrder, setSortOrder] = useState(
    () => sessionStorage.getItem("brands_sortOrder") || "DEFAULT"
  );
  const [currentPage, setCurrentPage] = useState(
    () => Number(sessionStorage.getItem("brands_currentPage")) || 0
  );
  const itemsPerPage = 8;

  // Persist filter states in sessionStorage
  useEffect(() => {
    sessionStorage.setItem("brands_searchQuery", searchQuery);
    sessionStorage.setItem("brands_sortOrder", sortOrder);
    sessionStorage.setItem("brands_currentPage", currentPage.toString());
  }, [searchQuery, sortOrder, currentPage]);

  useEffect(() => {
    loadBrands();
  }, []);

  const loadBrands = async () => {
    setLoading(true);
    setPageError("");

    try {
      // Cargamos todas las marcas
      const data = await getBrands();
      setBrands(Array.isArray(data) ? data : data.content || []);
    } catch (error) {
      console.error(error);
      setPageError("No se pudo cargar la lista de marcas");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleCreate = () => {
    setSelectedBrand(null);
    setForm(initialForm);
    setFormError("");
    setShowForm(true);
  };

  const handleEdit = (brand) => {
    setSelectedBrand(brand);
    setForm({ name: brand.name || "" });
    setFormError("");
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setSelectedBrand(null);
    setForm(initialForm);
    setFormError("");
  };

  const handleDeactivate = (brand) => {
    setBrandToChange(brand);
    setStatusMode("deactivate");
    setConfirmError("");
  };

  const handleActivate = (brand) => {
    setBrandToChange(brand);
    setStatusMode("activate");
    setConfirmError("");
  };

  const handleCancelStatus = () => {
    setBrandToChange(null);
    setConfirmError("");
  };

  const confirmStatusChange = async () => {
    if (!brandToChange) return;

    setSaving(true);
    setConfirmError("");

    try {
      if (statusMode === "activate") {
        await activateBrand(brandToChange.id);
      } else {
        await deactivateBrand(brandToChange.id);
      }

      await loadBrands();
      setBrandToChange(null);
    } catch (error) {
      console.error(error);
      setConfirmError(
        getErrorMessage(error, "No se pudo actualizar el estado de la marca"),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setSaving(true);
    setFormError("");

    try {
      if (selectedBrand) {
        await updateBrand(selectedBrand.id, form);
      } else {
        await createBrand(form);
      }

      await loadBrands();
      setShowForm(false);
      setSelectedBrand(null);
      setForm(initialForm);
    } catch (error) {
      console.error(error);
      setFormError(
        getErrorMessage(error, "Error al guardar la información de la marca"),
      );
    } finally {
      setSaving(false);
    }
  };

  const filteredBrands = useMemo(() => {
    let result = [...brands];

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(b =>
        b.name?.toLowerCase().includes(query) ||
        b.id.toString().includes(query)
      );
    }

    // Ordenamiento alfabético o ID
    if (sortOrder === "A-Z") {
      result.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    } else if (sortOrder === "Z-A") {
      result.sort((a, b) => (b.name || "").localeCompare(a.name || ""));
    }

    return result;
  }, [brands, searchQuery, sortOrder]);

  // Paginación
  const totalPages = Math.ceil(filteredBrands.length / itemsPerPage) || 1;

  const paginatedBrands = useMemo(() => {
    const start = currentPage * itemsPerPage;
    return filteredBrands.slice(start, start + itemsPerPage);
  }, [filteredBrands, currentPage]);

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(0);
  };

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <PageHeader
          title="Marcas"
          description="Gestiona las marcas asociadas de los productos tecnológicos."
        />
      </motion.div>

      <div className="flex flex-col gap-4">
        {/* Barra de búsqueda y botón */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 flex-1">
            <div className="relative min-w-[280px] flex-1">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Search size={16} />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={handleSearchChange}
                placeholder="Buscar marca por nombre o ID..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>

            {/* Ordenamiento alfabético */}
            <div className="flex items-center gap-2">
              <span className="text-slate-400">
                <ArrowUpDown size={15} />
              </span>
              <select
                value={sortOrder}
                onChange={(e) => { setSortOrder(e.target.value); setCurrentPage(0); }}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-600 focus:outline-none focus:ring-1 focus:ring-slate-900 cursor-pointer"
              >
                <option value="DEFAULT">Sin ordenar (Por defecto)</option>
                <option value="A-Z">Nombre (A - Z)</option>
                <option value="Z-A">Nombre (Z - A)</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCreate}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-bold text-white shadow-md hover:bg-slate-800 transition cursor-pointer"
          >
            <Plus size={18} />
            Nueva marca
          </button>
        </div>

        {pageError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {pageError}
          </div>
        )}

        <BrandsTable
          brands={paginatedBrands}
          loading={loading}
          onEdit={handleEdit}
          onDeactivate={handleDeactivate}
          onActivate={handleActivate}
        />
        
        {totalPages > 1 && (
          <Pagination
            page={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        )}
      </div>

      {showForm && (
        <BrandFormModal
          selectedBrand={selectedBrand}
          form={form}
          error={formError}
          saving={saving}
          onChange={handleChange}
          onClose={handleCloseForm}
          onSubmit={handleSubmit}
        />
      )}

      {brandToChange && (
        <BrandStatusModal
          brand={brandToChange}
          mode={statusMode}
          error={confirmError}
          saving={saving}
          onCancel={handleCancelStatus}
          onConfirm={confirmStatusChange}
        />
      )}
    </div>
  );
}

export default BrandsPage;

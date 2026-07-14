import { useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Plus, Search, ArrowUpDown } from "lucide-react";

import PageHeader from "@/components/common/PageHeader";
import SupplierFormModal from "@/components/Suppliers/SupplierFormModal";
import SupplierStatusModal from "@/components/Suppliers/SupplierStatusModal";
import SuppliersTable from "@/components/Suppliers/SuppliersTable";
import {
  activateSupplier,
  createSupplier,
  deactivateSupplier,
  getSuppliers,
  updateSupplier,
} from "@/services/supplierService";
import { getCategories } from "@/services/categoryService";
import Pagination from "@/components/common/Pagination";

const initialForm = {
  businessName: "",
  taxId: "",
  contactName: "",
  phone: "",
  email: "",
  address: "",
  categoryIds: [],
};

const getErrorMessage = (error, fallback) => {
  const data = error.response?.data;

  if (!data) return fallback;
  if (data.message) return data.message;

  const firstValidationMessage = Object.values(data)[0];
  return firstValidationMessage || fallback;
};

function SuppliersPage() {
  const [suppliers, setSuppliers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState("");
  const [formError, setFormError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [supplierToChange, setSupplierToChange] = useState(null);
  const [statusMode, setStatusMode] = useState("deactivate");
  const [form, setForm] = useState(initialForm);

  // Search and client-side pagination states
  const [searchQuery, setSearchQuery] = useState(
    () => sessionStorage.getItem("suppliers_searchQuery") || ""
  );
  const [sortOrder, setSortOrder] = useState(
    () => sessionStorage.getItem("suppliers_sortOrder") || "DEFAULT"
  );
  const [currentPage, setCurrentPage] = useState(
    () => Number(sessionStorage.getItem("suppliers_currentPage")) || 0
  );
  const itemsPerPage = 8;

  // Persist filter states in sessionStorage
  useEffect(() => {
    sessionStorage.setItem("suppliers_searchQuery", searchQuery);
    sessionStorage.setItem("suppliers_sortOrder", sortOrder);
    sessionStorage.setItem("suppliers_currentPage", currentPage.toString());
  }, [searchQuery, sortOrder, currentPage]);

  useEffect(() => {
    loadSuppliers();
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const data = await getCategories();
      setCategories(data);
    } catch (error) {
      console.error("Error al cargar categorias", error);
    }
  };

  const loadSuppliers = async () => {
    setLoading(true);
    setPageError("");

    try {
      // Cargamos el listado completo de proveedores
      const data = await getSuppliers();
      setSuppliers(Array.isArray(data) ? data : data.content || []);
    } catch (error) {
      console.error(error);
      setPageError("No se pudo cargar la lista de proveedores");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleCategoryToggle = (categoryId) => {
    setForm((prev) => {
      const isSelected = prev.categoryIds.includes(categoryId);
      const newCategoryIds = isSelected
        ? prev.categoryIds.filter((id) => id !== categoryId)
        : [...prev.categoryIds, categoryId];
      return { ...prev, categoryIds: newCategoryIds };
    });
  };

  const handleCreate = () => {
    setSelectedSupplier(null);
    setForm(initialForm);
    setFormError("");
    setShowForm(true);
  };

  const handleEdit = (supplier) => {
    setSelectedSupplier(supplier);
    setForm({
      businessName: supplier.businessName,
      taxId: supplier.taxId,
      contactName: supplier.contactName,
      phone: supplier.phone,
      email: supplier.email,
      address: supplier.address,
      categoryIds: supplier.categoryIds || [],
    });
    setFormError("");
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setSelectedSupplier(null);
    setForm(initialForm);
    setFormError("");
  };

  const handleDeactivate = (supplier) => {
    setSupplierToChange(supplier);
    setStatusMode("deactivate");
    setConfirmError("");
  };

  const handleActivate = (supplier) => {
    setSupplierToChange(supplier);
    setStatusMode("activate");
    setConfirmError("");
  };

  const handleCancelStatus = () => {
    setSupplierToChange(null);
    setConfirmError("");
  };

  const confirmStatusChange = async () => {
    if (!supplierToChange) return;

    setSaving(true);
    setConfirmError("");

    try {
      if (statusMode === "activate") {
        await activateSupplier(supplierToChange.id);
      } else {
        await deactivateSupplier(supplierToChange.id);
      }

      await loadSuppliers();
      setSupplierToChange(null);
    } catch (error) {
      console.error(error);
      setConfirmError(
        getErrorMessage(error, "No se pudo actualizar el estado del proveedor"),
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
      if (selectedSupplier) {
        await updateSupplier(selectedSupplier.id, form);
      } else {
        await createSupplier(form);
      }

      await loadSuppliers();
      setShowForm(false);
      setSelectedSupplier(null);
      setForm(initialForm);
    } catch (error) {
      console.error(error);
      setFormError(
        getErrorMessage(error, "Error al guardar el proveedor"),
      );
    } finally {
      setSaving(false);
    }
  };

  // Filtrado de proveedores
  const filteredSuppliers = useMemo(() => {
    let result = [...suppliers];

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(s =>
        s.businessName?.toLowerCase().includes(query) ||
        s.taxId?.toLowerCase().includes(query) ||
        s.contactName?.toLowerCase().includes(query) ||
        s.email?.toLowerCase().includes(query)
      );
    }

    // Ordenamiento alfabético o ID
    if (sortOrder === "A-Z") {
      result.sort((a, b) => (a.businessName || "").localeCompare(b.businessName || ""));
    } else if (sortOrder === "Z-A") {
      result.sort((a, b) => (b.businessName || "").localeCompare(a.businessName || ""));
    }

    return result;
  }, [suppliers, searchQuery, sortOrder]);

  // Paginación
  const totalPages = Math.ceil(filteredSuppliers.length / itemsPerPage) || 1;

  const paginatedSuppliers = useMemo(() => {
    const start = currentPage * itemsPerPage;
    return filteredSuppliers.slice(start, start + itemsPerPage);
  }, [filteredSuppliers, currentPage]);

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
          title="Proveedores"
          description="Gestiona la información de contacto y categorías de los proveedores"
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
                placeholder="Buscar proveedor por razón social, RUC o contacto..."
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
                <option value="A-Z">Razón Social (A - Z)</option>
                <option value="Z-A">Razón Social (Z - A)</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCreate}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-bold text-white shadow-md hover:bg-slate-800 transition cursor-pointer"
          >
            <Plus size={18} />
            Nuevo proveedor
          </button>
        </div>

        {pageError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {pageError}
          </div>
        )}

        <SuppliersTable
          suppliers={paginatedSuppliers}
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
        <SupplierFormModal
          selectedSupplier={selectedSupplier}
          form={form}
          categories={categories}
          error={formError}
          saving={saving}
          onChange={handleChange}
          onCategoryToggle={handleCategoryToggle}
          onClose={handleCloseForm}
          onSubmit={handleSubmit}
        />
      )}

      {supplierToChange && (
        <SupplierStatusModal
          supplier={supplierToChange}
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

export default SuppliersPage;

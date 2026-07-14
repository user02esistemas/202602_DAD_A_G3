import { useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Plus, Search, Users, Briefcase, ArrowUpDown } from "lucide-react";

import PageHeader from "@/components/common/PageHeader";
import api from "@/services/api";
import {
  getUsers,
  createUser,
  updateUser,
  deactivateUser,
  activateUser,
} from "@/services/userService";
import UsersTable from "../../components/Users/UsersTable";
import UserFormModal from "../../components/Users/UserFormModal";
import ConfirmDeactivateModal from "../../components/Users/ConfirmDeactivateModal";
import ConfirmActivateModal from "../../components/Users/ConfirmActivateModal";
import Pagination from "@/components/common/Pagination";

const initialForm = {
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  roleId: "",
  phone: "",
};

function UsersPage() {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState("");
  const [formError, setFormError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userToDeactivate, setUserToDeactivate] = useState(null);
  const [userToActivate, setUserToActivate] = useState(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showActivateConfirm, setShowActivateConfirm] = useState(false);
  const [form, setForm] = useState(initialForm);

  // Client-side Filter/Search States
  const [activeTab, setActiveTab] = useState(
    () => sessionStorage.getItem("users_activeTab") || "trabajadores"
  );
  const [searchQuery, setSearchQuery] = useState(
    () => sessionStorage.getItem("users_searchQuery") || ""
  );
  const [roleFilter, setRoleFilter] = useState(
    () => sessionStorage.getItem("users_roleFilter") || "ALL"
  );
  const [sortOrder, setSortOrder] = useState(
    () => sessionStorage.getItem("users_sortOrder") || "DEFAULT"
  );
  
  // Client-side Pagination State
  const [currentPage, setCurrentPage] = useState(
    () => Number(sessionStorage.getItem("users_currentPage")) || 0
  );
  const itemsPerPage = 8;

  // Persist filter states in sessionStorage
  useEffect(() => {
    sessionStorage.setItem("users_activeTab", activeTab);
    sessionStorage.setItem("users_searchQuery", searchQuery);
    sessionStorage.setItem("users_roleFilter", roleFilter);
    sessionStorage.setItem("users_sortOrder", sortOrder);
    sessionStorage.setItem("users_currentPage", currentPage.toString());
  }, [activeTab, searchQuery, roleFilter, sortOrder, currentPage]);

  useEffect(() => {
    loadRoles();
    loadUsers();
  }, []);

  const loadRoles = async () => {
    try {
      const rolesData = await api.get("/roles").then((res) => res.data);
      setRoles(rolesData);
    } catch (err) {
      console.error(err);
      setPageError("No se pudo cargar la lista de roles");
    }
  };

  const loadUsers = async () => {
    setLoading(true);
    setPageError("");

    try {
      // Llamamos sin pasar la página para obtener la lista de todos los usuarios
      const data = await getUsers();
      setUsers(Array.isArray(data) ? data : data.content || []);
    } catch (err) {
      console.error(err);
      setPageError("No se pudo cargar la lista de usuarios");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleCreate = () => {
    setSelectedUser(null);
    setForm(initialForm);
    setFormError("");
    setShowForm(true);
  };

  const handleEdit = (user) => {
    setSelectedUser(user);
    setForm({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      password: "",
      roleId: user.roleId,
      phone: user.phone || "",
    });
    setFormError("");
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setSelectedUser(null);
    setForm(initialForm);
    setFormError("");
  };

  const handleDeactivate = (user) => {
    setUserToDeactivate(user);
    setConfirmError("");
    setShowConfirm(true);
  };

  const handleActivate = (user) => {
    setUserToActivate(user);
    setConfirmError("");
    setShowActivateConfirm(true);
  };

  const confirmActivate = async () => {
    if (!userToActivate) return;

    setSaving(true);
    setConfirmError("");

    try {
      await activateUser(userToActivate.id);
      await loadUsers();
      setShowActivateConfirm(false);
      setUserToActivate(null);
    } catch (err) {
      console.error(err);
      setConfirmError(
        err.response?.data?.message || "No se pudo activar el usuario",
      );
    } finally {
      setSaving(false);
    }
  };

  const confirmDeactivate = async () => {
    if (!userToDeactivate) return;

    setSaving(true);
    setConfirmError("");

    try {
      await deactivateUser(userToDeactivate.id);
      await loadUsers();
      setShowConfirm(false);
      setUserToDeactivate(null);
    } catch (err) {
      console.error(err);
      setConfirmError(
        err.response?.data?.message || "No se pudo inactivar el usuario",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.roleId) {
      setFormError("Debes seleccionar un rol");
      return;
    }
    if (!selectedUser && !form.password) {
      setFormError("La contraseña es obligatoria para crear un usuario");
      return;
    }
    if (form.password && form.password.length < 6) {
      setFormError("La contraseña debe tener al menos 6 caracteres");
      return;
    }

    setSaving(true);
    setFormError("");

    try {
      const selectedRole = roles.find((r) => String(r.id) === String(form.roleId));
      const isRepartidor = selectedRole?.name?.toUpperCase() === "REPARTIDOR";

      const payload = {
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        roleId: Number(form.roleId),
        phone: isRepartidor ? form.phone : "",
      };

      if (form.password) {
        payload.password = form.password;
      }

      if (selectedUser) {
        await updateUser(selectedUser.id, payload);
        const loggedUser = JSON.parse(localStorage.getItem("user"));
        if (loggedUser && (Number(loggedUser.id) === Number(selectedUser.id) || loggedUser.email === selectedUser.email)) {
          const updatedUser = {
            ...loggedUser,
            firstName: payload.firstName,
            lastName: payload.lastName,
            email: payload.email,
          };
          localStorage.setItem("user", JSON.stringify(updatedUser));
          window.location.reload();
          return;
        }
      } else {
        await createUser(payload);
      }

      await loadUsers();
      setShowForm(false);
      setSelectedUser(null);
      setForm(initialForm);
    } catch (err) {
      console.error(err);
      setFormError(
        err.response?.data?.message || "Error al guardar el usuario",
      );
    } finally {
      setSaving(false);
    }
  };

  // Filtrado y ordenamiento de usuarios del lado del cliente
  const filteredUsers = useMemo(() => {
    let result = [...users];

    // 1. Separar por pestaña (Trabajadores vs. Clientes)
    if (activeTab === "clientes") {
      result = result.filter(u => u.roleName === "CLIENTE" || u.role === "CLIENTE");
    } else {
      result = result.filter(u => u.roleName !== "CLIENTE" && u.role !== "CLIENTE");

      // 2. Filtro por Rol específico (solo para trabajadores)
      if (roleFilter !== "ALL") {
        result = result.filter(u => u.roleName === roleFilter || u.role === roleFilter);
      }
    }

    // 3. Barra de búsqueda (Nombre, apellido, correo, ID)
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(u =>
        `${u.firstName} ${u.lastName}`.toLowerCase().includes(query) ||
        u.email?.toLowerCase().includes(query) ||
        u.id.toString().includes(query)
      );
    }

    // 4. Ordenamiento
    if (sortOrder === "A-Z") {
      result.sort((a, b) => a.firstName.localeCompare(b.firstName));
    } else if (sortOrder === "Z-A") {
      result.sort((a, b) => b.firstName.localeCompare(a.firstName));
    }

    return result;
  }, [users, activeTab, searchQuery, roleFilter, sortOrder]);

  // Paginación del lado del cliente
  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage) || 1;
  
  const paginatedUsers = useMemo(() => {
    const start = currentPage * itemsPerPage;
    return filteredUsers.slice(start, start + itemsPerPage);
  }, [filteredUsers, currentPage]);

  // Reiniciar página al cambiar filtros
  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setRoleFilter("ALL");
    setCurrentPage(0);
  };

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(0);
  };

  const handleRoleFilterChange = (e) => {
    setRoleFilter(e.target.value);
    setCurrentPage(0);
  };

  const handleSortChange = (e) => {
    setSortOrder(e.target.value);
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
          title="Usuarios"
          description="Gestiona la creación, edición y estado de los usuarios del sistema."
        />
      </motion.div>

      {/* Tabs Clientes vs Trabajadores */}
      <div className="flex border-b border-slate-100 pb-px">
        <button
          onClick={() => handleTabChange("trabajadores")}
          className={`flex items-center gap-2 px-6 py-3.5 text-sm font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === "trabajadores"
              ? "border-slate-900 text-slate-900"
              : "border-transparent text-slate-400 hover:text-slate-600"
          }`}
        >
          <Briefcase size={16} />
          Trabajadores
        </button>
        <button
          onClick={() => handleTabChange("clientes")}
          className={`flex items-center gap-2 px-6 py-3.5 text-sm font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === "clientes"
              ? "border-slate-900 text-slate-900"
              : "border-transparent text-slate-400 hover:text-slate-600"
          }`}
        >
          <Users size={16} />
          Clientes
        </button>
      </div>

      <div className="flex flex-col gap-4">
        {/* Filters and Search Bar */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 flex-1">
            {/* Search Input */}
            <div className="relative min-w-[240px] flex-1">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Search size={16} />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={handleSearchChange}
                placeholder="Buscar por nombre, correo o ID..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:outline-none focus:ring-1 focus:ring-slate-900"
              />
            </div>

            {/* Role Filter (Only for Trabajadores) */}
            {activeTab === "trabajadores" && (
              <select
                value={roleFilter}
                onChange={handleRoleFilterChange}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-600 focus:outline-none focus:ring-1 focus:ring-slate-900 cursor-pointer"
              >
                <option value="ALL">Todos los Roles</option>
                {roles
                  .filter(r => r.name !== "CLIENTE")
                  .map(role => (
                    <option key={role.id} value={role.name}>
                      {role.name}
                    </option>
                  ))
                }
              </select>
            )}

            {/* Sort Order */}
            <div className="flex items-center gap-2">
              <span className="text-slate-400">
                <ArrowUpDown size={15} />
              </span>
              <select
                value={sortOrder}
                onChange={handleSortChange}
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
            Nuevo usuario
          </button>
        </div>

        {pageError && (
          <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {pageError}
          </div>
        )}

        <UsersTable
          users={paginatedUsers}
          loading={loading}
          onEdit={handleEdit}
          onDeactivate={handleDeactivate}
          onActivate={handleActivate}
          startIndex={currentPage * itemsPerPage}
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
        <UserFormModal
          selectedUser={selectedUser}
          form={form}
          roles={roles}
          error={formError}
          saving={saving}
          onChange={handleChange}
          onClose={handleCloseForm}
          onSubmit={handleSubmit}
        />
      )}

      {showConfirm && (
        <ConfirmDeactivateModal
          userToDeactivate={userToDeactivate}
          error={confirmError}
          saving={saving}
          onCancel={() => {
            setShowConfirm(false);
            setUserToDeactivate(null);
            setConfirmError("");
          }}
          onConfirm={confirmDeactivate}
        />
      )}

      {showActivateConfirm && (
        <ConfirmActivateModal
          userToActivate={userToActivate}
          error={confirmError}
          saving={saving}
          onCancel={() => {
            setShowActivateConfirm(false);
            setUserToActivate(null);
            setConfirmError("");
          }}
          onConfirm={confirmActivate}
        />
      )}
    </div>
  );
}

export default UsersPage;

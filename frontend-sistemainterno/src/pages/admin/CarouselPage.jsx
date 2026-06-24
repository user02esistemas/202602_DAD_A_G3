import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Plus, Edit2, Trash2, Eye, EyeOff } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import CarouselFormModal from "@/components/Carousel/CarouselFormModal";
import { getImageUrl } from "@/utils/imageUrl";
import {
  getAdminSlides,
  createSlide,
  updateSlide,
  deleteSlide,
} from "@/services/carouselService";
import { getCategories } from "@/services/categoryService";
import ConfirmModal from "@/components/ConfirmModal";

const initialForm = {
  title: "",
  subtitle: "",
  link: "",
  orderIndex: 0,
  active: true,
};

function CarouselPage() {
  const [slides, setSlides] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  
  const [showForm, setShowForm] = useState(false);
  const [selectedSlide, setSelectedSlide] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [imageFile, setImageFile] = useState(null);
  const [categories, setCategories] = useState([]);

  // Confirm delete modal state
  const [slideToDelete, setSlideToDelete] = useState(null);

  useEffect(() => {
    loadSlides();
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

  const loadSlides = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getAdminSlides();
      setSlides(data);
    } catch (err) {
      console.error(err);
      setError("No se pudo cargar la lista de banners del carrusel.");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    setImageFile(file || null);
  };

  const handleCreate = () => {
    setSelectedSlide(null);
    setForm(initialForm);
    setImageFile(null);
    setFormError("");
    setShowForm(true);
  };

  const handleEdit = (slide) => {
    setSelectedSlide(slide);
    setForm({
      title: slide.title || "",
      subtitle: slide.subtitle || "",
      link: slide.link || "",
      orderIndex: slide.orderIndex !== undefined ? slide.orderIndex : 0,
      active: slide.active === true || slide.active === "true",
    });
    setImageFile(null);
    setFormError("");
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setSelectedSlide(null);
    setForm(initialForm);
    setImageFile(null);
    setFormError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError("");

    try {
      const payload = {
        title: form.title?.trim() || "",
        subtitle: form.subtitle?.trim() || "",
        link: form.link?.trim() || "",
        orderIndex: Number(form.orderIndex || 0),
        active: form.active === true || form.active === "true",
      };

      const formData = new FormData();
      formData.append(
        "data",
        new Blob([JSON.stringify(payload)], { type: "application/json" })
      );

      if (imageFile) {
        formData.append("image", imageFile);
      }

      if (selectedSlide) {
        await updateSlide(selectedSlide.id, formData);
      } else {
        if (!imageFile) {
          throw new Error("La imagen de fondo es obligatoria para nuevos banners.");
        }
        await createSlide(formData);
      }

      await loadSlides();
      handleCloseForm();
    } catch (err) {
      console.error(err);
      setFormError(err.message || "Ocurrió un error al guardar la diapositiva.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClick = (slide) => {
    setSlideToDelete(slide);
  };

  const confirmDelete = async () => {
    if (!slideToDelete) return;
    setSaving(true);
    try {
      await deleteSlide(slideToDelete.id);
      await loadSlides();
      setSlideToDelete(null);
    } catch (err) {
      console.error(err);
      setError("No se pudo eliminar el banner seleccionado.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <PageHeader
          title="Carrusel de Inicio"
          description="Administra los banners publicitarios que se muestran en la página principal del cliente."
        />
        <button
          onClick={handleCreate}
          className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 font-semibold text-white shadow-lg transition hover:bg-slate-800 self-start sm:self-auto"
        >
          <Plus size={18} />
          Nuevo Banner
        </button>
      </motion.div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Grid of Banners */}
      {loading ? (
        <div className="text-center py-12 text-slate-500 font-semibold">Cargando banners...</div>
      ) : slides.length === 0 ? (
        <div className="text-center py-12 border border-dashed border-slate-200 bg-white rounded-3xl text-slate-500 font-medium">
          No hay banners registrados en el carrusel. ¡Crea uno nuevo!
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {slides.map((slide) => (
            <motion.div
              key={slide.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`relative overflow-hidden rounded-3xl border bg-white shadow-sm flex flex-col ${
                slide.active ? "border-slate-200" : "border-slate-200 opacity-60"
              }`}
            >
              {/* Slide image background preview */}
              <div className="relative h-44 w-full bg-slate-100 overflow-hidden">
                <img
                  src={getImageUrl(slide.imageUrl)}
                  alt={slide.title}
                  className="h-full w-full object-cover"
                />
                <div className="absolute top-3 right-3 flex gap-2">
                  <span className="bg-slate-950/80 text-white font-mono text-xs px-2.5 py-1 rounded-full">
                    Orden: {slide.orderIndex}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-bold ${
                      slide.active
                        ? "bg-emerald-500 text-white"
                        : "bg-amber-500 text-white"
                    }`}
                  >
                    {slide.active ? <Eye size={12} /> : <EyeOff size={12} />}
                    {slide.active ? "Activo" : "Oculto"}
                  </span>
                </div>
              </div>

              {/* Text content details */}
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 text-lg line-clamp-1">{slide.title || "(Sin título)"}</h3>
                  <p className="text-sm text-slate-500 mt-1 line-clamp-2">{slide.subtitle || "(Sin descripción)"}</p>
                  {slide.link && (() => {
                    const match = slide.link.match(/categoria=(.+)/);
                    const catName = match ? decodeURIComponent(match[1]) : slide.link;
                    return (
                      <div className="mt-3 inline-flex items-center gap-1.5 rounded-2xl border border-indigo-100 bg-indigo-50 px-3 py-1.5">
                        <svg xmlns="http://www.w3.org/2000/svg" className="text-indigo-500" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>
                        <span className="text-xs font-semibold text-indigo-700">{catName}</span>
                      </div>
                    );
                  })()}

                </div>

                {/* Actions */}
                <div className="mt-5 pt-4 border-t border-slate-100 flex justify-end gap-2">
                  <button
                    onClick={() => handleEdit(slide)}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 transition"
                    title="Editar"
                  >
                    <Edit2 size={16} />
                  </button>
                  <button
                    onClick={() => handleDeleteClick(slide)}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-red-100 text-red-600 hover:bg-red-50 transition"
                    title="Eliminar"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {showForm && (
        <CarouselFormModal
          selectedSlide={selectedSlide}
          form={form}
          categories={categories}
          error={formError}
          saving={saving}
          onChange={handleChange}
          onImageChange={handleImageChange}
          imageFile={imageFile}
          onClose={handleCloseForm}
          onSubmit={handleSubmit}
        />
      )}

      {slideToDelete && (
        <ConfirmModal
          title="Eliminar Banner"
          description={`¿Estás seguro de que deseas eliminar el banner "${slideToDelete.title || "sin título"}"? Esta acción no se puede deshacer.`}
          confirmText="Eliminar"
          cancelText="Cancelar"
          onConfirm={confirmDelete}
          onCancel={() => setSlideToDelete(null)}
          loading={saving}
        />
      )}
    </div>
  );
}

export default CarouselPage;

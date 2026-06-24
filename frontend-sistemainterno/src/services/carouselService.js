import api from "./api";

export const getAdminSlides = async () => {
  const response = await api.get("/admin/carousel");
  return response.data;
};

export const createSlide = async (formData) => {
  const response = await api.post("/admin/carousel", formData);
  return response.data;
};

export const updateSlide = async (id, formData) => {
  const response = await api.put(`/admin/carousel/${id}`, formData);
  return response.data;
};

export const deleteSlide = async (id) => {
  const response = await api.delete(`/admin/carousel/${id}`);
  return response.data;
};

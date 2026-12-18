import api from "./api";

export const getProducts = async (page = null) => {
	const url = page !== null ? `/products?page=${page}` : "/products";
  const response = await api.get(url);
  return response.data;
};

export const getInternalProducts = async (page = null) => {
	const url = page !== null ? `/products?page=${page}` : "/products/internal";
	const response = await api.get(url);
	return response.data;
};

export const getProduct = async (id) => {
  const response = await api.get(
		`/products/${id}`,
  );

  return response.data;
};

export const getInternalProduct = async (id) => {
	const response = await api.get(`/products/internal/${id}`);
	return response.data;
};

export const createProduct = async (formData) => {
  const response = await api.post(
    "/products",
    formData,
  );

  return response.data;
};

export const updateProduct = async (
  id,
  formData,
) => {
  const response = await api.put(
    `/products/${id}`,
    formData,
  );

  return response.data;
};

export const deactivateProduct = async (id) => {
  const response = await api.patch(
    `/products/${id}/inactive`,
  );

  return response.data;
};

export const activateProduct = async (id) => {
  const response = await api.patch(
    `/products/${id}/active`,
  );

  return response.data;
};

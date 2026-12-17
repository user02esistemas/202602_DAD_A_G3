import api from "./api";

export const getUnitsByProduct = async (productId) => {
  const response = await api.get(`/product-units/product/${productId}`);
  return response.data;
};

export const getAvailableUnits = async (productId) => {
  const response = await api.get(`/product-units/available/${productId}`);
  return response.data;
};

export const lookupSerial = async (serial) => {
  const response = await api.get(
    `/product-units/lookup?serial=${encodeURIComponent(serial)}`
  );
  return response.data;
};

export const registerProductUnits = async (productId, payload) => {
  const response = await api.post(`/product-units/product/${productId}`, payload);
  return response.data;
};

export const updateUnitStatus = async (unitId, status, notes = null) => {
  const response = await api.patch(`/product-units/${unitId}/status`, {
    status,
    notes,
  });
  return response.data;
};

import api from "./api";

export const getSupplierOrders = async () => {
  const response = await api.get("/supplier-orders");
  return response.data;
};

export const createSupplierOrder = async (orderData) => {
  const response = await api.post("/supplier-orders", orderData);
  return response.data;
};

export const receiveSupplierOrder = async (orderId, receiveData) => {
  const response = await api.put(`/supplier-orders/${orderId}/receive`, receiveData);
  return response.data;
};

export const updateSupplierOrder = async (orderId, orderData) => {
  const response = await api.put(`/supplier-orders/${orderId}`, orderData);
  return response.data;
};

export const deleteSupplierOrder = async (orderId) => {
  const response = await api.delete(`/supplier-orders/${orderId}`);
  return response.data;
};

export const sendSupplierOrderEmail = async (orderId, email) => {
  const response = await api.post(`/supplier-orders/${orderId}/send-email`, { email });
  return response.data;
};

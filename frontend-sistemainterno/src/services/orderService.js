import api from "./api";

export const getAllOrders = async () => {
  const response = await api.get("/pedidos/todos");
  return response.data;
};

export const updateOrderStatus = async (id, status, serialAssignments = null) => {
  const response = await api.patch(
    `/pedidos/${id}/estado?status=${encodeURIComponent(status)}`,
    serialAssignments ? { status, serialAssignments } : undefined
  );
  return response.data;
};

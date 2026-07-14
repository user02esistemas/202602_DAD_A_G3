import api from "./api";

export const getAllEnvios = async () => {
  const response = await api.get("/envios");
  return response.data;
};

export const getMyEnvios = async () => {
  const response = await api.get("/envios/repartidor");
  return response.data;
};

export const createEnvio = async (saleId, repartidorId, destino) => {
  const response = await api.post("/envios", {
    saleId,
    repartidorId,
    destino,
  });
  return response.data;
};

export const updateEnvioEstado = async (id, estado) => {
  const response = await api.patch(`/envios/${id}/estado?estado=${estado}`);
  return response.data;
};

export const getRepartidores = async () => {
  const response = await api.get("/envios/repartidores");
  return response.data;
};

export const updateEnvioRepartidor = async (id, repartidorId) => {
  const response = await api.put(`/envios/${id}/repartidor?repartidorId=${repartidorId}`);
  return response.data;
};

export const entregarEnvio = async (id, receivedBy, fotoFile) => {
  const formData = new FormData();
  formData.append("receivedBy", receivedBy);
  if (fotoFile) {
    formData.append("foto", fotoFile);
  }
  const response = await api.put(`/envios/${id}/entregar`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
};

export const verificarEntregaExito = async (id) => {
  const response = await api.put(`/envios/${id}/verificar-exito`);
  return response.data;
};

export const registrarInfraccion = async (id, motivo) => {
  const response = await api.put(`/envios/${id}/infraccion?motivo=${encodeURIComponent(motivo)}`);
  return response.data;
};

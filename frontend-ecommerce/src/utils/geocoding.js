import api from "../api";

export const DEPARTMENTS = {
  Lambayeque: ["Chiclayo", "Lambayeque", "Ferreñafe"],
  Lima: ["Lima", "Miraflores", "San Isidro"],
};

export function departmentForCity(city = "") {
  const normalized = city.trim().toLowerCase();
  if (DEPARTMENTS.Lima.some((item) => item.toLowerCase() === normalized)) {
    return "Lima";
  }
  return "Lambayeque";
}

export function defaultCoordsFor(cityOrDepartment = "") {
  const normalized = cityOrDepartment.trim().toLowerCase();
  if (normalized.includes("lima") || normalized.includes("miraflores") || normalized.includes("san isidro")) {
    return [-12.0464, -77.0428];
  }
  return [-6.7719, -79.8441];
}

export function initLeafletIcons() {
  if (!window.L) return;
  delete window.L.Icon.Default.prototype._getIconUrl;
  window.L.Icon.Default.mergeOptions({
    iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
    iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
    shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  });
}

export async function searchAddressCoords(address, city) {
  const { data } = await api.get("/ubicaciones/buscar", {
    params: { direccion: address.trim(), ciudad: (city || "Chiclayo").trim() },
  });
  return Array.isArray(data) ? data : [];
}

export async function reverseAddressCoords(lat, lon) {
  const { data } = await api.get("/ubicaciones/inversa", {
    params: { lat, lon },
  });
  return data;
}

import React, { useState, useEffect, useRef } from "react";
import { X, MapPin } from "lucide-react";
import {
  DEPARTMENTS,
  defaultCoordsFor,
  departmentForCity,
  initLeafletIcons,
  reverseAddressCoords,
  searchAddressCoords,
} from "../utils/geocoding";

const COORDS_KEY = "perunec_delivery_coords";

function readStoredCoords() {
  try {
    const raw = sessionStorage.getItem(COORDS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Number.isFinite(parsed?.lat) && Number.isFinite(parsed?.lng)) {
      return [parsed.lat, parsed.lng];
    }
  } catch {
    return null;
  }
  return null;
}

export function LocationModal({ onClose, onSelect, current = "Chiclayo" }) {
  const initialCity = current || "Chiclayo";
  const [department, setDepartment] = useState(() => departmentForCity(initialCity));
  const provinces = DEPARTMENTS[department] || DEPARTMENTS.Lambayeque;
  const [province, setProvince] = useState(() =>
    provinces.includes(initialCity) ? initialCity : provinces[0]
  );
  const [address, setAddress] = useState(() => sessionStorage.getItem("perunec_exact_address") || "");
  const [coords, setCoords] = useState(() => readStoredCoords());
  const [searching, setSearching] = useState(false);
  const [mapError, setMapError] = useState("");
  const mapRef = useRef(null);
  const markerRef = useRef(null);

  useEffect(() => {
    if (!window.L) return;
    initLeafletIcons();

    const initialPoint = coords || defaultCoordsFor(province || department);

    const timer = setTimeout(() => {
      const container = document.getElementById("modal-map");
      if (!container) return;

      if (mapRef.current) {
        mapRef.current.remove();
      }

      const map = window.L.map("modal-map").setView(initialPoint, coords ? 16 : 14);
      mapRef.current = map;

      window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap",
      }).addTo(map);

      const marker = window.L.marker(initialPoint, { draggable: true }).addTo(map);
      markerRef.current = marker;

      const reverseGeocode = async (lat, lng) => {
        setCoords([lat, lng]);
        setMapError("");
        try {
          const data = await reverseAddressCoords(lat, lng);
          if (data?.address) {
            setAddress(data.address);
          }
          const cityText = `${data?.city || ""} ${data?.state || ""}`.toLowerCase();
          if (cityText.includes("lima")) {
            setDepartment("Lima");
            setProvince("Lima");
          } else if (cityText.includes("chiclayo")) {
            setDepartment("Lambayeque");
            setProvince("Chiclayo");
          }
        } catch (e) {
          console.error(e);
        }
      };

      marker.on("dragend", (e) => {
        const { lat, lng } = e.target.getLatLng();
        reverseGeocode(lat, lng);
      });

      map.on("click", (e) => {
        const { lat, lng } = e.latlng;
        marker.setLatLng([lat, lng]);
        reverseGeocode(lat, lng);
      });
    }, 150);

    return () => {
      clearTimeout(timer);
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      markerRef.current = null;
    };
  }, [department]);

  const handleSearchAddress = async () => {
    if (!address.trim()) return;
    setSearching(true);
    setMapError("");
    try {
      const matches = await searchAddressCoords(address, province);
      if (matches.length > 0) {
        const nextCoords = [matches[0].latitude, matches[0].longitude];
        setCoords(nextCoords);
        if (mapRef.current) {
          mapRef.current.setView(nextCoords, 17);
        }
        if (markerRef.current) {
          markerRef.current.setLatLng(nextCoords);
        }
      } else {
        setMapError("No se pudo localizar la dirección exacta. Marca el punto haciendo clic en el mapa.");
      }
    } catch (e) {
      setMapError(e.response?.data?.message || "No se pudo consultar la ubicación. Marca el punto en el mapa.");
    } finally {
      setSearching(false);
    }
  };

  const handleConfirm = () => {
    const markerPos = markerRef.current?.getLatLng();
    const finalCoords = markerPos
      ? { lat: markerPos.lat, lng: markerPos.lng }
      : coords
      ? { lat: coords[0], lng: coords[1] }
      : null;
    onSelect(province, address.trim(), finalCoords);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section className="modal" onClick={(e) => e.stopPropagation()} style={{ width: "95%", maxWidth: "480px" }}>
        <button className="icon-btn close" onClick={onClose}><X /></button>
        <h2 style={{ marginBottom: "14px" }}>Elige tu ubicación exacta</h2>

        {/* Dropdowns */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "12px" }}>
          <div>
            <span style={{ fontSize: "10px", fontWeight: "bold", color: "#6b7280", textTransform: "uppercase", display: "block", marginBottom: "4px" }}>Departamento</span>
            <select
              value={department}
              onChange={(event) => {
                const val = event.target.value;
                const nextProvinces = DEPARTMENTS[val] || DEPARTMENTS.Lambayeque;
                const nextCity = nextProvinces[0];
                setDepartment(val);
                setProvince(nextCity);
                const nextCenter = defaultCoordsFor(nextCity);
                setCoords(nextCenter);
              }}
              style={{ width: "100%", padding: "8px", borderRadius: "8px", border: "1px solid #d1d5db" }}
            >
              {Object.keys(DEPARTMENTS).map((dep) => (
                <option key={dep} value={dep}>{dep}</option>
              ))}
            </select>
          </div>
          <div>
            <span style={{ fontSize: "10px", fontWeight: "bold", color: "#6b7280", textTransform: "uppercase", display: "block", marginBottom: "4px" }}>Provincia / Distrito</span>
            <select
              value={province}
              onChange={(event) => {
                const nextCity = event.target.value;
                setProvince(nextCity);
                const nextCenter = defaultCoordsFor(nextCity);
                setCoords(nextCenter);
                if (mapRef.current && markerRef.current) {
                  mapRef.current.setView(nextCenter, 14);
                  markerRef.current.setLatLng(nextCenter);
                }
              }}
              style={{ width: "100%", padding: "8px", borderRadius: "8px", border: "1px solid #d1d5db" }}
            >
              {provinces.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>
        </div>

        {/* Exact Address input */}
        <div style={{ marginBottom: "12px" }}>
          <span style={{ fontSize: "10px", fontWeight: "bold", color: "#6b7280", textTransform: "uppercase", display: "block", marginBottom: "4px" }}>Dirección exacta de tu casa</span>
          <div style={{ display: "flex", gap: "8px" }}>
            <div style={{ position: "relative", flex: 1 }}>
              <MapPin size={14} style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "#9ca3af" }} />
              <input
                type="text"
                placeholder="Escribe tu calle y número (Ej: Av. Balta 123)"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                style={{ width: "100%", padding: "8px 8px 8px 30px", borderRadius: "8px", border: "1px solid #d1d5db", fontSize: "13px" }}
              />
            </div>
            <button
              type="button"
              onClick={handleSearchAddress}
              disabled={searching}
              style={{
                padding: "8px 12px",
                fontSize: "11px",
                fontWeight: "bold",
                borderRadius: "8px",
                border: "1px solid #d8dee8",
                background: "#f3f4f6",
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              {searching ? "Buscando..." : "Ubicar"}
            </button>
          </div>
        </div>

        {/* Map Container */}
        <div style={{ marginBottom: "16px" }}>
          <span style={{ fontSize: "10px", fontWeight: "bold", color: "#6b7280", textTransform: "uppercase", display: "block", marginBottom: "6px" }}>Confirma tu ubicación en el mapa:</span>
          <div
            id="modal-map"
            style={{
              height: "180px",
              width: "100%",
              borderRadius: "10px",
              border: "1px solid #d1d5db",
              zIndex: 1,
            }}
          />
          {coords && (
            <span style={{ fontSize: "11px", color: "#475569", display: "block", marginTop: "6px" }}>
              Coordenadas: {coords[0].toFixed(6)}, {coords[1].toFixed(6)}
            </span>
          )}
          {mapError && (
            <p className="alert" style={{ marginTop: "8px", fontSize: "12px" }}>{mapError}</p>
          )}
        </div>

        <button className="primary" onClick={handleConfirm} style={{ width: "100%", padding: "10px", fontWeight: "bold" }}>
          Usar {province} y Confirmar Ubicación
        </button>
      </section>
    </div>
  );
}

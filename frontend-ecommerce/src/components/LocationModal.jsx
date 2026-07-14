import React, { useState, useEffect, useRef } from "react";
import { X, MapPin, Search } from "lucide-react";

export function LocationModal({ onClose, onSelect, current = "Chiclayo" }) {
  const [department, setDepartment] = useState(current === "Lima" ? "Lima" : "Lambayeque");
  const provinces = department === "Lima" ? ["Lima", "Miraflores", "San Isidro"] : ["Chiclayo", "Lambayeque", "Ferreñafe"];
  const [province, setProvince] = useState(current);
  const [address, setAddress] = useState(() => sessionStorage.getItem("perunec_exact_address") || "");
  const [searching, setSearching] = useState(false);
  const mapRef = useRef(null);
  const markerRef = useRef(null);

  useEffect(() => {
    // Ensure L is loaded
    if (!window.L) return;

    // Fix icons
    delete window.L.Icon.Default.prototype._getIconUrl;
    window.L.Icon.Default.mergeOptions({
      iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
      iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
      shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png"
    });

    const defaultCoords = province === "Lima" || department === "Lima"
      ? [-12.0464, -77.0428] 
      : [-6.7719, -79.8441]; // Chiclayo

    const timer = setTimeout(() => {
      const container = document.getElementById("modal-map");
      if (!container) return;

      if (mapRef.current) {
        mapRef.current.remove();
      }

      const map = window.L.map("modal-map").setView(defaultCoords, 14);
      mapRef.current = map;

      window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; OpenStreetMap'
      }).addTo(map);

      const marker = window.L.marker(defaultCoords, { draggable: true }).addTo(map);
      markerRef.current = marker;

      const reverseGeocode = async (lat, lng) => {
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`);
          const data = await res.json();
          if (data && data.address) {
            const addr = data.address;
            
            // Extract clean address parts
            const road = addr.road || addr.pedestrian || addr.path || "";
            const houseNumber = addr.house_number || "";
            const neighborhood = addr.neighbourhood || addr.suburb || addr.residential || "";
            const city = addr.city || addr.town || addr.village || addr.county || "";

            // Auto-update province dropdown if detected
            if (city.toLowerCase().includes("lima") || addr.state?.toLowerCase().includes("lima")) {
              setDepartment("Lima");
              setProvince("Lima");
            } else if (city.toLowerCase().includes("chiclayo")) {
              setDepartment("Lambayeque");
              setProvince("Chiclayo");
            }

            const parts = [];
            if (road) {
              parts.push(road + (houseNumber ? " " + houseNumber : ""));
            }
            if (neighborhood) {
              parts.push(neighborhood);
            }
            if (city) {
              parts.push(city);
            }

            const formatted = parts.length > 0 ? parts.join(", ") : data.display_name;
            setAddress(formatted);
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
    try {
      const query = `${address.trim()}, ${province}, Peru`;
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`);
      const data = await res.json();
      if (data && data.length > 0) {
        const { lat, lon } = data[0];
        const coords = [parseFloat(lat), parseFloat(lon)];
        if (mapRef.current) {
          mapRef.current.setView(coords, 17);
        }
        if (markerRef.current) {
          markerRef.current.setLatLng(coords);
        }
      } else {
        alert("No se pudo localizar la dirección exacta en el mapa. Intenta marcarla manualmente haciendo clic en el mapa.");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSearching(false);
    }
  };

  const handleConfirm = () => {
    onSelect(province, address);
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
                setDepartment(val); 
                setProvince(val === "Lima" ? "Lima" : "Chiclayo"); 
              }}
              style={{ width: "100%", padding: "8px", borderRadius: "8px", border: "1px solid #d1d5db" }}
            >
              <option value="Lambayeque">Lambayeque</option>
              <option value="Lima">Lima</option>
            </select>
          </div>
          <div>
            <span style={{ fontSize: "10px", fontWeight: "bold", color: "#6b7280", textTransform: "uppercase", display: "block", marginBottom: "4px" }}>Provincia / Distrito</span>
            <select 
              value={province} 
              onChange={(event) => setProvince(event.target.value)}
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
                whiteSpace: "nowrap"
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
              zIndex: 1
            }}
          />
        </div>

        <button className="primary" onClick={handleConfirm} style={{ width: "100%", py: "10px", fontWeight: "bold" }}>
          Usar {province} y Confirmar Ubicación
        </button>
      </section>
    </div>
  );
}

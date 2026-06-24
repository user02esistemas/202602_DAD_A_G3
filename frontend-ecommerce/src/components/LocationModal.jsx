import React, { useState } from "react";
import { X } from "lucide-react";

export function LocationModal({ onClose, onSelect }) {
  const [department, setDepartment] = useState("Lambayeque");
  const provinces = department === "Lima" ? ["Lima", "Miraflores", "San Isidro"] : ["Chiclayo", "Lambayeque", "Ferreñafe"];
  const [province, setProvince] = useState(provinces[0]);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn close" onClick={onClose}><X /></button>
        <h2>Elige tu ubicación</h2>
        <select value={department} onChange={(event) => { setDepartment(event.target.value); setProvince(event.target.value === "Lima" ? "Lima" : "Chiclayo"); }}>
          <option>Lambayeque</option>
          <option>Lima</option>
        </select>
        <select value={province} onChange={(event) => setProvince(event.target.value)}>
          {provinces.map((item) => <option key={item}>{item}</option>)}
        </select>
        <button className="primary" onClick={() => onSelect(province)}>Usar {province}</button>
      </section>
    </div>
  );
}

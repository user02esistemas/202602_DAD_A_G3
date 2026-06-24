import React from "react";

export function ConfirmModal({ onCancel, onConfirm }) {
  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <section className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>¿Remover este artículo?</h2>
        <p>¿Estás seguro de que deseas remover este artículo de tu carrito?</p>
        <div className="modal-actions">
          <button onClick={onCancel}>Conservar</button>
          <button className="primary" onClick={onConfirm}>Sí, remover</button>
        </div>
      </section>
    </div>
  );
}

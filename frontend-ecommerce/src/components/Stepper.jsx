import React from "react";
import { Check } from "lucide-react";

export function Stepper({ step }) {
  return (
    <div className="checkout-stepper">
      {["Carrito", "Pago", "Confirmación", "Pago Realizado"].map((label, index) => (
        <span key={label} className={step >= index + 1 ? "active" : ""}>
          {step > index + 1 ? <Check size={14} /> : index + 1}. {label}
        </span>
      ))}
    </div>
  );
}

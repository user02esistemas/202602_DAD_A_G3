import React from "react";
import { Package } from "lucide-react";

export function EmptyState({ title, text }) {
  return (
    <div className="empty">
      <Package />
      <h2>{title}</h2>
      <p>{text}</p>
    </div>
  );
}

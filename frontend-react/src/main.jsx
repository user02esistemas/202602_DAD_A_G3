import React from "react";
import ReactDOM from "react-dom/client";

import App from "./App";
import "./index.css";

import { UIProvider } from "./contexts/UIContext";
import { AuthProvider } from "./contexts/AuthContext";
import { CartProvider } from "./contexts/CartContext";

ReactDOM.createRoot(
  document.getElementById("root")
).render(
  <React.StrictMode>
    <AuthProvider>
      <UIProvider>
        <CartProvider>
          <App />
        </CartProvider>
      </UIProvider>
    </AuthProvider>
  </React.StrictMode>
);
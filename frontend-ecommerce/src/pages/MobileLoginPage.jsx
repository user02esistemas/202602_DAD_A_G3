import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import api from "../api";
import { useAuth } from "../context/AuthContext";

const APP_RETURN_INTENT =
  "intent://google/return#Intent;scheme=perunec;package=pe.perunec.perunec_store;end";

export function MobileLoginPage() {
  const [params] = useSearchParams();
  const id = params.get("request") || "";
  const valid = /^[A-Za-z0-9_-]{24}$/.test(id);
  const { user, logout } = useAuth();
  const [approved, setApproved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!approved) return;
    const timer = window.setTimeout(() => {
      window.location.href = APP_RETURN_INTENT;
    }, 350);
    return () => window.clearTimeout(timer);
  }, [approved]);

  const finish = async (credential) => {
    if (!valid || busy || approved) return;
    setBusy(true);
    setMessage("");
    try {
      if (credential) {
        await api.post("/auth/mobile/google", { id, idToken: credential });
      } else {
        await api.post("/auth/mobile/confirm", { id });
      }
      setApproved(true);
    } catch (error) {
      if (!credential && (error.response?.status === 401 || error.response?.status === 403)) {
        logout();
        setMessage("Tu sesión web expiró. Selecciona tu cuenta con Google abajo.");
      } else {
        setMessage(error.response?.data?.message || "No se pudo vincular la cuenta.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card" style={{ display: "grid", gap: "12px" }}>
        <h1>Vincular con PerúNec</h1>
        {!valid ? <p>Abre esta página desde la app.</p> : approved ? (
          <>
            <p>Sesión lista. Vuelve a la app para continuar.</p>
            <a className="primary pill wide link-btn" style={{ justifyContent: "center" }} href={APP_RETURN_INTENT}>
              Volver a PerúNec
            </a>
          </>
        ) : (
          <>
            <p>Usa esta página para iniciar sesión en la app móvil. Código {id.slice(-6).toUpperCase()}.</p>
            {user?.role?.toUpperCase() === "CLIENTE" && (
              <button type="button" className="primary pill wide" disabled={busy} onClick={() => finish()}>
                Usar mi cuenta web ({user.email})
              </button>
            )}
            {!busy && (
              <div style={{ display: "flex", justifyContent: "center" }}>
                <GoogleLogin
                  onSuccess={({ credential }) => {
                    if (credential) finish(credential);
                  }}
                  onError={() => setMessage("Google no devolvió una credencial.")}
                />
              </div>
            )}
            {busy && <p>Verificando la cuenta…</p>}
            {message && <p role="alert" className="alert">{message}</p>}
          </>
        )}
      </section>
    </main>
  );
}

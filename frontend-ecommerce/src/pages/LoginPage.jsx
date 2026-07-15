import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import { GoogleLogin } from "@react-oauth/google";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { Layout } from "../components/Layout";

export function LoginPage({ mode = "login" }) {
  const [isRegister, setIsRegister] = useState(mode === "register");
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const { login, register, loginWithGoogle } = useAuth();
  const { mergeAnonymousCart } = useCart();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get("next") || "/";

  // Identificador is valid if DNI of 8 digits OR standard email
  const validIdentifier = /^\d{8}$/.test(form.identifier || "") || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.identifier || "");
  const canLogin = validIdentifier && (form.password || "").length >= 6;

  const canRegister =
    (form.fullName || "").trim().length > 2 &&
    /^\d{8}$/.test(form.dni || "") &&
    /^9\d{8}$/.test(form.phone || "") &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email || "") &&
    (form.password || "").length >= 6 &&
    form.password === form.confirmPassword;

  const handleIdentifierChange = (e) => {
    let val = e.target.value;
    // DNI 8-digit numeric restriction
    if (/^\d*$/.test(val)) {
      val = val.slice(0, 8);
    }
    setForm({ ...form, identifier: val });
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setLoading(true);
    setMessage("");
    try {
      await loginWithGoogle(credentialResponse.credential);
      await mergeAnonymousCart();
      navigate(next);
    } catch (error) {
      setMessage(error.response?.data?.message || "No se pudo iniciar sesión con Google");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleError = () => {
    setMessage("Error en el inicio de sesión con Google");
  };

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      isRegister ? await register(form) : await login(form);
      await mergeAnonymousCart();
      navigate(next);
    } catch (error) {
      setMessage(error.response?.data?.message || "No se pudo completar la operación");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <section className="auth-page">
        <form className="auth-card" onSubmit={submit}>
          <h1>{isRegister ? "Crea tu Cuenta" : "Iniciar Sesión"}</h1>
          {params.get("alert") && (
            <p className="alert" style={{ marginBottom: "12px" }}>
              {params.get("alert") === "pedidos"
                ? "Por favor, inicia sesión para verificar tus compras anteriores."
                : params.get("alert") === "checkout"
                ? "Por favor, inicia sesión para continuar con el pago."
                : params.get("alert") === "restricted"
                ? "Acceso restringido. Por favor, inicia sesión."
                : "Por favor, inicia sesión para continuar."}
            </p>
          )}
          {isRegister ? (
            <>
              <input
                placeholder="Nombre Completo"
                value={form.fullName || ""}
                onChange={(e) => setForm({ ...form, fullName: e.target.value.replace(/[^A-Za-zñÑáéíóúÁÉÍÓÚüÜ\s]/g, "") })}
                required
              />
              <input
                maxLength="9"
                placeholder="Celular de Contacto (9 dígitos)"
                value={form.phone || ""}
                onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "").slice(0, 9) })}
                required
              />
              <input
                maxLength="8"
                placeholder="Documento de Identidad (DNI)"
                value={form.dni || ""}
                onChange={(e) => setForm({ ...form, dni: e.target.value.replace(/\D/g, "").slice(0, 8) })}
                required
              />
              <input type="email" placeholder="Correo Electrónico" onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </>
          ) : (
            <label className="field">
              <Mail size={18} />
              <input
                placeholder="Ingresa tu correo o DNI"
                value={form.identifier || ""}
                onChange={handleIdentifierChange}
                required
              />
            </label>
          )}
          <label className="field">
            <Lock size={18} />
            <input type={showPassword ? "text" : "password"} placeholder={isRegister ? "Contraseña Nueva" : "Ingresa tu contraseña"} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            <button type="button" onClick={() => setShowPassword(!showPassword)}>{showPassword ? <Eye size={18} /> : <EyeOff size={18} />}</button>
          </label>
          {isRegister && <input type="password" placeholder="Confirmación de Contraseña" onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} required />}
          {!isRegister && <button type="button" className="text-link">¿Olvidaste tu contraseña?</button>}
          {message && <p className="alert" style={{ marginTop: "8px" }}>{message}</p>}
          <button className="primary pill wide" disabled={loading || (isRegister ? !canRegister : !canLogin)} style={{ marginTop: "14px" }}>
            {loading ? <span className="spinner" /> : isRegister ? "Crear cuenta" : "Ingresar"}
          </button>
          {!isRegister && (
            <>
              <div className="separator">o continúa con</div>
              <div style={{ display: "flex", justifyContent: "center", marginTop: "10px" }}>
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={handleGoogleError}
                  useOneTap
                />
              </div>
            </>
          )}
          <div className="auth-foot">
            {isRegister ? "¿Ya tienes cuenta? " : "¿Primera vez en PeruNec? "}
            <button type="button" onClick={() => setIsRegister(!isRegister)}>{isRegister ? "Inicia Sesión" : "Crea tu cuenta"}</button>
          </div>
        </form>
      </section>
    </Layout>
  );
}

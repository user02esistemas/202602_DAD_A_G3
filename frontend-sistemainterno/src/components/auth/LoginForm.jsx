import { useState } from "react";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "@/contexts/AuthContext";
import * as authService from "@/services/authService";

import logo from "@/assets/images/logo.png";

function LoginForm() {
  const navigate = useNavigate();

  const { login } = useAuth();

  const [showPassword, setShowPassword] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response =
        await authService.login(form);

      localStorage.setItem(
        "token",
        response.token
      );

      login({
        id: response.id,
        firstName: response.firstName,
        lastName: response.lastName,
        email: response.email,
        role: response.role,
      });

      const role = response.role?.toUpperCase();
      if (role === "ADMINISTRADOR") {
        navigate("/admin");
      } else if (role === "CAJERO") {
        navigate("/personal/cajero");
      } else if (role === "ALMACENERO") {
        navigate("/personal/almacenero");
      } else if (role === "PERSONAL") {
        navigate("/personal");
      } else if (role === "REPARTIDOR") {
        navigate("/repartidor");
      } else {
        navigate("/admin");
      }

    } catch (error) {

      console.error(error);

      setError(
        error?.response?.data?.message ||
        "Correo o contraseña incorrectos"
      );

    } finally {

      setLoading(false);

    }
  };

  return (
    <div
      className="
        flex
        items-center
        justify-center
        p-8
        md:p-12
      "
    >
      <div className="w-full max-w-md">

        <img
          src={logo}
          alt="PERUNEC"
          className="
            h-20
            mx-auto
            mb-6
            lg:hidden
          "
        />

        <h1
          className="
            text-4xl
            font-bold
            text-slate-900
          "
        >
          Iniciar sesión
        </h1>

        <p className="text-slate-500 mt-2">
          Ingresa tus credenciales para continuar.
        </p>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 mt-8"
        >
          {error && (
            <div
              className="
                bg-red-50
                border
                border-red-200
                text-red-600
                px-4
                py-3
                rounded-xl
                text-sm
              "
            >
              {error}
            </div>
          )}

          <input
            type="email"
            name="email"
            required
            value={form.email}
            onChange={handleChange}
            placeholder="correo@empresa.com"
            className="
              w-full
              px-4
              py-3
              rounded-xl
              border
              border-slate-300
              focus:outline-none
              focus:ring-4
              focus:ring-blue-100
            "
          />

          <div className="relative">
            <input
              type={
                showPassword
                  ? "text"
                  : "password"
              }
              name="password"
              required
              value={form.password}
              onChange={handleChange}
              placeholder="********"
              className="
                w-full
                px-4
                py-3
                pr-12
                rounded-xl
                border
                border-slate-300
                focus:outline-none
                focus:ring-4
                focus:ring-blue-100
              "
            />

            <button
              type="button"
              onClick={() =>
                setShowPassword(
                  !showPassword
                )
              }
              className="
                absolute
                right-4
                top-1/2
                -translate-y-1/2
              "
            >
              {showPassword ? (
                <EyeOff size={20} />
              ) : (
                <Eye size={20} />
              )}
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="
              w-full
              py-3
              rounded-xl
              bg-slate-900
              hover:bg-slate-800
              disabled:opacity-70
              text-white
              flex
              items-center
              justify-center
              gap-2
              transition-all
            "
          >
            <LogIn size={18} />

            {loading
              ? "Ingresando..."
              : "Ingresar"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default LoginForm;
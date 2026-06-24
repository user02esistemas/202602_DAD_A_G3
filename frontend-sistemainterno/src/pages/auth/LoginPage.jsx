import { motion } from "framer-motion";

import LoginBrand from "@/components/auth/LoginBrand";
import LoginForm from "@/components/auth/LoginForm";

function LoginPage() {
  return (
    <div
      className="
        min-h-screen
        bg-gradient-to-br
        from-slate-50
        via-white
        to-slate-100
        flex
        items-center
        justify-center
        p-6
      "
    >
      <motion.div
        initial={{
          opacity: 0,
          y: 20,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        transition={{
          duration: 0.5,
        }}
        className="
          w-full
          max-w-6xl
          bg-white/90
          backdrop-blur-md
          border
          border-slate-200
          rounded-3xl
          overflow-hidden
          shadow-2xl
          grid
          lg:grid-cols-2
        "
      >
        <LoginBrand />
        <LoginForm />
      </motion.div>
    </div>
  );
}

export default LoginPage;

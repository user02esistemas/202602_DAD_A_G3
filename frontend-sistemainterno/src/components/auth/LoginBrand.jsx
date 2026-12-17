import { motion } from "framer-motion";
import logo from "@/assets/images/logo.png";

function LoginBrand() {
  return (
    <div
      className="
        hidden
        lg:flex
        flex-col
        items-center
        justify-center
        p-12
        bg-gradient-to-br
        from-slate-100
        to-white
      "
    >
      <motion.img
        initial={{
          scale: 0.9,
          opacity: 0,
        }}
        animate={{
          scale: 1,
          opacity: 1,
        }}
        transition={{
          duration: 0.6,
        }}
        src={logo}
        alt="PeruNec"
        className="
          w-[340px]
          max-w-full
          object-contain
        "
      />
    </div>
  );
}

export default LoginBrand;

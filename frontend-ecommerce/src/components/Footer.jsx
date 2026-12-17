import React from "react";
import { Link } from "react-router-dom";
import { MapPin, Phone, Mail } from "lucide-react";
import perunecLogo from "../assets/perunec-logo.png";

export function Footer() {
  return (
    <footer className="bg-zinc-950 text-zinc-400 border-t border-zinc-900 font-sans mt-auto">
      {/* Sección Principal del Footer */}
      <div className="max-w-7xl mx-auto px-6 py-12 md:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 md:gap-12">
          
          {/* Columna 1: Información de la Empresa */}
          <div className="flex flex-col space-y-4">
            <div className="flex items-center space-x-2">
              <div className="bg-white rounded-lg px-2.5 py-1.5 inline-flex items-center">
                <img src={perunecLogo} alt="PeruNec" className="h-7 w-auto object-contain" />
              </div>
              <span className="text-xs bg-zinc-800 text-zinc-300 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                SAC
              </span>
            </div>
            <p className="text-sm text-zinc-500 leading-relaxed">
              Tu tienda de confianza para el mejor hardware gamer, componentes de PC y periféricos de alto rendimiento en el Perú.
            </p>
            <div className="space-y-3 pt-2">
              <div className="flex items-start space-x-3 text-sm hover:text-zinc-200 transition-colors duration-200">
                <MapPin size={18} className="text-red-500 shrink-0 mt-0.5" />
                <span>Av. Balta 1149, Pedro Ruiz 948</span>
              </div>
              <a 
                href="tel:+51987654321" 
                className="flex items-center space-x-3 text-sm hover:text-red-500 transition-colors duration-200 group"
              >
                <Phone size={18} className="text-red-500 group-hover:scale-110 transition-transform shrink-0" />
                <span>+51 987 654 321</span>
              </a>
              <div className="flex items-center space-x-3 text-sm hover:text-zinc-200 transition-colors duration-200">
                <Mail size={18} className="text-red-500 shrink-0" />
                <span>contacto@perunec.com</span>
              </div>
            </div>
          </div>

          {/* Columna 2: Enlaces Rápidos */}
          <div>
            <h3 className="text-white font-semibold text-base mb-6 tracking-wider uppercase relative after:content-[''] after:absolute after:-bottom-2 after:left-0 after:w-8 after:h-[2px] after:bg-red-600">
              Enlaces Rápidos
            </h3>
            <ul className="space-y-3 text-sm">
              <li>
                <Link to="/" className="hover:text-red-500 hover:translate-x-1 transition-all duration-200 inline-block">
                  Inicio
                </Link>
              </li>
              <li>
                <Link to="/productos" className="hover:text-red-500 hover:translate-x-1 transition-all duration-200 inline-block">
                  Productos
                </Link>
              </li>
              <li>
                <Link to="/nosotros" className="hover:text-red-500 hover:translate-x-1 transition-all duration-200 inline-block">
                  Nosotros
                </Link>
              </li>
              <li>
                <Link to="/contacto" className="hover:text-red-500 hover:translate-x-1 transition-all duration-200 inline-block">
                  Contacto
                </Link>
              </li>
            </ul>
          </div>

          {/* Columna 3: Soporte / Legal */}
          <div>
            <h3 className="text-white font-semibold text-base mb-6 tracking-wider uppercase relative after:content-[''] after:absolute after:-bottom-2 after:left-0 after:w-8 after:h-[2px] after:bg-red-600">
              Soporte y Legal
            </h3>
            <ul className="space-y-3 text-sm">
              <li>
                <Link to="/politicas-privacidad" className="hover:text-red-500 hover:translate-x-1 transition-all duration-200 inline-block">
                  Políticas de Privacidad
                </Link>
              </li>
              <li>
                <Link to="/terminos-condiciones" className="hover:text-red-500 hover:translate-x-1 transition-all duration-200 inline-block">
                  Términos y Condiciones
                </Link>
              </li>
              <li>
                <Link to="/libro-reclamaciones" className="hover:text-red-500 hover:translate-x-1 transition-all duration-200 inline-block">
                  Libro de Reclamaciones
                </Link>
              </li>
            </ul>
          </div>

          {/* Columna 4: Redes Sociales */}
          <div>
            <h3 className="text-white font-semibold text-base mb-6 tracking-wider uppercase relative after:content-[''] after:absolute after:-bottom-2 after:left-0 after:w-8 after:h-[2px] after:bg-red-600">
              Síguenos
            </h3>
            <p className="text-sm text-zinc-500 mb-4 leading-relaxed">
              Mantente al tanto de nuestros últimos lanzamientos y promociones tecnológicas exclusivas.
            </p>
            <div className="flex space-x-3 pt-2">
              <a 
                href="https://facebook.com" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-blue-600 hover:border-blue-600 transition-all duration-300"
                aria-label="Facebook"
              >
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                  <path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z"/>
                </svg>
              </a>
              <a 
                href="https://instagram.com" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-pink-600 hover:border-pink-600 transition-all duration-300"
                aria-label="Instagram"
              >
                <svg className="w-5 h-5 fill-none stroke-current stroke-2" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                </svg>
              </a>
              <a 
                href="https://wa.me/51987654321" 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-green-600 hover:border-green-600 transition-all duration-300"
                aria-label="WhatsApp"
              >
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                  <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.457L0 24zm6.59-4.846c1.665.988 3.3.486 4.7.487 5.539 0 10.043-4.502 10.046-10.04.002-2.68-1.038-5.2-2.931-7.093C16.502 3.525 14.17 2.486 12 2.486c-4.635 0-8.407 3.77-8.41 8.404-.001 1.942.505 3.84 1.472 5.521l-.979 3.575 3.574-.937zm11.3-3.142c-.29-.145-1.711-.844-1.976-.94-.266-.097-.46-.145-.652.146-.192.29-.745.94-.913 1.133-.167.194-.335.218-.625.073-.29-.145-1.224-.45-2.33-1.439-.86-.767-1.44-1.716-1.609-2.007-.168-.29-.018-.448.127-.592.13-.13.29-.34.436-.509.145-.17.193-.29.29-.483.097-.193.048-.361-.024-.507-.072-.145-.652-1.571-.893-2.152-.234-.567-.473-.488-.652-.497-.17-.008-.362-.01-.553-.01-.193 0-.507.072-.772.361-.266.29-1.013.99-1.013 2.415 0 1.424 1.037 2.803 1.182 2.996.145.193 2.04 3.114 4.946 4.368.691.298 1.23.476 1.65.61.694.22 1.328.19 1.83.114.56-.084 1.71-.699 1.952-1.375.242-.675.242-1.25.17-1.375-.072-.125-.266-.197-.556-.342z"/>
                </svg>
              </a>
            </div>
          </div>

        </div>

        {/* Separación y Copyright */}
        <div className="border-t border-zinc-900 mt-12 pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-zinc-500">
          <p className="text-center sm:text-left w-full sm:w-auto mb-4 sm:mb-0">
            &copy; 2026 PeruNec SAC. Todos los derechos reservados.
          </p>
          <div className="flex space-x-4">
            <span className="hover:text-zinc-300 transition-colors cursor-default">Chiclayo, Perú</span>
            <span className="text-zinc-800">|</span>
            <span className="hover:text-zinc-300 transition-colors cursor-default">Pago Seguro en Línea</span>
          </div>
        </div>

      </div>
    </footer>
  );
}

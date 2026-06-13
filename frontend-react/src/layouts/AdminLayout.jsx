import Sidebar from "@/components/layout/Sidebar";
import Navbar from "@/components/layout/Navbar";

function AdminLayout({ children }) {
  return (
    <div className="h-screen bg-slate-50 flex overflow-hidden">
      {/* Sidebar fijo */}
      <Sidebar />

      {/* Contenedor principal */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Navbar fijo */}
        <Navbar />

        {/* Contenido con scroll */}
        <main
          className="
            flex-1
            overflow-y-auto
            p-6
            md:p-8
          "
        >
          {children}
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
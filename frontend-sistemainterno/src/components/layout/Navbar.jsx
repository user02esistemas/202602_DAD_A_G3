import React, { useEffect, useState } from "react";
import { Bell, Search, ChevronDown } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import api from "@/services/api";

function Navbar() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const initials = user
    ? `${user.firstName?.charAt(0) || ""}${user.lastName?.charAt(0) || ""}`
    : "U";

  const fullName = user
    ? `${user.firstName} ${user.lastName}`
    : "Usuario";

  const roleName = user?.role || "Sin rol";

  const fetchNotifications = async () => {
    try {
      const [salesData, ordersData] = await Promise.all([
        api.get("/sales").then(res => res.data || []),
        api.get("/pedidos/todos").then(res => res.data || [])
      ]);

      // Mapear ventas físicas
      const mappedSales = salesData.map(sale => ({
        id: `local-${sale.id}`,
        title: `Venta física registrada`,
        description: `Monto total: S/ ${Number(sale.totalAmount).toFixed(2)} (#${sale.id})`,
        date: new Date(sale.saleDate || Date.now()),
        type: "local",
        link: "/admin/reportes"
      }));

      // Mapear pedidos online
      const mappedOrders = ordersData.map(order => ({
        id: `online-${order.id}`,
        title: `Pedido online recibido`,
        description: `Monto total: S/ ${Number(order.totalAmount).toFixed(2)} (#${order.id})`,
        date: new Date(order.saleDate || order.createdAt || Date.now()),
        type: "online",
        link: "/admin/despachos"
      }));

      // Unir y ordenar por fecha descendente
      const merged = [...mappedSales, ...mappedOrders]
        .sort((a, b) => b.date - a.date)
        .slice(0, 10);

      // Revisar cuáles no han sido leídas
      const readIds = JSON.parse(localStorage.getItem("read_notification_ids") || "[]");
      const unread = merged.filter(n => !readIds.includes(n.id));

      setNotifications(merged);
      setUnreadCount(unread.length);
    } catch (err) {
      console.error("Error fetching notifications for header", err);
    }
  };

  useEffect(() => {
    if (user?.role === "ADMINISTRADOR") {
      fetchNotifications();
      // Consultar cada 30 segundos
      const interval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const handleMarkAllAsRead = () => {
    const allIds = notifications.map(n => n.id);
    localStorage.setItem("read_notification_ids", JSON.stringify(allIds));
    setUnreadCount(0);
  };

  const handleNotificationClick = (n) => {
    const readIds = JSON.parse(localStorage.getItem("read_notification_ids") || "[]");
    if (!readIds.includes(n.id)) {
      readIds.push(n.id);
      localStorage.setItem("read_notification_ids", JSON.stringify(readIds));
    }
    const unread = notifications.filter(notif => !readIds.includes(notif.id));
    setUnreadCount(unread.length);
    setDropdownOpen(false);
    navigate(n.link);
  };

  return (
    <header
      className="
        sticky
        top-0
        z-40
        h-20
        bg-white/90
        backdrop-blur-md
        border-b
        border-slate-200
        px-8
        flex
        items-center
        justify-between
      "
    >
      {/* Lado izquierdo */}
      <div>
        <h2 className="text-2xl font-semibold text-slate-800">
          Dashboard
        </h2>
        <p className="text-sm text-slate-500">
          Bienvenido al sistema PERUNEC
        </p>
      </div>

      {/* Lado derecho */}
      <div className="flex items-center gap-4 relative">
        {user?.role?.toUpperCase() === "ADMINISTRADOR" && (
          <div className="relative">
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="
                relative
                h-10
                w-10
                flex
                items-center
                justify-center
                rounded-xl
                hover:bg-slate-100
                transition
                cursor-pointer
              "
            >
              <Bell size={20} />
              {unreadCount > 0 && (
                <span
                  className="
                    absolute
                    -top-0.5
                    -right-0.5
                    h-5
                    w-5
                    bg-rose-500
                    text-white
                    text-[10px]
                    font-extrabold
                    flex
                    items-center
                    justify-center
                    rounded-full
                    animate-pulse
                  "
                >
                  {unreadCount}
                </span>
              )}
            </button>

            {dropdownOpen && (
              <>
                {/* Backdrop overlay */}
                <div
                  className="fixed inset-0 z-40 bg-transparent"
                  onClick={() => setDropdownOpen(false)}
                />

                <div
                  className="
                    absolute
                    right-0
                    mt-2
                    w-80
                    bg-white
                    rounded-2xl
                    border
                    border-slate-200
                    shadow-xl
                    z-50
                    overflow-hidden
                  "
                >
                  <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                    <span className="font-bold text-slate-800 text-sm">Notificaciones</span>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllAsRead}
                        className="text-xs font-bold text-rose-500 hover:text-rose-600 transition cursor-pointer"
                      >
                        Marcar como leídas
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto custom-scrollbar divide-y divide-slate-55">
                    {notifications.length === 0 ? (
                      <div className="py-8 text-center text-xs text-slate-400">
                        No hay notificaciones recientes
                      </div>
                    ) : (
                      notifications.map(n => {
                        const isRead = JSON.parse(localStorage.getItem("read_notification_ids") || "[]").includes(n.id);
                        return (
                          <div
                            key={n.id}
                            onClick={() => handleNotificationClick(n)}
                            className={`
                              p-3.5
                              hover:bg-slate-50
                              transition
                              cursor-pointer
                              text-left
                              ${!isRead ? "bg-rose-50/30" : ""}
                            `}
                          >
                            <div className="flex items-center justify-between">
                              <span className={`text-xs font-semibold ${!isRead ? "text-rose-700" : "text-slate-700"}`}>
                                {n.title}
                              </span>
                              {!isRead && (
                                <span className="h-1.5 w-1.5 bg-rose-500 rounded-full" />
                              )}
                            </div>
                            <p className="text-[10px] text-slate-500 mt-0.5">{n.description}</p>
                            <p className="text-[9px] text-slate-400 mt-1">
                              {n.date.toLocaleDateString()} {n.date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Usuario */}
        <div
          className="
            flex
            items-center
            gap-3
            px-3
            py-2
            rounded-xl
            transition
          "
        >
          <div
            className="
              h-10
              w-10
              rounded-full
              bg-blue-600
              flex
              items-center
              justify-center
              text-white
              font-semibold
              uppercase
            "
          >
            {initials}
          </div>

          <div className="text-left">
            <p className="font-medium text-slate-800">
              {fullName}
            </p>
            <p className="text-sm text-slate-500">
              {roleName}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
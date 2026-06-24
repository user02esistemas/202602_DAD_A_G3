import { useEffect } from "react";
import { Client } from "@stomp/stompjs";
import { API_URL } from "../api";

export function useStockSocket(onMessage) {
  useEffect(() => {
    let client;
    let active = true;

    window.global = window;

    import("sockjs-client").then((module) => {
      if (!active) return;
      const SockJS = module.default;
      client = new Client({
        webSocketFactory: () => new SockJS(`${API_URL}/ws`),
        reconnectDelay: 5000,
        onConnect: () => {
          client.subscribe("/topic/product-stock", (message) => {
            if (active) onMessage(JSON.parse(message.body));
          });
        },
      });
      client.activate();
    });

    return () => {
      active = false;
      client?.deactivate();
    };
  }, [onMessage]);
}

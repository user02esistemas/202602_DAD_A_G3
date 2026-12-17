package com.perunec.backend.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ubicaciones")
public class GeocodingController {
    private final HttpClient client = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(4)).build();
    private final ObjectMapper json;
    private final String searchUrl;
    private final String reverseUrl;
    private final Map<String, List<Location>> searchCache = new LinkedHashMap<>();
    private final Map<String, ReverseLocation> reverseCache = new LinkedHashMap<>();
    private long lastRequest;
    private boolean requesting;

    public GeocodingController(ObjectMapper json,
            @Value("${geocoding.search-url:https://nominatim.openstreetmap.org/search}") String searchUrl,
            @Value("${geocoding.reverse-url:https://nominatim.openstreetmap.org/reverse}") String reverseUrl) {
        this.json = json;
        this.searchUrl = searchUrl;
        this.reverseUrl = reverseUrl;
    }

    @GetMapping("/buscar")
    public ResponseEntity<?> search(@RequestParam String direccion, @RequestParam String ciudad) {
        if (direccion.isBlank() || direccion.length() > 200 || ciudad.isBlank() || ciudad.length() > 80) {
            return ResponseEntity.badRequest().body(Map.of("message", "Escribe una dirección y una ciudad válidas."));
        }
        String query = direccion.trim() + ", " + ciudad.trim() + ", Perú";
        String key = query.toLowerCase(Locale.ROOT).replaceAll("\\s+", " ");
        synchronized (searchCache) {
            var cached = searchCache.get(key);
            if (cached != null) return ResponseEntity.ok(cached);
        }
        String url = searchUrl + "?format=jsonv2&addressdetails=1&countrycodes=pe&limit=5&q="
                + URLEncoder.encode(query, StandardCharsets.UTF_8);
        return fetchNominatim(url, body -> {
            List<Location> result = new ArrayList<>();
            for (JsonNode match : json.readTree(body)) {
                result.add(new Location(match.path("lat").asDouble(), match.path("lon").asDouble(),
                        match.path("display_name").asText(), match.path("address").path("house_number").asText()));
            }
            synchronized (searchCache) {
                if (searchCache.size() >= 120) searchCache.remove(searchCache.keySet().iterator().next());
                searchCache.put(key, result);
            }
            return result;
        });
    }

    @GetMapping("/inversa")
    public ResponseEntity<?> reverse(@RequestParam double lat, @RequestParam double lon) {
        if (!Double.isFinite(lat) || !Double.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
            return ResponseEntity.badRequest().body(Map.of("message", "Las coordenadas no son válidas."));
        }
        String key = String.format(Locale.ROOT, "%.5f,%.5f", lat, lon);
        synchronized (reverseCache) {
            var cached = reverseCache.get(key);
            if (cached != null) return ResponseEntity.ok(cached);
        }
        String url = String.format(Locale.ROOT,
                "%s?format=jsonv2&lat=%.6f&lon=%.6f&zoom=18&addressdetails=1", reverseUrl, lat, lon);
        return fetchNominatim(url, body -> {
            JsonNode node = json.readTree(body);
            JsonNode addr = node.path("address");
            String road = firstNonBlank(addr, "road", "pedestrian", "path");
            String houseNumber = addr.path("house_number").asText("");
            String neighborhood = firstNonBlank(addr, "neighbourhood", "suburb", "residential");
            String city = firstNonBlank(addr, "city", "town", "village", "county");
            String state = addr.path("state").asText("");
            String displayName = node.path("display_name").asText("");

            List<String> parts = new ArrayList<>();
            if (!road.isBlank()) parts.add(houseNumber.isBlank() ? road : road + " " + houseNumber);
            if (!neighborhood.isBlank()) parts.add(neighborhood);
            if (!city.isBlank()) parts.add(city);
            String formatted = parts.isEmpty() ? displayName : String.join(", ", parts);

            var result = new ReverseLocation(lat, lon, formatted, city, state, displayName);
            synchronized (reverseCache) {
                if (reverseCache.size() >= 120) reverseCache.remove(reverseCache.keySet().iterator().next());
                reverseCache.put(key, result);
            }
            return result;
        });
    }

    @FunctionalInterface
    private interface BodyParser<T> {
        T parse(String body) throws IOException;
    }

    private <T> ResponseEntity<?> fetchNominatim(String url, BodyParser<T> parser) {
        synchronized (this) {
            if (requesting || System.nanoTime() - lastRequest < TimeUnit.SECONDS.toNanos(1)) {
                return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                        .body(Map.of("message", "Espera un momento antes de consultar otra ubicación."));
            }
            requesting = true;
            lastRequest = System.nanoTime();
        }
        try {
            var request = HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(6))
                    .header("User-Agent", "PeruNec/1.0 (checkout delivery map)")
                    .header("Accept-Language", "es").GET().build();
            var response = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) return unavailable();
            return ResponseEntity.ok(parser.parse(response.body()));
        } catch (IOException e) {
            return unavailable();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return unavailable();
        } finally {
            synchronized (this) { requesting = false; }
        }
    }

    private static String firstNonBlank(JsonNode node, String... fields) {
        for (String field : fields) {
            String value = node.path(field).asText("");
            if (!value.isBlank()) return value;
        }
        return "";
    }

    private static ResponseEntity<?> unavailable() {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(Map.of("message", "No se pudo consultar la dirección. Marca el punto en el mapa."));
    }

    public record Location(double latitude, double longitude, String label, String houseNumber) {}

    public record ReverseLocation(double latitude, double longitude, String address, String city, String state, String label) {}
}

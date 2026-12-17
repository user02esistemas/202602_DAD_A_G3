package com.perunec.backend.service;

import java.util.Set;

public final class DemoCard {
    private static final Set<String> SUPPORTED = Set.of("visa-demo", "mastercard-demo");

    private DemoCard() {}

    public static String validate(String id) {
        if (id == null || !SUPPORTED.contains(id)) {
            throw new IllegalArgumentException("Selecciona una tarjeta de demostración válida.");
        }
        return id;
    }
}

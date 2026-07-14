package com.perunec.backend.service;

import java.io.IOException;
import java.nio.file.*;

import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class FileStorageService {

    @Value("${file.upload-dir}")
    private String uploadDir;

    public String saveFile(
            MultipartFile file
    ) {

        try {

            Path uploadPath =
                    Paths.get(uploadDir);

            if (!Files.exists(uploadPath)) {

                Files.createDirectories(
                        uploadPath
                );

            }

            String originalName = file.getOriginalFilename();
            if (originalName != null) {
                // Replace spaces, parentheses, brackets, commas, etc., with underscores
                originalName = originalName.replaceAll("[\\s()()\\[\\]ñÑáéíóúÁÉÍÓÚ,;]+", "_");
            } else {
                originalName = "file";
            }
            String fileName = UUID.randomUUID() + "_" + originalName;

            Path filePath =
                    uploadPath.resolve(
                            fileName
                    );

            Files.copy(
                    file.getInputStream(),
                    filePath,
                    StandardCopyOption.REPLACE_EXISTING
            );

            return "/uploads/products/" + fileName;

        } catch (IOException e) {

            throw new RuntimeException(
                    "Error al guardar la imagen"
            );

        }
    }
}
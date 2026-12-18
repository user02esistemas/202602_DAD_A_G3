package com.perunec.backend.controller;

import com.perunec.backend.dto.CarouselSlideDto;
import com.perunec.backend.service.CarouselSlideService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;

@RestController
@RequestMapping("/api")
public class CarouselSlideController {

    private final CarouselSlideService carouselSlideService;

    public CarouselSlideController(CarouselSlideService carouselSlideService) {
        this.carouselSlideService = carouselSlideService;
    }

    // Endpoint público para obtener las diapositivas activas
    @GetMapping("/public/carousel")
    public List<CarouselSlideDto> getActiveSlides() {
        return carouselSlideService.getActiveSlides();
    }

    // Endpoints administrativos para el CRUD
    @GetMapping("/admin/carousel")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public List<CarouselSlideDto> getAllSlides() {
        return carouselSlideService.getAllSlides();
    }

    @PostMapping(value = "/admin/carousel", consumes = "multipart/form-data")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @ResponseStatus(HttpStatus.CREATED)
    public CarouselSlideDto createSlide(
            @RequestPart("data") CarouselSlideDto dto,
            @RequestPart("image") MultipartFile file
    ) {
        return carouselSlideService.createSlide(dto, file);
    }

    @PutMapping(value = "/admin/carousel/{id}", consumes = "multipart/form-data")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public CarouselSlideDto updateSlide(
            @PathVariable Long id,
            @RequestPart("data") CarouselSlideDto dto,
            @RequestPart(value = "image", required = false) MultipartFile file
    ) {
        return carouselSlideService.updateSlide(id, dto, file);
    }

    @DeleteMapping("/admin/carousel/{id}")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteSlide(@PathVariable Long id) {
        carouselSlideService.deleteSlide(id);
    }
}

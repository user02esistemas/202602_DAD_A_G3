package com.perunec.backend.service;

import com.perunec.backend.dto.CarouselSlideDto;
import com.perunec.backend.entity.CarouselSlide;
import com.perunec.backend.repository.CarouselSlideRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class CarouselSlideService {

    private final CarouselSlideRepository carouselSlideRepository;
    private final FileStorageService fileStorageService;

    public CarouselSlideService(CarouselSlideRepository carouselSlideRepository, FileStorageService fileStorageService) {
        this.carouselSlideRepository = carouselSlideRepository;
        this.fileStorageService = fileStorageService;
    }

    public List<CarouselSlideDto> getActiveSlides() {
        return carouselSlideRepository.findAllByActiveTrueOrderByOrderIndexAsc().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    public List<CarouselSlideDto> getAllSlides() {
        return carouselSlideRepository.findAllByOrderByOrderIndexAsc().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    public CarouselSlideDto createSlide(CarouselSlideDto dto, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new RuntimeException("La imagen de la diapositiva es obligatoria");
        }
        String imageUrl = fileStorageService.saveFile(file);

        CarouselSlide slide = new CarouselSlide();
        slide.setTitle(dto.getTitle());
        slide.setSubtitle(dto.getSubtitle());
        slide.setLink(dto.getLink());
        slide.setImageUrl(imageUrl);
        slide.setOrderIndex(dto.getOrderIndex() != null ? dto.getOrderIndex() : 0);
        slide.setActive(dto.getActive() != null ? dto.getActive() : true);

        CarouselSlide saved = carouselSlideRepository.save(slide);
        return toDto(saved);
    }

    public CarouselSlideDto updateSlide(Long id, CarouselSlideDto dto, MultipartFile file) {
        CarouselSlide slide = carouselSlideRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Diapositiva no encontrada"));

        slide.setTitle(dto.getTitle());
        slide.setSubtitle(dto.getSubtitle());
        slide.setLink(dto.getLink());
        if (dto.getOrderIndex() != null) {
            slide.setOrderIndex(dto.getOrderIndex());
        }
        if (dto.getActive() != null) {
            slide.setActive(dto.getActive());
        }

        if (file != null && !file.isEmpty()) {
            String imageUrl = fileStorageService.saveFile(file);
            slide.setImageUrl(imageUrl);
        }

        CarouselSlide saved = carouselSlideRepository.save(slide);
        return toDto(saved);
    }

    public void deleteSlide(Long id) {
        CarouselSlide slide = carouselSlideRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Diapositiva no encontrada"));
        carouselSlideRepository.delete(slide);
    }

    private CarouselSlideDto toDto(CarouselSlide slide) {
        return new CarouselSlideDto(
                slide.getId(),
                slide.getTitle(),
                slide.getSubtitle(),
                slide.getLink(),
                slide.getImageUrl(),
                slide.getOrderIndex(),
                slide.getActive()
        );
    }
}

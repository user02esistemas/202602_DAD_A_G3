package com.perunec.backend.dto;

public class CarouselSlideDto {

    private Long id;
    private String title;
    private String subtitle;
    private String link;
    private String imageUrl;
    private Integer orderIndex;
    private Boolean active;

    public CarouselSlideDto() {
    }

    public CarouselSlideDto(Long id, String title, String subtitle, String link, String imageUrl, Integer orderIndex, Boolean active) {
        this.id = id;
        this.title = title;
        this.subtitle = subtitle;
        this.link = link;
        this.imageUrl = imageUrl;
        this.orderIndex = orderIndex;
        this.active = active;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getSubtitle() {
        return subtitle;
    }

    public void setSubtitle(String subtitle) {
        this.subtitle = subtitle;
    }

    public String getLink() {
        return link;
    }

    public void setLink(String link) {
        this.link = link;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public Integer getOrderIndex() {
        return orderIndex;
    }

    public void setOrderIndex(Integer orderIndex) {
        this.orderIndex = orderIndex;
    }

    public Boolean getActive() {
        return active;
    }

    public void setActive(Boolean active) {
        this.active = active;
    }
}

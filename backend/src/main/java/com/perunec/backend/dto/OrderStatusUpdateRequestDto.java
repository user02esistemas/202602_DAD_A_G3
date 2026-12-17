package com.perunec.backend.dto;

import java.util.List;
import java.util.Map;

public class OrderStatusUpdateRequestDto {

    private String status;
    private Map<Long, List<String>> serialAssignments;

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Map<Long, List<String>> getSerialAssignments() {
        return serialAssignments;
    }

    public void setSerialAssignments(Map<Long, List<String>> serialAssignments) {
        this.serialAssignments = serialAssignments;
    }
}

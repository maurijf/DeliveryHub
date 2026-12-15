package com.mauriciojf.deliveryHub.entities;

import com.mauriciojf.deliveryHub.enums.DeliveryStatus;

import java.time.Instant;

public class DeliveryOrder {
    private Long id;
    private String description;
    private String deliveryInstructions;
    private String customerPhone;
    private Business business;
    private DeliveryStatus deliveryStatus;
    private Location pickupLocation;
    private Location destinationLocation;
    private User assignedDriver;
    private Instant createdAt;
}

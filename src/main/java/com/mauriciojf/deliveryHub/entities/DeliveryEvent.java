package com.mauriciojf.deliveryHub.entities;

import com.mauriciojf.deliveryHub.enums.DeliveryEventType;
import com.mauriciojf.deliveryHub.enums.DeliveryStatus;

import java.time.Instant;

public class DeliveryEvent {
    private Long id;
    private DeliveryOrder order;
    private User user;
    private DeliveryEventType deliveryEventType;
    private DeliveryStatus newStatus;
    private DeliveryStatus previousStatus;
    private String reason;
    private Instant createdAt;
}

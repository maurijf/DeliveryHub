package com.mauriciojf.deliveryHub.entities;

import com.mauriciojf.deliveryHub.enums.BusinessCategory;

import java.time.Instant;

public class Business {
    private Long id;
    private String name;
    private BusinessCategory category;
    private Instant createdAt;
    private Location defaultPickUpLocation;
}

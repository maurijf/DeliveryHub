package com.mauriciojf.deliveryHub.entities;

import com.mauriciojf.deliveryHub.enums.UserRole;
import com.mauriciojf.deliveryHub.enums.UserStatus;

import java.time.Instant;
import java.util.EnumSet;
import java.util.Set;

public class User {
    private Long id;
    private String firstName;
    private String lastName;
    private String username;
    private String passwordHash;
    private Business business;
    private Set<UserRole> userRoles = EnumSet.noneOf(UserRole.class);
    private UserStatus accountStatus;
    private Instant createdAt;
    private String phoneNumber;
    private String email;
}

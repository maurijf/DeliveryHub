# DeliveryHub

Last reviewed on 2026-12-14. Read AGENTS.md for the mentoring agreement.

## Product requirements

DeliveryHub is a Java application for PCs and smartphones. Multiple businesses use the same application. Each business has its own users and operational data. Users must never see another business's data.

- Businesses register locations on a map.
- Roles determine permissions such as creating users, creating orders, and cancelling orders.
- A driver can claim an available order. Other authorized users in the business can then see that it was taken and by whom. If two drivers claim it at once, only one should succeed.
- For package delivery, the driver picks up and delivers a package. For a taxi request, the driver goes to the passenger's address.
- Drivers mark orders complete and upload a photo when needed.
- Use free libraries, APIs, and services throughout, including maps, geocoding, and routing. No provider has been selected.

## Repository snapshot

The Maven project targets Java 21 and Spring Boot 4.2.0. The POM includes Spring Data JPA, Validation, Web MVC, the PostgreSQL driver, and test dependencies.

Under src/main/java/com/mauriciojf/deliveryHub, the following types exist as empty declarations. Their intended responsibilities are listed below.

| Type | Intended responsibility |
| --- | --- |
| Business | Identify the business that owns operational data |
| User | Represent a person using the application |
| DeliveryOrder | Represent a delivery or ride request |
| Location | Represent an address or map position |
| DeliveryEvent | Record an action in an order's history |
| UserRole | Describe a user's role, pending the role design decision |
| DeliveryStatus | Describe the current state of an order |
| DeliveryEventType | Identify what happened in a recorded event |

Entity fields, JPA mappings, enum values, and database connection settings are pending. The only test is the Spring context smoke test. No test run was performed during this review.

## Next session

Resume entity and enum design. First reconcile any decisions in the home PC conversation with this snapshot.

**Open question** — Can each business define roles or change their permissions? For example, can one business allow dispatchers to cancel orders while another reserves cancellation for managers?

Fixed roles with fixed permissions could use an enum. Business-defined roles may need persisted records scoped to each business. Fixed role names with configurable permissions are also possible. Decide which behavior is required before filling in UserRole.

Other candidates discussed were ServiceType, UserStatus, BusinessStatus, and Permission. None has been approved or created. For each candidate, identify a concrete business rule that needs it before adding it.

Then walk through one package delivery and one taxi request. Identify the current status after each action and which events should remain in the history. Use those examples to decide enum values, entity fields, relationships, and constraints.

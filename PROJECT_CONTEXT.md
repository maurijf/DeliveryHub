# DeliveryHub

Last reviewed on 2026-12-14. Read AGENTS.md for the mentoring agreement.

## Product requirements

DeliveryHub is a Java application for PCs and smartphones. Multiple businesses use the same application. Each business has its own users and operational data. Users must never see another business's data.

- Businesses can use one or many pickup locations, including different restaurants served by a courier business. Managers register addresses on a map, describe the order, and record customer instructions.
- Owners and managers share the MANAGER role. They create driver accounts, manage locations and orders, and see all orders and activity within their business. Enforce business boundaries in the backend on every request.
- Drivers use the DRIVER role to view available jobs on a map, accept them, give them up, and complete their own assignments. Provide route guidance from the driver's current position.
- A driver can claim an available order. Other authorized users in the business can then see that it was taken and by whom. If two drivers claim it at once, only one should succeed.
- For package delivery, the driver picks up and delivers a package. For a taxi request, the driver goes to the passenger's address.
- A driver can hold several orders at once. Log each acceptance so managers can review overlapping assignments. Businesses handle any penalties outside the app.
- Drivers mark orders complete. Optional photo evidence is planned, with timing still open.
- Start with a Spanish interface. Keep stored status values independent of language. Use resource bundles for backend messages so English can be added later.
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
| UserRole | Represent MANAGER and DRIVER |
| DeliveryStatus | Describe the current state of an order |
| DeliveryEventType | Identify what happened in a recorded event |

Entity fields, JPA mappings, enum values, and database connection settings are pending. The only test is the Spring context smoke test. No test run was performed during this review.

The home session reported a successful compile after temporarily selecting JDK 21. JAVA_HOME there still pointed to Java 17 at that time. Check the JDK used by Maven on each PC if compilation fails.

## Design proposals to review

- A driver releases an accepted order back to AVAILABLE. A manager cancels an active order permanently. The proposed statuses are AVAILABLE, ACCEPTED, DELIVERED, and CANCELLED. Decide whether pickup needs a separate status and whether the completion label fits taxi rides.
- Keep the current order status separate from its history. A release and initial creation can both leave an order available. Consider what each event needs to identify the order, actor, time, action, status change, and reason.
- Decide whether one account can hold both roles, for example when an owner also drives. Custom roles per business have not been requested.
- Consider separate pickup and destination references to Location. A driver's live position for navigation may be temporary.

## Next session

The home conversation has been reconciled. Mauricio's exercise is to declare attributes for the five entities and explain his choices. Start with Business and the planned BusinessCategory enum. Mauricio proposed an ID, name, and category. Ask which fields are mandatory and whether a default pickup address makes sense for a business with several pickup points.

UserStatus was suggested for account state. ServiceType, BusinessStatus, and Permission are other candidates. None of these additional enums exists yet.

Review one class at a time. Discuss object references versus IDs, how users and orders belong to a business, and which fields can be absent before assignment. For credentials, plan for a password hash only. Leave constructors, accessors, JPA annotations, and database configuration for later lessons.

# Abbreviations

The first table lists the abbreviations, and the second the terms of the product.

List of abbreviations

| Abbreviation | Full form | Meaning |
|--------------|-----------|---------|
| 3NF | Third Normal Form | A level of database normalisation |
| ADR | Architecture Decision Record | A short record of a decision: context, decision, alternatives, consequences |
| API | Application Programming Interface | An interface through which programs interact |
| AR | Augmented Reality | Overlaying digital content on the camera view |
| AS-IS, TO-BE | — | The current and the target process |
| BG | Business Goal | A business goal (BG-1–BG-4) |
| CDN | Content Delivery Network | Servers that deliver public files, such as a library, close to the user |
| CI | Continuous Integration | The automatic checks of every change: linting, types, tests |
| CI/CD | Continuous Integration / Continuous Delivery | Automatic checks of every change and a repeatable release |
| CPU | Central Processing Unit | The processor of a computer |
| E | Epic | A group of user stories (E1–E6) |
| ER | Entity–Relationship | A diagram of database tables and their links |
| GDPR | General Data Protection Regulation | The EU regulation on personal data protection |
| GLB, glTF | GL Transmission Format (binary) | An open 3D model format and its binary form |
| HSTS | HTTP Strict Transport Security | A header that makes the browser use only HTTPS for the site |
| HTTP(S) | Hypertext Transfer Protocol (Secure) | The protocol of the web; HTTPS is its encrypted form |
| JSON | JavaScript Object Notation | A text format for structured data |
| KPI | Key Performance Indicator | A measurable indicator of a goal |
| LiDAR | Light Detection and Ranging | A laser depth sensor |
| MoSCoW | Must, Should, Could, Won't | A requirements prioritisation method |
| NFR | Non-Functional Requirement | A requirement on quality rather than function |
| ORM | Object–Relational Mapping | Access to database tables through program objects |
| QR | Quick Response code | A two-dimensional barcode |
| S, N | — | Reference captures: the suitable S1 (a second, S2, was planned) and the unsuitable N1, N2 made from the recording of S1 |
| SDK | Software Development Kit | A set of libraries and tools for building apps on a platform |
| SEO | Search Engine Optimisation | How well search engines can read and index a site |
| SPA | Single-Page Application | A web client that loads once and changes screens without reloading |
| SQL | Structured Query Language | The language of relational databases |
| SSH | Secure Shell | An encrypted remote login to a server |
| TSDF | Truncated Signed Distance Function | A volumetric grid in which depth maps are fused into a surface |
| UC | Use Case | A use case scenario |
| US | User Story | A user story (US-1.1–US-6.2) |
| UX | User Experience | How a person experiences the product |
| vCPU | Virtual CPU | A processor core of a virtual machine |
| VM | Virtual Machine | A virtual server in the cloud |
| WCAG | Web Content Accessibility Guidelines | Guidelines for web content accessibility |

Terms of the product

| Term | Meaning |
|------|---------|
| Capture | A recording of an area on the phone: video, camera poses, metadata and LiDAR depth frames in one file |
| Camera poses | Where the phone was and where it pointed at each moment of the recording |
| Visual mesh (`map.glb`) | The part of the map the player sees |
| Collision mesh (`collision.glb`) | An invisible simplified mesh the character walks on |
| Map package | Five files: visual mesh, collision mesh, manifest, bounds, report |
| Job | One map build on the server with the status "queued", "building", "ready" or "failed" |
| Rejection | The service's answer "the map cannot be built" with a reason instead of a map |
| Reference capture | A saved capture used for acceptance: the real recording S1 and the unsuitable N1 and N2 made from it |
| Walk check | Walking a character on the collision mesh in the browser before the package is downloaded |
| Reviewer workspace | A private set of sample captures opened by a reviewer link, for people without an iPhone |

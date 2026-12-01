# Appendix 3. Requirement Tables

The tables are summarised in sections 2.2, 2.7 and 2.9.

Table A.3.1. Stakeholders: interest and influence

| Stakeholder | Interest | Interest (H/M/L) | Influence (H/M/L) |
|-------------|----------|------------------|-------------------|
| Users: indie developers, level designers, model makers, teachers and students | Get a walkable level from a real place quickly | H | H |
| Product owner and team | The product solves the users' pain and runs without manual intervention; the team operates the service and the test link | H | H |
| Apple: iOS, ARKit, LiDAR, App Store | The app follows the App Store rules and asks for camera access clearly | L | H |
| Game engines and the glTF standard: Godot, Unity, Unreal, Khronos Group | Correct files in an open format | L | H |
| Data protection supervision (GDPR) | Faces and other people's premises do not enter the data without a legal basis | L | H |
| Hosting provider | Resources within the plan and limits | L | M |
| Authors of open libraries and models: Open3D, PyTorch, Depth Anything | Licences are respected | L | M |
| Competitors: Polycam, Scaniverse, KIRI, RealityScan, Luma, World Labs | They set users' expectations of a scanner | M | M |
| Communities: itch.io and game jams, game development courses, Fortnite Creative, Roblox | Tools that speed up game creation; a channel to users | M | L |
| Player on the finished map | Not to fall through the floor | H | L |
| Owner of the captured place | To know about the capture and be able to refuse | H | L |
| A person who accidentally appears in the frame | Not to end up in someone else's materials | H | L |

Table A.3.2. Non-functional requirements

| ID | Category | Requirement | Indicator and value | KPI, stories |
|----|----------|-------------|---------------------|--------------|
| NFR-1 | Performance | Building a reference capture | ≤ 10 min from queuing to the status "ready" or "rejected" | KPI-2; US-2.1, US-3.1 |
| NFR-2 | Performance | Opening the map viewer | ≤ 10 s until the character can be controlled on a 50 Mbit/s connection | KPI-2; US-4.1 |
| NFR-3 | Performance | Package file size | `map.glb` ≤ 25 MB, `collision.glb` ≤ 8 MB | KPI-4; US-3.3 |
| NFR-4 | Reliability | Build repeatability | Same reconstruction method, triangle count difference ≤ 15% | KPI-1; US-3.4 |
| NFR-5 | Security | Access to jobs | The list, report, viewer and files are served only to the owner's session: 0 successful openings of someone else's job in testing | US-2.3, US-6.1 |
| NFR-6 | Security | Link lifetime | The one-time link works once and for ≤ 10 min; there are no file links: a file is served only to the owner's session, on every request (NFR-5) | US-2.3, US-5.1 |
| NFR-7 | Security | Secrets | 0 passwords and keys in the service image and repository; secrets are set by the hosting | — |
| NFR-8 | Availability | Uptime | ≥ 99% per calendar month by external monitoring | KPI-2 |
| NFR-9 | Usability | Web client | Compliance with WCAG 2.1 AA [@wcag]: text contrast ≥ 4.5 : 1, all forms can be completed with the keyboard | US-2.2, US-2.3 |
| NFR-10 | Usability | Phone | Touch targets ≥ 44 pt; a rejection reason is one sentence of ≤ 120 characters | US-1.2 |

Table A.3.3. Project risks

| ID | Risk | Probability | Impact | Mitigation | Dependency |
|----|------|-------------|--------|------------|------------|
| R1 | The map is unrecognisable or has holes | M | H | A small zone, mandatory poses and depth, rejection instead of arbitrary geometry | LiDAR quality [@luetzenburg2021], fusion algorithms [@newcombe2011; @curless1996] |
| R2 | The collision mesh does not support the character | M | H | Walk check before the package is issued; a collision budget of at least 100 faces | US-4.1, US-3.3 |
| R3 | The reviewer or user has no LiDAR phone | H | M | Four reference captures and the test link | US-6.1; device access (2.3) |
| R4 | The build needs more resources than the hosting provides | M | M | Configurable zone size, frame count limit, queue | Hosting provider |
| R5 | Personal data enters the frame or is kept longer than needed | L | H | Capture rules, 90-day retention, deletion on request | Requirements 2.8, GDPR [@gdpr] |
| R6 | The persona and pains do not match real users: no interviews were held | M | H | Validate the persona in 5 interviews with indie developers before the next release; monitor the KPIs | Methods (Introduction) |
| R7 | App Store rules or the ARKit API change | L | H | Follow Apple updates; the capture format is documented openly, and a capture can be uploaded from the browser | Apple |

Probability and impact: H — high, M — medium, L — low.

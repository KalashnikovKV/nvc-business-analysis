# 2. System Requirements

This section gives the requirements in the form in which they were agreed before development. Several of them changed once the product met real use, and section 4.2 explains these changes.

## 2.1. Vision and goals

NVC Maps turns a short capture of a real place into a game level. A person walks around a small area with an iPhone, and the service builds a map that a character can walk on, lets the person check it in the browser and delivers it as a file for any engine. When the capture is not good enough, the person gets a rejection with a reason instead of a broken map.

The business goals and the indicators that measure them are given in Table 2.1.

Table 2.1. Business goals and KPIs

| Goal | KPI | Baseline (today) | Target |
|------|-----|------------------|--------|
| BG-1. Remove manual geometry fixing | KPI-1. Share of suitable reference captures that give a walkable level without fixing | 0 %, scanners give no collision mesh | 100 % on S1, S2: the character stands ≥ 5 s and crosses the map edge to edge |
| BG-2. Shorten the time to the first check | KPI-2. Time from sending a capture to the first walk check | 2–4 h on the manual path (author's estimate) | ≤ 15 min |
| BG-3. Never pass off an unsuitable capture as a map | KPI-3. Share of unsuitable captures rejected with a reason | 0 %, scanners produce a model for any capture | 100 % on N1, N2 |
| BG-4. Deliver a map within a game budget | KPI-4. Map weight | Hundreds of thousands of triangles | Visual mesh ≤ 50,000 triangles; collision mesh ≤ 25 % of it and ≥ 100 faces |

## 2.2. Stakeholders and users

Twelve stakeholder groups were analysed by interest and influence, and the full table is given in Appendix 3 (Table A.3.1). The scope and success criteria are agreed with the two groups that have both high interest and high influence, the users and the product team. The rules of Apple, the glTF standard and data protection supervision are treated as constraints. The player, the owner of the captured place and people who appear in the frame by chance have little influence, so their interests are protected by product rules such as the walk check, the capture terms and the ban on close-up faces.

The system has four actors. The capture operator records and sends a capture, the map builder follows jobs, reads reports and walks the map, and the game developer downloads the package. The service team issues reviewer links. In practice the first three roles are usually played by one person.

The persona is Anya, a 24-year-old indie developer who makes small games in Godot and takes part in game jams. She owns an iPhone 15 Pro and finds Blender hard. She wants a level with real texture within a couple of hours of a jam, and her main pain is that a scanned model cannot be walked on. With NVC Maps she walks around her desk for 30 seconds, checks the map in the browser and drops the GLB file into Godot.

## 2.3. Project scope

The release includes capture on an iPhone or iPad with LiDAR in a zone of about 80 × 80 cm, a recording check on the phone, and a map build in sensor metres that produces a visual mesh, a light collision mesh, a manifest, bounds and a report. An unsuitable capture is rejected with a reason. The service keeps a job queue and shows the status of each job. The browser client lists the user's jobs, shows the report and the walk check next to a capture frame and gives the package. A browser signs in through the phone, reviewers without a LiDAR phone get their own access, and the API is openly documented.

A full game, scaling the map for a specific character, textures and splats are out of scope. So are an own depth model (a build without LiDAR exists only as a disabled mode), Android as a release platform, an admin panel and user accounts.

The main constraint is that one developer builds the product, so Should and Could stories are the first to be dropped if time runs short. Depth and camera poses are available only through ARKit on Apple Pro devices [@arkit; @lidarIphone], and only the author's own captures are used, so no third-party data is involved.

## 2.4. Solution concept

The solution has four parts, shown in the context diagram (Image A.1.3). The capture app on the iPhone records video, camera poses, metadata and LiDAR depth, checks the recording and sends it. The job service accepts a capture from the phone or the browser, queues a job and stores jobs, metrics and files. Sending the same capture twice gives the same job. The build pipeline takes a job from the queue and either builds the five-file package or records a rejection with a reason. The web client shows the user's jobs, the report and the walk check and gives the package.

I also considered building the map on the phone. That variant was rejected because the result would depend on the phone model, the product could not be checked without a LiDAR device, and the walk check would be small and inconvenient. Building on the server gives one builder for all captures, sample captures for reviewers and a walk check on a large screen. Its costs are stored personal data and hosting, and they are covered by the requirements of section 2.8 and the risks of section 2.9.

## 2.5. Functional requirements

The functions are grouped into six epics with 20 user stories, of which 14 are Must, 5 Should and 1 Could (Table 2.2). Every Must story has a positive and a negative acceptance criterion written as Given / When / Then. The full backlog is given in Appendix 4 (Table A.4.1).

Table 2.2. Epics

| Epic | Name | Stories | Goal | KPI |
|------|------|---------|------|-----|
| E1 | Capture and recording check | US-1.1–US-1.3 | BG-3 | KPI-3 |
| E2 | Upload and jobs | US-2.1–US-2.5 | BG-2 | KPI-2 |
| E3 | Build, report and quality | US-3.1–US-3.4 | BG-1, BG-3, BG-4 | KPI-1, KPI-3, KPI-4 |
| E4 | Walk check in the browser | US-4.1–US-4.3 | BG-1, BG-2 | KPI-1, KPI-2 |
| E5 | Package for the engine | US-5.1–US-5.3 | BG-1, BG-4 | KPI-1, KPI-4 |
| E6 | Service operation | US-6.1, US-6.2 | BG-2 | KPI-1, KPI-3 |

Most of the value of the product is carried by three stories, shown in Table 2.3.

Table 2.3. Key user stories

| ID | Story | Acceptance criteria (shortened) |
|----|-------|---------------------------------|
| US-1.2 | As a capture operator, I want to know at once whether the recording is usable, so that I do not send a defective capture | Given 10–30 s, a camera path ≥ 0.28 m, a view-angle change ≥ 90°, a zone width ≤ 0.92 m and pose gaps ≤ 0.5 s, then "ready" and "Send" are shown. Given any check fails, then only "Retake" is offered, with the reason in one sentence |
| US-3.2 | As a map builder, I want an unsuitable capture to be rejected with a clear reason, so that I do not mistake a defect for a map | Given the capture violates a condition of Table 2.4, then the status is "rejected" with that reason, and no placeholder geometry, view or download is given |
| US-4.1 | As a map builder, I want to walk a character on the map in the browser, so that I check walkability without an engine | Given a ready map, then the character stands on the collision mesh ≥ 5 s and crosses the zone diagonal without falling through. Given a rejected or running build, then the map does not load |

Table 2.4 lists the conditions under which a build is rejected. Each condition has a reason code in the service and one sentence for the user.

Table 2.4. Build rejection conditions

| Condition | Threshold | Code |
|-----------|-----------|------|
| No camera poses | The pose file is missing or empty | `no_poses` |
| Poses do not match the video | No pose within 0.25 s of a video frame | `bad_poses` |
| Capture details or depth damaged | Metadata or depth frames cannot be read or do not match the video | `bad_metadata`, `bad_depth` |
| Zone not found | Nothing remains inside the 80 × 80 cm square above the supporting surface | `no_zone` |
| Surface not rebuilt | Depth fusion gives an empty surface | `no_surface` |
| No walkable surface | The build report has the status "fail" | `not_walkable` |
| Map budget not met | A threshold of KPI-4 or a file larger than 25 MB / 8 MB | `over_budget` |
| Build too long | Longer than 15 minutes | `timeout` |
| Service failure | Any other error; the same capture may be sent again | `service_error` |

## 2.6. Use case scenarios

The use cases are shown in Image A.1.4. In the first scenario (UC-1) the operator opens the Scan tab, points the phone at the floor, starts recording and walks around the 0.8 × 0.8 m zone for 10 to 30 seconds. The app checks the recording and shows "ready", the operator sends it, and the server answers with a job in the status "queued". If the check fails, the app shows the reason and offers only a retake. If the connection drops during the upload, the operator simply sends the capture again and receives the job that was already created. The sequence diagram and the activity diagram of this scenario are given in Images A.1.5 and A.1.7.

In the second scenario (UC-2) the builder opens the service on a computer, signs in through the phone and opens a ready job. After reading the report, the builder walks the character from edge to edge and downloads the package. A rejected job shows its reason and offers neither a walk nor a download (Image A.1.6).

## 2.7. Non-functional requirements

Ten measurable non-functional requirements cover performance, reliability, security, availability and usability. They are listed in Appendix 3 (Table A.3.2). The most important ones say that a reference build finishes within 10 minutes and that the files fit into 25 MB and 8 MB. A repeated build must not differ by more than 15 % in triangles. Maps are served only to their owner, no secrets are kept in the image or the repository, and the web client has to meet WCAG 2.1 AA [@wcag].

## 2.8. Legal and ethical requirements

The device key, the capture and the server logs may be personal data. They are processed under Art. 6(1)(b) of the GDPR for the user and under Art. 6(1)(f) for people who appear in the frame by chance [@gdpr]. The key is not linked to a name, an e-mail address or a phone number. Only a floor, a desk or a model is captured, and audio is not stored. Captures and packages are kept for 90 days after the map was last opened, and logs for 30 days. The user confirms that they capture their own place or one whose owner allows it, and can have their data erased.

Open libraries are used under their licences: Open3D and trimesh under MIT, PyTorch under BSD-3-Clause and the Depth Anything V2 Small model under Apache-2.0 [@zhou2018; @trimeshRepo; @pytorchRepo; @depthAnythingRepo]. The app explains why it needs the camera, as the App Store guidelines require [@appStoreGuidelines].

## 2.9. Risks

Seven risks were assessed (Appendix 3, Table A.3.3). The most serious are a map with holes (R1) and a collision mesh that does not hold the character (R2). They are reduced by the small zone, mandatory poses and depth, rejection instead of arbitrary geometry and the walk check. A reviewer without a LiDAR phone (R3) is covered by sample captures. The risk that the persona does not match real users (R6) remains open, because no interviews were held.

## 2.10. Summary

The requirements turn the problems of section 1 into four measurable goals, 20 user stories and nine rejection conditions. The KPIs are checked on four reference captures: S1 and S2 must give walkable maps within the budget, and N1 and N2 must be rejected with a reason.

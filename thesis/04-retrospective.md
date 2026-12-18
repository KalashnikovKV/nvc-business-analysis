# 4. Retrospective

## 4.1. Results against the indicators

I checked the indicators of section 2.1 through the running service on one real recording, S1, and two unsuitable variants made from it, N1 and N2; Table 4.2 explains why there is no S2. The results are given in Table 4.1.

Table 4.1. KPIs and measured results

| KPI | Target | Result | Status |
|-----|--------|--------|--------|
| KPI-1. Walkable level without fixing | S1, S2 | The map of S1 passes the walk check in the browser: the character stands 5 s and crosses the map edge to edge. There is no second recording, so the indicator rests on one capture | Met on one capture |
| KPI-2. Time to the first walk check | ≤ 15 min | A reference build takes 10–15 s, and the map opens as soon as the status is "ready" | Met |
| KPI-3. Unsuitable captures rejected with a reason | N1, N2 | N1 is rejected as `bad_poses` and N2 as `bad_depth`, each with one sentence for the user | Met |
| KPI-4. Map weight | ≤ 50,000 triangles; collision ≤ 25 % and ≥ 100 faces | S1 gives 10,298 and 2,573 triangles (just under 25 %, the invisible walls included) and files of 270 KB and 47 KB | Met |

The non-functional requirements are checked in Table A.6.8 (Appendix 6). The maps were measured with the safety square on (section 3.1); without it S1 keeps 99.6 % of the zone covered. Repeated builds of the same capture gave identical metrics, so the repeatability requirement (NFR-4) is met with room to spare. All Must stories are implemented, some of them in a changed form described below. Four of the five Should stories are implemented as well. The fifth one, US-3.4, asked for a screen that compares two builds of the same capture. I covered it with the repeatability check instead, because the service returns the existing job when the same capture is sent again, so a second build of it never appears on the screen.

## 4.2. Changes during development

Several requirements changed once I started using the product myself. The clearest example is the browser sign-in. The business analysis described a one-time link that the phone opens. When I tried it, the link opened in the browser of the phone, while the user needed the maps on the computer. In the middle of November 2026 I replaced it with a QR code that the computer shows and the phone scans. The one-time link remains only as a tool of the service team (`nvc-service login-link`). The phone also shows which browser is asking, so the user approves only their own computer. All changes against the agreed requirements are listed in Table 4.2.

Table 4.2. Changes against the agreed requirements

| Requirement | Agreed | Implemented | Why |
|-------------|--------|-------------|-----|
| US-2.3. My jobs in the browser | A one-time link opened from the phone | The computer shows a QR code and an 8-character code, and the phone scans it, shows which browser asks and approves it | The link opened on the phone instead of the computer |
| US-6.1, US-6.2. Access without a phone | A shared test link to four reference jobs, view only | One reviewer link opens a private workspace for each browser, where the reviewer builds sample captures; workspaces expire after 7 days | A reviewer sees the whole path from the build to the download, and reviewers do not see each other's work |
| KPI-1, KPI-3. Reference captures | Two suitable recordings, S1 and S2, and two unsuitable, N1 and N2 | One real recording, S1; N1 and N2 are made from it by cutting the poses and damaging the depth | The capture prepared as S2 held the same recording as S1 in another zip; I removed it on 4 December 2026 instead of counting it twice |
| US-1.2. Recording check | Zone width ≤ 0.92 m | The camera stays within 1.3 m of the zone, and the walk is at most 2.6 m across | Walking around an 80 cm zone always exceeded 0.92 m and produced false warnings |
| 2.8. Right to erasure | A request by e-mail | "Delete from service" on the phone removes the map, its capture and every file; without the phone, data is deleted 90 days after the map was last opened | The phone needs no e-mail, so it is also the way to erase. A request sent to the team by e-mail is still recorded, and support sees the address only masked. Copies in database backups disappear within 30 days, plus 14 days of soft delete |
| 2.8. Place owner | The user confirms the capture terms | The terms are shown once at first launch and again when their text changes, and their version is stored with each capture | The confirmation can be shown for every capture |

## 4.3. What is partly done or not done

The biggest gap is the lack of evidence from real users. Closely related, the indicators rest on one real recording of one place, so captures of other places, surfaces and light are needed before the result can be generalised. I did not run a usability test and did not validate the persona in interviews (risk R6). The UX specification already contains a test plan with tasks, hypotheses and metrics, and I see it as the first step after the defence.

Some requirements are met only partly. The availability target of 99 % per month (NFR-8) was not pursued, because I switch the VM on only for reviews and demonstrations to stay within the student credit. The web client follows a WCAG 2.1 AA checklist (NFR-9), but no external audit has been made. Android has only the plumbing of the capture module, without metric depth. Maps carry vertex colours rather than textures, and the neural fallback for phones without LiDAR stays disabled. The phone app is installed from Xcode with a free developer profile that lasts seven days, so it is not available in the App Store. Appendix 6 lists the other partial items: no central log store or request id in the worker, Prometheus instead of Azure Monitor, no pagination in the API and an estimated, not timed, opening of the viewer (NFR-2); a blue/green deployment, contract tests and Web Workers are not done.

The map also loses thin parts. On a backpack, the shoulder straps merge with its body, because the LiDAR depth in the captures is only 256 × 192 points and ARKit smooths it over several frames [@arkit]. In December 2026 I tested Prompt Depth Anything, a model that refines this depth with the full camera frame [@lin2025], on all 104 depth frames of one recording. In single frames the straps came out clearly, but they did not survive the fusion. Through the ARKit poses the original depth frames agree within 2.4 mm (median), the refined ones only within 4.3–5.1 mm, close to the thickness of a strap. The TSDF averaged the straps away, and a narrower TSDF band tore the surface. The map did not improve, and the large model needs 1.4 GB for its weights and 10 seconds per frame on two CPU threads, so I left the pipeline unchanged. Thin parts need a method that fits all frames together, such as neural surface reconstruction, which needs a GPU.

I also accepted several technical compromises. With one VM, a deploy causes a short downtime, there is no automatic scaling, and the monitoring runs on the same machine. Deployment remains a manual command so that GitHub holds no access to production. The physics in the browser runs on the main thread, and errors of the web client are logged only in the browser console. The alert rules are tested but notify no one yet, because no Telegram bot is configured, and the consoles are reached only through an SSH tunnel. A backup holds only the database and is made at each deploy or by hand. The daily deletion of old data runs only while the VM is on, so with the VM off it happens at the next start, not on day 90. A device key cannot be revoked, so a lost phone keeps access to its maps. I did not run load tests and tested the limits as rules instead, for example the upload size, three builds per owner and the rate limits. Branch protection is not available for private repositories on the free GitHub plan.

## 4.4. What went well and lessons learned

Three decisions paid off. The recording is checked on the phone, and the service rejects a capture with a reason, so a bad capture never turns into a map that only looks fine. The same compose file runs on my laptop and in Azure, so moving to the cloud needed no change to the services. The API reference is generated from the code, so it never fell behind.

I also learned three things. First, a check has to read the input the same way as the code that uses it. In December a security review showed that a crafted zip could pass my own check of its directory, because the check found a different end record than Python's zipfile. Now the check takes the record from zipfile itself. Second, a test that fails only now and then has a cause worth finding, so I stopped running such a pipeline again and looked for it instead (section 3.6). Third, keeping the server switched off saved most of the credit, but every review needed a planned window when the server was on. The AI tools I used and their purposes are listed in Appendix 8.

## 4.5. Summary

The product meets all four KPIs on the reference captures, although KPI-1 rests on one real recording, and it implements every Must story and four of the five Should stories. Six requirements changed during development, each keeping the goal of its story. The main gap is the lack of evidence from real users, so a usability test is the next step.

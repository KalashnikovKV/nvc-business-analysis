# Conclusion

The goal of the project was to shorten the path from capturing a real area to a walkable game level to one walk-around with a phone, without manual geometry fixing. This goal has been reached. A person records a small area with an iPhone for 10 to 30 seconds, and within a minute the service gives a map that a character can walk on in the browser and that opens in a game engine. Below are the results for each objective set in the Introduction.

1. The analysis showed that the manual path from a scan to a level takes hours. Time goes into cleanup and building a collision mesh, and the real scale is lost on the way. None of the nine analogs combines a collision mesh in real metres, a walk check before the engine and a rejection of an unsuitable capture with a reason, and this combination became the place of NVC Maps among them.

2. I defined four business goals with measurable KPIs, six epics and 20 user stories with acceptance criteria, nine rejection conditions with reason codes, ten non-functional requirements, the legal requirements under the GDPR and seven risks. During development five requirements changed after I tried them in practice. The most visible change is the sign-in by a QR code instead of a link.

3. The system consists of an iPhone capture app with a native ARKit and LiDAR module, a Python pipeline that fuses depth into a surface and simplifies it to game budgets, a job service with PostgreSQL, RabbitMQ and Redis, and a web client with a physics walk check. The rules that matter most, such as mandatory poses, the budgets, valid status changes and the isolation of owners, are enforced in the pipeline, the service and the database and not only in the interface.

4. The system runs in Microsoft Azure on a VM described in Bicep. Every push to the main branch starts linting and tests (about 780 in all), the service and the web client also audit their dependencies, and only a commit whose CI has passed can be deployed. The API document is generated from the code and kept equal to it by a test.

5. On the reference captures all four KPIs are met. The real recording S1 gives a walkable map of about 10,000 triangles with a collision mesh of a quarter of that size in 10 to 15 seconds, and N1 and N2, made from it with damaged poses and depth, are rejected with a reason. This rests on one recording of one place.

The project shows that well-known reconstruction methods can become a usable tool for people without 3D skills, as long as the system checks the capture before the build, refuses what it cannot build and lets the user try the map before it reaches the engine. My next steps are a usability test with indie developers, captures of more places, textures for a richer image, and keeping the service available outside the review periods.

# 3. Technical Implementation

## 3.1. Architecture and technology stack

The system lives in three repositories: the capture app `nvc-capture`, the web client `nvc-walk` and the job service with the build pipeline `neuralVideoCartography`. Image 3.1 shows how the components talk to each other at run time. The User Guide in Appendix 5 describes the system from the user's side, and Appendix 6 contains the checklist of each complexity criterion.

![Image 3.1. Components of the system at run time](thesis/diagrams/1-components.png)

There are no accounts or passwords in the product, because the phone itself serves as the user's identity. On first launch the app receives a random device key and stores it in the iOS Keychain. A computer signs in by showing a QR code that the phone approves, and a reviewer without an iPhone opens the reviewer link, which gives each browser a private workspace with sample captures. Table 3.1 lists the technologies and the reasons why I chose them.

Table 3.1. Technology stack

| Part | Technologies | Why |
|------|--------------|-----|
| Capture app | Expo SDK 57, React Native 0.86, a native Swift module with ARKit and LiDAR [@expoDocs; @arkit] | Depth and poses are available only through ARKit; Expo gives the build and native modules |
| Build pipeline | Python 3.12, Open3D, trimesh [@zhou2018; @trimeshRepo] | Depth fusion, marching cubes and simplification are ready and open |
| Job service | FastAPI, SQLAlchemy 2.0, PostgreSQL 17, RabbitMQ, Redis [@fastapiDocs; @postgresDocs] | A typed API with a generated OpenAPI document and a database that keeps the rules |
| Web client | React 18, TypeScript, Vite, TanStack Query, three.js, Rapier [@threejsDocs; @rapierDocs] | The same component model as the phone and a physics walk on the real collision mesh |
| Operation | Docker Compose, GitHub Actions, Microsoft Azure, Bicep [@githubActions; @bicepDocs] | One compose file locally and in the cloud, and checks on every push |

The build pipeline runs in a child process of the worker. It reads the video, the poses, the metadata and the depth frames and checks that the poses match the video. Then it fuses the LiDAR depth in a TSDF grid [@curless1996; @newcombe2011], crops the 80 × 80 cm zone above the supporting surface and extracts the surface with marching cubes [@lorensen1987], closing small holes. The visual mesh is simplified to at most 50,000 triangles and the collision mesh to at most a quarter of the visual mesh's faces [@garland1997], and the package is written in sensor metres with Y up and a scale of 1, as glTF requires [@gltf]. After the simplification every vertex takes its colour again from the full-size video frames, from the few that see it best, because the fusion colours the surface from frames shrunk to the depth size. When a step fails, the pipeline raises an error with one of the reason codes from Table 2.4 and never invents a camera path. One addition is deliberate: by default the build lays a flat 80 × 80 cm "safety square" at floor level under the zone and drops the edge of the map down to it, so a character cannot fall into the void. The sensor did not measure this geometry, so it can be switched off for a capture in the phone's settings. In the same way, the collision mesh gets invisible walls on the edges of the zone, 1 m high, so a character stops at the edge instead of falling off; they are not in the visual mesh and can also be switched off in the phone's settings. Built without it, the sample S1 still covers 99.6 % of the zone with its collision mesh; in the physics walk test the character falls through nowhere and crosses the zone, but near one corner finds no flat place to stand for 5 seconds.

One problem in the pipeline appeared only late in testing. The first maps looked almost black in the browser and in Godot, although the vertex colours were correct. The reason was the default material of glTF, which is fully metallic [@gltf] and therefore reflects almost nothing under ordinary lighting. Since then the pipeline writes its own matte material into `map.glb`, adds vertex normals and converts the colours to linear values, and the web client applies the same fix to maps built earlier.

The sections below describe each criterion as an architecture decision record with its context, decision, alternatives and consequences [@nygard2011].

## 3.2. Back-end

**Context.** A build takes from several seconds to several minutes of CPU time, may use up to 6 GB of address space, which is its limit with swap included, and decodes a video uploaded by a stranger. At the same time the service has to accept uploads of up to 400 MB and answer at once. A build must not be able to take the API down, and one owner must never see another owner's maps.

**Decision.** I built the service with FastAPI in three layers. Routes handle only HTTP, the domain layer holds the rules without HTTP or SQL, and repositories contain all queries and ORM entities. Builds run in a separate worker. In the first versions the worker took jobs from a queue table in the database, and the job of a crashed worker then waited until a timeout noticed it. In November 2026 I moved the queue to RabbitMQ. The worker takes one job id at a time and acknowledges it only after the outcome is saved [@rabbitmqConfirms], so a job is never lost with a worker: the broker gives it to the next worker, which builds it again once the interrupted build is 30 minutes old. Each build runs in a child process with a 15-minute limit, a memory limit and no database settings in its environment. Image 3.2 follows one job through this path.

![Image 3.2. The way of a job through the queue](thesis/diagrams/2-sequence.png "85%")

Redis caches the lists that clients poll every few seconds and keeps the rate limits shared by all API processes. Prometheus, Alertmanager and Grafana watch the API, the worker and the broker. Before an upload is read, the service checks its size, the key or session, the right to upload and the rate limit, and it receives at most eight uploads at once. One owner can have at most three builds queued or running, which is enforced under a lock on the owner's row, and sending the same capture again returns the existing job. Tokens are random 256-bit values, and the service keeps only their SHA-256 hashes. Every write from a browser must come from the site itself (an Origin check), a JSON body is limited to 64 KB, every answer carries a content security policy and HSTS, and over HTTPS the session cookie has the `__Host-` prefix, so no other site under the same Azure domain can set it.

**Alternatives.** Django brings accounts and an admin panel, which the product does not need. Running builds inside the API process would be simpler, but a crash or a 6 GB build would then stop the API. Celery and Kafka were also considered. For one queue with one kind of task, plain RabbitMQ with manual acknowledgement was enough.

**Consequences.** The API stays responsive while builds run, and a failed build fails only its own job. Routes contain no SQL and no transactions. The price is three more services to run, and one worker builds only one job at a time, although more workers can share the queue. The service has 304 tests that cover 88 % of the code, with a threshold of 70 %; its 140 integration tests run against real PostgreSQL, Redis and RabbitMQ.

## 3.3. Front-end

**Context.** A map is captured on an iPhone but checked and downloaded on a computer, because the walk needs a keyboard and a large 3D view and the package goes into a game project there. The computer has to sign in without an account. A build should update on the screen without reloading the page, and the screens without 3D should load quickly.

**Decision.** The web client is a single-page application in React 18 and strict TypeScript, built with Vite. Its code is split into six layers that may import only downwards, and ESLint checks this rule in CI on every push. Server state lives in TanStack Query, which polls a job while it is building and retries failed requests. For the walk check I used three.js and the Rapier physics engine on the same `collision.glb` that a game engine receives. This part weighs 2.2 MB and loads only on the walk screen, while the first bundle is 285 KB (93 KB compressed). All requests go through one API client, which turns every failure into an error message for people, and every error screen offers a way out such as trying again, reloading or going back.

Image 3.3 shows the screens of the web client and the ways between them.

![Image 3.3. Screens of the web client and the ways between them](thesis/diagrams/3-frontend.png)

The phone app is written with Expo SDK 57 and React Navigation 7 and uses the same folder layout as the web client. Its native module records video with AVAssetWriter and poses and LiDAR depth with ARKit, and it writes the capture zip straight from disk, so a recording never passes through JavaScript memory. Before the upload the phone checks the duration, the camera path, the view angles, the width of the walk and the gaps between poses. While recording, it shows one hint at a time and marks with dots what the depth sensor has measured, so the user sees which side still needs a closer look.

**Alternatives.** Server-rendered pages did not fit, because the interactive walk is most of the client. With Angular nothing could be shared with the React Native app. Redux Toolkit would only duplicate what TanStack Query already does with server data. I also considered react-three-fiber, but the walk steps the physics 60 times a second by itself, and plain classes are easier to test without React.

**Consequences.** The web client has 212 unit tests and 3 end-to-end tests in a real browser, with 100 % coverage, and the phone app has 278 tests with 98.3 % line coverage. Lighthouse rates the live sign-in page at 96 for performance on a phone and 100 on a computer, with 100 for accessibility and SEO. On a phone or a tablet the walk shows a stick in the corner of the map instead of the keys. While adding it I found that a walk page opened directly made the character fall through the map. The first frame was stamped before the scene existed, so the time step was negative and gravity threw the character down. Since then a step is never below zero. A slow computer may still drop frames, because the physics runs on the main thread.

## 3.4. Refined UX

**Context.** The main risk of the product is a capture that fails late and without explanation, and its users are not 3D professionals. I did not hold interviews, so the needs of users had to be checked in a different way.

**Decision.** The UX specification is a 67-page PDF in the repository. It starts from research: I coded 40 App Store reviews of four scanners and 9 developer forum threads with a fixed codebook, which gave seven findings and two personas, Anya who builds maps and Max who captures them. Each finding led to a product decision. Because people learn too late that a scan failed, the recording is checked on the phone before the upload. A rejection names its reason in one sentence and offers "Scan again", and sign-in needs no password because the phone is the key. The specification also covers three key scenarios with their errors (the main one is in Image 3.4), the navigation scheme, a shared design base and every screen of the phone (M0–M6) and the web (B0–B5) with empty, loading and error states, and it works as a clickable prototype.

![Image 3.4. The main scenario of the phone app with its error branches](thesis/diagrams/3b-phone-flow.png "75%")

**Alternatives.** Instead of drawing mock-ups in Figma, I generated them from code with the real interface texts, so the specification cannot show a message that the app does not have.

The specification ends with an accessibility checklist of 18 items against WCAG 2.1 level AA [@wcag] and Apple's guidelines. Every text has a contrast of at least 4.5:1, every button on the phone is at least 44 points high, a status is always a word and never only a colour, and the web client works from the keyboard, the walk included. Seventeen items are met. The fade of the phone's splash screen does not yet respect the system setting that reduces motion, and the checklist names this fix.

**Consequences.** The screens and the specification use the same words and messages. Usability testing with real users has not been carried out yet. The specification contains a test plan with tasks, hypotheses and metrics, and section 4 returns to this gap.

## 3.5. Database

**Context.** Several writers change the same records. The API creates captures and jobs, workers save results, and the team runs retention and erasure. A job must not be built twice, must not be handed out without its files and must not change its status out of order. Personal data has to stay minimal and erasable [@gdpr].

**Decision.** The first version of the service, written at the beginning of November 2026, kept its jobs in SQLite. When the service needed separate roles, several workers and rules checked for every writer, I moved it to PostgreSQL 17 [@postgresDocs]. The schema is normalised to 3NF and has 16 tables. Most rules live in the database itself: keys, `CHECK` constraints (for example, a collision mesh can never have more triangles than its visual mesh), partial unique indexes, a trigger that allows only valid status changes, a status view and functions for retention and erasure. Three roles separate the schema owner, the application and read-only support, which sees e-mail addresses only in masked form, and no superuser is used at run time. The schema is created only by seven Alembic migrations written in plain SQL, and the code works with it through SQLAlchemy ORM entities and repositories. Image 3.5 shows the tables and their links; every column is given in Appendix 7.

![Image 3.5. Tables of the job service database and the links between them](thesis/diagrams/7-database.png)

**Alternatives.** Staying on SQLite was not possible because it has no roles and allows one writer at a time. MongoDB would have moved the links between captures, jobs and files into application code. Keeping the report as one JSON column would have left the metrics without types and checks.

**Consequences.** The rules hold for every writer, not only for the API, and a successful job always has its metrics and files, because both are written in one transaction. As a downside, even a local run needs PostgreSQL in Docker, and the roles must exist on a new server before the migrations run.

## 3.6. CI/CD

**Context.** The three repositories use three toolchains: Python with heavy libraries and a real database, Node with Vite, and Node with Expo and Xcode. The server is switched off most of the time, and I did not want to keep cloud credentials in GitHub.

**Decision.** GitHub Actions runs on every push and pull request in all three repositories [@githubActions]. The pipelines lint and type-check the code, run the tests with coverage thresholds of 70 %, 100 % and 70 %, audit dependencies and build the product. They also build a Docker image with a smoke check, lint the API document and compile the iOS app for the simulator without signing. A release is one command run from my computer, `deploy/azure/server.sh deploy`. The script refuses uncommitted code and any commit whose CI run is not green. It switches the VM on, ships the committed source, writes the secrets from Key Vault and backs up the database to Blob Storage. After that it rebuilds the containers, applies the migrations and waits for the health check. `server.sh rollback` returns to the previous release.

Image 3.6 shows the pipeline and the release of a commit.

![Image 3.6. CI in each repository and the release of a commit](thesis/diagrams/5-pipeline.png "75%")

**Alternatives.** Jenkins and a self-hosted runner both need a machine that is always on. Deploying from CI over SSH would put production access into GitHub, and Kubernetes is far heavier than one VM needs.

The image and CI install the exact package versions from `constraints.txt`, which I took from the image running in production. The tests and the dependency audit therefore check exactly what the server runs. A red pipeline has stopped releases several times. In November the audit found advisories in the pip of the base image, and a type check failed on optional imports. Twice a test failed only now and then. Both times I looked for the cause instead of running the pipeline again: once the test zip carried the current time, once a device key could start with a hyphen and break a command of the CLI.

**Consequences.** Production always runs a commit that was built and tested, and GitHub holds no secrets. The downside is that a release needs my computer and that recreating the containers causes a short downtime.

## 3.7. Cloud

**Context.** A build may use up to 6 GB of memory with swap and several minutes of CPU, the stack needs PostgreSQL, RabbitMQ and Redis, and reviewers need a stable HTTPS address. The budget is an Azure for Students credit of about $90, which also limits the regions and VM sizes.

**Decision.** One Ubuntu 24.04 VM (`Standard_B2als_v2` with 2 vCPU, 4 GB of memory and 2 GB of swap) runs the same compose stack as a laptop, with Caddy providing HTTPS (Image 3.7). Secrets are stored in Azure Key Vault and database backups in Blob Storage, where they are deleted after 30 days. The VM reaches both through a managed identity, so no key is stored on the machine. The whole environment is described in Bicep [@bicepDocs], and every change is previewed with `what-if` first. The network security group opens only ports 80 and 443, and SSH is accepted only from my address. When the VM is not needed it is deallocated, and a running day costs about $1.1.

![Image 3.7. Deployment in Microsoft Azure](thesis/diagrams/4-deployment.png "80%")

**Alternatives.** Container Apps, AKS and a managed PostgreSQL bill several components while they run, and a 6 GB build does not fit into the credit with them. Azure Monitor bills per gigabyte of logs. Terraform would work as well, but it needs a state file that Bicep does not.

In December I checked the environment for an attack from inside. Code that took over a container could ask the instance metadata service for a token of the VM's identity and read every secret. A firewall rule on the VM now drops this traffic from the containers, while the host keeps its access. Deleted backups stay in soft delete for 14 days, so even the VM's identity cannot erase them for good. The OS disk cannot be exported by a link, and SSH accepts only keys and no root login.

**Consequences.** The environment can be recreated from an empty subscription with a few commands of the same script, and a backup can be checked by restoring it into a scratch database (`server.sh restore-check`; the last check, on 4 December 2026, restored 14 jobs). A backup holds the database only, not the capture and map files on the VM's disk, and it is made at each deploy or by hand. A failure of the VM means downtime, and the monitoring runs on the same machine.

## 3.8. API documentation

**Context.** Two clients and the reviewers call the service. Its security model with a device key, a QR sign-in and a reviewer link cannot be guessed from the routes, and the documentation has to stay correct while the code changes.

**Decision.** The contract is generated, and the explanations are written by hand next to it (Image 3.8). FastAPI builds an OpenAPI 3.1 document [@openapi31] from the routes and models, with descriptions, security schemes and an example of every error, validation errors included. The command `nvc-service api-docs` writes this document to the repository together with a readable list of the 19 operations. A test fails when the committed document differs from the code, and CI lints it with Redocly. Guides, concept pages, an architecture description with sequence diagrams, a changelog (now at version 1.4.1) and example scripts with recorded answers explain what a list of endpoints cannot. The web client generates its TypeScript types from the same document, and Swagger UI is available at `/api/docs`.

![Image 3.8. How the API reference is produced and checked](thesis/diagrams/6-api-docs.png)

**Alternatives.** A hand-written OpenAPI file would drift away from the routes. GraphQL makes uploading and downloading files awkward, and a Postman collection is not a standard contract.

Every 422 example in the document is a real answer: a test sends the request of each example and compares the answers. The version follows semantic versioning. For example, version 1.4.0 added the answer 503, which the upload gives while eight captures are being received, and the changelog explains why. Swagger UI loads a fixed version of its files with integrity hashes, so the browser would refuse a changed file from the CDN instead of running it on the site.

**Consequences.** The reference cannot drift from the code, and its error texts are exactly the texts the service sends. The hand-written guides can still go out of date, and only a review catches that.

## 3.9. Deployment

The service runs on the Azure VM at <https://nvc-maps.polandcentral.cloudapp.azure.com>, with the API reference at `/api/docs`, and is released with `server.sh deploy`, as described in section 3.6. The code is in three repositories on GitHub: `KalashnikovKV/neuralVideoCartography` (the service and the pipeline), `KalashnikovKV/nvc-walk` (the web client) and `KalashnikovKV/nvc-capture` (the phone app). The phone app is installed from Xcode with a free developer profile and is not published in the App Store. Reviewers receive one reviewer link; every browser that opens it gets a private workspace with the sample captures.

## 3.10. Summary

The system covers all seven criteria from the project application: back-end, front-end, refined UX, database, CI/CD, cloud and API documentation. The business rules are enforced in the database, in the service and in the pipeline. The three repositories have about 800 automated tests, and a release is refused unless CI of the service and of the web client, about 520 of them, has passed.

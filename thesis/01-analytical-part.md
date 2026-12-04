# 1. Analytical Part

## 1.1. Current state

There is no ready path today that turns a captured place into a game level. People assemble it from several tools, as the activity diagram in Image A.1.1 (Appendix 1) shows. Table 1.1 lists the steps and where time and data are lost in each of them.

Table 1.1. Steps of the current process and losses

| Step | Tool | Where time and data are lost |
|------|------|------------------------------|
| 1. Capture the place | Phone scanner: Polycam, Scaniverse, KIRI Engine | The app does not say whether the capture is suitable for a game level |
| 2. Export the model | OBJ, FBX or GLB; some formats only on a paid plan [@polycamReview] | A dense model with debris along the edges and no game budget |
| 3. Clean up and simplify | Blender | Manual work that needs skills; scale is easily lost on export |
| 4. Build a collision mesh | Blender or the engine | A separate simplified mesh made by hand, because a splat cannot support a character [@polycam] |
| 5. Import and walk | Godot, Unity, Unreal | Walkability is visible only here, so errors of steps 1 and 4 are found at the very end |
| 6. Redo | All tools | Every step is manual, and the result cannot be reproduced |

Most of the time goes into steps 3 and 4, the manual cleanup and the collision mesh, and into steps 5 and 6, when a capture defect is found last and the whole cycle starts again. Data is lost along the way as well. The metric scale measured by the sensor disappears during export, and nothing about how the capture was taken reaches the model, so afterwards nobody can tell why a level came out bad.

A typical case looks like this. Anya, the persona described in section 2.2, takes part in a 48-hour game jam and wants to build a level from her desk. She scans it in Polycam and gets a good-looking model of several hundred thousand triangles. In Godot the character falls through it, because the model has no collision mesh and its edges are ragged. Anya cleans the model in Blender and builds a collision mesh from cubes, then loses the scale on export and finds that one book is missing because she moved too fast. The level takes half a day of the jam, and in the end she replaces the desk with cubes.

In the target process a person walks around the area with a phone for 10 to 30 seconds. The app checks the recording at once and either sends it or asks for a retake with a reason. The server builds the visual mesh, a separate light collision mesh and a report in the metres measured by the sensor, and the person walks the map in the browser before downloading the package. The manual steps 3 and 4 and the late check of step 5 disappear (Image A.1.2).

## 1.2. Review of sources

The review uses 32 sources, 10 of them scientific. They fall into four groups: reconstruction methods, scene representation, standards and regulations, and the market with its analogs.

Curless and Levoy [@curless1996] and later KinectFusion [@newcombe2011] accumulate depth maps with known camera positions in a volumetric grid, from which marching cubes extract the surface [@lorensen1987]. The method tolerates noise in a single frame but depends on accurate camera poses. For the product this means two things: poses are mandatory, and the capture area must stay small so that pose errors do not accumulate. Quadric error simplification [@garland1997] reduces a mesh to a given number of triangles while keeping its shape, and the map budgets rely on it. An evaluation of the iPhone 12 Pro LiDAR [@luetzenburg2021] reports centimetre accuracy on small objects captured from a few metres, which supports a zone of about 80 × 80 cm. Single-frame neural depth [@yang2024] is only an estimate, so in the product it remains a disabled fallback.

Gaussian splatting [@kerbl2023] made photorealistic scene viewing common, but a splat has no surface a character can stand on. Even Polycam's guide for Unreal takes the collision from a separate mesh [@polycam]. Video2Game [@xia2024] is the work closest to this project: it turns a video into a browser scene with collision, but it trains a neural representation for every scene and remains a research pipeline. I concluded that a photorealistic image and a game-ready collision mesh are two separate tasks and focused the product on the second one.

Of the standards, glTF 2.0 [@gltf] matters most, because it fixes metres as the unit and Y as the up axis and is read by browsers and engines without conversion. The GDPR [@gdpr] requires a legal basis, data minimisation and erasure, which is relevant because a capture of a room may include people. WCAG 2.1 [@wcag] sets the accessibility level for the web client.

Overall, reconstruction and simplification are mature [@newcombe2011; @garland1997; @zhou2018], and the phone sensor is accurate enough on a small area [@luetzenburg2021]. The algorithms themselves are therefore not new. What the project adds is one chain from the capture to a walkable level that stops with a reason when the capture is not good enough.

## 1.3. Analysis of analogs

I reviewed nine solutions. Five of them are phone scanners (Polycam [@polycam], Scaniverse [@scaniverse], KIRI Engine [@kiri], RealityScan [@realityscan] and Luma [@luma]). World Labs Marble [@marble] generates a 3D world and exports a collider mesh, and Apple RoomPlan [@roomplan] builds a plan of a room. The list is completed by the research project Video2Game [@xia2024] and the manual path with COLMAP [@schonberger2016], Open3D [@zhou2018] and Blender. The comparison criteria follow the losses in Table 1.1, and the full comparison is given in Table A.2.1 (Appendix 2).

None of the analogs combines four things that a level builder needs. Scanners keep the real scale but give no collision mesh, while Marble gives one for a generated world whose scale is not real [@marble]. Only Video2Game claims a walkability check before the engine, and Marble does so partly. No solution claims to reject an unsuitable capture with a reason, and none promises a repeatable result within a game budget.

The analogs are clearly stronger in image quality, textures, scene size and Android support. I did not try to compete on these points, because a game level needs a correct surface more than a photorealistic one.

## 1.4. Chapter conclusions

The analysis gives six problems that the new solution has to address (Table 1.2). In Chapter 2 they turn into epics and indicators.

Table 1.2. Problems and what the solution must do

| No. | Problem | What the solution must do | Epic | KPI |
|-----|---------|---------------------------|------|-----|
| P1 | A bad capture looks like a good one | Check the recording on the phone and reject it with a reason | E1, E3 | KPI-3 |
| P2 | Collision and simplification are done by hand | Build the visual and collision meshes automatically | E3, E5 | KPI-1, KPI-4 |
| P3 | Walkability is visible only in the engine | Let the user walk the map in the browser | E4 | KPI-1, KPI-2 |
| P4 | The sensor scale is lost | Keep metres and record units and axes in the manifest | E5 | KPI-1 |
| P5 | The path is long and not repeatable | Build on the server and show the status | E2, E3 | KPI-2 |
| P6 | Without a LiDAR phone the product cannot be tried | Open sample captures through a reviewer link | E6 | KPI-1, KPI-3 |

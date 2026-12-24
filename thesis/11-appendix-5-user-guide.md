# Appendix 5. User guide

**What you need.** An iPhone Pro or iPad Pro with a LiDAR sensor and the NVC Maps app for capturing; any computer with a current browser for checking and downloading maps. Without an iPhone, the product can be tried with a reviewer link (step 8).

**1. First launch.** Open NVC Maps on the iPhone. Four short slides explain how to capture; "Skip" closes them. Then read the capture terms and accept them: you answer for what is in the frame, so record your own place or one whose owner allows it, and keep people, faces, documents and screens out of the frame. The terms appear again only if their text changes. When the app asks for the camera, allow it; if you refused, the Scan tab offers "Open Settings".

**2. Capture a place.** On the Scan tab, point the camera at the floor and wait for "AR ready" (Image A.5.1). A square of about 80 × 80 cm marks the zone. Tap Record and walk slowly all the way around the zone for 10 to 30 seconds, 30–40 cm from it, keeping the camera on it. Dots appear on what the depth sensor has measured: red a little, yellow more, green enough. Where there are no dots, film that side closer and from its own height. While you walk, the app shows one hint at a time — for example, to slow down, to come closer to the square, or to show the zone from other sides; recording continues. Tap Stop, or recording stops by itself at 30 seconds. ✕ Cancel discards the recording.

![Image A.5.1. The phone app: the first launch, recording on the Scan tab and a capture that passed the check (screens drawn from the app's texts and styles)](thesis/screens/phone-capture.png "88%")

**3. Build a map.** The phone checks the recording at once. If it is good, "Capture looks good" shows its length, camera poses, depth frames and the floor; tap "Build map". If not, "Recapture needed" (Image A.5.2) names the reason and shows how to scan; tap "Scan again". The capture appears on the My maps tab with its progress: Sending, Queued, Building, then Ready or Failed. A failed map shows the reason in one sentence and "Scan again". A capture that could not be sent stays on the phone as "Not sent" with "Try again".

![Image A.5.2. The phone app: a capture that needs to be recorded again, My maps with the statuses of three maps, and the question before a computer is connected (screens drawn from the app's texts and styles)](thesis/screens/phone-maps.png "88%")

**4. Connect a computer.** On the computer, open the NVC Maps website at <https://nvc-maps.polandcentral.cloudapp.azure.com>: it shows a QR code and an 8-character code (Image A.5.3). On the phone, open My maps and tap "Use on a computer", point the camera at the QR code (or tap "Enter the code instead" and type the code), check which browser asks and tap Connect. The website opens your maps by itself. A code is replaced every 2 minutes, and a connected computer stays signed in for 7 days. Settings → Connected computers lists the computers and disconnects them. A capture file saved earlier can also be sent from the website: My maps → "Add capture file", choose the zip and confirm that it shows your own place (or one whose owner agrees) without people, documents or screens.

![Image A.5.3. The sign-in page of the website: the QR code and the code to type on the phone](thesis/screens/web-sign-in.png "60%")

**5. Check the map.** On the website, My maps lists your maps with a status filter (Image A.5.4); a map that is still building updates by itself. Open a map to see its report (Image A.5.5): the zone size, the triangle counts and file sizes of the visual and collision meshes. Click "Walk the map" (Image A.5.6): move the character, a wooden mannequin, with W A S D or the arrow keys, jump with Space and drag to look around. On a phone or a tablet, push the stick in the lower right corner of the map instead, and press the round button in the lower left corner to jump. The slider "Character height (view only)" changes the size of the character from 4 to 30 cm to see the map at another scale; it does not change the check. The check passes when the character stands on the map for 5 seconds and crosses it from edge to edge; a photo from the capture is shown next to the map for comparison. If the character falls through, do not use this map: capture the place again. By default the map lies on a flat safety square, so a character cannot fall into the void at its edges; Settings → Map → "Safety square" on the phone turns it off for the next captures.

![Image A.5.4. My maps on the website](thesis/screens/web-my-maps.png "60%")

![Image A.5.5. The report of a map that is ready](thesis/screens/web-map-report.png)

![Image A.5.6. The walk check: the character stands on the collision mesh, the photo of the place is on the right](thesis/screens/web-walk.png)

**6. Download and open in Godot.** Click "Download package" to get five files: `map.glb` (what the player sees), `collision.glb` (what the character walks on), `manifest.json`, `bounds.json` and `report.json`. In a Godot 4 project, unzip the package and drag `map.glb` into the scene. Open the import settings of `collision.glb`, turn on Physics → Generate with the shape type Trimesh, reimport it, add it to the same scene and hide its mesh. If the map comes in white, as in Godot 4.7, which imports it without its vertex colours, choose Actions → Extract Materials in the import settings of `map.glb` and turn on Vertex Color → Use as Albedo in the extracted `nvc_map` material. Unless turned off in the phone's Settings → Map, `collision.glb` also holds invisible walls on the edges of the map, so the character stops there instead of falling off. Sizes are in real metres with Y up; choose the character scale yourself.

**7. Delete your data.** On the phone, open My maps, tap ⋯ on a map and choose "Delete from service" to remove the map, its capture and every file from the service and from your computers, or "Delete capture" to remove it from the phone only. Without the phone, the data is deleted by itself 90 days after the map was last opened. Settings → Privacy describes what is stored and for how long.

**8. Try it without an iPhone.** Open the reviewer link you were given. In every browser that opens it, it creates a private workspace with sample captures recorded on an iPhone with LiDAR. Choose a sample and click "Build map": S1 gives a walkable map, N1 shows how the service rejects an unsuitable capture. Continue with steps 5 and 6. The workspace is deleted after 7 days.

**If something goes wrong.** Every message says what happened and what to do. Table A.5.1 lists the ones people meet most often.

Table A.5.1. Common problems and what to do

| Where | What you see | What to do |
|-------|--------------|------------|
| Phone | "Can't reach the service. Check the internet connection and try again." | Check the connection and tap "Try again" |
| Website | "Cannot reach NVC Maps. Check your internet connection." | Check the connection and click "Try again" |
| Phone, after recording | "Recapture needed" with a reason, for example "Walk all the way around the spot." | Follow the reason and the "How to scan" steps, then tap "Scan again" |
| Phone or website, a failed map | "The camera poses are damaged or do not match the video. Scan the place again." | Capture the place again: this recording cannot make a map |
| Phone, building a map | "Three maps are already being built. Wait until one finishes." | Wait until one of the three maps is ready or failed |
| Phone, sending a capture | "The service is busy receiving other captures. Try again in a minute." | Tap "Try again" a minute later |
| Phone, typing the code | "The code has 8 letters and digits, like KQ7P-4XHM." | Type the whole code shown on the computer |
| Website, a reviewer link | "This reviewer link no longer works. Ask the NVC Maps team for the new one." | Ask for the new link |
| Website, walk check | "The character fell through the surface: this map fails the walk check." | Do not use this map; capture the place again |

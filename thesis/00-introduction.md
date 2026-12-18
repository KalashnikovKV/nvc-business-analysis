# Introduction

## Relevance and problem

Small games and prototypes are often made without a 3D artist. Indie developers, game jam participants, level designers at small studios and students build their levels themselves, and there are many of them: more than 18,000 games were released on Steam in 2025 [@steam2025], and the number of Fortnite map creators grew from 24,000 to 70,000 during 2024 [@fortnite2024].

Such a person may want a level made from a real place, for example a corner of a desk, a patch of floor or a model. Every iPhone Pro since the iPhone 12 Pro has a LiDAR sensor that measures such a place in metres [@iphoneModels; @luetzenburg2021], yet scanning apps deliver a model for viewing rather than a level [@scaniverse; @polycam]. A character cannot walk on that model until someone builds a collision mesh, simplifies the geometry, restores the scale and checks the result by hand in a 3D editor and a game engine. A bad capture also looks like a good one, so the defect usually shows up only in the engine.

The methods that an automatic build needs, namely depth fusion, surface extraction and mesh simplification, have been known for years [@newcombe2011; @curless1996; @lorensen1987; @garland1997]. What is missing is a product that takes a person from the capture to a walkable level without the manual steps in between. In this project I built such a product, NVC Maps.

## Object and subject

The object of the project is the process of creating a game level from a real place, from capture to the first check of the level in a game engine.

The subject is the part of this process that can be automated: checking the capture, building the map with a separate collision mesh, checking walkability in the browser and delivering the package for game engines.

## Goal and objectives

The goal of the project is to shorten the path from capturing a real area to a walkable game level to one walk-around with a phone, without manual geometry fixing. To reach it, I set five objectives.

1. Analyse the current path from capture to level and the existing solutions to find what is missing.
2. Define the requirements, including goals with measurable indicators, user stories with acceptance criteria, rejection rules, and non-functional, legal and UX requirements.
3. Design and build the system: the capture app, the build pipeline, the job service with a database and a queue, and the web client with a walk check.
4. Deploy the system to the cloud with automated checks and a documented API.
5. Verify the result on reference captures against the indicators and record what remains.

## Methods

I gathered the requirements by analysing documents (the technical specification, glTF 2.0 [@gltf], ARKit [@arkit], the GDPR [@gdpr] and WCAG 2.1 [@wcag]), reviewing the literature and comparing nine analogs, following the techniques of BABOK v3 [@babok]. To check what users actually complain about, I analysed 40 public App Store reviews and 9 developer forum threads. The system was developed in short iterations, and I recorded each architecture decision as an ADR [@nygard2011]. The result is verified by automated tests in all three repositories and by reference captures: one real recording and two unsuitable variants made from it.

## Scientific and practical significance

The practical value is that a person without 3D modelling skills gets a walkable level of a real place in minutes instead of hours of manual work. A game developer receives an open glTF package in real metres that opens in Godot, Unity or Unreal, and people without an iPhone with LiDAR can try the product through a reviewer link.

The scientific value is more modest. The project shows that established reconstruction methods are enough for a usable path from a phone capture to a walkable level if the system checks the capture before the build and refuses an unsuitable one with a reason. The rejection rules and quality budgets in section 2.5 make the result measurable, so another implementation can be compared with this one on the same captures.

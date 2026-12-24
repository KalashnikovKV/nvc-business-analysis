# Appendix 7. Database schema

The logical schema of the job service database in PostgreSQL, with every column, in three parts (Images A.7.1–A.7.3). Image 3.5 shows how the 16 tables are linked; a table drawn with its key only belongs to another part. Colours: blue — access, green — captures and builds, yellow — reference data, red — personal data.

```mermaid
%%{init: {"themeVariables": {"fontSize": "22px"}, "er": {"fontSize": 22, "entityPadding": 8}}}%%
erDiagram
    direction LR
    owners ||--o{ links : "is opened by"
    owners |o--o{ pairings : "approves"
    links ||--o{ sessions : "opens"
    owners {
            uuid id PK
            text kind "device | reference | guest"
            char64 key_hash UK "SHA-256 of device key"
            timestamptz created_at
    }
    links {
            char64 token_hash PK
            uuid owner_id FK
            text kind "once | test | pair | guest"
            timestamptz created_at
            timestamptz expires_at
            timestamptz used_at
            timestamptz revoked_at
    }
    sessions {
            char64 token_hash PK
            char64 link_hash FK
            timestamptz created_at
            timestamptz expires_at
            bigint id UK "public number"
            text browser
    }
    pairings {
            uuid id PK
            char64 browser_hash UK "cookie secret"
            char64 scan_hash UK "QR code secret"
            char64 code_hash UK "typed code"
            text browser "Chrome on macOS"
            timestamptz created_at
            timestamptz expires_at "2 minutes"
            uuid approved_by FK
            timestamptz approved_at
    }
    erasure_requests {
            bigint id PK
            text email "personal data, masked for app_read"
            text job_id
            timestamptz received_at
            timestamptz done_at
            int captures_deleted
    }
    classDef access fill:#dbeafe,stroke:#1d4ed8,color:#0b1b3a
    classDef personal fill:#fee2e2,stroke:#b91c1c,color:#450a0a
    class owners,links,sessions,pairings access
    class erasure_requests personal
```

Image A.7.1. Access and personal data: owners, links, browser sessions, pairings and erasure requests

```mermaid
%%{init: {"themeVariables": {"fontSize": "22px"}, "er": {"fontSize": 22, "entityPadding": 8}}}%%
erDiagram
    direction LR
    owners ||--o{ captures : "uploads"
    captures ||--|{ jobs : "is built by"
    job_statuses ||--o{ jobs : "status of"
    failure_reasons |o--o{ jobs : "rejects"
    jobs ||--o{ job_events : "history"
    job_statuses ||--o{ job_events : "to / from"
    captures {
            bigint id PK
            uuid owner_id FK "UK with sha256"
            char64 sha256
            text label
            bigint size_bytes
            numeric duration_sec
            int video_width
            int video_height
            int depth_frames
            text storage_key UK
            timestamptz uploaded_at
    }
    jobs {
            text id PK "job_ + 12 hex"
            bigint capture_id FK
            text status FK
            text failure_code FK
            text detail
            text method
            smallint attempts
            timestamptz created_at
            timestamptz started_at
            timestamptz finished_at
            timestamptz last_opened_at
    }
    job_statuses {
            text code PK
            text title
            boolean is_final
    }
    failure_reasons {
            text code PK
            text message
            text fault "capture | service"
    }
    job_events {
            bigint id PK
            text job_id FK
            text from_status FK
            text to_status FK
            smallint attempt
            timestamptz at
    }
    owners {
            uuid id PK
    }
    classDef access fill:#dbeafe,stroke:#1d4ed8,color:#0b1b3a
    classDef build fill:#dcfce7,stroke:#15803d,color:#052e16
    classDef reference fill:#fef3c7,stroke:#b45309,color:#3b2203
    class owners access
    class captures,jobs,job_events build
    class job_statuses,failure_reasons reference
```

Image A.7.2. Captures and builds: captures, jobs, statuses, rejection reasons and the history of a job

```mermaid
%%{init: {"themeVariables": {"fontSize": "22px"}, "er": {"fontSize": 22, "entityPadding": 8}}}%%
erDiagram
    direction TB
    jobs ||--o| job_metrics : "measured by"
    jobs ||--o{ job_warnings : "warned by"
    jobs ||--o{ job_checks : "checked by"
    quality_checks ||--o{ job_checks : "applied in"
    jobs ||--o{ artifacts : "produces"
    artifact_kinds ||--o{ artifacts : "kind of"
    job_metrics {
            text job_id PK, FK
            int visual_triangles
            int collision_triangles
            bigint map_bytes
            bigint collision_bytes
            numeric zone_x_m
            numeric zone_z_m
            numeric height_m
            numeric coverage
            int frame_count
    }
    job_warnings {
            text job_id PK, FK
            smallint position PK
            text message
    }
    job_checks {
            text job_id PK, FK
            text check_code PK, FK
            boolean passed
            text detail
    }
    quality_checks {
            text code PK
            text title
            text rule
    }
    artifacts {
            text job_id PK, FK
            text kind PK, FK
            text storage_key UK
            bigint size_bytes
            char64 sha256
            timestamptz created_at
    }
    artifact_kinds {
            text name PK
            text media_type
            boolean in_package
            text description
    }
    jobs {
            text id PK "job_ + 12 hex"
    }
    classDef build fill:#dcfce7,stroke:#15803d,color:#052e16
    classDef reference fill:#fef3c7,stroke:#b45309,color:#3b2203
    class job_metrics,job_warnings,job_checks,artifacts,jobs build
    class quality_checks,artifact_kinds reference
```

Image A.7.3. Results of a build: metrics, warnings, quality checks and the files of the package

# COREBIT AI architecture decisions

## Product decisions

- Users: individual inspectors and organizations
- Assets: buildings, bridges, roads, dams
- Visual inputs: still images, uploaded videos, continuous browser camera
- Live processing policy: capture and transport every frame delivered by the browser video-frame callback; measure and expose backpressure
- Thermal inputs: upload and supported external thermal cameras
- Client: web application

## Service boundaries

1. Frontend: authentication, asset/inspection workflows, camera capture, evidence review.
2. API: identity, authorization, asset and inspection metadata, upload orchestration.
3. Live gateway: authenticated frame transport and session telemetry.
4. Visual inference worker: image/video frame preprocessing and defect models.
5. Thermal ingestion/analysis: radiometric data parsing and thermal anomaly analysis.
6. Persistence: PostgreSQL for metadata; object storage for large evidence files.
7. Review/reporting: preserve raw evidence, AI output, reviewer decisions and audit events.

## Live frame contract (planned)

Each frame should carry:
- inspection/session ID
- monotonically increasing frame sequence
- capture timestamp
- source width and height
- codec/content type
- payload bytes

Each result should carry:
- matching frame sequence
- received timestamp
- inference start/end timestamps
- model and model-version identifiers
- result status (queued, processed, failed)
- findings and confidence values, where applicable

Do not report a frame as analysed until inference has completed. Record dropped, rejected, delayed and failed frames explicitly. Browser WebSocket buffering alone is not a complete production backpressure strategy.

## Thermal contract (planned)

Store original thermal file, device make/model, capture time, radiometric capability, emissivity and reflected-temperature settings when available, distance/environmental conditions when supplied, and any vendor metadata. Preserve raw data; do not rely only on colourised screenshots when quantitative temperature analysis is required.

## Safety

AI output is a preliminary finding. A qualified inspector/engineer must review results. No automatic structural safety certification.

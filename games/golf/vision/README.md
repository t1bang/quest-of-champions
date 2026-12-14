# Pose tracking runtime

Unmodified JavaScript bundle and SIMD / non-SIMD WebAssembly runtime from [@mediapipe/tasks-vision 0.10.22-rc.20250304](https://www.npmjs.com/package/@mediapipe/tasks-vision/v/0.10.22-rc.20250304), copyright Google LLC. Distributed separately under the [Apache License 2.0](LICENSE). Keep the embedded third-party notices.

Golf loads these files only on a webcam request. The separate [Pose Landmarker Lite model](https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task) is downloaded from Google on demand and checked against the SHA-256 in webcam.js. No model weights, videos or pose recordings are included here.

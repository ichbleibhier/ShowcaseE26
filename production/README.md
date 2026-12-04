# Element 26 V7 production reconstruction

Use Blender 4.5 LTS and FFmpeg with libx264 on Windows. Open production/START_HERE.bat. Option 11 sets executable paths. Option 2 rebuilds audio and the editable master without rendering, then checks the structure. Option 4 renders changed stills. Option 12 creates the full still review, all six Grade B alternatives and two native Grade B proofs. Ordinary builds use the included authentic captures and require no Internet access.

Approve stills first, then the three-second Volume test, draft animatics and native benchmarks. Final rendering is a separate approved operation in the launcher and never starts from Build. Use the same job and settings to resume. The renderer checks lossless PNG dimensions, chunk CRCs and decoded stream completeness. When switching Blender, GPU backend or editing the master, archive the existing output directory so fingerprints cannot mix.

Camera boxes and timing are in config/. The actual Blender construction is in scripts/build.py. Source textures live under assets/ and are hashed. To recapture, run node ad-kit/build.mjs --pages from the repository root, then run node production/scripts/capture.mjs CHROMIUM_EXECUTABLE TEMP_FOLDER and python production/scripts/prepare.py TEMP_FOLDER. Recapture requires Node, Chromium and Pillow. The bundled end mark comes from the original ad-kit SVG. Maintain it when refreshing the other assets.

The repository branch is the durable source backup. Generated masters, WAVs, proofs, and final renders are excluded from Git. Publication of large archives needs owner approval. A GitHub Release here would be public. Before announcing a release, independently download and extract the archives and compare their SHA-256 digests.

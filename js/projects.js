/* projects.js — the project list. One source for the generated pages (tools/build.js) and the home page.
 * Edit text here, then re-run the generator. The order here is the order on the home page, the projects index and
 * the prev/next links (tests/projects.test.js pins it).
 *
 * Browser:  window.PROJECTS      Node:  require('./js/projects.js')
 */
(function (root) {
  'use strict';

  // ═══════════════════════════ DATA — edit here ═══════════════════════════
  var PROJECTS = [
    { slug: 'raster', title: 'True-scale 3D from drones', year: 2024,
      role: 'research intern (capstone) · IISc AIRL',
      myPart: 'marker detection with YOLOv8 + cv2.aruco and the point-cloud background subtraction',
      oneLiner: 'Marker detection and 3D cleanup that give drone reconstructions real-world scale.',
      tags: ['sfm', 'nerf', 'yolov8', 'aruco'],
      media: '',   // optional gif/image/mp4 poster in assets/, shown in the home hover preview
      with: ['Meghana V Gaonkar', 'Leona E Joseph', 'advisor: Dr. R Balamurugan (VIT)', 'advisor: Dr. Suresh Sundaram (IISc)'],
      pdf: 'assets/papers/raster-poster.pdf', pdfLabel: 'poster',
      overview: {
        problem: 'structure from motion rebuilds a scene but not its size, so a model made from drone photos has no real-world scale, and rescaling by hand is slow and error-prone. RASTER is the AIRL lab\'s absolute-scale pipeline (Lakshay Khurana and Dr. Suresh Sundaram); I worked on it with a three-person capstone team.',
        built: [
          'the detected markers feed RASTER\'s absolute-scale step',
          'the end-to-end reconstruction: structure from motion in Meshroom alongside a CUDA-optimized NeRF (Nerfstudio), scaled by the ArUco markers',
          'synthetic training data from Unreal Engine 5, annotated automatically, with randomized markers, poses, lighting, blur and lens distortion',
          '3D background subtraction (parallelized KD-Tree/FLANN and Octree) to pull an object out of a scene',
          'a real dataset shot with a DSLR, one image every 5 degrees around a crate carrying a marker (72 images per circle), plus Unreal-generated scenes',
          'ten rounds of detector training, using k-fold validation and synthetic scenes to hunt down false positives, and oriented bounding boxes instead of square ones'
        ],
        results: [
          'detection reached 98.6% mAP@50 over 10 YOLOv8 + cv2.aruco pipelines',
          'absolute scale recovered within 0.2 cm on an 18 cm marker',
          'background subtraction on 10M-point clouds went from 27 h to 40 s (2,400x faster)',
          'on a synthetic room scene, a 0.1 distance threshold cleaned out the sparse stray points better than 0.01 and recovered the skull model'
        ]
      },
      figures: [
        { src: 'assets/projects/raster/pipeline.jpg', alt: 'flow diagram of the RASTER pipeline from input images and fiducial detection to an absolute-scaled, oriented 3D reconstruction', caption: 'the raster pipeline, from marker detection to a scaled mesh' },
        { src: 'assets/projects/raster/rescaled.jpg', alt: 'two views of a crate mesh with an aruco marker, measured before and after rescaling, with an 18 cm real marker and a scale factor of 4.1425', caption: 'the marker measures about 4 cm before rescaling and 18 cm after' },
        { src: 'assets/projects/raster/clouds.jpg', alt: 'two point clouds of a skull model in orange: the left one still has stray points scattered around it, the right one is clean', caption: 'background subtraction: stray points left over (left) vs cleaned out (right)' }
      ] },

    { slug: 'debris', title: 'Beach trash from the air', year: 2024,
      role: 'student researcher · VIT',
      myPart: 'the YOLOv8 benchmark: five variants with and without a Wise-IoU loss, plus the hyperparameter tuning and augmentation',
      oneLiner: 'Spotting coastal debris in drone images with YOLOv8 and Wise-IoU.',
      tags: ['yolov8', 'uav', 'wise-iou'],
      media: '',   // optional gif/image/mp4 poster in assets/, shown in the home hover preview
      with: ['Meghana V Gaonkar', 'Leona E Joseph', 'advisor: Dr. R Balamurugan'],
      pdf: 'assets/papers/uav-debris-paper.pdf', pdfLabel: 'paper',
      overview: {
        problem: 'plastic on shorelines is hard to survey on foot; drones see a lot of coast, but something has to find the debris in the images.',
        built: [
          'a benchmark of five YOLOv8 variants (n, s, m, l, x) with and without a Wise-IoU loss',
          'hyperparameter tuning and custom augmentation on a dataset combining two UAV sources (772 beach images and 40 river images), all labelled as one class, garbage',
          'the 40 river images were augmented (blur, rotation, scale) into 120, for 892 images in all (772 + 120), split 636 / 128 / 128 into train, validation and test'
        ],
        results: [
          'YOLOv8m went from 81.7% to 86.1% mAP@50',
          'Wise-IoU hurt the largest models: YOLOv8l and YOLOv8x lost a lot of precision, and the paper suggests it may not scale well with larger models',
          'hyperparameter tuning (rotation 45 degrees, flips 0.5 and 0.6, MixUp 0.05) lifted YOLOv8s from 80.8% to 83.5% mAP@50'
        ]
      },
      figures: [
        { src: 'assets/projects/debris/detections.jpg', alt: 'two aerial photos, one of green water and one of a debris-covered shore, with red boxes and confidence scores around detected trash', caption: 'yolov8 detections on drone shots of water and shoreline' },
        { src: 'assets/projects/debris/pr-curves.jpg', alt: 'two precision-recall curves for yolov8m, one at 0.818 mAP@0.5 and one at 0.861 mAP@0.5, the second hugging the top right corner more closely', caption: 'yolov8m precision-recall curves, standard vs tuned hyperparameters and wiou' }
      ] },

    { slug: 'ohlone-ar', title: 'Ohlone AR campus tour', year: 2026,
      role: 'student researcher · SCU HCI Lab',
      myPart: 'one of the team building the tour stops: testing, and integrating some of the UI elements; now bringing the tour to the Meta Quest',
      oneLiner: 'An augmented reality walking tour of Santa Clara\'s campus, co-designed with the Muwekma Ohlone Tribe.',
      tags: ['ar', 'ios', 'meta quest', 'hci'],
      media: '',   // optional gif/image/mp4 poster in assets/, shown in the home hover preview
      overview: {
        problem: 'Santa Clara University sits on the site of a Thámien Ohlone village, but almost nothing on campus shows it. OhloneAR is a free iPhone tour, co-designed with the Muwekma Ohlone Tribe, that places AR scenes and Ohlone stories at spots around campus.',
        built: [
          'with the team, the tour stops in the app: I tested them and integrated some of the UI elements',
          'in progress: the tour on the Meta Quest headset'
        ],
        results: [
          'the tour is live on the App Store as OhloneAR, with three stops: Thámien Village, Names in the Sky and Pow Wow',
          'the project\'s film, "We Are Still Here", won Best Movie at CHI 2024'
        ]
      },
      link: { href: 'https://apps.apple.com/us/app/ohlonear/id6670226758', label: 'get the app' }, qr: 'assets/projects/ohlone-ar/app-store-qr.svg',
      figures: [
        { src: 'assets/projects/ohlone-ar/app.jpg', alt: 'a hand holding up a phone on a campus path; on the screen, a domed thatched Ohlone house stands in augmented reality where the path is, under a Thámien Village label', caption: 'the Thámien Village stop: a village house in AR on today\'s campus (photo: SCU HCI Lab)' },
        { src: 'assets/projects/ohlone-ar/team.jpg', alt: 'nine people from the SCU HCI Lab smiling behind a table on a lawn at the Santa Clara pow wow, with white vendor tents behind them and a poster for the Ohlone AR tour with a download QR code in front', caption: 'the team with Prof. Kai Lukoff at the launch of the Pow Wow tour stop' }
      ] },

    { slug: 'jacaranda', title: 'Jacaranda: generative UI', year: 2026,
      role: 'student researcher · SCU HCI Lab',
      myPart: 'the user study for the team\'s next paper',
      oneLiner: 'Letting people graft features from one website into another, with AI adapting them to fit.',
      tags: ['generative ui', 'llm', 'hci'],
      media: '',   // optional gif/image/mp4 poster in assets/, shown in the home hover preview
      overview: {
        problem: 'every website ships its own features, so people juggle tabs to stitch together what they need. Jacaranda asks which parts of a workspace people want to shape themselves and which they would hand to AI.',
        built: [
          'with the team, a user study of how people combine features across websites, for the next paper'
        ],
        results: [
          'the study is under way'
        ]
      },
      link: { href: 'https://scuhci.com/research/jacaranda/', label: 'project page' },
      figures: [
        { src: 'assets/projects/jacaranda/prototype.jpg', alt: 'a shopping workspace of blurred suitcase listings with a YouTube Search feature added on top: a search for best carry-on suitcase under $400 and three review videos', caption: 'a prototype: YouTube search grafted into a shopping workspace (image: SCU HCI Lab)' }
      ] },

    { slug: 'agent-harness', title: 'Qwen3 agent harness', year: 2026,
      role: 'AI engineer intern · Dimaag-AI',
      myPart: 'the Qwen3 32B agent harness: network-isolated code execution, LLM-based context compaction and deduplicated tool schemas',
      oneLiner: 'A harness that runs a Qwen3 32B agent with sandboxed code and context compaction.',
      tags: ['llm', 'agents', 'vlm'],
      media: '',   // optional gif/image/mp4 poster in assets/, shown in the home hover preview
      overview: {
        problem: 'an agent with many tools burns its context window on schemas and old turns before it does any work.',
        built: [
          'a Qwen3 32B agent harness with network-isolated code execution',
          'LLM-based context compaction, and deduplicated tool schemas',
          'document VLM and RAG ingest tools, and a benchmark of Qwen3-VL 32B and Qwen2.5-VL 72B'
        ],
        results: [
          'deduplicating tool schemas cut the fixed per-call cost 45% (9.2k to 5.0k tokens)',
          '85% of a 32k context window stays free'
        ]
      },
      figures: [] },

    { slug: 'sft-data', title: 'Synthetic SFT data', year: 2026,
      role: 'AI engineer intern · Dimaag-AI',
      myPart: 'the synthetic SFT data pipeline: grounded multi-turn dialogues, YAML-driven tool routing, and regex validators with retry loops',
      oneLiner: 'Generating fine-tuning data for a domain-specific LLM tool-calling assistant.',
      tags: ['llm', 'sft', 'data'],
      media: '',   // optional gif/image/mp4 poster in assets/, shown in the home hover preview
      overview: {
        problem: 'a tool-calling assistant needs training dialogues that match what its backend really returns, and hand-written ones drift from that.',
        built: [
          'a pipeline that writes multi-turn dialogues grounded in real backend tool outputs',
          'multi-tool routing driven by versioned YAML constraint prompts',
          'regex validators with corrective retry loops, in place of hard-coded output patches'
        ],
        results: [
          'synthetic artifacts get caught and retried instead of leaking into the training data'
        ]
      },
      figures: [] },

    { slug: 'ai-town', title: 'AI-Town narrative sim', year: 2025,
      role: 'personal project',
      myPart: 'all of it: the offline LLaMA-3 setup in Docker, the narration system and the player-NPC interactions',
      oneLiner: 'An AI-Town fantasy world where NPC conversations turn into story events.',
      tags: ['llm', 'llama-3', 'docker'],
      media: '',   // optional gif/image/mp4 poster in assets/, shown in the home hover preview
      overview: {
        problem: 'AI-Town characters talk, but nothing they say adds up to a story.',
        built: [
          'an extension of AI-Town into an interactive fantasy world, with an offline LLaMA-3 model in Docker for local NPC dialogue and world updates',
          'a real-time narration system that turns NPC conversations into story events',
          'player-NPC interactions that can change the narrative'
        ],
        results: [
          'the whole loop runs offline, on a local LLaMA-3 model'
        ]
      },
      figures: [] },

    { slug: 'price-forecasting', title: 'Price forecasting', year: 2025,
      role: 'business analyst · ITC Infotech',
      myPart: 'the Type-2 fuzzy logic regression model, its data pipelines and its evaluation',
      oneLiner: 'Time series price forecasting for an agri business, with Type-2 fuzzy logic regression.',
      tags: ['forecasting', 'time series'],
      media: '',   // optional gif/image/mp4 poster in assets/, shown in the home hover preview
      overview: {
        problem: 'the ITC Ltd. agri business needed price forecasts it could plan around.',
        built: [
          'a time series model using Type-2 fuzzy logic regression',
          'automated data pipelines, controlled experiments, and evaluation with MAE, RMSE and ablations'
        ],
        results: [
          '92.7% forecast accuracy (7.3% MAPE)'
        ]
      },
      figures: [] }
  ];
  // ═══════════════════════════════════════════════════════════════════════════

  if (typeof module !== 'undefined' && module.exports) module.exports = PROJECTS;
  else root.PROJECTS = PROJECTS;
})(typeof window !== 'undefined' ? window : this);

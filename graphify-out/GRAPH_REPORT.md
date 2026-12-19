# Graph Report - biology-ksa  (2026-12-19)

## Corpus Check
- 76 files · ~203,038 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 4, .jsonc 1)

## Summary
- 973 nodes · 1842 edges · 62 communities (49 shown, 13 thin omitted)
- Extraction: 88% EXTRACTED · 12% INFERRED · 0% AMBIGUOUS · INFERRED: 222 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ff484e5f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- BackgroundSystem.js
- shell.js
- sim-manager.js
- kit.js
- initStage
- portal.js
- data-loader.js
- bio21-blocks.test.js
- sim-legacy.js
- book-materials.js
- lesson-pager.js
- ChapterEnvironment
- book-stage.js
- teacher-page.test.js
- create
- divider-ornaments.js
- courses/registry.js
- poke
- label-layout.test.js
- goLeaf
- attach
- drawLeftPage
- frame
- ChapterEnvironment.js
- ch6.js
- MicrobeWorld
- redrawPages
- model-views.js
- ch9.js
- course-registry.test.js
- ChapterEnvironmentManager.js
- explode-controller.js
- ch2.js
- bio21-models.test.js
- ch5.js
- قواعد منصة biology-ksa
- ASPECT_NOMINAL
- tap
- ch7.js
- startClosing
- canvasTex
- reading-camera.js
- bridge.js
- mount
- ch4.js
- ch2-tree-of-life.js
- ch5-fungi.js
- low
- ch6-animals.js
- ch7-worms-mollusks.js
- ebooks-tab.js
- context7
- worker.js
- about-tab.js

## God Nodes (most connected - your core abstractions)
1. `initStage()` - 137 edges
2. `ChapterEnvironment` - 43 edges
3. `bind()` - 39 edges
4. `BackgroundSystem` - 28 edges
5. `registerAll()` - 23 edges
6. `create()` - 21 edges
7. `ChapterEnvironmentManager` - 17 edges
8. `mountLayout()` - 15 edges
9. `frame()` - 14 edges
10. `boot()` - 14 edges

## Surprising Connections (you probably didn't know these)
- `دليل المجسمات ثلاثية الأبعاد (3D Models)` --references--> `disposeModel()`  [INFERRED]
  docs/models-3d-guide.md → js/book3d/book-stage.js
- `دليل المجسمات ثلاثية الأبعاد (3D Models)` --references--> `vessel()`  [INFERRED]
  docs/models-3d-guide.md → js/models/bio21/kit.js
- `دليل المجسمات ثلاثية الأبعاد (3D Models)` --references--> `inst()`  [INFERRED]
  docs/models-3d-guide.md → js/models/bio21/kit.js
- `setCut()` --indirect_call--> `partKey()`  [INFERRED]
  js/book3d/model-views.js → js/ui/shell.js
- `DNAWorld` --inherits--> `ChapterEnvironment`  [EXTRACTED]
  js/background/worlds/ch1-dna.js → js/background/ChapterEnvironment.js

## Import Cycles
- None detected.

## Communities (62 total, 13 thin omitted)

### Community 0 - "BackgroundSystem.js"
Cohesion: 0.05
Nodes (24): attach(), BackgroundSystem, chapterToWorld(), ease(), FORCE_WORLD, lsGet(), lsSet(), params (+16 more)

### Community 1 - "shell.js"
Cohesion: 0.09
Nodes (71): announce(), applyCourseChrome(), applyTheme(), bind(), blocksHTML(), boot(), buildSelect(), cacheEls() (+63 more)

### Community 2 - "sim-manager.js"
Cohesion: 0.06
Nodes (48): boot(), injectStyles(), mountForLesson(), registerAll(), setupCanvas(), simAnimalPlan(), draw(), simArthropodClass() (+40 more)

### Community 3 - "kit.js"
Cohesion: 0.06
Nodes (30): biology-ksa — ملاحظات للمطور, graphify, الأساسيات, المجسمات ثلاثية الأبعاد (3D Models), المحتوى متعدد الصفحات («أحياء ٢-١» وما بعده), سير العمل وتوفير التوكنز, ممنوع كسره, أدوات التطوير والتدقيق (+22 more)

### Community 4 - "initStage"
Cohesion: 0.07
Nodes (22): initStage(), applyModelTheme(), applyTheme(), buildModel(), dirFromAzEl(), edgeZone(), focusBounds(), kill() (+14 more)

### Community 5 - "portal.js"
Cohesion: 0.16
Nodes (29): animateThemeChange(), applyTheme(), boot(), cleanupActiveTab(), createHelix(), draw(), recolor(), tick() (+21 more)

### Community 6 - "data-loader.js"
Cohesion: 0.17
Nodes (29): activeCourse(), asArr(), build(), cleanMarks(), contentChapters(), contentMap(), escHTML(), fetchJSON() (+21 more)

### Community 7 - "bio21-blocks.test.js"
Cohesion: 0.07
Nodes (21): bio1, bio21, C, CAIRO, CSS, fs, G, LESSONS (+13 more)

### Community 8 - "sim-legacy.js"
Cohesion: 0.07
Nodes (24): boot(), injectStyles(), makeSim(), mountCh1RevLab(), mountCh4Lesson1Lab(), draw(), mountCh4RevLab(), renderStimuli() (+16 more)

### Community 9 - "book-materials.js"
Cohesion: 0.18
Nodes (21): addNoise(), buildHardcoverBook(), buildPageBlockGeometry(), buildRibbon(), colorTexture(), dataTexture(), disposeShared(), drawSpineDecor() (+13 more)

### Community 10 - "lesson-pager.js"
Cohesion: 0.16
Nodes (25): audit(), blockPages(), blockUnits(), design(), dot(), drawItem(), drawLeaf(), geometry() (+17 more)

### Community 11 - "ChapterEnvironment"
Cohesion: 0.11
Nodes (3): ChapterEnvironment, easeInOutCubic(), rng()

### Community 12 - "book-stage.js"
Cohesion: 0.14
Nodes (19): add(), arrow3(), boot(), Builder(), callout(), calloutS(), caps(), fitFont() (+11 more)

### Community 13 - "teacher-page.test.js"
Cohesion: 0.11
Nodes (16): bentoSpans(), buildJsonLd(), buildModel(), currentHijriYear(), hijriYearsSince(), mount(), renderHTML(), all (+8 more)

### Community 14 - "create"
Cohesion: 0.16
Nodes (17): create(), damp(), dispose(), enter(), exit(), finishExit(), hitModel(), homePose() (+9 more)

### Community 15 - "divider-ornaments.js"
Cohesion: 0.23
Nodes (16): 1(), 2(), branch(), 3(), 4(), 5(), 6(), 7() (+8 more)

### Community 16 - "courses/registry.js"
Cohesion: 0.28
Nodes (14): active(), chapterMeta(), clearRequestIssue(), defaultId(), freeze(), get(), readQuery(), register() (+6 more)

### Community 17 - "poke"
Cohesion: 0.18
Nodes (17): applyModelPose(), buildCallouts(), clearCallouts(), disposeModel(), emitState(), lessonSpec(), loadScriptOnce(), mountModels() (+9 more)

### Community 18 - "label-layout.test.js"
Cohesion: 0.15
Nodes (12): countCrossings(), layout(), layoutColumn(), orient(), packSlots(), segmentsCross(), area, bact (+4 more)

### Community 19 - "goLeaf"
Cohesion: 0.16
Nodes (16): applyStack(), blockGeo(), crossfade(), emitLeaf(), goLeaf(), layoutAudit(), pageGeo(), pagerData() (+8 more)

### Community 20 - "attach"
Cohesion: 0.21
Nodes (13): attach(), addSoftbox(), applyTheme(), dispose(), envMat(), rebuildEnvironment(), setTheme(), update() (+5 more)

### Community 21 - "drawLeftPage"
Cohesion: 0.26
Nodes (15): drawDividerLeft(), drawDividerRight(), drawLeftPage(), drawLessonPage(), drawPagerPage(), drawSheetBack(), drawWelcome(), giltRule() (+7 more)

### Community 22 - "frame"
Cohesion: 0.15
Nodes (15): frame(), onVisibility(), setHint(), sfxPaper(), stageCovered(), startOpening(), startRiffle(), startWaiting() (+7 more)

### Community 23 - "ChapterEnvironment.js"
Cohesion: 0.24
Nodes (8): materialFactory, TAN_HALF_FOV, disposeDeep(), TEX_KEYS, FRAGMENT_HELPERS_GLSL, NOISE_GLSL, SHARED_UNIFORMS_GLSL, VERTEX_HELPERS_GLSL

### Community 24 - "ch6.js"
Cohesion: 0.18
Nodes (5): cellOutline(), edge(), sboxGeo(), sboxPt(), sboxR()

### Community 25 - "MicrobeWorld"
Cohesion: 0.27
Nodes (4): capsule(), merge(), MicrobeWorld, tailStrip()

### Community 26 - "redrawPages"
Cohesion: 0.28
Nodes (13): finishFlip(), landNext(), makeDividerTexture(), pageTexFor(), poseFlip(), redrawPages(), release(), setRightMap() (+5 more)

### Community 27 - "model-views.js"
Cohesion: 0.27
Nodes (10): applyLook(), btn(), buildBar(), eachMat(), goStep(), removeBar(), reset(), restoreLook() (+2 more)

### Community 28 - "ch9.js"
Cohesion: 0.21
Nodes (5): arrowGeo(), chainGeo(), co2Geo(), merge(), tubeGeo()

### Community 29 - "course-registry.test.js"
Cohesion: 0.15
Nodes (9): b21, base, bio1, { C }, fs, issue, list, path (+1 more)

### Community 30 - "ChapterEnvironmentManager.js"
Cohesion: 0.18
Nodes (4): idle(), WORLD_MODULES, DNAWorld, ArthropodWorld

### Community 31 - "explode-controller.js"
Cohesion: 0.33
Nodes (7): boxOf(), create(), freeT(), isGuide(), overlapFrac(), plan(), vol()

### Community 32 - "ch2.js"
Cohesion: 0.20
Nodes (3): surf(), N(), S()

### Community 33 - "bio21-models.test.js"
Cohesion: 0.18
Nodes (7): DIR, fs, html, kit, path, ROOT, slots

### Community 34 - "ch5.js"
Cohesion: 0.27
Nodes (5): leafGeo(), merge(), rhizoidGeo(), shoot(), tubeGeo()

### Community 35 - "قواعد منصة biology-ksa"
Cohesion: 0.22
Nodes (8): 1. المخطط: `bio-blocks/2`, 2. سقف الصفحات: 3 صفحات كحد أقصى لكل درس, 3. ما يُستبعد من الكتاب, 4. الشكل الكتابي, 5. معرفات المجسمات `model3d`, التحقق بعد كل تعديل, قواعد منصة biology-ksa, ممنوع

### Community 36 - "ASPECT_NOMINAL"
Cohesion: 0.22
Nodes (3): ASPECT_NOMINAL, ProtistWorld, EchinodermWorld

### Community 37 - "tap"
Cohesion: 0.25
Nodes (9): hitBook(), modelHit(), modelScreenBox(), overModel(), partOf(), resetView(), setNdc(), tap() (+1 more)

### Community 38 - "ch7.js"
Cohesion: 0.28
Nodes (4): at(), bellPt(), halfSolid(), merge()

### Community 40 - "startClosing"
Cohesion: 0.29
Nodes (8): abortDivider(), cancelEdge(), clearPeek(), closeBook(), finishEdge(), requestFlip(), settleCover(), startClosing()

### Community 41 - "canvasTex"
Cohesion: 0.25
Nodes (7): canvasTex(), grainCanvas(), linTex(), makeCoverMaps(), pageEdgeTex(), swapCoverMaps(), rng()

### Community 42 - "reading-camera.js"
Cohesion: 0.46
Nodes (7): basis(), fit(), measureFreeRect(), projectPx(), pxPerUnit(), safeInsets(), shown()

### Community 43 - "bridge.js"
Cohesion: 0.36
Nodes (4): getState(), mountSim(), registerSim(), simKey()

### Community 44 - "mount"
Cohesion: 0.39
Nodes (6): calibrateStudioLighting(), makeFallbackShadowTexture(), mount(), frame(), setBook(), refineBookMaterials()

### Community 45 - "ch4.js"
Cohesion: 0.47
Nodes (3): bed(), merge(), tubeGeo()

### Community 49 - "low"
Cohesion: 0.50
Nodes (5): low, lum(), over(), ratio(), rgb()

### Community 52 - "ebooks-tab.js"
Cohesion: 0.83
Nodes (3): bookCard(), injectStyles(), renderEbooks()

### Community 53 - "context7"
Cohesion: 0.50
Nodes (3): npx, context7, @upstash/context7-mcp

### Community 54 - "worker.js"
Cohesion: 1.00
Nodes (3): fetch(), handleVisits(), json()

## Knowledge Gaps
- **2 isolated node(s):** `npx`, `@upstash/context7-mcp`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 256 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `initStage()` connect `initStage` to `book-stage.js`, `poke`, `goLeaf`, `drawLeftPage`, `frame`, `redrawPages`, `tap`, `startClosing`, `canvasTex`?**
  _High betweenness centrality (0.040) - this node is a cross-community bridge._
- **Are the 5 inferred relationships involving `initStage()` (e.g. with `onVisibility()` and `resize()`) actually correct?**
  _`initStage()` has 5 INFERRED edges - model-reasoned connections that need verification._
- **What connects `npx`, `@upstash/context7-mcp` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `BackgroundSystem.js` be split into smaller, more focused modules?**
  _Cohesion score 0.05442428730099963 - nodes in this community are weakly interconnected._
- **Why does `دليل المجسمات ثلاثية الأبعاد (3D Models)` connect `kit.js` to `poke`?**
  _High betweenness centrality (0.016) - this node is a cross-community bridge._
- **Are the 13 inferred relationships involving `bind()` (e.g. with `boot()` and `next()`) actually correct?**
  _`bind()` has 13 INFERRED edges - model-reasoned connections that need verification._
- **Should `shell.js` be split into smaller, more focused modules?**
  _Cohesion score 0.08626434653831914 - nodes in this community are weakly interconnected._
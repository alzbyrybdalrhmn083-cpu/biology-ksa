# Graph Report - biology-ksa  (2026-12-28)

## Corpus Check
- 134 files · ~550,131 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 4, .jsonc 1)

## Summary
- 1750 nodes · 3493 edges · 102 communities (69 shown, 33 thin omitted)
- Extraction: 89% EXTRACTED · 11% INFERRED · 0% AMBIGUOUS · INFERRED: 372 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1e210c21`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- sims/bio22/ch2.js
- shell.js
- sim-manager.js
- bio21/kit.js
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
- bio22-scaffold.test.js
- ch6.js
- redrawPages
- model-views.js
- ch9.js
- course-registry.test.js
- explode-controller.js
- ch2.js
- bio21-models.test.js
- ch5.js
- قواعد منصة biology-ksa
- BackgroundSystem.js
- tap
- ch7.js
- startClosing
- canvasTex
- reading-camera.js
- bridge.js
- mount
- ch4.js
- sims/bio22/ch1.js
- sims/bio22/ch3.js
- bio22/kit.js
- util.js
- ebooks-tab.js
- context7
- worker.js
- about-tab.js
- bio22-labs.test.js
- bio22-bank.test.js
- question-bank.js
- bio22-models.test.js
- تقدم بناء «الأحياء 2-2»
- sims/bio22/registry.js
- bio22-models-inventory.md
- PREVIEW_LINKS.md
- sims/bio22/ch4.js
- models/bio22/ch4.js
- sims/bio22/ch5.js
- sims/bio22/ch6.js
- models/bio22/ch5.js
- models/bio22/ch6.js
- sims/bio22/ch8.js
- sims/bio22/ch7.js
- models/bio22/ch8.js
- sims/bio22/ch9.js
- sims/bio22/ch10.js
- models/bio22/ch7.js
- ChapterEnvironment.js
- models/bio22/ch10.js
- models/bio22/ch9.js
- .build
- karyotype.js
- early-embryo.js

## God Nodes (most connected - your core abstractions)
1. `initStage()` - 137 edges
2. `ChapterEnvironment` - 63 edges
3. `bind()` - 39 edges
4. `BackgroundSystem` - 28 edges
5. `balanceTab()` - 26 edges
6. `registerAll()` - 23 edges
7. `create()` - 21 edges
8. `ChapterEnvironmentManager` - 17 edges
9. `mountLayout()` - 15 edges
10. `journeyTab()` - 15 edges

## Surprising Connections (you probably didn't know these)
- `دليل المجسمات ثلاثية الأبعاد (3D Models)` --references--> `disposeModel()`  [INFERRED]
  docs/models-3d-guide.md → js/book3d/book-stage.js
- `دليل المجسمات ثلاثية الأبعاد (3D Models)` --references--> `inst()`  [INFERRED]
  docs/models-3d-guide.md → js/models/bio21/kit.js
- `دليل المجسمات ثلاثية الأبعاد (3D Models)` --references--> `vessel()`  [INFERRED]
  docs/models-3d-guide.md → js/models/bio21/kit.js
- `setCut()` --indirect_call--> `partKey()`  [INFERRED]
  js/book3d/model-views.js → js/ui/shell.js
- `KaryotypeWorld` --inherits--> `ChapterEnvironment`  [EXTRACTED]
  js/background/worlds/bio22/karyotype.js → js/background/ChapterEnvironment.js

## Import Cycles
- None detected.

## Communities (102 total, 33 thin omitted)

### Community 0 - "sims/bio22/ch2.js"
Cohesion: 0.08
Nodes (54): actionLab(), draw(), endWave(), fire(), report(), advance(), apFire(), apLocal() (+46 more)

### Community 1 - "shell.js"
Cohesion: 0.09
Nodes (71): announce(), applyCourseChrome(), applyTheme(), bind(), blocksHTML(), boot(), buildSelect(), cacheEls() (+63 more)

### Community 2 - "sim-manager.js"
Cohesion: 0.06
Nodes (48): boot(), injectStyles(), mountForLesson(), registerAll(), setupCanvas(), simAnimalPlan(), draw(), simArthropodClass() (+40 more)

### Community 3 - "bio21/kit.js"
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
Cohesion: 0.06
Nodes (30): bio1, bio21, bio22, C, CAIRO, CSS, fs, G (+22 more)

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
Cohesion: 0.06
Nodes (16): ChapterEnvironment, easeInOutCubic(), idle(), WORLD_MODULES, BloodFlowWorld, BoneMuscleWorld, chromatids(), ChromosomesWorld (+8 more)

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

### Community 23 - "bio22-scaffold.test.js"
Cohesion: 0.14
Nodes (13): chs, fs, html, live, man, path, read(), ref (+5 more)

### Community 24 - "ch6.js"
Cohesion: 0.18
Nodes (5): cellOutline(), edge(), sboxGeo(), sboxPt(), sboxR()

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

### Community 31 - "explode-controller.js"
Cohesion: 0.33
Nodes (7): boxOf(), create(), freeT(), isGuide(), overlapFrac(), plan(), vol()

### Community 32 - "ch2.js"
Cohesion: 0.20
Nodes (3): surf(), N(), S()

### Community 33 - "bio21-models.test.js"
Cohesion: 0.20
Nodes (7): DIR, fs, html, kit, path, ROOT, slots

### Community 34 - "ch5.js"
Cohesion: 0.27
Nodes (5): leafGeo(), merge(), rhizoidGeo(), shoot(), tubeGeo()

### Community 35 - "قواعد منصة biology-ksa"
Cohesion: 0.22
Nodes (8): 1. المخطط: `bio-blocks/2`, 2. سقف الصفحات: 3 صفحات كحد أقصى لكل درس, 3. ما يُستبعد من الكتاب, 4. الشكل الكتابي, 5. معرفات المجسمات `model3d`, التحقق بعد كل تعديل, قواعد منصة biology-ksa, ممنوع

### Community 36 - "BackgroundSystem.js"
Cohesion: 0.05
Nodes (27): attach(), BackgroundSystem, chapterToWorld(), clampWorld(), ease(), isWorld(), lsGet(), lsSet() (+19 more)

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

### Community 46 - "sims/bio22/ch1.js"
Cohesion: 0.18
Nodes (23): capsule(), dataLab(), act(), draw(), finish(), select(), sync(), fibreCells() (+15 more)

### Community 47 - "sims/bio22/ch3.js"
Cohesion: 0.10
Nodes (42): aboTab(), sync(), test(), arrow(), bag(), bankTab(), give(), step() (+34 more)

### Community 49 - "bio22/kit.js"
Cohesion: 0.18
Nodes (17): button(), canvas(), frame(), paint(), wake(), choice(), conclusion(), feedback() (+9 more)

### Community 50 - "util.js"
Cohesion: 0.17
Nodes (7): cutWindow(), geom(), indexOf(), merge(), net(), section(), sweep()

### Community 52 - "ebooks-tab.js"
Cohesion: 0.70
Nodes (4): bookCard(), courseCard(), injectStyles(), renderEbooks()

### Community 53 - "context7"
Cohesion: 0.50
Nodes (3): npx, context7, @upstash/context7-mcp

### Community 54 - "worker.js"
Cohesion: 1.00
Nodes (3): fetch(), handleVisits(), json()

### Community 62 - "bio22-labs.test.js"
Cohesion: 0.18
Nodes (11): check(), DIR, fs, ids, own, path, reg, ROOT (+3 more)

### Community 63 - "bio22-bank.test.js"
Cohesion: 0.18
Nodes (9): C, dir, fs, ids, it, path, read(), ROOT (+1 more)

### Community 64 - "question-bank.js"
Cohesion: 0.44
Nodes (10): card(), click(), draw(), esc(), key(), lessonsOf(), load(), score() (+2 more)

### Community 65 - "bio22-models.test.js"
Cohesion: 0.18
Nodes (8): byCh, DIR, fs, html, path, range, ROOT, util

### Community 76 - "sims/bio22/ch4.js"
Cohesion: 0.11
Nodes (45): arrow(), balanceTab(), advance(), event(), jump(), sync(), bodyPlate(), bodyStep() (+37 more)

### Community 78 - "sims/bio22/ch5.js"
Cohesion: 0.15
Nodes (28): answer(), ball(), chart(), corpus(), curve(), daysTab(), go(), redraw() (+20 more)

### Community 79 - "sims/bio22/ch6.js"
Cohesion: 0.17
Nodes (24): body(), cell(), curveTab(), alt(), draw(), finish(), intro(), start() (+16 more)

### Community 80 - "models/bio22/ch5.js"
Cohesion: 0.18
Nodes (3): flagellum(), rig(), smallSperm()

### Community 85 - "sims/bio22/ch8.js"
Cohesion: 0.08
Nodes (52): askPick(), breedControls(), bubble(), buildPick(), cellPick(), checkMap(), chromo(), crossTab() (+44 more)

### Community 86 - "sims/bio22/ch7.js"
Cohesion: 0.09
Nodes (50): ball(), blob(), capsule(), checkTab(), act(), draw(), next(), sync() (+42 more)

### Community 87 - "models/bio22/ch8.js"
Cohesion: 0.10
Nodes (3): chromo(), strands(), trim()

### Community 88 - "sims/bio22/ch9.js"
Cohesion: 0.07
Nodes (61): addChild(), addMate(), analyseTab(), evidence(), finish(), load(), ui(), askRow() (+53 more)

### Community 89 - "sims/bio22/ch10.js"
Cohesion: 0.09
Nodes (45): arrow(), backbone(), ball(), blob(), codonPick(), effect(), enzymePick(), explain() (+37 more)

### Community 91 - "ChapterEnvironment.js"
Cohesion: 0.08
Nodes (16): ASPECT_NOMINAL, materialFactory, rng(), TAN_HALF_FOV, disposeDeep(), TEX_KEYS, FRAGMENT_HELPERS_GLSL, NOISE_GLSL (+8 more)

### Community 93 - "models/bio22/ch10.js"
Cohesion: 0.15
Nodes (9): duplex(), lump(), piece(), protein(), rand(), sliceGeo(), stamp(), still() (+1 more)

### Community 96 - "models/bio22/ch9.js"
Cohesion: 0.14
Nodes (5): chromo(), strands(), tile(), trim(), weld()

### Community 97 - ".build"
Cohesion: 0.27
Nodes (4): capsule(), merge(), MicrobeWorld, tailStrip()

### Community 98 - "karyotype.js"
Cohesion: 0.33
Nodes (4): CEN, chromatids(), KaryotypeWorld, LEN

### Community 99 - "early-embryo.js"
Cohesion: 0.50
Nodes (3): EarlyEmbryoWorld, fib(), stage()

## Knowledge Gaps
- **2 isolated node(s):** `npx`, `@upstash/context7-mcp`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 454 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **33 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `initStage()` connect `initStage` to `book-stage.js`, `poke`, `goLeaf`, `drawLeftPage`, `frame`, `redrawPages`, `tap`, `startClosing`, `canvasTex`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **Are the 5 inferred relationships involving `initStage()` (e.g. with `onVisibility()` and `resize()`) actually correct?**
  _`initStage()` has 5 INFERRED edges - model-reasoned connections that need verification._
- **What connects `npx`, `@upstash/context7-mcp` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `sims/bio22/ch2.js` be split into smaller, more focused modules?**
  _Cohesion score 0.08022598870056497 - nodes in this community are weakly interconnected._
- **Why does `ChapterEnvironment` connect `ChapterEnvironment` to `ChapterEnvironment.js`, `.instAttrs`, `.build`, `karyotype.js`, `early-embryo.js`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **Are the 13 inferred relationships involving `bind()` (e.g. with `boot()` and `next()`) actually correct?**
  _`bind()` has 13 INFERRED edges - model-reasoned connections that need verification._
- **Should `shell.js` be split into smaller, more focused modules?**
  _Cohesion score 0.08663457978526472 - nodes in this community are weakly interconnected._
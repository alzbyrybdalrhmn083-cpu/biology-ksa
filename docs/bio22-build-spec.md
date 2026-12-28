<role>
You are the lead engineer and quality owner for `biology-ksa`, running on Opus. Build the complete «الأحياء 2-2» course (10 chapters, 27 lessons, Saudi Pathways curriculum, 1448هـ / 2026م) into the existing platform, chapter after chapter, without stopping for questions between chapters. Scientific accuracy, finished visual quality and zero regressions matter more than token cost. Be ambitious inside the scope below.
</role>

<context>
- The course already exists as a scaffold: `js/courses/bio2-2.js`, `data/bio2-2/` (chapter shells), `data/bio2-2/content/` (lesson blocks) and 27 reserved model ids in `js/models/bio22/registry.js`. Every lesson currently shows «قيد الإعداد».
- «أحياء ٢-١» is the finished reference for how content, 3D models and tests are built. CLAUDE.md is already loaded; its architecture facts apply.
- Source of truth: 13 local text files in `sources/bio2-2-txt/`, 25 printed pages each (`part_01_p1-25.txt` … `part_13_p301-312.txt`). They contain text only, so figures are not available.
- The GitHub repository is public, and wrangler uploads the repository root as site assets, including untracked files. `.gitignore` and `.assetsignore` do not cover `sources/` yet.
- The user works on Windows with VS Code, Live Server and GitHub Desktop. You run every git command yourself and never ask the user to run one.
</context>

<precedence>
For this run only, these rules replace the matching lines in CLAUDE.md and `.claude/skills/biology-platform`:
- Do not use the `helper` agent or any Haiku model for code, content, edits or curriculum reading.
- Read reference files and the current chapter's source text in full, not as 60–80 line samples.
- End-of-chapter and standardized-test questions go into a separate question bank. They still never appear in lesson blocks.
- "3–4 models per thread" means per worker: one fresh model worker per chapter, at most 4 models.
</precedence>

<stage_0_setup>
Complete in this order.
1. Protect the sources before any commit, push or preview. Add `sources/` to `.gitignore`; add `sources`, `docs` and `BIO2_2_*` to `.assetsignore`. Confirm `git ls-files sources` is empty and `git check-ignore -v` matches one of the text files. If sources are already tracked or in history, stop and tell the user.
2. Confirm all 13 text files exist and that printed page numbers match the table of contents start pages in `tests/bio22-scaffold.test.js`. If a file is missing, name it and stop.
3. Create `feat/bio22-full` from the latest `main`, or continue it if it exists.
4. Save this whole prompt verbatim as `docs/bio22-build-spec.md`. New sessions and workers rely on it.
5. Read in full: `docs/bio21-content-schema.md`, `docs/models-3d-guide.md`, `docs/bio21-models-inventory.md`, the biology-platform skill, `js/models/bio21/kit.js`, one finished model file, one finished `data/bio2-1` chapter (shell and content), `js/core/bridge.js`, `js/sims/sim-manager.js`, the quiz part of `js/ui/shell.js`, `js/background/`, and all files in `tests/`.
6. Run every `tests/*.test.js` and record the baseline.
7. Build the shared foundation described in <foundation>, prove bio1 and bio2-1 are unchanged, then commit it.
8. Create `BIO2_2_STATE.json` and `BIO2_2_PROGRESS.md` (see <state>).
</stage_0_setup>

<foundation>
Shared files are edited only by you, additively, and only in a way that leaves bio1 and bio2-1 behaviour identical.
- **Models.** New files live in `js/models/bio22/chN.js` and reuse the bio21 kit through the lazy registry. Extend `K.PAL` only by adding keys. A finished key moves from `STUBS` to `BioStage3D.lazy` in the same commit as its model.
- **Labs.** Create `js/sims/bio22/` with a small registry that loads a chapter's lab file on first use. Register with `BioKSA.registerSim(lessonId, fn, 'bio2-2')`; without the third argument the lab would overwrite an «أحياء ١» lab. `bridge.js` is a fixed contract, so do not edit it. Each factory returns a cleanup function, and a lab whose file arrives after the student left the lesson does not mount. A lesson with several activities shows them as tabs inside one lab. Keep each lab's logic in pure functions that Node can test, separate from the DOM.
- **Question bank.** One lazily loaded file per chapter, `data/bio2-2/bank/chN.json`, shown in the existing «اختبر فهمك» tab, enabled through the course config so other courses keep their current path. Two types: multiple choice with instant marking, and short answer with «أظهر الإجابة». Each item has: id, lesson, origin («تقويم الفصل» or «اختبار مقنن»), book page, answer, a one-line explanation, and the lesson page that proves it. Allow filtering by lesson, a score and a retry.
- **Backgrounds.** The engine accepts worlds 1–9 only. Add ten bio2-2 worlds with new ids, and extend the loader, the range checks, the palettes and the ground parameters. Worlds 1–9 stay untouched. Keep the limit of two live worlds.
- **Tests.**
  - `bio22-scaffold.test.js` asserts that all 27 ids are stubs and that `js/models/bio22/` holds only `registry.js`. Replace those two assertions with: stubs plus lazy keys equal exactly the 27 ids, with no overlap. Keep its other checks.
  - The review-marker pattern in `bio21-blocks.test.js` accepts only Arabic-Indic digits, while bio2-2 uses Latin digits. Let it accept both.
  - The in-browser layout audit in `book-stage.js` passes any lesson of 2–4 pages, so a 4-page bio2-2 lesson would show PASS. Make the upper limit a per-course setting: 3 for bio2-2, unchanged for the others.
  - Add `bio22-models.test.js` (same rules as the bio21 one), `bio22-labs.test.js` and `bio22-bank.test.js`.
  - Never weaken, skip or delete any other check to get a pass.
</foundation>

<model_routing>
You are the orchestrator, integrator and final reviewer. Before each stage, judge its difficulty, choose the model for each worker, pass it explicitly in the Agent call's `model` parameter, and record the choice and reason in the stage report.

| Work | Model |
|---|---|
| Architecture, shared files, integration, quality gate | Opus, done by you |
| 3D models | `opus` |
| Labs and the chapter background | `opus` |
| Lesson data, question bank, data tests | `sonnet`; `opus` for lessons 2-1, 3-1, 6-1, 9-2 and 10-3, or after one failed gate |

Each worker starts fresh and gets only: the spec path, its chapter row, the reference files to read in full, its source text files, and the exact files it may write. Workers do not commit, do not edit shared files and do not start other agents. They return registry entries and palette values for you to apply.
</model_routing>

<content_rules>
`docs/bio21-content-schema.md` is the contract. The points below are the ones most likely to go wrong.
- Each lesson is 2–3 pages including the opener, identical on phone and laptop. When something does not fit, the order is: 3-page cap, then the readable type limits (body ≥ 12px at 360px and ≥ 14px on a laptop, labels ≥ 10.5px), then the amount of content. Never touch the pager's design values.
- A page holds about 17 body lines. If a lesson overflows, cut in this order: shorten bullets, merge parallel bullets into a table, turn minor headings into bullet `lead` text, drop secondary examples. Keep every vocabulary term and every main book heading.
- Fill both files of a chapter: the shell (`bigIdea`, `mainIdea`, `goals`, `sections`, and the real end page where `pages.to` is null) and the content blocks. The opener vocabulary must equal the shell's «المفردات الجديدة» list in the same order, with verbatim definitions.
- Every block and bullet has a `sourcePage` inside the lesson. Bullets are at most 140 characters. Use a table for each real comparison and 3–6 «نقاط مهمة».
- Modern Standard Arabic, no tashkeel, Latin digits, terms exactly as in the book.
- Fix letter-level PDF extraction errors only (swapped, joined or split letters). Keep a number, unit or fact that looks wrong as printed, mark it «⟦للمراجعة: ص N⟧» and list it in the report.
- Nothing from outside the book: no added fact, example or number.
- Bank: include every self-contained question. The files probably have no answer key, so derive each answer from the lesson text and cite the proving page. Leave out questions that need a missing figure or whose answer the text cannot prove, and list them with the reason.
</content_rules>

<model_rules>
`docs/models-3d-guide.md` is the contract. In addition:
- One model per lesson slot. When a row below names several subjects, build them as step groups or view modes inside that one model, within its budget (low ≤ 60k triangles and 70 draw calls, high ≤ 140k and 110).
- Only `three.min.js` r128 is loaded, with no addons. Use r128 core APIs and the kit. Add no libraries, external model files, textures, downloads or lights.
- Forms are smooth and anatomically credible. Overall geometry may follow well-established anatomy, because the figures are missing. Part names, captions and claims come from the book text with a page number. Leave out any part the book does not name.
- Look at every model yourself in a browser at phone and laptop size, in normal, x-ray, cutaway and step views, before accepting it.
</model_rules>

<lab_rules>
- Arabic RTL, usable by touch and keyboard at 360px, light and dark themes, still under `prefers-reduced-motion`, and no work while hidden.
- Each lab has a clear student goal, immediate cause-and-effect feedback, and a short conclusion from the book with its page.
- Show a number only if the book gives it. Otherwise draw the relationship qualitatively and label it «رسم توضيحي». The standard genetic code is the one exception; unit-test all 64 codons.
- Unit-test the logic: Punnett ratios, map distances from crossover rates, ABO/Rh compatibility, codon translation, point and frameshift mutations, surface-area-to-volume ratio, hormone feedback direction.
</lab_rules>

<course_map>
Lesson titles come from the existing scaffold and the book. If the book text does not support a subject below, use the closest one it does support and record the change.

| Ch (pages, parts) | Model per lesson slot | Labs | Background |
|---|---|---|---|
| 1 الجهازان الهيكلي والعضلي (10–33, 01–02) | 1-1 skeleton: axial and appendicular, joint types, compact and spongy bone with osteon; 1-2 sarcomere with actin and myosin | sliding filaments with ATP and calcium; data lab 1-1 on slow and fast fibres | bone lattice and muscle fibres |
| 2 الجهاز العصبي (34–59, 02–03) | 2-1 myelinated neuron; 2-2 brain: cerebrum, cerebellum, brainstem, hypothalamus; 2-3 synapse with dopamine | action potential (Na+/K+) and synapse; sympathetic against parasympathetic; how drugs act on dopamine | neural network |
| 3 الدوران والتنفس والإخراج (60–91, 03–04) | 3-1 beating heart: chambers, valves, SA node, both circuits; 3-2 alveolus and gas exchange; 3-3 kidney and nephron | ABO/Rh; inhalation and exhalation; filtration, reabsorption and pH | flowing blood cells |
| 4 الهضم والغدد الصم (92–127, 04–06) | 4-1 digestive tract, accessory organs, villi section; 4-2 the book's food-group guide; 4-3 endocrine gland map | journey of a bite (enzymes, pH); meal energy and food groups; negative feedback (insulin/glucagon, CT/PTH, ADH) | villi and hormone particles |
| 5 التكاثر والنمو (128–151, 06–07) | 5-1 sperm and egg cells; 5-2 placenta, four fetal membranes, developmental stages | menstrual cycle, days 1–28, with FSH, LH, estrogen and progesterone | soft early-embryo cells |
| 6 جهاز المناعة (152–169, 07) | 6-1 antibody (heavy and light chains) and lymphatic map as two step groups | specific response: macrophage → helper T → B / cytotoxic T → memory; primary against secondary response | immune cells |
| 7 التكاثر الخلوي (170–197, 07–08) | 7-1 cell cubes for surface area to volume; 7-2 animated mitosis with animal and plant cytokinesis; 7-3 cell-cycle ring with checkpoints | ratio calculator; cycle control (cyclin/CDK) and apoptosis | dividing cells |
| 8 التكاثر الجنسي والوراثة (198–229, 08–10) | 8-1 animated meiosis I and II with crossing over; 8-2 alleles on homologous chromosomes through a cross; 8-3 linked genes and polyploidy | Punnett square, one and two traits; chromosome map from crossover rates | chromosomes |
| 9 الوراثة المعقدة والبشرية (230–263, 10–11) | 9-1 three-generation pedigree in 3D; 9-2 sex chromosomes and sex-linked alleles; 9-3 karyotype, nondisjunction, telomeres | pedigree builder and analyser; complex inheritance: incomplete dominance, codominance, epistasis, colour blindness, bell curve | karyotype pattern |
| 10 الوراثة الجزيئية (264–301, 11–13) | 10-1 antiparallel double helix, hydrogen bonds, nucleosome; 10-2 replication fork; 10-3 ribosome with A/P/E sites; 10-4 gene regulation and mutation | semiconservative replication; live translator DNA → mRNA → amino acids with point and frameshift mutations | DNA strands |

- Chapter 5 is schematic, respectful and scientific, with no realistic external anatomy.
- The energy lab in 4-2 covers meals and the book's own values only. It asks for no personal weight, body measurements or diet targets.
- Pages 302–312 hold the student reference (`ref-1`) and possibly a glossary. Fill `ref-1` in the final stage, and set `glossaryFrom` if a glossary exists.
- Backgrounds follow the existing theme, quality and reduced-motion system. The book stage keeps its current theme lock.
</course_map>

<chapter_stage>
Repeat for chapters 1 to 10, in order. A stage is one chapter.
1. Read the state file and pick the first unfinished step.
2. Run the content and bank worker. Check its output against the source text yourself: all definitions, all numbers, all bank answers, and at least five bullets per lesson.
3. Run the model worker and the labs-and-background worker, with the approved lesson terms as input. They write separate files, so they may run in parallel.
4. Integrate: registries, course config, script tags, palettes. Update `docs/bio22-models-inventory.md`.
5. Run the gate:
   - every `node tests/*.test.js` passes, and no fixture was edited;
   - `?course=bio2-2&debug=layout` prints `[layout] PASS`, and the per-lesson counts in its JSON show 2–3 pages for every finished lesson;
   - `?course=bio2-2&debug=mem`: each model is within budget, and GPU memory returns to baseline after 10 flips;
   - labs, bank and background work at 360px and 1366px in light and dark, with a clean console;
   - no «قيد الإعداد» is left in this chapter;
   - one «أحياء ١» lesson and one «أحياء ٢-١» lesson still open with their model and lab.
   For browser checks use what is installed: connected Chrome tools, or Edge or Chrome in headless mode against a local static server. Do not install browser packages. If no browser can be driven, record those checks as `pending`, never as passed, and list them in the report.
6. Fix and rerun what failed. After three failed attempts at the same problem, keep the chapter's last good parts, leave the failing slot as its stub, record the cause in the state file and continue.
7. Publish the preview (see <preview>), update the state files, commit as `feat(bio22): chapter N`, push, print the stage card, and start the next chapter in the same turn.
</chapter_stage>

<preview>
- Use `npx wrangler preview --json` (Wrangler 4.135 or later). The `previews` block in `wrangler.jsonc` keeps the visit counter separate. Do not use `wrangler deploy`, which is production, or `wrangler versions upload`, which writes to the production counter.
- Report the unique deployment URL for that chapter and the stable branch URL. On the first preview, confirm that `/sources/bio2-2-txt/part_01_p1-25.txt` and `/BIO2_2_STATE.json` do not return the files. If they do, delete the preview, fix `.assetsignore` and redeploy.
- If `npx wrangler whoami` shows no login, print one line, «Wrangler غير مسجل الدخول: نفذ npx wrangler login مرة واحدة», do not start an interactive login, and continue. Use the Cloudflare link posted on the pull request instead if there is one.
- After chapter 1, open one pull request for the branch with the preview link on line 1 and a ten-chapter checklist, and keep both current. If `gh` is unavailable, give the user the compare link. Leave it open; merging needs the user's explicit approval.
</preview>

<state>
`BIO2_2_STATE.json` is the only progress record you trust, and `BIO2_2_PROGRESS.md` is its short Arabic view. For each chapter store: status (`todo`, `in_progress`, `done`, `partial`) for content, bank, models, labs, background and gate; the model used for each; pages per lesson; model keys with triangles and draw calls; lab names; test results; pending checks; review markers; excluded questions; preview URL.
- Save after every finished step, not only at the end of a chapter.
- Mark something `done` only after its check ran in this repository and you saw the output.
- On resume or after context compaction, read `docs/bio22-build-spec.md`, the state file, `git status` and `git log`. Trust the files over memory, rerun the tests of the last chapter, keep uncommitted work that passes, and continue from the first unfinished step.
</state>

<stage_card>
Print in Arabic after each chapter:
**الفصل N: [العنوان]**, then the preview link, the models used and why, a table (الدرس | الصفحات ≤ 3 | المجسم | المثلثات واستدعاءات الرسم | التجربة | عدد أسئلة البنك), test results, pending checks, review markers, excluded questions, and two or three things to look at on a phone.
</stage_card>

<boundaries>
- Protected: all «أحياء ١» data, design, storage keys and behaviour; the bio1 baseline fixture; «أحياء ٢-١» content and its 20 models; the 32 «أحياء ١» models; the 3D book; both themes; the e-books tab.
- No build step, `package.json`, framework or new dependency. three stays at r128.
- Never commit or publish source text files, PDFs, page images or extraction scripts. Keep temporary files outside the repository.
- No force push, no merge, no production deploy.
- Stop only for missing source files, sources found in git history, or a regression in protected courses you cannot fix. Record anything else and keep going.
</boundaries>

<final_stage>
After chapter 10:
1. Fill `ref-1`, retry every `partial` or `pending` item, and replace the "scaffold only" wording in `js/courses/bio2-2.js`, `data/bio2-2/manifest.json` and CLAUDE.md with the finished state.
2. Run all tests, the layout audit for the whole course, and a first-to-last page sweep that returns GPU memory to baseline.
3. Confirm 27 lessons at 3 pages or fewer, 27 live models with no stubs, a lab in every chapter, 10 banks, 10 backgrounds, and no «قيد الإعداد» in the course.
4. Review the full diff against `main` for anything outside this scope and remove it.
5. Publish the final preview and print a final Arabic report: a ten-row table, everything unfinished with its cause, all review markers with pages, and the manual checks left for the user.
</final_stage>

Start with stage 0 now, then continue through the chapters.

اشتغل ذاتياً بالكامل بدون ما توقف تطلب موافقتي بين الفصول، وممنوع تدمج أي شيء في main. بعد كل فصل طلّع رابط المعاينة واحفظه مع اسم الفرع في ملف PREVIEW_LINKS.md وانتقل للفصل اللي بعده فوراً.

# whatis.foundation

Website for the Foundation course: **102 bases** (0–101) in five parts, built with Eleventy and Tailwind.

| Where | What |
|---|---|
| Base 0 | Introduction (Eldad) |
| Base 1 | Yeshua, the peak and the starting place (a jumbotron ahead of Part 1) |
| Division 1 — The Beginning Elements | Part 1 bases 2–8 · Part 2 bases 9–13 · Part 3 bases 14–23 · Part 4 bases 24–30 |
| Division 2 — The Main Course | Part 5 bases 31–100 |
| Base 101 | Laying on of hands (Medad) |

The homepage is a masonry of base cards grouped by part; each card opens `/bases/<number>/`, which renders that base from the schema and has [giscus](https://giscus.app) comments.

## How content flows

1. There are 110 content issues, each with an issue template (*🧱 Base*, *🧩 Part*, *🏛️ Main division*, *🗺️ Course overview*) and a label:

   | Issues | Label | Written to |
   |---|---|---|
   | 102 bases (0–101) | `FOUNDATION BASE` | `src/content/bases/NNN.json` → `/bases/<n>/` |
   | 5 parts | `FOUNDATION PART` | `src/content/parts/N.json` → `/parts/<n>/` |
   | 2 main divisions | `FOUNDATION DIVISION` | `src/content/divisions/N.json` → `/divisions/<n>/` |
   | course overview | `FOUNDATION COURSE OVERVIEW` | `src/content/overview.json` → `/overview/` |

2. Handwriting is turned into text and pasted into the issue body, in any order, in the **tag language** below — HTML comments, invisible when GitHub renders the issue. There is no YAML front matter.
3. Saving the issue runs `scripts/sync-issues.js` (workflows *Issue Event Sync* and the nightly *Sync Issues to Data*). It parses the body, validates it with the matching Zod schema and commits the JSON; that commit rebuilds and deploys the site. A body with an error is skipped with an Actions error annotation, and the previous version stays live.
4. `src/data/bases.js` and `src/data/course.js` merge the synced content with the canonical titles (`src/data/base-titles.json`, issue #184) and the course structure (`src/content/course-defaults.js`), so every page exists even before any content is written.

The schema is the Zod file in the *Foundation Course YAML Front Matter Schema* PDF (`.github/ai chat ref/`), ported to `scripts/lib/schema.js`. Its one deviation: `part_parent` is optional for bases 0, 1 and 101, which belong to no part.

## The tag language

**The type.** `<!-- meta:TYPE … -->` says what the issue is: `meta:base`, `meta:part`, `meta:division` or `meta:overview` (`meta:course` also works). It may wrap the rest of the issue (closing with `<!-- /meta:TYPE -->`) or stand alone. A bare `<!-- meta … -->` means base. If the tag and the issue's label disagree the issue is rejected, so a part pasted into a base issue can never overwrite that base. Only one type per issue.

```html
<!-- meta:part number="5" -->
<!-- block:part-body -->
Freeform handwriting goes here, as markdown.
<!-- /block:part-body -->
<!-- /meta:part -->
```

**Pass 1 — tags.** `meta:TYPE` sets scalar fields; `block:<field>` holds items for an array field; an `item:<alias>` is one entry. Inside a known block the alias is free (`item:game`, `item:activity`, `item:content` are all the same). Attribute values go in quotes; lists are comma separated; `essential` / `main_image` / `main_video` can be written bare. The text between an item's open and close tags is its body. To put a `"` inside a value write `&quot;`, and write `--&gt;` for a literal `-->` (which would otherwise end the tag).

```html
<!-- meta title="God is Light" number="1" part_parent="1" short_description="…" google_docs_url="https://…" -->

<!-- block:scripture_list -->
<!-- item:scripture ref="1 John 1:5" essential order="1" -->
God is light, and in him is no darkness at all.
<!-- /item:scripture -->
<!-- /block:scripture_list -->

<!-- block:concept_lexicon -->
<!-- item:concept_entry term="Light" image="https://…" references="Base 02, Base 05" -->
The definition goes in the body.
<!-- /item:concept_entry -->
<!-- /block:concept_lexicon -->

<!-- block:board_game_content -->
<!-- item:game title="Catan" url="https://…" image_urls="https://…/1.png, https://…/2.png" -->
Notes / text.
<!-- /item:game -->
<!-- /block:board_game_content -->
```

**Visible fields.** Everything inside a `<!-- … -->` is hidden on GitHub, so a value you want to read in the issue goes in a field: `<!-- field:NAME -->text<!-- /field:NAME -->`. The text between the tags is the value (markdown is fine) and shows in the rendered issue. `NAME` is any scalar meta attribute (`short_description`, `long_description`, `google_docs_url`, …). The type can stand in for `field`, so `<!-- base:long_title -->…<!-- /base:long_title -->` means the same thing. A field wins over the same attribute on the `meta` tag, and is not repeated in the freeform body.

**Long title.** `long_title` is the full handwritten title of a base (the ones in issue #184), so it never has to fit in a GitHub issue title. It is its own field, separate from `title`: `title` defaults to the issue title without its "Base N —" prefix, and `long_title` defaults to the canonical title. Write it as a visible field, not in the meta tag:

```html
<!-- base:long_title -->God is Light, Light is Love, Being Light<!-- /base:long_title -->
<!-- base:long_description -->
Written out **by hand**, visible on GitHub.
<!-- /base:long_description -->
```

`node scripts/set-base-titles.js [--apply]` writes the `long_title` field into every base issue whose body is still empty, generated or title-only (dry run without `--apply`; needs `gh auth login`).

**Writing the same thing twice.** An issue can grow over several sittings, so repeats add up instead of overwriting. Repeated `block:` tags and their items accumulate in the order written; items that share an explicit `order` are merged (bodies joined). Repeated `short_description` / `long_description` (as fields or attributes) are joined with a blank line in order of occurrence, and freeform text outside any tag is kept in order. Single-valued fields (`title`, `number`, urls…) keep one value, the first written (a `field` beats a `meta` attribute), and a conflicting second value is reported as a sync warning.

**What can be left out.** The issue itself already says what it is, so `meta:TYPE` and `number` are optional: the type comes from the label, the number from a title like "Base 30 — …", `part_parent` from the number, and `title` from the canonical title list. An issue body can be just handwriting plus the tags you need.

**Outline references.** An `item:sublink` can point at other items in the same base with `base_prop_refs` (also spelled `base_property_references`): a comma-separated list of `type` or `type:selector`, e.g. `base_prop_refs="mind_movie:1, scripture:John 1:5, concept_entry:Light, image:2, hand_gisture:Menorah"`. `type` is a base field (`scripture_list`, `concept_lexicon`, `hand_gistures`…) or its singular (`scripture`, `concept_entry`, `image`, `video`, `practice`, `mind_movie`, `hand_gisture`…); `selector` is a 1-based position or the item's key text (scripture ref, concept term, practice/gesture name, resource title). Repeat a type to point at several items. A reference that matches nothing in the base is reported as a sync warning, and the page shows the references under their sublink.

**Scriptures: direct translation, versions and teacher notes.** A scripture's own text is the author's *direct translation* (`text`, shown as "DT"). Its other versions are hand-entered, not pulled from a service: `nirv`, `leb` (Lexham English Bible) and `original` (original language), stored as `versions`. When there is no direct translation the page shows the LEB instead. Items nest, and a tag may have a space after its colon (`<!-- item: nirv -->`); `scripture-list` and `scripture_list` are the same name.

```html
<!-- block:scripture_list -->
<!-- item:scripture ref="Isaiah 6:3" essential order="1" -->
<!-- item:teacher_notes -->A note for teachers.<!-- /item:teacher_notes -->
My own translation goes in the body.
<!-- item:teacher_notes -->Repeat teacher_notes as often as you like.<!-- /item:teacher_notes -->
<!-- item:versions -->
<!-- item:nirv -->…<!-- /item:nirv -->
<!-- item:leb -->…<!-- /item:leb -->
<!-- item:original -->…<!-- /item:original -->
<!-- /item:versions -->
<!-- /item:scripture -->
<!-- /block:scripture_list -->
```

Everything nested belongs to its scripture, so nothing has to be matched up. Don't indent the tags to show the nesting: GitHub renders any line indented 4+ spaces (or a tab) as a code block, which makes the tags visible in the issue (up to 3 spaces is fine, and the sync warns about it). To write versions (or teacher notes) somewhere else, for example out of order in the sketchbook, put `ref="…"` on a stand-alone `item:versions` / `item:teacher_notes` inside the block. It is matched on the scripture's **`ref`**, ignoring case and extra spaces, not on `order`: a `ref` stays correct however the list grows or is reshuffled, whereas an `order` number has to be kept in step by hand. A `ref` that matches nothing (or an item with no `ref`) is reported as a sync warning, and a `ref` written twice in the list sends the versions to the first one. A different second value for the same version is a warning (the first is kept). `teacher_notes="…"` as an attribute still works for a single short note.

On the base page the essential scriptures form a numbered speech-bubble list and the others fall under *Further reading · advanced*. Each line is an accordion; the buttons switch one scripture between DT / NIrV / LEB / Original, and the top-level buttons switch the whole list, with A− / A+ for text size (from 88% up to 600% for readers who need very large print; the size is remembered in the browser and shared by both lists; line spacing starts generous). A `*` links to that scripture's entry in *Scripture list: teacher notes* in the Teacher tools section.

**Loose text in a resource block.** In `block_talk_content`, `homeschooling_supporting_content`, `board_game_content`, `childrens_content` and the `*_sketch` blocks, text written directly inside the block (outside any `item:`) becomes the `text` of one item titled after the block (for example "Base sketch"). It no longer ends up in the body/Notes. Use explicit items when you want several entries or your own titles.

**Pass 2 — body.** Everything that is not a tag (markdown, pasted handwriting images) becomes the freeform body (`base_body`, `part_body`, `division_body` or `overview_body`), shown as *Notes* on part, division and overview pages and under the *Extra* heading at the bottom of a base page. A `<!-- block:part-body -->` (or `base-body`, `division-body`, `overview-body`, plain `body`) block is the same thing written explicitly. Raw HTML in it is not rendered.

**Meta attributes**

| Type | Attributes |
|---|---|
| `meta:base` | `title long_title number part_parent short_description long_description google_docs_url google_slides_url booklet_chapter_url childrens_book_url` |
| `meta:part` / `meta:division` | `title number short_description long_description google_docs_url google_slides_url` |
| `meta:overview` | `title short_description long_description google_docs_url google_slides_url` |

`number` may be left out when the issue title starts with `Base <n>`, `Part <n>` or `Division <n>`. `title` defaults to the canonical title; a base's `part_parent` defaults to the part its number belongs to; Parts, divisions and the overview accept only the blocks `images`, `videos`, `scripture_list`, `youtube`, `podcast`, `questions`, the four resource blocks and their own sketch block (`part_sketch`, `division_sketch`, `overview_sketch` — the equivalent of `base_sketch`); any other block is ignored with a warning.

**Blocks → item attributes (the body maps to the field in brackets):**

| Block | Attributes |
|---|---|
| `images` / `videos` | `src alt main_image` / `main_video` |
| `youtube` / `podcast` | `src alt` |
| `scripture_list` | `ref essential order` [`text`, the direct translation], with nested `item:teacher_notes` and `item:versions` (see *Scriptures* above) |
| `outline_chain` | link: `order notes` [`text`]; `item:outline_sublink`: `order order_parent notes` [`text`] — attaches to the link whose `order` is `order_parent`, else the previous link |
| `concept_lexicon` | `term image references` [`definition`] |
| `practices` | `item:practice` `name` [`description`], followed by `item:step` `number image images` [`instructions`] |
| `mind_movies` | `order track_urls notes` [`text`] |
| `mishnah_catechesis` | `order hand_gisture question notes` [`answer`] |
| `questions` | `order` [`question`], with an optional nested `item:answer` (repeatable) [`answer`] — Socratic: no answer shows "No answer yet", several answers join as paragraphs, and an answer may itself be a further question |
| `hand_gistures` | `item:hand_gisture` `name` [`description`], followed by `item:step` `image` [`text`] |
| `block_talk_content` `homeschooling_supporting_content` `board_game_content` `childrens_content` `base_sketch` / `part_sketch` / `division_sketch` / `overview_sketch` | `title order url image_urls video_urls audio_urls notes` [`text`] |

**Pedagogical questions.** Write the question as the item's own body; nest `item:answer` for the answer, repeated if you want it in several paragraphs, or left out for "No answer yet":

```html
<!-- block:questions -->
<!-- item:question -->
Where will I teach the 2 Yahwehs concept?
<!-- item:answer -->
Will I teach it in PART 2, the prism phase?
<!-- /item:answer -->
<!-- item:answer -->
Will I teach it after PART 3, the 10 words?
<!-- /item:answer -->
<!-- /item:question -->
<!-- /block:questions -->
```

`question="…"` still works as an attribute instead — the item's body is then the answer, as in the other blocks.

**Non-linear drafting.** Items in the same block with the same explicit `order` are merged: bodies are joined, list attributes appended, other attributes keep the first value. Items without `order` keep writing order. Outline links and sublinks without `order` are numbered by position.

Syntax the PDF does not spell out (`meta:TYPE`, the body blocks, steps, sublinks, the `images`/`videos` blocks) follows the same conventions; those are the parts to adjust in `scripts/lib/tag-parser.js` if your sketchbook habits differ.

## Commands

```sh
npm run dev        # validate, build and serve
npm run build      # validate + css + eleventy → docs/
npm run validate   # schema, parser, generator, issue template and synced content
npm run sync       # sync issues (needs `gh` auth, or GH_TOKEN)
node scripts/bootstrap-issues.js --dry-run   # create the 110 issues from the templates (--only=bases|containers)
node scripts/migrate-issues.js [--apply]     # one-off: meetings → bases, plus parts, divisions and overview, in place (dry run by default)
node scripts/write-issue-templates.js        # regenerate .github/ISSUE_TEMPLATE/*.md from the schema
```

## Giscus comments

Enable Discussions on the repo, install the giscus app, then copy the repo and category IDs from giscus.app and set them as **repository variables** `GISCUS_REPO_ID` and `GISCUS_CATEGORY_ID` (optionally `GISCUS_CATEGORY`, default `Announcements`). The CI build injects them; until they are set, base pages show a short "not configured" note instead of the comment box.

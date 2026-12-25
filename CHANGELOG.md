# Changelog

Versions here are versions of **this bridge**, not of the hosted server it talks to. The
version the bridge reports during a tokenless handshake comes from `bin/introspection.json`,
which mirrors what `https://payload.rooquiz.com/api/mcp` answers `initialize` with and moves
on its own schedule — see `scripts/snapshot-tools.mjs`.

## 1.6.0 — 2026-12-25

### Fixed

- **A request always gets an answer.** An empty upstream body, or JSON that is not a JSON-RPC
  response, now becomes an error for that request instead of leaving the client waiting.
- **A bare `403` no longer latches preview mode.** Only a `401` or the server's own `-32001`
  means the token was refused. A `403` from a WAF or proxy is reported once and the next
  message goes upstream again, where it used to take a restart to recover.
- A JSON line that is not an object, such as `null`, gets an `Invalid Request` error instead
  of crashing the bridge.

### Changed

- **Tool snapshots refreshed against rooquiz-payload `66d669d6`, now 45 tools.**
  - New: `list_offers`, `create_offer` and `update_offer` manage the team's offer library.
    `create_form` and `update_form` take `offers` on levels and outcomes, plus
    `report.offerRecommend` for the fallback; `get_form_funnel` reports clicks per offer.
  - Result-page buttons take a `type`: `link` (default) or `share`, which lets respondents send
    their own result to a friend. It applies to `cta` on levels and outcomes and to `defaultCta`;
    `url` is only required for links.
  - `create_form`, `update_form` and `set_dimension_analysis` take `showLowestDimension` and
    `lowestDimensionLabel` to name the lowest-scoring dimension on the result page.
    `update_form_translation` translates that label.
  - `create_form`, `duplicate_form` and `create_form_from_template` return an unpublished form.
    Its share link answers 404 until `update_form({ isActive: true })`.
  - `create_form_from_template` builds a single language. Pass `language` to pick it and
    `extraLanguages` to copy more.
  - `invite_member` only accepts the `member` role.
  - `get_form_stats` applies `days` to channels, UTM combos, login types, devices and the new
    `range` block, not just the trend.
- **Behavior-only changes in rooquiz-payload**, with no schema change:
  - Every tool request is pinned to the team the token is bound to; a team id sent by the
    client is ignored.
  - `update_form`, `duplicate_form`, `update_form_settings`, `delete_form`, `restore_form`,
    the translation tools and the lead tools answer not-found for a resource that belongs to
    another team, even one the user is also a member of.
  - `create_form_from_template` keeps a Pro-only library theme when a free team uses the
    template. The public page shows the default look until the team upgrades.
  - `invite_member` can invite an email that already has a RooQuiz account.
  - `list_leads` sorts by latest activity (last submission, else creation), so leads that
    never submitted no longer pin the top of the list.

## 1.5.1 — 2026-11-12

### Removed

- **The Cascade, DateField and TimeField question types.** They are retired in every scene on
  the hosted server, and stored questions of those types were deleted. `add_question`,
  `insert_question`, `create_form` (`questions[]`) and `update_question` lose
  `choices[].children` and `precision`, and passing either type fails with the list of
  supported types.
- **The formula date functions** `age`, `day`, `daysDiff`, `hour`, `month`, `now`, `year` and
  `yearsDiff`. A formula that calls one is rejected; stored formulas had those calls rewritten
  to `0`.
- `report.levels[].color` and `report.outcomes[].color` in `create_form` / `update_form`,
  `sharedWithAll` in `update_form_settings`, and `status` in `list_examinees`.

### Added

- `rateStyle` (`star` / `number`) on Rate questions in `add_question`, `insert_question`,
  `create_form` and `update_question`.
- `report.scoreStyle`, `report.levelOrder`, and a per-level / per-outcome `redirectUrl` in
  `create_form` and `update_form`.
- `defaultCta` and `resultRedirect` in `update_form_settings`, and `report.cta.text` in
  `update_form_translation`.

### Changed

- Snapshot regenerated against rooquiz-payload `main` (`c0b954f3`), and the vendored preview
  skills against rooquiz-skills `a5d8548`.

## 1.5.0 — 2026-11-04

### Removed

- **`update_tenant_slug` and `update_examinee`, leaving 42 hosted tools.** Renaming the team
  address moves every public quiz link, and editing a respondent rewrites personal data, so
  both now live in the dashboard only. Respondents can still be read with `list_examinees`
  and `get_examinee`.
- **`gaTrackingId` in `update_form_settings` and `get_form_share_info`.** The Google
  Analytics id is set in the dashboard too.

### Changed

- **Snapshot regenerated against rooquiz-payload `main` (`fb58580f`):**
  - `create_form` defaults `language` to `en_US`, not `zh_CN`. Forms and templates created
    anywhere else without a language default to English too.
  - These change tool behavior, not the snapshot:
    - `delete_question` refuses a question that an overall or dimension formula still
      references, and says which formula blocks it.
    - Clearing dimensions or the overall formula in `update_form` now sticks.
    - `restore_form` clears the slug if another form took it in the meantime.
    - `duplicate_form` keeps the gate, booking, feedback, crowd-compare and search settings.
    - The 60 requests a minute limit is counted per token and no longer resets when an
      OAuth token refreshes.
  - `tracking` (ad pixels), added in 1.4.1, is gone again from `update_form_settings` and
    `get_form_share_info`. Pixels are set once per team in the dashboard. `hiddenFields`
    stays.
  - `suggestionsTemplate` is gone from `report.overallAnalysis` in `create_form`,
    `update_form` and `update_form_translation`. Nothing rendered it, so passing it now
    fails and points to `summaryTemplate`.
  - `summaryTemplate` takes two variables, `{{score}}` and `{{level}}`. Any other variable
    is rejected, including the question-code variables it used to advertise. Math formulas
    carry only `data-latex`, and the server renders them.
  - Score level descriptions, and their translations, say to write HTML, never Markdown.
    Form titles and translated titles are plain text. The server also converts Markdown in
    question stems, choices and plain-text names.

- **Preview skills re-vendored from rooquiz-skills `ddabff3`.** All four say rich-text
  fields take HTML, not Markdown.

- `lhm.plugin.json`'s `tools` array re-dumped to match.

## 1.4.1 — 2026-11-03

### Changed

- **Snapshot regenerated against rooquiz-payload `main` (`dc6ccc6f`).** Same 44 tools:
  - `update_form_settings` takes two new delivery keys, which `get_form_share_info` also
    reports: `tracking` (Meta / TikTok / LinkedIn / GTM ad pixels that fire conversion
    events, Pro; `inherit` from the team by default, `custom` or `off`), and `hiddenFields`
    (up to 10 URL parameters such as `partner` stored on each record).
  - `list_records` / `get_record` describe `metadata.params`, which holds those URL
    parameters. Embed codes from `get_form_share_info` pass them through from the host
    page. This changes tool behavior, not the snapshot.
  - The answer sheet is back **on** by default for new forms, and the `answerSheet`
    description says to turn it off for short quizzes.
  - `report.aiReport.length`: `brief` and `standard` are hard caps now. Only `detailed`
    lets a length rule in `style` win.
  - Rich-text fields in `create_form`, `update_form`, `update_question` and
    `update_form_translation` say to write HTML, never Markdown. The server also converts
    any Markdown it receives, and the Markdown already stored, to HTML.

- `lhm.plugin.json`'s `tools` array re-dumped to match.

## 1.4.0 — 2026-11-03

### Added

- **`preview_ai_quiz`: a fifth tokenless tool, for the AI quiz scene.** It is vendored from
  the new `preview-ai-quiz` skill in rooquiz-skills, and `preview_guide` takes
  `type: "ai_quiz"` for its guide. The preview scores nothing: its questions only collect
  answers, and `report.aiReport` carries the instructions the AI follows once the quiz is
  published. The preview never runs the AI, so the result page shows a sample report.

### Changed

- **Snapshot regenerated against rooquiz-payload `main` (`7a7f15b2`).** Same 44 tools:
  - `get_form_stats` says what `days` really does: it sets only the length of the daily
    trend, and every other block counts all submissions. Answer distributions cover the
    first 10 SingleCheck / DropDown / Rate / TrueFalse questions, and each bucket now
    carries the choice `label` next to its stored `value`.
  - `get_record` returns a sanitized `reportResult` (`status`, `errorCode`,
    `overallAnalysis`, `dimensionAnalysis`, `outcome`, `aiReport`, `aiEvaluation`) with
    internal diagnostics dropped and contacts quoted in the report masked.
  - The answer sheet (`answerSheet` in `update_form_settings`) is off by default for new
    forms and templates, and its description explains when to turn it on.
  - Form edits fail with a conflict if the form changed since it was read. This changes
    tool behavior, not the snapshot.
  - AI quizzes take `report.aiReport.length` (`brief`, `standard` (the default) or
    `detailed`) in `create_form` and `update_form`; `null` restores `standard`. The server
    `instructions` mention it.
  - `submissionAccess` lost `examinee_only` (sign in before answering) in
    `update_form_settings` and `get_form_share_info`, leaving `public` and
    `login_to_view_report`.
  - The team modules setting is gone, so the lead tools are always listed. This changes
    what an authenticated `tools/list` returns, not the snapshot.
  - Hiding scores moved from `report.overallAnalysis.hideOverallScore` (`create_form`,
    `update_form`) to the form-level `hideScores.enabled` in `update_form_settings`, which
    `get_form_share_info` also reports. It now hides every score the respondent sees,
    including the points badge on each question and the scores in instant feedback.
  - Instant feedback is on by default for newly created knowledge quizzes, except level
    tests.

- **Preview skills re-vendored from rooquiz-skills `4fa07e8`.** They use the same top-level
  `hideScores` switch. Outcome tests now accept conditional `rules`, and the outcome and
  scorecard guides document the rule format. The AI quiz guide covers result tags.

- **Preview tool descriptions name tools, not skills.** The vendored descriptions point at
  their siblings as "the preview-x skill", which no MCP client can find. The bridge now
  rewrites that to "the preview_x tool". `preview_guide`'s `type` description is built
  from a per-skill `guideSummary`, so a new guide type is explained the moment it is
  added.

- `lhm.plugin.json`'s `tools` array re-dumped to match. `LISTINGS.md` drops the retired
  booking review and rescheduling, corrects the tool count to 44 and mentions AI quizzes.

## 1.3.0 — 2026-11-02

### Changed

- **Snapshot regenerated against rooquiz-payload `main` as of 2026-11-02** (`8716b1c2`).
  48 tools become 44:
  - **Removed:** `get_booking_availability`, `review_booking`, `update_booking_status` and
    `reschedule_booking`. The built-in 1:1 scheduler was retired; respondents now book
    through Cal.com. `list_bookings` stays and lists those bookings (`provider: "calcom"`)
    plus read-only history from the old scheduler (`provider: "native"`), and
    `update_form_settings` takes the block's `booking.calLink`.
  - **New `ai_quiz` scene:** nothing is scored and an AI writes each respondent's report from
    `report.aiReport.instructions` (answers referenced as `{{code}}`), with optional
    `report.outcomes` as internal result tags. Accepted by `create_form`, `update_form`,
    `list_forms` and `list_templates`; attachment questions are allowed there, and an
    `ai_quiz` holds at most 20 questions. `list_records` can filter on the new
    `awaiting_gate` report status.
  - **Instant feedback for knowledge quizzes:** `update_form_settings` takes
    `instantFeedback.enabled`, and `get_form_share_info` reports it.
  - `list_templates` filters by `useCase` (personality, recommendation, assessment,
    level_test, trivia, ai_report) and pages through results.
  - Choice questions lost collect-only mode (`collectOnly` is gone from the question
    schemas), and dimension analysis is scored_quiz-only — `fieldCodes` is gone from
    `set_dimension_analysis`.
  - A scored_quiz with no `report.formula` now totals its question scores, and every plan
    caps a quiz at 50 questions.
  - Booking and feedback block titles and copy accept rich-text HTML, in
    `update_form_settings` and `update_form_translation` alike.
  - The server `instructions` served during a tokenless handshake describe `ai_quiz` and the
    default scored_quiz total.

- **Preview skills re-vendored from rooquiz-skills `d87d2e2`.** That commit realigned the
  three `SKILL.md` files with the current preview API, and 1.2.0 shipped without it.

- `lhm.plugin.json`'s `tools` array re-dumped to the same 44 tools.

## 1.2.0 — 2026-10-14

### Changed

- **Snapshot regenerated against the hosted server as of 2026-10-14.** Same 48 tools, newer
  schemas and descriptions:
  - Outcome choices may now cast weighted votes — `choices[i].outcomes` (and `trueOutcomes` /
    `falseOutcomes`) accept `{ code, weight }` as well as a bare code (`create_form`,
    `add_question`, `insert_question`, `update_question`).
  - `report.sectionOrder` (`create_form`, `update_form`) no longer lists `ai`: the AI
    suggestion section was retired on the hosted server, leaving `dimension`, `booking` and
    `feedback`. `get_record` no longer
    documents an `aiSuggestion` block in the frozen report.
  - `update_form_settings` gained `allowPdfDownload` and `crowdCompare`, and
    `get_form_share_info` reports them alongside `feedback`.
  - Translation tools expose the result-page feedback block (`feedbackSource`), and
    `get_form_funnel` spells out how `leadCaptured` is counted.

- **Snapshot regenerated against the hosted server.** `bin/introspection.json` now mirrors
  what `payload.rooquiz.com` answers as of 2026-09-09: every tool carries a human-readable
  `title` (top level *and* `annotations.title`, since clients read one position or the
  other) and a `securitySchemes` declaration of `oauth2` with the `mcp` scope, duplicated
  into `_meta` because older OpenAI clients read only that copy. `prepare_image_upload`
  stopped presenting itself as read-only — it signs an upload URL, which is not a read.
  Corrected output schemas for `get_examinee`, `update_examinee`, `invite_member` and
  `list_bookings` ride along, as do reworded descriptions on a dozen tools and the server
  `instructions` served during a tokenless handshake.

- **The preview tools declare the same metadata.** `title` alongside `annotations.title`,
  and `securitySchemes: [{ "type": "noauth" }]` with the matching `_meta` mirror. On the
  tokenless path the two halves of `tools/list` now say plainly which is which: the 48
  hosted tools want OAuth, the four preview tools want nothing.

- **`MCP-Protocol-Version` is sent on every request after the handshake.** Streamable HTTP
  has carried the header since 2025-03-26 and the hosted server now answers HTTP 400 for a
  version it does not support. The bridge replays the version the server itself negotiated,
  never the one the stdio client asked for — the server may have declined that one.

- **A notification ack is `202`, not `204`.** The hosted server moved to the status
  Streamable HTTP requires. Both are read as an empty ack, so the bridge keeps working
  against either deployment.

## 1.1.0 — 2026-09-03

### Added

- **Preview mode: four tools that work with no token and no account.** Without a usable
  credential the bridge used to complete a handshake, list 48 tools, and then `401` every
  single one of them — technically introspectable, practically inert. It now also serves
  `preview_quiz`, `preview_scorecard`, `preview_outcome` and `preview_guide`, which build a
  temporary (~1 hour) shareable assessment and hand back a `quizster.app` link.

  They cost nothing to run locally because they target RooQuiz's *public* preview endpoint,
  `POST https://preview.rooquiz.com/api/preview-forms`, which takes no credentials by
  design. `scene` is forced per tool, so a caller cannot ask `preview_quiz` for a scorecard
  and never has to remember the value.

  The instructions behind them are the [rooquiz-skills](https://github.com/rooquiz/rooquiz-skills)
  `SKILL.md` files, vendored into `bin/skills.json` by `scripts/sync-skills.mjs`. Only the
  frontmatter description of each rides in `tools/list`; the ~12KB of field schema, scoring
  rules and examples is fetched on demand through `preview_guide`, and a rejected assessment
  gets the whole guide attached to the error so the model can fix and retry in one round
  trip.

  Nothing was taken away to make room: `tools/list` leads with the four preview tools and
  keeps all 48 snapshot tools behind them, so registry crawlers still see the full catalog.
  `initialize` now says in its `instructions` which of the two groups can actually run.

  A working token is unaffected: the preview tools are not offered and not answered, so
  "with a token, every message is forwarded" still holds exactly.

### Changed

- **A refusal from upstream is now latched.** The first `401`/`403`/`-32001` puts the bridge
  into the tokenless path for the rest of the process instead of re-learning it one wasted
  round trip per message. This is what a registry crawler's placeholder token hits, and it
  is what lets the preview tools answer immediately rather than after a pointless `POST`.

## 1.0.1 — 2026-09-03

### Fixed

- **Handshake survives a token the server refuses**, not only a token that is absent.
  Registry crawlers fill every declared environment variable with a placeholder, so
  `ROOQUIZ_TOKEN` arrives looking like a credential and gets a 401 — and the snapshot
  fallback was gated on the variable being *empty*, so it could never fire for the crawler
  it was written for. `initialize`, `tools/list` and `ping` now fall back to
  `bin/introspection.json` whenever upstream rejects the credential (HTTP 401 or 403, or
  JSON-RPC `-32001`).

  A working token is unaffected: the fallback is reachable only through a rejection, so a
  stale snapshot can never shadow live data. `tools/call` has no local answer either way, so
  an unusable token still surfaces its 401 where an operator will notice it.

- **Responses are no longer relayed with an id that does not match the request.** The server
  answers an auth failure with `id: null` whatever the request asked for, which is not a
  legal id on a JSON-RPC response. Passing it through failed strict clients' schema
  validation *and* left nothing answering the id they were waiting on, so a one-line auth
  error became a full client timeout — for a registry crawler, a failed build.

### Removed

- `ROOQUIZ_MCP_URL`. The hosted server lives at one URL and always will, so the override
  only added a way to misconfigure the bridge. The endpoint is compiled in.

  Removing a documented variable would normally be more than a patch bump, but 1.0.0 was
  never published to npm and never released on Glama, so nothing could depend on it.

## 1.0.0

Initial stdio ↔ Streamable HTTP bridge: 48 tools across quizzes, leads, respondents,
submissions and bookings, with no dependencies beyond Node >= 18 built-ins.

Never tagged, never published to npm, never released on Glama — it existed only as a version
string in `package.json`. 1.0.1 is the first artifact anyone can actually install.

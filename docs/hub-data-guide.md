# Portuguese Esports Hub: how records are stored

The Hub is part of the website. There is no database: each organisation, team and game is **one text file** in
`src/content/hub/`, in English.

| What | Where | Address on the site |
|---|---|---|
| Organisation | `src/content/hub/organizations/<slug>.md` | `/projects/portuguese-esports-hub/organizations/<slug>/` |
| Team | `src/content/hub/teams/<slug>.md` | `/projects/portuguese-esports-hub/teams/<slug>/` |
| Game | `src/content/hub/games/<slug>.md` | `/projects/portuguese-esports-hub/games/<slug>/` |

The text of the file (below the `---` block) is the **historical description**.

## Rules the build enforces (a broken record stops the release)
- Status is one of `active`, `inactive`, `dissolved`, `unknown`, always with a `statusAsOf` date. Nothing changes status automatically.
- A `dissolved` organisation must state its `endYear`.
- `verification: verified` needs at least one source. A "verified" event must name its source.
- Dates may be partial: `"2018"`, `"2018-05"` or `"2018-05-14"`.
- A team's `game` and `organization` (optional) must exist. An organisation may not relate to itself.
- Two organisations cannot share a name, and no old address (`formerSlugs`) may collide with another record.
- `demo: true` marks FICTIONAL demonstration records. They show a visible banner and must be deleted before launch.

## Checks
- `npm run check:hub`: unit checks of the rules above.
- `npm test`: full page tests (needs a Chromium browser).
- `npm run build`: also validates every record.

## Renaming
Keep the old file address working by listing it in `formerSlugs`: the old link redirects to the new page.

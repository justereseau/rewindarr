# justereseau/rewindarr

A fork of [RaunoT/rewindarr](https://github.com/RaunoT/rewindarr) that follows
its releases and adds:

- **`/rewind/play`**: the viewer's own Rewind alone, filling the window, for a
  link sent to every user (proposed upstream in RaunoT/rewindarr#543).
- **Shared links to the player**: a user's shared link also opens
  `/rewind/play`, with or without a login as the share links are set, and the
  email settings pick which page the Rewind invites open.
- **OpenTelemetry traces**: with `OTEL_EXPORTER_OTLP_ENDPOINT` (or
  `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT`) set, Next.js's own spans go out over
  OTLP/HTTP through `@vercel/otel` (`src/instrumentation.ts`); the other
  `OTEL_*` variables apply. Unset, nothing is sent.
- **Seerr reminder in the emails**: with Seerr connected and its address for
  readers set in the email settings, the Rewind invites and the newsletter end
  with a reminder to request movies and shows there.
- **Test mail server**: a second server in the email settings, in the clear and
  without a login (mailcatcher). While its switch is on, every email goes to it,
  the automatic sends too. Its runs are kept in `config/*.test.json`, so they
  never count as an edition or a newsletter that went out.
- **Invites marked as not sent**: once the latest edition's invites count as
  sent, the email settings offer to mark them as not sent, after a
  confirmation. The release day's send is then due again at the next check.
- **Invite for users with no plays**: someone who played nothing in the
  edition gets the same Rewind invite as everyone, which reminds them of their
  access, instead of being skipped.
- **Picking who gets the invite**: the email settings list the invited users
  with an address, each with whether the latest edition's invite reached them
  (and when), and how often they opened the email and its link. Quick buttons
  pick those who didn't get it, those who did, those skipped for having no
  plays, everyone or no one; a filter by plays (read the first time it's used)
  keeps those with or without plays.
  The send asks first, naming who gets it and whether it goes through the mail
  server or the test server. It is recorded like the release day's, so the
  edition isn't sent again then.
- **Email activity**: every email carries a 1x1 tracking picture
  (`/api/email/open`, signed per user and kind of email, the settings' test
  email included). Sends, failures, opens of the picture and opens of a
  Rewind link are kept in `config/email-activity.jsonl`, with the visitor's
  address when the header is set in the general settings, and listed on
  `/settings/email/activity`. Opens from the addresses set in the email
  settings are left out. A mail app that loads pictures on its own can count
  an open that did not happen, and one that blocks them counts none.
- **Visitor's address on the traces**: a general setting names the header a
  proxy passes the visitor's address in (Cloudflare: `CF-Connecting-IP`).
  When it holds an address, the proxy (`src/proxy.ts`) sets it as
  `http.client_ip` on the request's `middleware` span. Empty reads none; set it
  only behind a proxy you trust, as anyone reaching the app directly can forge
  the header.
- **Rewind reading progress**: each signed-in user's own Rewind reports the
  furthest slide reached (`/api/rewind/progress`, debounced, never for
  someone else's Rewind or a shared link). Kept per edition and user in
  `config/rewind-progress.json`: slide, total, completed (last slide reached),
  first and last visit. `/settings/rewind/progress` lists it, and
  `/api/settings/rewind-progress` returns it as JSON, both for admins.

Image: `ghcr.io/justereseau/rewindarr` (amd64 and arm64).

## Branches and versions

- `main` is the default branch: upstream's latest release, the fork's
  changes, and the fork's CI. Upstream's `develop` is not followed.
- **Syncs**: `fork-sync.yml` checks upstream every day. When a newer release
  (`vX.Y.Z`) is out, it merges the tag into `sync/upstream-vX.Y.Z` and opens a
  PR. Upstream's workflows are dropped from the merge: the fork runs only its
  own. Run **CI** on that branch by hand (PRs opened with the built-in token
  trigger nothing), then **merge with a merge commit, never squash**. On a
  conflict it opens an issue with the commands instead.
- **Versions follow upstream when it is ahead**: a sync whose `X.Y.Z` is
  above the fork's version (`.release-please-manifest.json`) carries
  `Release-As: X.Y.Z` in its merge commit, so release-please's PR proposes
  upstream's version. When the fork is already at or past it (fork-only
  releases since), the merge carries none and release-please bumps the fork's
  version from the commits, as for any change.
  Merging the release PR tags `vX.Y.Z` with a draft release; the image is
  then built from that tag and pushed as `:X.Y.Z`, `:X.Y` and `:latest`, and
  only then is the release published. If that fails, run **Release** on `main`
  with `release_tag` set to finish it.
- **Merge nothing that touches `.github/workflows/` until the release PR's tag
  exists**: the built-in token cannot tag a commit whose workflows differ from
  `main` ("Resource not accessible by integration"). If it happens, create the
  tag and the draft release by hand, label the release PR
  `autorelease: tagged`, then run **Release** with `release_tag`.
- Every push to `main` publishes `:main` and `:sha-<commit>`.

## CI

Modelled on justereseau/companion-remote-volume's pipeline.

**Optional `RELEASE_PLEASE_TOKEN` secret**: a token of a maintainer with
Contents and Pull requests write access. Set, the release and sync PRs are
opened with it, so CI starts by itself on them, and the release PR merges
itself once its checks pass. Not set, run **CI** on those branches by
hand and merge them yourself.

Turn on **Immutable releases** in the repository settings: the pipeline checks
that each published release is.

The fork's workflows are its only ones, prefixed `fork-` so that upstream's
files of the same name never touch them in a sync.

| Workflow                            | What it does                                                                                                                                                             |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `fork-ci.yml` (**CI**)              | On PRs: lint, tests and build; image built, smoke tested and scanned by Trivy (Security tab; a fixable CRITICAL fails); zizmor; dependency review; Conventional Commits. |
| `fork-release.yml` (**Release**)    | On `main`: `:main` and `:sha-<commit>` images, release-please, and the release image and publishing.                                                                     |
| `fork-image.yml` (**Image**)        | The reusable image build.                                                                                                                                                |
| `fork-codeql.yml` (**CodeQL**)      | CodeQL, JavaScript/TypeScript and workflows, on PRs, `main` and weekly.                                                                                                  |
| `fork-sync.yml` (**Upstream sync**) | The upstream sync above.                                                                                                                                                 |

Renovate (`renovate.json`) only updates the fork's workflows: upstream's
dependencies arrive with the syncs, and bumping them here would make the syncs
conflict.

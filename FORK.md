# justereseau/rewindarr

A fork of [RaunoT/rewindarr](https://github.com/RaunoT/rewindarr) that follows
its releases and adds:

- **`/rewind/play`**: the viewer's own Rewind alone, filling the window, for a
  link sent to every user (proposed upstream in RaunoT/rewindarr#543).

Image: `ghcr.io/justereseau/rewindarr` (amd64 and arm64).

## Branches and versions

- `main` is the default branch: upstream's latest release, the fork's
  changes, and the fork's CI. Upstream's `develop` is not followed.
- **Syncs**: `fork-sync.yml` checks upstream every day. When a newer release
  (`vX.Y.Z`) is out, it merges the tag into `sync/upstream-vX.Y.Z` and opens a
  PR. Run **Fork CI** and **Tests** on that branch by hand (PRs opened with the
  built-in token trigger nothing), then **merge with a merge commit, never
  squash**. On a conflict it opens an issue with the commands instead.
- **Versions follow upstream when it is ahead**: a sync whose `X.Y.Z` is
  above the fork's version (`.release-please-manifest.json`) carries
  `Release-As: X.Y.Z` in its merge commit, so release-please's PR proposes
  upstream's version. When the fork is already at or past it (fork-only
  releases since), the merge carries none and release-please bumps the fork's
  version from the commits, as for any change.
  Merging the release PR tags `vX.Y.Z` with a draft release; the image is
  then built from that tag and pushed as `:X.Y.Z`, `:X.Y` and `:latest`, and
  only then is the release published. If that fails, run **Fork CI** on `main`
  with `release_tag` set to finish it.
- **Merge nothing that touches `.github/workflows/` until the release PR's tag
  exists**: the built-in token cannot tag a commit whose workflows differ from
  `main` ("Resource not accessible by integration"). If it happens, create the
  tag and the draft release by hand, label the release PR
  `autorelease: tagged`, then run **Fork CI** with `release_tag`.
- Every push to `main` publishes `:main` and `:sha-<commit>`.

## CI

Modelled on justereseau/companion-remote-volume's pipeline.

**Optional `RELEASE_PLEASE_TOKEN` secret**: a token of a maintainer with
Contents and Pull requests write access. Set, the release and sync PRs are
opened with it, so CI starts by itself on them, and the release PR merges
itself once its checks pass. Not set, run **Fork CI** on those branches by
hand and merge them yourself.

Turn on **Immutable releases** in the repository settings: the pipeline checks
that each published release is.

| Workflow                 | What it does                                                                                                                                                                                                                 |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fork-ci.yml`            | Image built per platform, smoke tested, scanned by Trivy (Security tab; a fixable CRITICAL fails), published from `main`; zizmor on the fork's workflows; dependency review and Conventional Commits on PRs; release-please. |
| `fork-image.yml`         | The reusable image build.                                                                                                                                                                                                    |
| `fork-codeql.yml`        | CodeQL, JavaScript/TypeScript and workflows, on PRs, `main` and weekly.                                                                                                                                                      |
| `fork-sync.yml`          | The upstream sync above.                                                                                                                                                                                                     |
| `tests.yml` (upstream's) | Lint, tests and build on PRs.                                                                                                                                                                                                |

Renovate (`renovate.json`) only updates the fork's workflows: upstream's
dependencies arrive with the syncs, and bumping them here would make the syncs
conflict.

Upstream's other workflows publish upstream's images and releases, so they are
disabled in this repository: `release.yml`, `pre-release.yml`, `ci.yml`,
`docker-build.yml`, `website.yml`, `stale.yml` and `download-badge.yml`.

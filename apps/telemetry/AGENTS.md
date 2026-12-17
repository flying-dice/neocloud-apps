# Working in a NeoCloud app

Start every product change in the [requirements vault](requirements/index.md). Read the relevant stories, decisions and acceptance criteria before opening implementation files. For a port, transfer the source vault and record product clarifications there. Follow the [Product Requirements and UX Design process](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47874049).

For UI changes, build the native SwiftUI prototype, verify it on the target iPhone and iPad simulators, capture the PNG baselines and record an independent review before building the web UI. Follow the [SwiftUI Prototyping Skill](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47906817) and the [Framework7 v9 Implementation Standard](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47972369). The web UI uses Framework7 Svelte with its iOS theme ([portfolio decisions](https://gitlab.beluga-sirius.ts.net/flying-dice/nc/neocloud-apps/-/blob/e8377576e75247e8ccbc8c3231704b9379323e9a/design/2026-12-12-portfolio-decisions.md)), which supersedes the Fleet UI Kit. Build the browser bundle with the versions in the lockfile.

## NeoCloud app migration approval

For the [NeoCloud app migration](https://flying-dice.atlassian.net/browse/NEOC-580), prepare each app’s OS 27 SwiftUI prototype and independently reviewed iPhone and iPad baselines. Present one review packet for all 15 product apps, with the requirements, baseline screenshots and open design decisions. Record the product owner’s explicit approval and the approved packet link in NEOC-580 before starting any app implementation in the batch. Independent review establishes readiness for the product owner’s decision. Follow the [Product Requirements and UX Design process](https://flying-dice.atlassian.net/wiki/spaces/NEOC/pages/47874049).

Use GitHub Actions to build and publish release archives. Verify an install on a scratch NeoCloud node with the permissions declared in the app manifest before registering an app in the shared catalog.

## Before you push: run CI locally

Run `bun run ci` before every push. The GitHub workflows call the same `scripts/ci.py`, so it runs exactly what CI runs: cheapest step first, stopping at the first failure. It ends with a “Ran locally” summary: the commit, then each step as pass, FAIL or skipped with the reason. `bun run ci -- --help` lists the flags that run one job or one browser.

- **On Windows**, the host run covers install, build, checks and packaging. Run the Linux browser checks (chromium **and** webkit, as CI does) and the sealed packaging in WSL 2. Use a clone in the Linux file system (`git clone -c core.autocrlf=input <url> ~/src/<repo>`) so files keep LF line endings: a CRLF checkout breaks scripts with `bash\r`. If WSL lacks Playwright’s system libraries and you can’t install them with sudo, run `bun run ci -- --docker`. The browser checks then run in the official Playwright image that `tests/browser/requirements.txt` pins.
- **Push once.** If CI still fails, reproduce the failure locally before you fix it. Don’t debug by pushing.
- **A red push holds the [default app update](#release-updates).** Both `update-vos` and the hourly vos-dev updater require that the tag’s commit is `main` HEAD and that push CI for `release.yml` and `browser.yml` succeeded on it. Svelte apps also need the built release assets. [GitLab dev previews](#dev-previews) deploy independently of GitHub push CI.
- **Declare the CI environment once.** Node is in `.nvmrc`, Python in `.python-version`, browser test packages in `tests/browser/requirements.txt`, and the steps and pinned downloads in `scripts/ci.json`. The workflows keep only triggers, permissions, the matrix, secrets, artifacts and release publishing. `scripts/ci.py` is identical in every NeoCloud app: change it in `neocloud-app-template`, then copy it.
- **Boy-scout.** Process fixes a change runs into, such as a flaky step, a missing pin or a stale instruction, stay in that change.

## Dev previews

GitLab CI builds previews in the shared `dev` namespace and records MR previews with Spotlight. Both preview jobs replace the same deployment and share its data. A feature branch push alone does not start a pipeline.

The [pinned shared component](https://gitlab.beluga-sirius.ts.net/flying-dice/neocloud-common-ci/-/blob/4d99f758f22939eaedc427f5edbcc8e097fce6a0/templates/dev-deploy.yml) in `.gitlab-ci.yml` provides the preview jobs below and both [release jobs](#release-updates). It includes [Barricade 2.3.0](https://gitlab.beluga-sirius.ts.net/flying-dice/neocloud-common-ci/-/blob/4d99f758f22939eaedc427f5edbcc8e097fce6a0/templates/bun-review.yml) for MR review.

- **Automatic preview.** On each same-project merge request (MR), `deploy-dev` builds the current source head and deploys it to `dev~telemetry` on vos-dev.
- **Manual preview.** Open `deploy-dev-manual` in the MR pipeline or use **Build > Pipelines > Run pipeline** on a branch whose `.gitlab-ci.yml` includes the component. Set the job variable `DEV_REF` to a branch, tag or full commit SHA, then run the job. A blank value builds the pipeline head. The selected ref must build and be compatible with the NeoCloud version on vos-dev. This job skips recording.

On the MR, select **View exposed artifact** and then **Spotlight demo**. The recorder opens the [dev Home Screen](https://vos-dev.beluga-sirius.ts.net:8444/apps/apps), selects the app icon and runs `tests/spotlight/demo.ts` from the deployed commit. Keep the walkthrough repeatable and avoid sensitive data and destructive actions. A failed recording can leave the preview live.

## Release updates

When a merge reaches `main`, the shared component runs two jobs in order.

1. `wait-for-release` uses semantic-release to select an unstable `v0.x.x` version. Features and breaking changes advance the minor version. Other changes advance the patch. GitLab creates the tag and mirrors it to GitHub. The job waits for GitHub Actions to publish the archive.
2. `update-vos` asks VOS Ansible to deploy this app in the default namespace immediately. The [same release checks](#before-you-push-run-ci-locally) apply as for the hourly vos-dev updater. The release tag must point to the current `main` commit, with successful push CI for `release.yml` and `browser.yml`.

A manually pushed version tag on GitLab runs the same wait and update with the supplied tag. Setting `DEV_REF` only updates the shared preview.

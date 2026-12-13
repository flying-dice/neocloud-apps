# Working in Apps, the NeoCloud desktop

Apps is the Fleet UIKit desktop: a Home Screen of the registered apps, each opened in a window. Start a product change in the [requirements vault](requirements/index.md); the [README](README.md) explains the layout.

## Before you push: run CI locally

Run `npm run ci` before every push. The GitHub workflows call the same `scripts/ci.py`, so it runs exactly what CI runs: cheapest step first, stopping at the first failure. It ends with a “Ran locally” summary: the commit, then each step as pass, FAIL or skipped with the reason. `npm run ci -- --help` lists the flags that run one job or one browser.

- **On Windows**, the host run covers install, build, checks and packaging. Run the Linux browser checks (chromium **and** webkit, as CI does) and the sealed packaging in WSL 2. Use a clone in the Linux file system (`git clone -c core.autocrlf=input <url> ~/src/<repo>`) so files keep LF line endings: a CRLF checkout breaks scripts with `bash\r`. If WSL lacks Playwright’s system libraries and you can’t install them with sudo, run `npm run ci -- --docker`. The browser checks then run in the official Playwright image that `tests/browser/requirements.txt` pins.
- **Push once.** If CI still fails, reproduce the failure locally before you fix it. Don’t debug by pushing.
- **A red push holds the [default app update](#release-updates).** Both `update-vos` and the hourly vos-dev updater require that the tag’s commit is `main` HEAD and that push CI for `release.yml` succeeded on it. Svelte apps also need the built release assets. [GitLab dev previews](#dev-previews) deploy independently of GitHub push CI.
- **Declare the CI environment once.** Node is in `.nvmrc`, Python in `.python-version`, browser test packages in `tests/browser/requirements.txt`, and the steps and pinned downloads in `scripts/ci.json`. The workflows keep only triggers, permissions, the matrix, secrets, artifacts and release publishing. `scripts/ci.py` is identical in every NeoCloud app: change it in `neocloud-app-template`, then copy it.
- **Boy-scout.** Process fixes a change runs into, such as a flaky step, a missing pin or a stale instruction, stay in that change.

## Dev previews

GitLab CI builds previews in the shared `dev` namespace and records MR previews with Spotlight. Both preview jobs replace the same deployment and share its data. A feature branch push alone does not start a pipeline.

The [pinned shared component](https://gitlab.beluga-sirius.ts.net/flying-dice/neocloud-common-ci/-/blob/3ba7bf9747576aab5939f883d6b6649f8c686201/templates/dev-deploy.yml) in `.gitlab-ci.yml` provides the preview jobs below and both [release jobs](#release-updates). It includes [Barricade 2.2.0](https://gitlab.beluga-sirius.ts.net/flying-dice/neocloud-common-ci/-/blob/3ba7bf9747576aab5939f883d6b6649f8c686201/templates/bun-review.yml) for MR review.

- **Automatic preview.** On each same-project merge request (MR), `deploy-dev` builds the current source head and deploys it to `dev~apps` on vos-dev.
- **Manual preview.** Open `deploy-dev-manual` in the MR pipeline or use **Build > Pipelines > Run pipeline** on a branch whose `.gitlab-ci.yml` includes the component. Set the job variable `DEV_REF` to a branch, tag or full commit SHA, then run the job. A blank value builds the pipeline head. The selected ref must build and be compatible with the NeoCloud version on vos-dev. This job skips recording.

On the MR, select **View exposed artifact** and then **Spotlight demo**. The recorder opens the [dev Home Screen](https://vos-dev.beluga-sirius.ts.net:8444/apps/apps) and runs `tests/spotlight/demo.ts` from the deployed commit. Keep the walkthrough repeatable and avoid sensitive data and destructive actions. A failed recording can leave the preview live.

## Release updates

When a merge reaches `main`, the shared component runs two jobs in order.

1. `wait-for-release` uses semantic-release to select an unstable `v0.x.x` version. Features and breaking changes advance the minor version. Other changes advance the patch. GitLab creates the tag and mirrors it to GitHub. The job waits for GitHub Actions to publish the archive.
2. `update-vos` asks VOS Ansible to deploy this app in the default namespace immediately. The [same release checks](#before-you-push-run-ci-locally) apply as for the hourly vos-dev updater. The release tag must point to the current `main` commit, with successful push CI for `release.yml`. Svelte apps also require built release assets.

A manually pushed version tag on GitLab runs the same wait and update with the supplied tag. Setting `DEV_REF` only updates the shared preview.

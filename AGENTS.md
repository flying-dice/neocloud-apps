# Working in Apps, the NeoCloud desktop

Apps is the Fleet UIKit desktop: a Home Screen of the registered apps, each opened in a window. Start a product change in the [requirements vault](requirements/index.md); the [README](README.md) explains the layout.

## Before you push: run CI locally

Run `npm run ci` before every push. The GitHub workflows call the same `scripts/ci.py`, so it runs exactly what CI runs: cheapest step first, stopping at the first failure. It ends with a “Ran locally” summary: the commit, then each step as pass, FAIL or skipped with the reason. `npm run ci -- --help` lists the flags that run one job or one browser.

- **On Windows**, the host run covers install, build, checks and packaging. Run the Linux browser checks (chromium **and** webkit, as CI does) and the sealed packaging in WSL 2. Use a clone in the Linux file system (`git clone -c core.autocrlf=input <url> ~/src/<repo>`) so files keep LF line endings: a CRLF checkout breaks scripts with `bash\r`. If WSL lacks Playwright’s system libraries and you can’t install them with sudo, run `npm run ci -- --docker`. The browser checks then run in the official Playwright image that `tests/browser/requirements.txt` pins.
- **Push once.** If CI still fails, reproduce the failure locally before you fix it. Don’t debug by pushing.
- **A red push holds the deployment.** The hourly vos-dev updater installs a GitHub release only if the tag’s commit is `main` HEAD and push CI for `release.yml` and `browser.yml` succeeded on it. Svelte apps also need the built release assets. So a red push means the deployment doesn’t update.
- **Declare the CI environment once.** Node is in `.nvmrc`, Python in `.python-version`, browser test packages in `tests/browser/requirements.txt`, and the steps and pinned downloads in `scripts/ci.json`. The workflows keep only triggers, permissions, the matrix, secrets, artifacts and release publishing. `scripts/ci.py` is identical in every NeoCloud app: change it in `neocloud-app-template`, then copy it.
- **Boy-scout.** Process fixes a change runs into, such as a flaky step, a missing pin or a stale instruction, stay in that change.

## Hot-deploy to dev

The `neocloud-common-ci/dev-deploy` component included in `.gitlab-ci.yml` defines `deploy-dev`, `deploy-dev-manual` and `DEV_REF`. Each same-project GitLab MR head builds and deploys directly to this app in the shared `dev` namespace.

On the MR, select **View exposed artifact** and then **Spotlight demo**. The component opens the app from the [dev Home Screen](https://vos-dev.beluga-sirius.ts.net:8444/apps/apps) and runs `tests/spotlight/demo.ts` from the deployed commit. Maintain this repeatable walkthrough when the UI changes. Avoid sensitive data and destructive actions. A failed recording can leave the deployment live. Revisions share dev data.

To rebuild another version, open `deploy-dev-manual` in the MR pipeline, set `DEV_REF` to a branch, tag or full commit SHA and run it. Alternatively, start a pipeline on a branch whose `.gitlab-ci.yml` includes that component and play the manual job. Leave the ref blank to rebuild the pipeline head. A ref must still build and be compatible with the NeoCloud version running on vos-dev. No release or merge is needed. Published version tags request a separate VOS updater run for the default apps.

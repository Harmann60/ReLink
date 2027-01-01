# Download or host ReLink

Choose the **classroom ZIP** under [GitHub Releases](https://github.com/Harmann60/ReLink/releases). Extract the entire folder and open **ReLink.html**. The film stays in its original subfolder. The single HTML asset is a lighter download for the simulator alone. The automatic source archives contain development files.

To verify a download on Linux, place both assets and SHA256SUMS.txt in the same directory, then run `sha256sum -c SHA256SUMS.txt`.

## Run the classroom server with Docker

The [GitHub container package](https://github.com/Harmann60/ReLink/pkgs/container/relink) includes the simulator, voting server, film, guide and FastAPI engine. For a local rehearsal on a Linux amd64 host with Docker, run the following command, then visit http://127.0.0.1:8000.

```sh
docker run --rm -p 127.0.0.1:8000:8000 ghcr.io/harmann60/relink:v0.1.0
```

A private package requires a GitHub account with package read access and an authenticated Docker client. The classroom ZIP is independent of registry access.

To take phone votes, publish port 8000 on the laptop's trusted classroom Wi-Fi interface. Replace the example IP below with the laptop's actual address. Use that same address in the presenter browser so the QR code is reachable from the phones.

```sh
docker run --rm -p 192.168.1.20:8000:8000 ghcr.io/harmann60/relink:v0.1.0
```

Keep the presenter tab open. Stop with Ctrl+C after class. The container runs as a non-root user, uses a local SQLite database and discards it when removed. Do not expose the classroom server to the public internet. See [presentation instructions](PRESENTATION.md) for voting and the offline alternative.

## Build and test locally

Use Python 3.12, Node 24 and the dependencies in requirements.txt and frontend/package-lock.json. Start with an empty release output directory. The packaging tool refuses to overwrite an existing version directory.

```sh
(cd frontend && npm ci && npm test && npm run build)
python -m unittest discover -s tests
python scripts/package_classroom.py
(cd dist/release && sha256sum -c SHA256SUMS.txt)
docker build -f packaging/Dockerfile -t relink:test dist/release/ReLink-v0.1.0
docker run --rm -d --name relink-check -p 127.0.0.1:8086:8000 relink:test
python scripts/check_package.py 8086
docker stop relink-check
```

This test opens an isolated poll, casts one vote and closes the poll. Use a test instance. The packaging script copies an explicit set of runtime files so local settings and voting data stay out of the downloads and Docker build context.

## Rehearse a pull request

A reviewer can run the same classroom exercise as [ReLink review](../.github/workflows/review.yml) without Docker, a deployment or a GitHub token. Use Linux with the project dependencies, Python Playwright and a Chrome or Chromium executable that can play H.264 video and AAC audio. The workflow uses Node 24, Python 3.12, Playwright 1.62.0 and the runner’s Google Chrome.

From the repository root, build the app first. Set `CHROMIUM` to the browser executable on this machine. If Playwright is installed in a separate Python environment, set `PLAYWRIGHT_PYTHON` to that interpreter and run the script with the backend environment active.

```sh
npm --prefix frontend run build
export CHROMIUM="$(command -v google-chrome)"
python -u scripts/check_classroom.py
cmp frontend/dist/index.html ReLink.html
```

The script creates a temporary download folder, checks both SHA-256 entries and extracts the classroom ZIP. A loopback server runs the extracted app with its own SQLite database and ignores shared poll settings. Two isolated browser sessions vote, one changes its vote, and the presenter closes the poll. The rehearsal checks the film pause, captions, comparison and continuation. It also simulates a voting service failure.

The offline checks cover three cases.

- The extracted ZIP plays the film, accepts a hand count and opens the simulator. The guide must load its illustrations with the network disabled.
- The standalone HTML opens without the film. On a phone-sized screen the presenter can skip to a vote and compare repair plans.
- Once the server stops, the extracted app must still pass the workspace, terrain and validation checks. These include map controls, CSV export, an additional closure during playback and the field worksheet.

The generated ZIP, test votes and screenshots stay in a temporary directory. On failure, the last `Running` line names the failing check. To inspect a single offline exercise, set `RELINK_HTML` to the extracted `ReLink.html` path and run `python scripts/check_workspaces.py --offline`, `python scripts/check_validation.py` or `python scripts/check_terrain.py` with the Playwright interpreter.

If `cmp` reports a difference, review the changes and rebuild with the locked dependencies. When the new simulator is intentional, refresh the tracked copy with `cp frontend/dist/index.html ReLink.html`. The workflow also runs `npm --prefix frontend audit --audit-level=high`. Investigate any reported advisories before changing dependencies.

## Publish a subsequent version

Update the frontend and API versions together, add `packaging/vX.Y.Z.md` with the release notes and confirm the tests pass. After review and merge, start **Publish ReLink** from Actions on main. The workflow reads the version from the app, checks for an existing tag, runs both test suites and checks the built container before publishing. It never merges a PR or deploys a website.

The package owner can review access in GitHub Packages settings. Pull requests, pushes and tags do not start a publication. Only an explicit workflow run from main can publish.

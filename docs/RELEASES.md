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

## Publish a subsequent version

Update the frontend and API versions together, add `packaging/vX.Y.Z.md` with the release notes and confirm the tests pass. After review and merge, start **Publish ReLink** from Actions on main. The workflow reads the version from the app, checks for an existing tag, runs both test suites and checks the built container before publishing. It never merges a PR or deploys a website.

The first publication also supports creation of the dedicated branch `publish/relink-v0.1.0` while the packaging changes are under review. The application source for that run is pinned to the merged terrain commit. Subsequent pushes to that branch do not publish. For a new package the owner can review its visibility in GitHub Packages settings.

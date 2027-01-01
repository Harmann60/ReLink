# Present ReLink in class

The **Present** button on the Kalpa opening screen launches the film and a two-road vote. The simulator uses illustrative populations and road closures. This exercise cannot direct an emergency response.

## A rehearsal without internet

In the classroom download, extract the entire folder and open **ReLink.html** in a desktop browser. Leave the film in its original subfolder. In a source checkout, build the frontend first to assemble the video. If you only have the standalone HTML, select the original MP4 when prompted or skip to the vote.

1. Open **Present**, enter fullscreen and press play if needed. Sound and English captions are available through the video controls. Reduced motion leaves the opening paused. **Skip to vote** also works without a video.
2. At about 42 seconds the film pauses before the explanation. Ask which road should reopen first. Give the audience time to choose. With **Show of hands**, enter the two counts or use the plus and minus controls.
3. Select **Compare plans**. At hour three the maps show how many people have regained hospital access. Move the shared clock to hours five, eight and twelve to see how both schedules unfold.
4. Choose **Continue film** for the explanation. **Open simulator** starts the Kalpa snowfall scenario in **3D terrain**. Choose **Follow C1** and press Play to [replay the first three hours](TERRAIN.md). **New vote** starts a fresh count. **Exit** returns home.

## Phone voting on one Wi-Fi network

Use a trusted classroom network or laptop hotspot that allows devices to communicate. Test from another device before the presentation. This setup needs no external database or internet during the talk.

The classroom download already includes the built website. For a GitHub checkout only, build it once with Node 22 or newer.

```sh
cd frontend
npm ci
npm run build
cd ..
```

From the project or extracted classroom folder, prepare the Python environment before going offline. The following commands are for Linux with Python 3.12.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m backend.present
```

On subsequent runs only the last command is needed. The launcher serves the app on local network interfaces until you press Ctrl+C. On the laptop, open the printed address that matches its Wi-Fi IP. If no address is printed, use the network adapter's IPv4 address with port 8000. A file URL, localhost or 127.0.0.1 starts the hand count because phones cannot reach the laptop through those addresses.

Open **Present**. After the pause, each voter scans the code and taps a road. The presenter can also open or copy the QR link. Voters may change their choice. Only the total appears until the presenter selects **Close & compare**. Leave the presenter tab open. A refresh drops the presenter control key. An abandoned room expires after 30 minutes.

If Wi-Fi fails, **Use a show of hands** starts a separate tally from zero. Count everybody again. Phone and hand votes are kept separate to avoid double counting. If the server is unavailable at the start, the presentation switches to a hand count automatically.

## What the numbers mean

The first-road vote asks for a preference. It does not define a complete schedule. The two maps compare **Shortest first** and **ReLink** using the same four simulated closures and one snowplough.

| Snow exercise | Shortest first | ReLink |
| --- | ---: | ---: |
| First job | Chungling road | Peo town road |
| People reconnected at hour 3 | 0 | 3,400 |
| Reckong Peo regains access | Hour 8 | Hour 3 |
| All four repairs complete | Hour 12 | Hour 12 |

The shortest repair leaves the Chini approach blocked. The timeline shows why clearing one road can still leave people without a hospital route. Shortest first breaks equal-duration ties by road index. The separate first-road challenge optimises the remaining jobs after a single choice and can give different results.

The introductory model assumes the machine can start at any blocked road and excludes travel, inspection and rest. **Guided exercise** and **Operations** require an open approach from the depot. Only Chini approach and Peo town road can start there. The first Peo job takes 3 h 12 min in Operations.

## Hosting and privacy

- The server creates a random room and a separate presenter key. The QR link contains just the room ID. Browsers use a random room-specific ID stored locally so a revised ballot replaces the previous one. Clearing storage or changing browsers allows another vote. This is an informal classroom poll.
- The local server stores votes in SQLite under `~/.relink/polls.sqlite3`. Override the file with `RELINK_POLLS_DB`. Rooms stop accepting reads and writes after 30 minutes. Expired records are removed on the next successful write. Each room accepts up to 500 distinct IDs. The app asks for no names or email addresses.
- For a shared serverless deployment, configure `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` on the server only, using an authorised Redis REST database with GET, SET and EVAL support. These variables are optional for local use. Vercel without shared storage uses a hand count. A protected preview also requires access for every voter. No service is provisioned by this repository.
- Hosted voting uses a 30-minute database expiry and checks for concurrent updates before saving. The presenter polls roughly every two seconds and each phone every four seconds while open. Usage can incur charges. Limit access and configure rate limits before public use.
- The uploaded film is served on demand. Four repository parts reassemble without re-encoding during `npm run dev` and `npm run build`. Assembly verifies the original SHA-256. If you change the film, update the parts, digest, pause time, captions and timing tests together.
- The background is Carlos Adampol Galindo’s [Kalpa](https://commons.wikimedia.org/wiki/File:Kalpa_(8512894537).jpg), CC BY-SA 2.0. The map uses [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) corridor geometry, ODbL.

## Verification

Run `python -m unittest discover -s tests` at the project root and `npm test` inside frontend. After building, copy `frontend/dist/index.html` to `ReLink.html`. Start the FastAPI service locally. With Playwright and a video-capable Chromium available, run `python scripts/check_presentation.py`. Set `CHROMIUM` to the executable path and `PORT` if different from 8000. The test uses separate browser contexts, checks the playback cue, closed and revised ballots, unavailable storage, offline fallback and simulator controls. A browser test does not establish whether a particular classroom Wi-Fi permits device-to-device traffic.

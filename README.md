# LapDeltaLab

[Open the interactive demo](https://salmankm9202.github.io/LapDeltaLab.html) · [Frontend source](app.jsx) · [Portfolio](https://salmankm9202.github.io/)

## React 19 workspace

Move the sector slider to inspect time gained or lost and the cumulative difference at each split. Compare runs with different sector counts. The hosted demo uses three precomputed synthetic reports. Start the local API at the root URL for custom CSV analysis and SQLite persistence.

The compiled interface is included for immediate use. To change the UI, edit `app.jsx` and `styles.css`, then rebuild with Node.js 24 and npm.

```sh
npm ci
npm run build
```

The build embeds dependencies and the sample data into `index.html`. This keeps the interface usable offline. The React components render from local state and derived metrics.

**Where does a simulated lap lose time?**

Compare two laps with different sample rates. Split the route into equal distances, locate each boundary by binary search and linearly interpolate elapsed time between adjacent observations. Subtract reference sector duration from candidate sector duration.

![Dashboard with synthetic results](preview.png)

## Reproduce the example

Use Linux, .NET 10 SDK and Python 3.12 with venv. The Python executable must be available as `python3` or configured using the PYTHON environment variable.

```bash
python3 -m venv .venv
source .venv/bin/activate
python3 -m unittest -v
dotnet run --urls http://127.0.0.1:5080
```

Open [localhost:5080](http://127.0.0.1:5080) and select **Run analysis**. Leave the file input empty to use the [synthetic example](sample.csv).

With **Equal sectors = 8**, expect **Delta (ms) = 719**. Change from 8 to 16 sectors. The total delta stays +719 ms while the chart localizes time loss more precisely.

## Input contract

CSV header: `lap,distance_m,time_ms`

Use reference and candidate labels. Each lap starts at 0 m and 0 ms with strictly increasing distance and integer time, and both must finish at exactly the same distance. Input must already share a track origin. Sparse sampling can hide variation between observations. Each upload supports up to 10,000 data rows and 500 KB. Settings range from 2 to 24.

## Architecture

The ASP.NET Core API checks requests, passes JSON on standard input to a short-lived Python worker, and stores successful results in SQLite using parameterized queries. Two workers can run concurrently, with a 30-second limit per request. The browser renders the report, filters rows locally and downloads JSON.

| Endpoint | Result |
| --- | --- |
| POST /api/analyze | JSON body with csv string and numeric setting. Returns 201 and the report ID. |
| GET /api/reports | Latest 30 report IDs with UTC times and settings |
| GET /api/reports/1 | Metrics, plot data and detailed rows |
| GET /api/reports/1?download=true | JSON attachment |

```bash
python3 -c 'import json; print(json.dumps(dict(csv=open("sample.csv").read(), setting=8)))' | \
  curl -i -H 'Content-Type: application/json' --data-binary @- http://127.0.0.1:5080/api/analyze
```

The app is for local use. There is no authentication. Use non-sensitive inputs and keep it bound to loopback. Reports persist in `reports.db` until removed. Set REPORT_DB to change the path.

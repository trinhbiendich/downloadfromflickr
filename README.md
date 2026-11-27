# Download from Flickr

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Flickr API](https://img.shields.io/badge/API-Flickr-FF0084?logo=flickr&logoColor=white)](https://www.flickr.com/services/api/)
[![Shell](https://img.shields.io/badge/Shell-wget-4EAA25?logo=gnubash&logoColor=white)](https://www.gnu.org/software/wget/)

A Node.js CLI utility for bulk-exporting and downloading the highest-resolution photos from Flickr user photostreams via the Flickr API. It authenticates with Flickr OAuth, paginates through a user's photos, resolves each photo's largest available size URL, and generates ready-to-run `wget` shell scripts and URL lists.

> **Legacy Archive:** The original legacy version of this repository (using `flickrapi` / `request`) is archived under release [`v0.1.0-legacy`](https://github.com/trinhbiendich/downloadfromflickr/releases/tag/v0.1.0-legacy).

## Key Features

- **Flickr OAuth & Token Caching**: Authenticates via `flickr-sdk` (OAuth 1.0 out-of-band flow) and persists monthly credentials (`api_key`, `secret`, `user_id`, `access_token`, `access_token_secret`) to `auth/<yyyy-mm>.json` for reuse.
- **Full-Resolution Photo Discovery**: Paginates through a user's photostream (`flickr.people.getPhotos`, 100 items per page) and queries `flickr.photos.getSizes` to select the largest available image size.
- **Batch `wget` Script & URL List Export**: Appends download commands to `bash/<userId>.sh` and raw image URLs to `bash/<userId>.txt`, automatically preparing `datas/<userId>/` as the output folder.
- **Deduplication & Resume Support**: Tracks processed photo IDs as marker files inside `photoids/` so previously processed photos are skipped on subsequent runs.
- **Interactive Multi-User Prompting**: Prompts for the next Flickr `userId` via stdin after finishing all pages for the current user.
- **Automatic Retry & File-Based Pause**: Retries failed Flickr API requests automatically and pauses pagination when a `pause` file exists in the repository root.

## Tech Stack

- **Runtime**: Node.js 18+ (JavaScript)
- **Flickr Integration**: `flickr-sdk` (OAuth 1.0 authentication, `flickr.people.getPhotos`, `flickr.photos.getSizes`)
- **Utilities**: Node.js built-in modules (`fetch`, `node:fs`, `node:path`, `node:readline`, `URL`)
- **Batch Downloading**: Bash / `wget`

## Project Structure

```text
downloadfromflickr/
├── index.js          # Main Node.js script for Flickr API traversal and script generation
├── package.json      # Node.js package manifest and dependencies
├── auth/             # Cached Flickr OAuth token files (auth/<yyyy-mm>.json)
├── bash/             # Generated per-user wget scripts (<userId>.sh) and URL lists (<userId>.txt)
├── datas/            # Target directory for downloaded images (datas/<userId>/)
├── photoids/         # Marker files for already-processed Flickr photo IDs
├── LICENSE           # MIT License
└── README.md         # Project documentation
```

## Prerequisites

- [Node.js](https://nodejs.org/) 18+ and `npm`
- A Flickr API key and secret — register an app at [https://www.flickr.com/services/apps/by/me](https://www.flickr.com/services/apps/by/me)
- `wget` and Bash (to execute the generated download scripts in `bash/`)

## Getting Started

### 1. Clone and Install Dependencies

```bash
git clone https://github.com/trinhbiendich/downloadfromflickr.git
cd downloadfromflickr
npm install
```

### 2. Configure Flickr Credentials and Target User

Set `FLICKR_API_KEY` and `FLICKR_API_SECRET` environment variables (or edit `index.js` directly) and configure the target Flickr `userId` (NSID or username):

```bash
export FLICKR_API_KEY="YOUR_FLICKR_API_KEY"
export FLICKR_API_SECRET="YOUR_FLICKR_API_SECRET"
```

You can also adjust `userId`, `pageStart` (default `1`), and `perPage` (default `100`) in `index.js` if needed.

### 3. Run the Exporter

```bash
node index.js
```

- On the first run of a given month (when `auth/<yyyy-mm>.json` does not yet exist), `flickr-sdk` prints a Flickr OAuth authorization URL, prompts for the verifier code, and saves the resulting access token to `auth/<yyyy-mm>.json`.
- As photos are discovered, the script writes:
  - `bash/<userId>.sh` — `wget` commands saving each image into `../datas/<userId>/`
  - `bash/<userId>.txt` — plain list of resolved image URLs
  - `photoids/<photo_id>` — empty marker files to avoid reprocessing the same photo
- When all pages for the current user are complete, the CLI prompts `The name to download? :` so you can enter another Flickr `userId`.

### 4. Download the Exported Photos

Run the generated script from inside the `bash/` directory so relative output paths (`../datas/<userId>/`) resolve correctly:

```bash
cd bash
bash <userId>.sh
```

> **Tip:** To temporarily pause pagination while `index.js` is running, create an empty file named `pause` in the repository root (`touch pause`), and remove it (`rm pause`) to resume.

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

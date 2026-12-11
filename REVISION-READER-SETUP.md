# Project Henry document conversion service

Project Henry's Pages Function calls a separately hosted Gotenberg service. Gotenberg runs LibreOffice in Docker and converts supported office, text, image and OpenDocument files to PDF. PDF.js displays the resulting PDF inside `revision-reader.html`.

## 1. Requirements

- A small Linux server/VPS with Docker Engine and the Docker Compose plugin.
- A DNS name pointing to that server, for example `convert.example.com`.
- Ports 80 and 443 reachable from the internet. Gotenberg's port 3000 is **not** published publicly; Caddy protects it with HTTPS and Basic Authentication.

Cloudflare Pages itself cannot run the Docker/LibreOffice conversion engine.

## 2. Prepare the conversion host

Copy `docker-compose.gotenberg.yml` and `Caddyfile.gotenberg` to a directory on the server. Create a `.env` file in that directory:

```dotenv
GOTENBERG_DOMAIN=convert.example.com
GOTENBERG_USERNAME=henry
GOTENBERG_PASSWORD_HASH=REPLACE_WITH_CADDY_HASH
```

Generate a Caddy password hash (replace the example password with a strong unique password):

```bash
docker run --rm caddy:2 caddy hash-password --plaintext 'YOUR_STRONG_PASSWORD'
```

Put the generated hash in `GOTENBERG_PASSWORD_HASH`. Start the service:

```bash
docker compose -f docker-compose.gotenberg.yml up -d
```

Caddy obtains and renews the HTTPS certificate automatically after DNS points to the server. Do not expose port 3000 directly.

## 3. Configure Cloudflare Pages

In Cloudflare Dashboard → Workers & Pages → projecthenry → Settings → Variables and Secrets, add these variables for both Preview and Production:

- `GOTENBERG_URL`: `https://convert.example.com` (your actual hostname, without a trailing slash).
- `GOTENBERG_AUTH`: Base64 encoding of `username:password` (the plain password, not the Caddy hash).

PowerShell can generate the value:

```powershell
[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes("henry:YOUR_STRONG_PASSWORD"))
```

Store `GOTENBERG_AUTH` as a secret. Do not put credentials in HTML, JavaScript, Git, or a public configuration file. Redeploy Pages after adding the variables.

## 4. Reader behavior

- PDF files are streamed directly from the existing R2 object.
- Other supported formats are fetched from the existing R2 object and posted to Gotenberg; the resulting PDF is streamed back to the in-page PDF.js reader.
- The original file in R2 and all D1 records remain unchanged.
- Conversion is performed when a reader opens a file; this initial implementation does not persist converted copies.
- The conversion endpoint currently limits source files to 35 MB and allows up to 120 seconds for conversion.

Gotenberg supports a wide range of formats, but no converter can guarantee perfect fidelity for every file. Password-protected files, damaged files, unusual fonts and unsupported formats may fail or render differently.

## 5. Test

After the service and Pages variables are configured, open the Revision Library and test at least one PDF, DOCX, XLSX, PPTX, ODT and image file. Check page count, tables, images and orientation before treating the reader as ready for general use.

## Upstream projects

- Gotenberg: https://gotenberg.dev/ and https://github.com/gotenberg/gotenberg
- PDF.js: https://mozilla.github.io/pdf.js/ and https://github.com/mozilla/pdf.js

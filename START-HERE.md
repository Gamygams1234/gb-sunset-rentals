# Sunset Luxury Rentals · Private demo

Extract the ZIP first. Run commands from the folder containing package.json. Use only sample information. Anyone who can open this demo can choose the owner role. Keep it private.

## Run on your computer

Install Node.js 24 with npm. In PowerShell run

    npm.cmd ci
    npm.cmd run build
    npm.cmd start -- -H 127.0.0.1 -p 3003

Open http://127.0.0.1:3003/admin and select Open as owner, then Load sample rentals. Visit http://127.0.0.1:3003/ for the customer view. Stop with Ctrl+C. The guide in DEMO.md uses port 3002. Substitute 3003 when using these instructions.

## Deploy privately to a Linux server

Use a server with Docker Compose and SSH access. Copy the extracted folder there and run in that folder

    docker compose up -d --build
    docker compose logs --tail=50 sunset

On your own computer replace user@server with your SSH destination and run

    ssh -N -L 127.0.0.1:3003:127.0.0.1:3002 user@server

Keep the tunnel open and use the same 3003 links above. The server port is bound to loopback. Do not expose the container through a public proxy. Run docker compose down on the server to stop it. The named volume retains demo data. Keep one instance only.

## Limits

Admin and form submissions require a localhost or loopback browser origin. This is a server-rendered Next.js demo with local file storage, simulated payments, mock mileage and no email delivery. It is unsuitable for public customers, static hosting or ephemeral serverless filesystems. Public launch requires real authentication, authorization, durable transactional storage, trusted HTTPS origin configuration and verified integrations.

No local customer records, sessions, uploaded media or private links are bundled. The sample loader creates fresh fictional records. See DEMO.md for the walkthrough.


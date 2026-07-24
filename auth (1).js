# Copy this file to .env and fill in real values. Never commit .env itself.

PORT=4000

# Generate a strong random secret, e.g.: openssl rand -base64 48
JWT_SECRET=replace-this-with-a-long-random-string

# Access token lifetime
JWT_EXPIRES_IN=7d

# Comma-separated list of allowed frontend origins (your GitHub Pages /
# custom domain URL once deployed). Example:
# CORS_ORIGIN=https://yourdomain.com,https://your-username.github.io
CORS_ORIGIN=http://localhost:5500

# SQLite file path (created automatically on first run)
DB_PATH=./data/app.db

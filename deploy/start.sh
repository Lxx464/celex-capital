#!/bin/sh
# Start the Node.js feedback server in the background
node /app/server/index.js &

# Start Nginx in the foreground
nginx -g "daemon off;"

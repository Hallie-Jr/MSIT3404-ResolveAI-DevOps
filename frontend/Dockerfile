# ==========================================
# ResolveAI Frontend Container
# ==========================================

# Use the lightweight official Nginx image
FROM nginx:alpine

# Copy the application files
COPY index.html /usr/share/nginx/html/index.html

COPY style.css /usr/share/nginx/html/style.css

COPY script.js /usr/share/nginx/html/script.js

# Copy the reverse proxy configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Document the web server port
EXPOSE 80

# Monitor the frontend web server
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1/health || exit 1

# Start Nginx
CMD ["nginx", "-g", "daemon off;"]

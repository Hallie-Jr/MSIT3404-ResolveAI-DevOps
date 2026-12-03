# Use the official lightweight Nginx image
FROM nginx:alpine

# Copy the frontend HTML file
COPY index.html /usr/share/nginx/html/index.html

# Copy the frontend CSS file
COPY style.css /usr/share/nginx/html/style.css

# Copy the frontend JavaScript file
COPY script.js /usr/share/nginx/html/script.js

# Copy our custom Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Document the web server port
EXPOSE 80

# Start Nginx in the foreground
CMD ["nginx", "-g", "daemon off;"]

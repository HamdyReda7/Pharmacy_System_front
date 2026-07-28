# Pharmacy Web Application

This repository contains the frontend codebase for the Pharmacy application built with Vite and React.

## Environment Configuration

To run the application, you need to configure the API base URL.

### Setting Up Environment Variables

1. **Create the `.env` file:**
   Copy the example file to create your environment variables file:
   ```bash
   cp .env.example .env
   ```

2. **Add `VITE_API_URL`:**
   Open the `.env` file and set the `VITE_API_URL` variable to your API server URL:
   ```env
   VITE_API_URL=http://10.73.153.40:8000/api
   ```

3. **Restart the Vite Server:**
   After creating or changing the `.env` file, make sure to restart your local development server for the configuration to take effect:
   ```bash
   # Stop the running server (Ctrl+C) and run:
   npm run dev
   ```

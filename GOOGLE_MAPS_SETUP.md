# Google Maps API Setup Guide

This guide will help you set up Google Maps API for the Transport Location Picker feature.

## Step 1: Get a Google Maps API Key

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Navigate to **APIs & Services** > **Credentials**
4. Click **Create Credentials** > **API Key**
5. Copy your API key (you'll need it in Step 3)

## Step 2: Enable Required APIs

You need to enable these APIs in Google Cloud Console:

1. Go to **APIs & Services** > **Library**
2. Search for and enable each of these APIs:
   - ✅ **Maps JavaScript API** (for displaying maps)
   - ✅ **Places API** (for location search/autocomplete)
   - ✅ **Geocoding API** (for converting coordinates to addresses)

> **Important**: Make sure you enable **Places API** (not "Places API (New)" - that's a different API). The error you're seeing suggests the Places API might not be enabled.

## Step 3: Add API Key to Environment Variables

Create or edit your `.env.local` file in the project root:

```bash
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_api_key_here
```

**Important Notes:**

- The variable name must be exactly: `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`
- The `NEXT_PUBLIC_` prefix is required for Next.js to expose it to the browser
- Replace `your_api_key_here` with your actual API key from Step 1
- Never commit `.env.local` to git (it should already be in `.gitignore`)

## Step 4: Restart Your Development Server

After adding the environment variable, restart your Next.js dev server:

```bash
# Stop the current server (Ctrl+C)
# Then restart:
npm run dev
# or
pnpm dev
```

## Step 5: (Optional) Restrict Your API Key

For production, you should restrict your API key:

1. Go to **APIs & Services** > **Credentials**
2. Click on your API key
3. Under **Application restrictions**, select:
   - **HTTP referrers (web sites)** for web apps
   - Add your domain (e.g., `yourdomain.com/*`)
4. Under **API restrictions**, select:
   - **Restrict key**
   - Select only: Maps JavaScript API, Places API, Geocoding API
5. Click **Save**

## Troubleshooting

### Error: "REQUEST_DENIED: The application is not allowed to use the Place Service"

**Solution**:

- Make sure **Places API** is enabled (not just Maps JavaScript API)
- Check that your API key has access to Places API
- Verify the API key is correct in `.env.local`

### Error: "You're calling a legacy API"

**Solution**:

- This usually means Places API is not enabled
- Enable **Places API** (not "Places API (New)")
- Make sure you're using the correct API key

### Error: "Google Maps API key not configured"

**Solution**:

- Check that `.env.local` exists in the project root
- Verify the variable name is exactly `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`
- Restart your dev server after adding the variable

### Map doesn't load

**Solution**:

- Check browser console for specific errors
- Verify Maps JavaScript API is enabled
- Check that your API key has billing enabled (Google requires billing for Maps API)

## Cost Information

Google Maps Platform uses a pay-as-you-go pricing model:

- **Maps JavaScript API**: Free tier includes 28,000 map loads per month
- **Places API**: Free tier includes $200 credit per month
- **Geocoding API**: Free tier includes $200 credit per month

For most school management systems, the free tier should be sufficient. Monitor your usage in Google Cloud Console.

## Testing

After setup, test the location picker:

1. Go to Transport page
2. Click "Add Route"
3. Add a stop
4. Try searching for a location in the location picker
5. Try clicking on the map to set a location
6. Verify the address and coordinates are saved correctly


# MahaTour

A responsive Maharashtra travel guide built with React and Vite. Discover destinations, search by place or travel mood, save a wishlist, explore an OpenStreetMap map, check live weather, browse a photo gallery, and save a lightweight trip plan.

## Preview and links

- Live demo: https://khushi-singh-dev.github.io/MahaTour/
- Repository: https://github.com/khushi-singh-dev/MahaTour/

![MahaTour preview](images/1st_rank_website.jpg)

## Run locally

```bash
npm install
npm run dev
```

## Fresh Unsplash gallery (optional)

The gallery includes curated photos by default. To enable live Unsplash search, deploy to Vercel and add `UNSPLASH_ACCESS_KEY` to the project environment variables. The key is used only by the `/api/photos` Vercel Function and is never sent to the browser. Restart the local development server after adding environment variables; use `vercel dev` to run the Vercel Function locally.

Live weather comes from Open-Meteo and map tiles from OpenStreetMap; neither needs an API key. Saved destinations, trip details, and the demo note form are stored in the current browser's local storage. The note form does not send information to a server.

## Build

```bash
npm run build
```

## Stack

- React, Vite, and Framer Motion
- Lucide React icons
- React Leaflet and OpenStreetMap
- Open-Meteo weather API
- Optional Unsplash API via a Vercel Function
- Browser local storage for saved places and trip details

## Author

Khushi Singh · [GitHub](https://github.com/khushi-singh-dev) · [LinkedIn](https://linkedin.com/in/khushi-singh-68294028b)

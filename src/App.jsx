import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowDown, ArrowRight, ArrowUpRight, Bookmark, CalendarDays, Check,
  ChevronDown, ChevronLeft, ChevronRight, Compass, Dices, Heart, Image, Leaf,
  LogOut, MapPin, Menu, Palette, Search, SlidersHorizontal, Sparkles, Sun,
  Waves, X, Mountain, Landmark, CloudSun, UserRound,
} from "lucide-react";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { activities, categories, destinations, mapPlaces, themes } from "./data.js";

const imageUrl = (id, width = 900) =>
  id.startsWith("photo-") ? `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85` : id;

const categoryIcons = { Mountain, Waves, Landmark, Compass };
const themeIds = themes.map((theme) => theme.id);

function readTheme() {
  try {
    const theme = localStorage.getItem("mahatour-theme");
    return themeIds.includes(theme) ? theme : "emerald";
  } catch (error) {
    console.error("Could not read the saved theme from this browser.", error);
    return "emerald";
  }
}

function readProfile() {
  try {
    const profile = JSON.parse(localStorage.getItem("mahatour-profile") || "null");
    return profile && typeof profile.name === "string" ? profile : null;
  } catch (error) {
    console.error("Could not read the local profile from this browser.", error);
    return null;
  }
}

function readSavedPlaces() {
  try {
    const saved = JSON.parse(localStorage.getItem("mahatour-wishlist") || "[]");
    return Array.isArray(saved) ? saved.filter((id) => destinations.some((place) => place.id === id)) : [];
  } catch (error) {
    console.error("Could not read the saved places from this browser.", error);
    return [];
  }
}

function Navigation({ savedCount, user, onSearchClick, onProfileClick }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);
  return (
    <header className="site-header">
      <a className="brand" href="#home" onClick={closeMenu} aria-label="MahaTour home">
        <span className="brand-mark"><Compass size={20} strokeWidth={2.2} /></span>
        <span>Maha<span className="brand-accent">Tour</span></span>
      </a>
      <nav className={menuOpen ? "main-nav is-open" : "main-nav"} aria-label="Main navigation">
        <a href="#destinations" onClick={closeMenu}>Discover</a>
        <a href="#experiences" onClick={closeMenu}>Experiences</a>
        <a href="#map" onClick={closeMenu}>Explore map</a>
        <a href="#plan" onClick={closeMenu}>Plan a trip</a>
        <button className="nav-saved" onClick={() => { setSavedOpen(!savedOpen); closeMenu(); }} aria-expanded={savedOpen}>
          <Heart size={16} /> Saved <span className="saved-count">{savedCount}</span>
        </button>
      </nav>
      <div className="header-actions">
        <button className="nav-search icon-button" onClick={onSearchClick} aria-label="Search destinations"><Search size={19} /></button>
        <button className="account-button" onClick={onProfileClick}>
          <UserRound size={17} /><span>{user ? <>Welcome, <strong>{user.name}</strong></> : "Sign in"}</span>
        </button>
      </div>
      <button className="menu-toggle icon-button" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen}>
        {menuOpen ? <X size={21} /> : <Menu size={21} />}
      </button>
      {savedOpen && <SavedPanel onClose={() => setSavedOpen(false)} />}
    </header>
  );
}

function SavedPanel({ onClose }) {
  const saved = readSavedPlaces().map((id) => destinations.find((place) => place.id === id));
  return (
    <div className="saved-panel">
      <div className="saved-panel-heading"><strong>Your saved places</strong><button className="icon-button" onClick={onClose} aria-label="Close saved places"><X size={17} /></button></div>
      {saved.length ? saved.map((place) => (
        <a className="saved-place" href="#destinations" key={place.id} onClick={onClose}>
          <img src={imageUrl(place.image, 120)} alt="" /><span>{place.name}<small>{place.region}</small></span><ArrowRight size={15} />
        </a>
      )) : <p className="empty-saved">Your next favourite place belongs here. Tap a heart to save it.</p>}
    </div>
  );
}

function ThemeSwitcher({ theme, onChange }) {
  const [open, setOpen] = useState(false);
  const activeTheme = themes.find((item) => item.id === theme) || themes[0];
  return (
    <div className="theme-switcher">
      {open && <div className="theme-panel" role="dialog" aria-label="Choose a color theme">
        <div className="theme-panel-heading"><span><small>MAKE IT YOURS</small><strong>Choose a palette</strong></span><button className="icon-button" onClick={() => setOpen(false)} aria-label="Close theme picker"><X size={16} /></button></div>
        {themes.map((item) => <button key={item.id} className="theme-option" aria-pressed={theme === item.id} onClick={() => { onChange(item.id); setOpen(false); }}>
          <span className="theme-swatches">{item.colors.map((color) => <i key={color} style={{ backgroundColor: color }} />)}</span><span>{item.name}</span>{theme === item.id && <Check size={15} />}
        </button>)}
      </div>}
      <button className="theme-fab" onClick={() => setOpen(!open)} aria-label={`Change theme, currently ${activeTheme.name}`} aria-expanded={open}><Palette size={17} /><span>Theme</span></button>
    </div>
  );
}

function ProfileDialog({ onClose, user, onSignIn, onSignOut }) {
  const [message, setMessage] = useState("");
  function submitProfile(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const profile = { name: String(form.get("name")).trim(), email: String(form.get("email")).trim() };
    if (profile.name.length < 2) {
      setMessage("Please enter at least two characters for your name.");
      return;
    }
    try {
      onSignIn(profile);
    } catch (error) {
      console.error("Could not save the local profile.", error);
      setMessage("Your profile could not be saved in this browser.");
    }
  }
  function signOut() {
    try {
      onSignOut();
    } catch (error) {
      console.error("Could not remove the local profile.", error);
      setMessage("Your profile could not be removed from this browser.");
    }
  }
  useEffect(() => {
    const closeOnEscape = (event) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);
  return (
    <div className="modal-backdrop profile-backdrop" onClick={onClose}>
      <section className="profile-dialog" role="dialog" aria-modal="true" aria-labelledby="profile-title" onClick={(event) => event.stopPropagation()}>
        <button className="modal-close icon-button" onClick={onClose} aria-label="Close profile"><X size={19} /></button>
        <span className="profile-dialog-icon"><UserRound size={22} /></span>
        {user ? <>
          <div className="eyebrow"><span className="eyebrow-line" /> YOUR LITTLE CORNER</div>
          <h2 id="profile-title">Welcome back,<br /><span>{user.name}.</span></h2>
          <p>Your demo profile is saved on this device. Sign-in is not connected to an account service.</p>
          <button className="profile-signout" onClick={signOut}><LogOut size={15} /> Sign out on this device</button>
        </> : <>
          <div className="eyebrow"><span className="eyebrow-line" /> MAKE YOURSELF AT HOME</div>
          <h2 id="profile-title">A familiar face<br /><span>for the journey.</span></h2>
          <p>Save a local demo profile and we’ll greet you next time on this device.</p>
          <form className="profile-form" onSubmit={submitProfile}>
            <label>Your name<input name="name" autoComplete="name" minLength={2} required placeholder="What should we call you?" /></label>
            <label>Email address<input name="email" type="email" autoComplete="email" required placeholder="you@example.com" /></label>
            {message && <p className="profile-message" role="alert">{message}</p>}
            <button className="button-primary" type="submit">Continue <ArrowRight size={16} /></button>
          </form>
          <small className="profile-disclaimer">Demo profile only · stored in this browser · no password or account is created.</small>
        </>}
        {user && message && <p className="profile-message" role="alert">{message}</p>}
      </section>
    </div>
  );
}

function Hero({ onSurprise }) {
  return (
    <section className="hero" id="home">
      <img className="hero-backdrop" src="https://images.unsplash.com/photo-1500375592092-40eb2168fd21?auto=format&fit=crop&w=2400&q=90" alt="" fetchPriority="high" />
      <div className="hero-shade" />
      <div className="hero-content section-shell">
        <div className="hero-copy">
          <div className="hero-eyebrow"><span className="eyebrow-line" /> A MILLION WAYS TO FEEL AWAY</div>
          <h1>Come find<br />your <span>wild.</span></h1>
          <p>One state. A thousand little worlds. Find the Maharashtra that feels like it was waiting for you.</p>
          <div className="hero-actions">
            <a className="button-primary" href="#destinations">Find your somewhere <ArrowRight size={17} /></a>
            <button className="button-text hero-surprise" onClick={onSurprise}><Dices size={17} /> Surprise me</button>
          </div>
          <div className="hero-proof"><div className="avatar-stack"><span>✦</span><span>✺</span><span>◉</span></div><span><strong>Slow down.</strong> The good stuff is out there.</span></div>
        </div>
        <motion.a className="hero-floating-card" href="#trending" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}>
          <span className="hero-card-icon"><Sparkles size={18} /></span>
          <span><small>YOUR NEXT GREAT ESCAPE</small><strong>It’s closer than you think.</strong></span>
          <ArrowUpRight size={18} />
        </motion.a>
      </div>
      <div className="hero-caption"><span><MapPin size={14} /> Maharashtra, India · A thousand little worlds</span><span>TAKE THE SCENIC ROUTE</span></div>
      <a href="#destinations" className="scroll-cue"><span />SCROLL TO WANDER <ArrowDown size={12} /></a>
    </section>
  );
}

function DestinationCard({ place, saved, onToggle, onSelect }) {
  return (
    <article className="destination-card">
      <button className="card-image-button" onClick={() => onSelect(place)} aria-label={`View details for ${place.name}`}>
        <img src={imageUrl(place.image)} alt={`${place.name}, ${place.region}`} loading="lazy" />
        <span className="card-tag">{place.tag}</span>
      </button>
      <button className={`wishlist-button ${saved ? "is-saved" : ""}`} onClick={() => onToggle(place.id)} aria-label={saved ? `Remove ${place.name} from saved places` : `Save ${place.name}`}>
        <Heart size={18} fill={saved ? "currentColor" : "none"} />
      </button>
      <div className="card-content">
        <div className="card-location"><MapPin size={13} /> {place.region}</div>
        <button className="card-title" onClick={() => onSelect(place)}>{place.name}<ArrowUpRight size={16} /></button>
        <p>{place.description}</p>
        <div className="card-bottom"><span>{place.category}</span><button onClick={() => onSelect(place)}>Explore <ArrowRight size={14} /></button></div>
      </div>
    </article>
  );
}

function Destinations({ saved, onToggle, onSelect, category, onCategoryChange }) {
  const [query, setQuery] = useState("");
  const [showSaved, setShowSaved] = useState(false);
  const filtered = useMemo(() => destinations.filter((place) => {
    const matchesCategory = category === "All places" || place.category === category;
    const text = [place.name, place.region, place.category, place.tag, place.description, place.bestFor, ...place.highlights].join(" ").toLowerCase();
    const matchesQuery = text.includes(query.trim().toLowerCase());
    return matchesCategory && matchesQuery && (!showSaved || saved.includes(place.id));
  }), [category, query, saved, showSaved]);

  return (
    <section className="destinations-section section-shell section-pad" id="destinations">
      <div className="section-heading">
        <div><div className="eyebrow"><span className="eyebrow-line" /> A GOOD PLACE TO BEGIN</div><h2>Somewhere that<br /><span>stays with you.</span></h2></div>
        <p>Take the long way. Stay one more day. Start with a place that feels like it’s already yours.</p>
      </div>
      <div className="discover-toolbar">
        <div className="search-box"><Search size={18} /><input id="destination-search" aria-label="Search destinations" placeholder="Try “beach”, “heritage” or “quiet”" value={query} onChange={(event) => setQuery(event.target.value)} /><kbd>↵</kbd></div>
        <button className={`filter-saved ${showSaved ? "active" : ""}`} onClick={() => setShowSaved(!showSaved)}><Bookmark size={15} /> Saved places {saved.length > 0 && <span>{saved.length}</span>}</button>
      </div>
      <div className="category-row" aria-label="Filter destinations by category">
        <SlidersHorizontal size={15} />
        {categories.map((item) => <button key={item} className={category === item ? "category-chip active" : "category-chip"} onClick={() => onCategoryChange(item)}>{item}</button>)}
      </div>
      <div className="results-line"><span>{showSaved ? "YOUR SHORTLIST" : "THE GOOD PLACES"} <span className="results-count">{filtered.length.toString().padStart(2, "0")}</span></span><span>Pick a card. Let the daydream begin.</span></div>
      <div className="destination-grid">
        {filtered.map((place) => <motion.div key={place.id} layout initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}><DestinationCard place={place} saved={saved.includes(place.id)} onToggle={onToggle} onSelect={onSelect} /></motion.div>)}
      </div>
      {filtered.length === 0 && <div className="no-results"><Search size={24} /><strong>No places found just yet.</strong><span>Try another search or choose a different filter.</span><button onClick={() => { setQuery(""); onCategoryChange("All places"); setShowSaved(false); }}>Clear filters</button></div>}
    </section>
  );
}

function TrendingDestinations({ saved, onToggle, onSelect }) {
  const rail = useRef(null);
  const trending = ["tarkarli", "mahabaleshwar", "mumbai", "tadoba", "ellora"]
    .map((id) => destinations.find((place) => place.id === id))
    .filter(Boolean);
  function scrollRail(direction) {
    rail.current?.scrollBy({ left: direction * 315, behavior: "smooth" });
  }
  return (
    <section className="trending-section section-shell section-pad" id="trending">
      <div className="trending-heading">
        <div><div className="eyebrow"><span className="eyebrow-line" /> THE PLACES EVERYONE’S TALKING ABOUT</div><h2>A little more <span>love lately.</span></h2></div>
        <div className="carousel-controls"><button className="icon-button carousel-button" onClick={() => scrollRail(-1)} aria-label="Show previous destinations"><ChevronLeft size={19} /></button><button className="icon-button carousel-button" onClick={() => scrollRail(1)} aria-label="Show more destinations"><ChevronRight size={19} /></button></div>
      </div>
      <div className="trending-rail" ref={rail} aria-label="Trending destinations">
        {trending.map((place) => <motion.div className="trending-slide" key={place.id} whileHover={{ y: -4 }}><DestinationCard place={place} saved={saved.includes(place.id)} onToggle={onToggle} onSelect={onSelect} /></motion.div>)}
      </div>
    </section>
  );
}

function DestinationDetails({ place, onClose }) {
  useEffect(() => {
    const closeOnEscape = (event) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);
  return (
    <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div className="detail-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} onClick={(event) => event.stopPropagation()}>
        <button className="modal-close icon-button" onClick={onClose} aria-label="Close destination details"><X size={20} /></button>
        <img className="detail-image" src={imageUrl(place.image, 1200)} alt={`${place.name} landscape`} />
        <div className="detail-body"><div className="eyebrow"><span className="eyebrow-line" /> {place.category.toUpperCase()} · {place.region.toUpperCase()}</div><h2 id="detail-title">{place.name}</h2><p>{place.description}</p><div className="detail-facts"><span><Sparkles size={16} /><strong>Best for</strong>{place.bestFor}</span><span><CalendarDays size={16} /><strong>Best time</strong>{place.bestTime}</span></div><h3>A few lovely stops</h3><ul>{place.highlights.map((highlight) => <li key={highlight}><Check size={15} />{highlight}</li>)}</ul><a className="button-primary" href={`#map`} onClick={onClose}>Find it on the map <ArrowRight size={16} /></a></div>
      </motion.div>
    </motion.div>
  );
}

function Experiences({ onChooseCategory }) {
  return (
    <section className="experience-section" id="experiences">
      <div className="section-shell section-pad">
        <div className="experience-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> GO WITH YOUR GUT</div><h2>What sounds like <span>you?</span></h2></div><p>No wrong turns. Just a few good ways to start.</p></div>
        <div className="experience-grid">{activities.map(({ icon, title, detail, category }, index) => {
          const Icon = categoryIcons[icon] || Compass;
          return <motion.button key={title} className={`experience-card experience-${index + 1}`} onClick={() => onChooseCategory(category)} whileHover={{ y: -5 }} transition={{ duration: 0.2 }}><span className="experience-icon"><Icon size={21} /></span><span className="experience-number">0{index + 1}</span><strong>{title}</strong><p>{detail}</p><span className="experience-link">Find your place <ArrowRight size={14} /></span></motion.button>;
        })}</div>
      </div>
    </section>
  );
}

const weatherLabel = { 0: "Clear skies", 1: "Mostly clear", 2: "Partly cloudy", 3: "Overcast", 45: "Misty", 48: "Misty", 51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle", 61: "Light rain", 63: "Rain", 65: "Heavy rain", 71: "Light snow", 73: "Snow", 80: "Showers", 81: "Rain showers", 82: "Heavy showers", 95: "Thunderstorms" };

function MapAndWeather({ selectedPlace, setSelectedPlace }) {
  const [weather, setWeather] = useState(null);
  const [weatherError, setWeatherError] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setWeatherError("");
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${selectedPlace.lat}&longitude=${selectedPlace.lon}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&timezone=auto`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Weather service returned ${response.status}`);
        return response.json();
      })
      .then((data) => setWeather(data.current))
      .catch((error) => {
        if (error.name !== "AbortError") {
          console.error("Could not load destination weather.", error);
          setWeatherError("Live weather is unavailable. Please try again shortly.");
        }
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [selectedPlace]);

  return (
    <section className="map-section section-shell section-pad" id="map">
      <div className="map-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> A LITTLE HELP FROM HERE</div><h2>Explore India, <span>one pin at a time.</span></h2><p>Pick a place anywhere on the map, check its skies, and see where the journey leads.</p></div><a className="map-link" href="https://www.openstreetmap.org/" target="_blank" rel="noreferrer">Open larger map <ArrowUpRight size={15} /></a></div>
      <div className="map-layout">
        <div className="map-frame" aria-label="Interactive map of India destinations">
          <MapContainer center={[22.8, 79.2]} zoom={4} scrollWheelZoom={false} className="leaflet-map">
            <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            {mapPlaces.map((place) => <CircleMarker key={place.id} center={[place.lat, place.lon]} radius={selectedPlace.id === place.id ? 10 : 7} pathOptions={{ color: "var(--theme-card)", weight: 3, fillColor: selectedPlace.id === place.id ? "var(--theme-accent)" : "var(--theme-primary)", fillOpacity: 1 }} eventHandlers={{ click: () => setSelectedPlace(place) }}><Popup><strong>{place.name}</strong><br />{place.region}<br /><button className="map-popup-button" onClick={() => setSelectedPlace(place)}>See local weather</button></Popup></CircleMarker>)}
          </MapContainer>
          <div className="map-legend"><span><i className="legend-dot" /> Places worth the detour</span><span><MapPin size={13} /> Across India</span></div>
        </div>
        <aside className="weather-card">
          <div className="weather-topline"><span><Sun size={16} /> RIGHT NOW, OVER THERE</span><span className="live-dot" /></div>
          <div className="weather-place"><MapPin size={14} /> {selectedPlace.name}</div>
          {loading ? <div className="weather-loading">Looking at the skies…</div> : weatherError ? <p className="weather-error" role="status">{weatherError}</p> : weather ? <>
            <div className="weather-current"><CloudSun size={35} strokeWidth={1.3} /><strong>{Math.round(weather.temperature_2m)}°</strong><span>{weatherLabel[weather.weather_code] || "Current conditions"}</span></div>
            <div className="weather-stats"><span>FEELS LIKE<strong>{Math.round(weather.apparent_temperature)}°</strong></span><span>WIND<strong>{Math.round(weather.wind_speed_10m)} <small>km/h</small></strong></span></div>
          </> : null}
          <div className="weather-foot">Live conditions · Open-Meteo</div>
          <div className="weather-note"><Sparkles size={14} /> A good day to see where the road goes.</div>
        </aside>
      </div>
    </section>
  );
}

const galleryFallback = [
  { id: "konkan", image: "photo-1500375592092-40eb2168fd21", label: "A slower kind of blue" },
  { id: "ghats", image: "photo-1464822759023-fed622ff2c3b", label: "Somewhere in the Sahyadris" },
  { id: "coast", image: "photo-1518837695005-2083093ee35b", label: "Salt air, no plans" },
  { id: "forest", image: "photo-1448375240586-882707db888b", label: "Take the long way home" },
  { id: "lake", image: "photo-1501785888041-af3ef285b470", label: "The day can wait" },
];

function Gallery() {
  const [photos, setPhotos] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("Maharashtra India travel");
  async function discoverPhotos() {
    setLoading(true);
    setMessage("");
    try {
      const params = new URLSearchParams({ query: query.trim() || "Maharashtra travel", page: "1" });
      const response = await fetch(`/api/photos?${params}`);
      if (!response.ok) throw new Error(`Photo service returned ${response.status}`);
      const data = await response.json();
      if (!Array.isArray(data.results) || data.results.length === 0) throw new Error("No matching photos were found");
      setPhotos(data.results.map((photo) => ({ ...photo, label: photo.description, image: photo.image })));
    } catch (error) {
      console.error("Could not refresh the photo gallery.", error);
      setMessage("Curated photos are still here. Add UNSPLASH_ACCESS_KEY to enable fresh Unsplash results.");
    } finally {
      setLoading(false);
    }
  }
  const items = photos || galleryFallback;
  return (
    <section className="gallery-section section-pad" id="gallery"><div className="section-shell">
      <div className="gallery-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> A FEW POSTCARDS FOR LATER</div><h2>Consider this your <span>sign.</span></h2><p>Little glimpses of the places you haven’t met yet.</p></div><div className="gallery-controls"><div className="gallery-search"><Search size={15} /><input aria-label="Search gallery photos" value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") discoverPhotos(); }} /></div><button className="gallery-refresh" onClick={discoverPhotos} disabled={loading}><Image size={16} />{loading ? "Finding fresh views…" : "Find fresh views"}<ArrowUpRight size={15} /></button></div></div>
      {message && <p className="gallery-message" role="status">{message}</p>}
      <div className="gallery-grid">{items.slice(0, 5).map((photo, index) => <motion.figure key={photo.id} className={`gallery-tile gallery-tile-${index + 1}`} layout><img src={photo.image.startsWith("photo-") ? imageUrl(photo.image, 850) : photo.image} alt={photo.label} loading="lazy" /><figcaption><span>{photo.label}</span>{photo.photographer && <span className="photo-attribution"><a href={photo.photographerUrl} target="_blank" rel="noreferrer">Photo by {photo.photographer}</a> · <a href={photo.photoUrl} target="_blank" rel="noreferrer">Unsplash</a></span>}</figcaption></motion.figure>)}</div>
      <p className="gallery-credit">A little visual daydream · {photos ? "Photos via Unsplash" : "Curated travel inspiration"}</p>
    </div></section>
  );
}

function TripPlanner() {
  const [trip, setTrip] = useState(() => {
    try { return JSON.parse(localStorage.getItem("mahatour-trip") || "{}"); }
    catch (error) { console.error("Could not load the saved trip details.", error); return {}; }
  });
  const [saved, setSaved] = useState(false);
  function updateTrip(key, value) {
    setTrip((current) => ({ ...current, [key]: value }));
    setSaved(false);
  }
  function saveTrip(event) {
    event.preventDefault();
    try {
      localStorage.setItem("mahatour-trip", JSON.stringify(trip));
      setSaved(true);
    } catch (error) {
      console.error("Could not save the trip details in this browser.", error);
      setSaved(false);
    }
  }
  const interests = trip.interest ? destinations.filter((place) => place.category === trip.interest).slice(0, 3) : [];
  return (
    <section className="planner-section section-shell section-pad" id="plan">
      <div className="planner-copy"><div className="eyebrow"><span className="eyebrow-line" /> MAKE A LITTLE ROOM FOR AWAY</div><h2>A trip that<br />feels like <span>yours.</span></h2><p>Start with a date, a few good people and the kind of place you’ve been craving. We’ll keep the good ideas together.</p><div className="planner-aside"><span><Sparkles size={16} /></span><p>No booking pressure. Just a lovely little starting point.</p></div></div>
      <div className="planner-card"><div className="planner-card-heading"><div><span>YOUR LITTLE GETAWAY</span><h3>Let’s make a plan.</h3></div><Compass size={23} /></div>
        <form onSubmit={saveTrip}>
          <label>Where’s your heart leaning?<span className="select-wrap"><select value={trip.interest || ""} onChange={(event) => updateTrip("interest", event.target.value)}><option value="">Choose a kind of getaway</option>{categories.slice(1).map((item) => <option key={item} value={item}>{item}</option>)}</select><ChevronDown size={15} /></span></label>
          <div className="planner-input-row"><label>When feels good?<input type="date" min={new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)} value={trip.date || ""} onChange={(event) => updateTrip("date", event.target.value)} /></label><label>Who’s coming?<span className="select-wrap"><select value={trip.guests || "2"} onChange={(event) => updateTrip("guests", event.target.value)}><option value="1">Just me</option><option value="2">Two of us</option><option value="3">Three travellers</option><option value="4">Four or more</option></select><ChevronDown size={15} /></span></label></div>
          <button className="button-primary planner-submit" type="submit">{saved ? <><Check size={16} /> Plan saved</> : <>Save this daydream <ArrowRight size={16} /></>}</button>
          <p className="privacy-note"><Bookmark size={12} /> Your plan stays on this device.</p>
        </form>
        {interests.length > 0 && <div className="planner-picks"><span>A FEW IDEAS FOR YOU</span>{interests.map((place) => <a href="#destinations" key={place.id}>{place.name}<ArrowUpRight size={13} /></a>)}</div>}
      </div>
    </section>
  );
}

function Footer() {
  const [sent, setSent] = useState(false);
  function submitFeedback(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const feedback = { email: form.get("email"), message: form.get("message"), createdAt: new Date().toISOString() };
    try {
      const current = JSON.parse(localStorage.getItem("mahatour-feedback") || "[]");
      localStorage.setItem("mahatour-feedback", JSON.stringify([...current, feedback]));
      setSent(true);
      event.currentTarget.reset();
    } catch (error) {
      console.error("Could not save your note in this browser.", error);
    }
  }
  return (
    <footer className="site-footer" id="contact"><div className="section-shell footer-inner">    <div className="footer-top"><div className="footer-brand"><a className="brand" href="#home"><span className="brand-mark"><Compass size={20} /></span><span>Maha<span className="brand-accent">Tour</span></span></a><p>For the roads you know,<br />and the ones you don’t yet.</p></div><div className="footer-links"><span>TAKE THE SCENIC ROUTE</span><a href="#destinations">Find a destination</a><a href="#experiences">Find your feeling</a><a href="#map">Check the map & weather</a><a href="#plan">Make a little plan</a></div><form className="footer-note-form" onSubmit={submitFeedback}><label htmlFor="footer-email">LEAVE A LITTLE NOTE</label><p>Questions, thoughts, favourite places?</p><input id="footer-email" type="email" name="email" placeholder="Your email address" required /><textarea name="message" placeholder="We’re listening…" rows="2" required /><button type="submit">{sent ? "Note saved on this device" : "Save a little note"} <ArrowRight size={14} /></button><small>Your note stays in this browser; it is not sent to us.</small></form></div><div className="footer-bottom"><span>© {new Date().getFullYear()} MahaTour · Made for the love of Maharashtra.</span><span>Photos served by Unsplash · Maps by OpenStreetMap · Weather by Open-Meteo</span></div></div></footer>
  );
}

export default function App() {
  const [saved, setSaved] = useState(readSavedPlaces);
  const [selectedPlace, setSelectedPlace] = useState(destinations[0]);
  const [category, setCategory] = useState("All places");
  const [theme, setTheme] = useState(readTheme);
  const [user, setUser] = useState(readProfile);
  const [profileOpen, setProfileOpen] = useState(false);
  const [detailsPlace, setDetailsPlace] = useState(null);
  useEffect(() => {
    try { localStorage.setItem("mahatour-wishlist", JSON.stringify(saved)); }
    catch (error) { console.error("Could not save your places in this browser.", error); }
  }, [saved]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("mahatour-theme", theme); }
    catch (error) { console.error("Could not save the selected theme in this browser.", error); }
  }, [theme]);
  const toggleSaved = (id) => setSaved((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const openDestination = (place) => {
    setSelectedPlace(place);
    setDetailsPlace(place);
  };
  const surpriseMe = () => openDestination(destinations[Math.floor(Math.random() * destinations.length)]);
  const focusSearch = () => {
    document.getElementById("destinations")?.scrollIntoView({ behavior: "smooth" });
    window.setTimeout(() => document.getElementById("destination-search")?.focus({ preventScroll: true }), 350);
  };
  const saveProfile = (profile) => {
    localStorage.setItem("mahatour-profile", JSON.stringify(profile));
    setUser(profile);
    setProfileOpen(false);
  };
  const signOut = () => {
    localStorage.removeItem("mahatour-profile");
    setUser(null);
    setProfileOpen(false);
  };
  const chooseCategory = (selectedCategory) => {
    setCategory(selectedCategory);
    const target = document.getElementById("destinations");
    if (target) target.scrollIntoView({ behavior: "smooth" });
  };
  return (
    <>
      <Navigation savedCount={saved.length} user={user} onSearchClick={focusSearch} onProfileClick={() => setProfileOpen(true)} />
      <main><Hero onSurprise={surpriseMe} />
        <TrendingDestinations saved={saved} onToggle={toggleSaved} onSelect={openDestination} />
        <Destinations saved={saved} onToggle={toggleSaved} onSelect={openDestination} category={category} onCategoryChange={setCategory} />
        <Experiences onChooseCategory={chooseCategory} />
        <MapAndWeather selectedPlace={selectedPlace} setSelectedPlace={setSelectedPlace} />
        <Gallery />
        <TripPlanner />
      </main>
      <Footer />
      <a href="#home" className="back-to-top" aria-label="Back to top"><ArrowUpRight size={17} /></a>
      <ThemeSwitcher theme={theme} onChange={setTheme} />
      {profileOpen && <ProfileDialog user={user} onClose={() => setProfileOpen(false)} onSignIn={saveProfile} onSignOut={signOut} />}
      {detailsPlace && <DestinationDetails place={detailsPlace} onClose={() => setDetailsPlace(null)} />}
    </>
  );
}

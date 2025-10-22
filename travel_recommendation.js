// travel_recommendation.js
// Attach event listeners, fetch JSON, implement search + clear + simple SPA nav

let dataStore = []; // will hold array of places

// Helper: normalize input (lowercase, trim, strip trailing 's' for plural forms)
function normalizeKeyword(s) {
  if (!s) return '';
  s = s.toLowerCase().trim();
  // remove punctuation
  s = s.replace(/[^\w\s-]/g, '');
  // naive singularize: remove trailing 's' only if longer than 3 chars (to avoid "us" -> "u")
  if (s.length > 3 && s.endsWith('s')) s = s.slice(0, -1);
  return s;
}

// Fetch the JSON "API"
async function loadData() {
  try {
    const res = await fetch('./travel_recommendation_api.json');
    if (!res.ok) throw new Error('Could not load API JSON');
    const json = await res.json();
    dataStore = json.places || [];
    console.log('Loaded places:', dataStore);
  } catch (err) {
    console.error(err);
    document.getElementById('message').textContent = 'Error loading recommendations data. Open console for details.';
  }
}

// Build a card element for a place
function buildCard(place) {
  const div = document.createElement('div');
  div.className = 'card';
  const img = document.createElement('img');
  img.src = place.imageUrl;
  img.alt = place.name;
  div.appendChild(img);

  const body = document.createElement('div');
  body.className = 'card-body';
  const h3 = document.createElement('h3');
  h3.textContent = place.name;
  body.appendChild(h3);

  const meta = document.createElement('div');
  meta.className = 'meta';
  meta.textContent = `${place.category} • ${place.country}`;
  body.appendChild(meta);

  const p = document.createElement('p');
  p.textContent = place.description;
  body.appendChild(p);

  // optional timezone/time display for country-type cards (if timezone provided)
  if (place.timezone) {
    const timeDiv = document.createElement('div');
    timeDiv.className = 'meta';
    // compute local time now using toLocaleTimeString with timezone
    try {
      const options = { timeZone: place.timezone, hour12: true, hour: 'numeric', minute: 'numeric', second: 'numeric' };
      const local = new Date().toLocaleTimeString('en-US', options);
      timeDiv.textContent = `Local time (${place.country}): ${local}`;
    } catch (e) {
      // in case timezone invalid
      timeDiv.textContent = '';
    }
    body.appendChild(timeDiv);
  }

  const actions = document.createElement('div');
  actions.className = 'actions';
  const book = document.createElement('button');
  book.className = 'btn-primary';
  book.textContent = 'Book Now';
  book.onclick = () => alert(`Booking action for ${place.name} (demo).`);
  actions.appendChild(book);

  const more = document.createElement('button');
  more.className = 'btn-secondary';
  more.textContent = 'View';
  more.onclick = () => alert(`${place.name}\n\n${place.description}`);
  actions.appendChild(more);

  body.appendChild(actions);
  div.appendChild(body);
  return div;
}

// Perform search and render results
function performSearch() {
  const raw = document.getElementById('searchInput').value;
  const q = normalizeKeyword(raw);
  const resultsContainer = document.getElementById('results');
  resultsContainer.innerHTML = '';

  if (!q) {
    document.getElementById('message').textContent = 'Please enter a keyword like "beach", "temple", or a country name.';
    return;
  }

  // match rules:
  // - if q is exactly "beach" or "temple", match by place.category
  // - else treat q as a country: match place.country includes q OR place.tags includes q
  const matched = dataStore.filter(place => {
    const cat = (place.category || '').toLowerCase();
    const country = (place.country || '').toLowerCase();
    const tags = (place.tags || []).map(t => t.toLowerCase());
    if (q === 'beach' || q === 'temple') {
      return cat === q;
    }
    // also allow matching "beach" variations if user typed "beaches", normalization already removed plural
    // fallback: match country or tags
    return country.includes(q) || tags.some(t => t.includes(q)) || (place.name || '').toLowerCase().includes(q);
  });

  if (matched.length === 0) {
    document.getElementById('message').textContent = `No results for "${raw}". Try "beach", "temple", or a country name.`;
    return;
  }

  document.getElementById('message').textContent = `Showing ${matched.length} result(s) for "${raw}".`;
  matched.forEach(place => {
    const card = buildCard(place);
    resultsContainer.appendChild(card);
  });
}

// Clear results
function clearResults() {
  document.getElementById('results').innerHTML = '';
  document.getElementById('searchInput').value = '';
  document.getElementById('message').textContent = 'Cleared. Type a keyword and click Search.';
}

// SPA-like navigation between sections
function showPage(id) {
  const pages = ['home','about','contact'];
  pages.forEach(p => {
    const el = document.getElementById(p);
    if (!el) return;
    if (p === id) {
      el.style.display = (p === 'home') ? '' : ''; // home visible as section/hero
      el.style.display = '';
    } else {
      el.style.display = 'none';
    }
  });

  // show search in navbar only for home
  document.getElementById('searchContainer').style.display = (id === 'home') ? 'flex' : 'none';
}

// Initialize event listeners
function init() {
  loadData();

  document.getElementById('searchBtn').addEventListener('click', performSearch);
  document.getElementById('clearBtn').addEventListener('click', clearResults);

  // contact form demo
  document.getElementById('contactForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('name').value.trim();
    document.getElementById('contactResponse').textContent = `Thanks, ${name || 'friend'}! Your message has been received (demo).`;
    e.target.reset();
  });

  // nav link clicks
  document.querySelectorAll('.navlinks a').forEach(a => {
    a.addEventListener('click', (ev) => {
      ev.preventDefault();
      const target = a.getAttribute('data-target');
      showPage(target);
      // update URL hash
      history.pushState({}, '', `#${target}`);
    });
  });

  // On page load, show section based on hash
  const initial = location.hash ? location.hash.replace('#','') : 'home';
  showPage(initial);

  // support Enter key in search input
  document.getElementById('searchInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      performSearch();
    }
  });

  // progressive enhancement: if fetch fails, instruct user
  window.addEventListener('error', (ev) => console.error('Window error:', ev));
}

document.addEventListener('DOMContentLoaded', init);

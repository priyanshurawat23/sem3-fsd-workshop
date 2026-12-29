const topPicksRow = document.getElementById('topPicksRow');
const moviesGrid = document.getElementById('moviesGrid');
const mainGlobalSection = document.getElementById('mainGlobalSection');
const mainGlobalGrid = document.getElementById('mainGlobalGrid');
const searchInput = document.getElementById('searchInput');
const genreFilter = document.getElementById('genreFilter');
const sortSelect = document.getElementById('sortSelect');

const profileName = document.getElementById('profileName');
const profileBio = document.getElementById('profileBio');
const profileTagline = document.getElementById('profileTagline');
const profileAvatar = document.getElementById('profileAvatar');
const headerAvatar = document.getElementById('headerAvatar');
const profileReviewed = document.getElementById('profileReviewed');
const profileEra = document.getElementById('profileEra');
const profileGenre = document.getElementById('profileGenre');
const profileAvg = document.getElementById('profileAvg');

const profileModal = document.getElementById('profileModal');
const profileForm = document.getElementById('profileForm');
const profileNameInput = document.getElementById('profileNameInput');
const profileTaglineInput = document.getElementById('profileTaglineInput');
const profileBioInput = document.getElementById('profileBioInput');
const profileEraInput = document.getElementById('profileEraInput');
const profileGenreInput = document.getElementById('profileGenreInput');
const profileRecentReviews = document.getElementById('profileRecentReviews');

const movieModal = document.getElementById('movieModal');
const movieForm = document.getElementById('movieForm');
const movieModalTitle = document.getElementById('movieModalTitle');
const globalSearchSection = document.getElementById('globalSearchSection');
const globalSearchInput = document.getElementById('globalSearchInput');
const globalSearchBtn = document.getElementById('globalSearchBtn');
const globalSearchResults = document.getElementById('globalSearchResults');
const deleteFromEditBtn = document.getElementById('deleteFromEditBtn');

const movieIdInput = document.getElementById('movieIdInput');
const movieTitleInput = document.getElementById('movieTitleInput');
const movieGenreInput = document.getElementById('movieGenreInput');
const movieYearInput = document.getElementById('movieYearInput');
const movieDirectorInput = document.getElementById('movieDirectorInput');
const moviePosterInput = document.getElementById('moviePosterInput');
const movieDescInput = document.getElementById('movieDescInput');

const detailModal = document.getElementById('detailModal');
const detailTitle = document.getElementById('detailTitle');
const detailMeta = document.getElementById('detailMeta');
const detailPoster = document.getElementById('detailPoster');
const detailDesc = document.getElementById('detailDesc');
const detailAvg = document.getElementById('detailAvg');
const detailStars = document.getElementById('detailStars');
const detailCount = document.getElementById('detailCount');
const ratingBars = document.getElementById('ratingBars');
const criticsReviewsList = document.getElementById('criticsReviewsList');
const publicReviewsList = document.getElementById('publicReviewsList');
const criticsSectionBadge = document.getElementById('criticsSectionBadge');
const publicSectionBadge = document.getElementById('publicSectionBadge');
const syncImdbBtn = document.getElementById('syncImdbBtn');
const imdbExternalLink = document.getElementById('imdbExternalLink');
const rtExternalLink = document.getElementById('rtExternalLink');
const bmsExternalLink = document.getElementById('bmsExternalLink');
const criticsAvg = document.getElementById('criticsAvg');
const criticsCount = document.getElementById('criticsCount');
const publicAvg = document.getElementById('publicAvg');
const publicCount = document.getElementById('publicCount');
const sourceFilterChips = document.getElementById('sourceFilterChips');

const reviewForm = document.getElementById('reviewForm');
const reviewerNameInput = document.getElementById('reviewerNameInput');
const reviewSourceInput = document.getElementById('reviewSourceInput');
const reviewCommentInput = document.getElementById('reviewCommentInput');
const starButtons = document.querySelectorAll('.star-btn');
const starValueLabel = document.getElementById('starValueLabel');

const toastEl = document.getElementById('toast');

let currentMovies = [];
let currentProfile = null;
let activeMovieId = null;
let activeMovieTitle = '';
let activeMovieReviews = [];
let activeSourceFilter = 'All';
let selectedRating = 5;
let toastTimer = null;

function showToast(message, type = 'success') {
  toastEl.textContent = message;
  toastEl.className = `toast ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.className = 'toast hidden';
  }, 3000);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fallbackPosterUrl(movie) {
  const params = new URLSearchParams({
    title: movie.title || 'Movie',
    genre: movie.genre || 'Cinema',
    year: movie.release_year || ''
  });
  return `/api/poster-fallback?${params.toString()}`;
}

function getPosterSrc(movie) {
  return movie.poster_url && movie.poster_url.trim() ? movie.poster_url : fallbackPosterUrl(movie);
}

function renderStars(avg) {
  const rounded = Math.round(Number(avg) || 0);
  return '★'.repeat(rounded) + '☆'.repeat(5 - rounded);
}

function getSourceClass(source) {
  const s = String(source || 'User').toLowerCase();
  if (s === 'imdb') return 'source-imdb';
  if (s.includes('rotten tomatoes')) return 'source-rt';
  if (s === 'bookmyshow') return 'source-bms';
  if (s === 'letterboxd') return 'source-letterboxd';
  if (s === 'google reviews') return 'source-google';
  if (s === 'metacritic') return 'source-meta';
  return 'source-user';
}

function openModal(el) {
  el.classList.remove('hidden');
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

document.querySelectorAll('[data-close]').forEach((el) => {
  el.addEventListener('click', () => closeModal(el.dataset.close));
});

document.getElementById('shelfPrevBtn').addEventListener('click', () => {
  topPicksRow.scrollBy({ left: -440, behavior: 'smooth' });
});

document.getElementById('shelfNextBtn').addEventListener('click', () => {
  topPicksRow.scrollBy({ left: 440, behavior: 'smooth' });
});

document.getElementById('openProfileBtn').addEventListener('click', openProfileModal);
document.getElementById('editProfileInlineBtn').addEventListener('click', openProfileModal);

function getInitials(name) {
  return String(name || 'PR')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ? w[0].toUpperCase() : '')
    .join('') || 'PR';
}

function openProfileModal() {
  if (currentProfile) {
    profileNameInput.value = currentProfile.name || '';
    profileTaglineInput.value = currentProfile.tagline || '';
    profileBioInput.value = currentProfile.bio || '';
    profileEraInput.value = currentProfile.custom_favorite_era || '';
    profileGenreInput.value = currentProfile.custom_favorite_genre || '';
  }
  openModal(profileModal);
}

profileForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiRequest('/api/profile', {
      method: 'PUT',
      body: JSON.stringify({
        name: profileNameInput.value,
        tagline: profileTaglineInput.value,
        bio: profileBioInput.value,
        favorite_era: profileEraInput.value,
        favorite_genre: profileGenreInput.value
      })
    });
    showToast('Profile saved!');
    closeModal('profileModal');
    loadProfile();
  } catch (err) {
    showToast(err.message, 'error');
  }
});

document.getElementById('openAddMovieBtn').addEventListener('click', () => {
  movieModalTitle.textContent = 'Add Any Movie Ever Made';
  movieIdInput.value = '';
  movieForm.reset();
  globalSearchSection.classList.remove('hidden');
  globalSearchResults.innerHTML = '';
  deleteFromEditBtn.classList.add('hidden');
  openModal(movieModal);
});

async function apiRequest(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Request failed');
  }
  return data;
}

async function loadProfile() {
  try {
    const p = await apiRequest('/api/profile');
    currentProfile = p;
    const initials = getInitials(p.name);
    profileName.textContent = p.name || 'Priyanshu Rawat';
    profileBio.textContent = p.bio || '';
    profileTagline.textContent = p.tagline || 'Cinema Log';
    profileAvatar.textContent = initials;
    headerAvatar.textContent = initials;

    profileReviewed.textContent = p.movies_reviewed;
    profileEra.textContent = p.favorite_era;
    profileGenre.textContent = p.favorite_genre;
    profileAvg.textContent = `${Number(p.average_rating || 0).toFixed(2)} ★`;

    const recent = p.recent_reviews || [];
    if (!recent.length) {
      profileRecentReviews.innerHTML = '<p style="color:var(--muted);font-size:0.88rem;">No personal reviews yet. Rate any movie to see it here!</p>';
    } else {
      profileRecentReviews.innerHTML = recent
        .map(
          (r) => `
          <div class="review-item profile-review-link" onclick="closeModal('profileModal'); openMovieDetail(${r.movie_id});">
            <div class="review-head">
              <div>
                <span class="review-author">${escapeHtml(r.movie_title)}</span>
                <span class="review-source source-user">${escapeHtml(r.genre || 'Film')} &bull; ${r.release_year || '—'}</span>
              </div>
              <span class="review-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
            </div>
            <p class="review-comment">${escapeHtml(r.comment)}</p>
          </div>
        `
        )
        .join('');
    }
  } catch {
    // Keep defaults
  }
}

async function loadMovies() {
  const q = searchInput.value.trim();
  const params = new URLSearchParams({
    search: q,
    genre: genreFilter.value,
    sort: sortSelect.value
  });

  try {
    const data = await apiRequest(`/api/movies?${params.toString()}`);
    currentMovies = data.movies;
    renderTopPicks(currentMovies);
    renderMoviesGrid(currentMovies);

    if (q.length >= 2) {
      loadInlineGlobalResults(q, currentMovies);
    } else {
      mainGlobalSection.classList.add('hidden');
      mainGlobalGrid.innerHTML = '';
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function loadInlineGlobalResults(q, localMovies) {
  try {
    const data = await apiRequest(`/api/catalog/search?q=${encodeURIComponent(q)}`);
    const localTitles = new Set(localMovies.map((m) => m.title.toLowerCase()));
    const fresh = (data.results || []).filter((item) => !localTitles.has(item.title.toLowerCase())).slice(0, 6);

    if (!fresh.length) {
      mainGlobalSection.classList.add('hidden');
      mainGlobalGrid.innerHTML = '';
      return;
    }

    mainGlobalSection.classList.remove('hidden');
    mainGlobalGrid.innerHTML = fresh
      .map((item, idx) => {
        const thumb = item.poster_url || fallbackPosterUrl(item);
        return `
          <div class="global-result-item">
            <div class="global-result-left">
              <img class="global-thumb" src="${escapeHtml(thumb)}" alt="" onerror="this.style.display='none'" />
              <div>
                <div class="global-title">${escapeHtml(item.title)} (${item.release_year || '—'})</div>
                <div class="global-meta">${escapeHtml(item.genre || 'Drama')} &bull; ${escapeHtml(item.director || 'Cast / Crew')}</div>
              </div>
            </div>
            <button type="button" class="btn btn-primary btn-sm" data-inline-add="${idx}">+ Add &amp; Review</button>
          </div>
        `;
      })
      .join('');

    mainGlobalGrid.querySelectorAll('[data-inline-add]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const picked = fresh[Number(btn.dataset.inlineAdd)];
        try {
          const added = await apiRequest('/api/movies', {
            method: 'POST',
            body: JSON.stringify(picked)
          });
          showToast(`Added "${picked.title}"!`);
          await Promise.all([loadMovies(), loadProfile()]);
          if (added.movie && added.movie.id) {
            openMovieDetail(added.movie.id);
          }
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });
  } catch {
    mainGlobalSection.classList.add('hidden');
  }
}

function createImdbCardHtml(m) {
  const avg = Number(m.average_rating || 0).toFixed(1);
  const count = Number(m.review_count || 0);
  const poster = escapeHtml(getPosterSrc(m));
  const fallback = escapeHtml(fallbackPosterUrl(m));
  const trailerHref = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${m.title} ${m.release_year || ''} official trailer`)}`;

  return `
    <article class="imdb-card">
      <div class="poster-wrap" onclick="openMovieDetail(${m.id})">
        <img
          class="poster-img"
          src="${poster}"
          alt="${escapeHtml(m.title)} poster"
          loading="lazy"
          onerror="this.onerror=null;this.src='${fallback}';"
        />
        <button
          class="bookmark-btn"
          type="button"
          title="Rate / Review"
          onclick="event.stopPropagation(); openMovieDetail(${m.id});"
        >+</button>
      </div>
      <div class="imdb-card-body">
        <div class="imdb-rating-row">
          <span class="imdb-star-val"><span class="star">★</span>${count > 0 ? avg : 'New'}</span>
          <button class="quick-rate-btn" type="button" title="Rate this movie" onclick="openMovieDetail(${m.id})">☆</button>
        </div>
        <h3 class="imdb-card-title" onclick="openMovieDetail(${m.id})">${escapeHtml(m.title)}</h3>
        <p class="imdb-card-sub">${escapeHtml(m.genre)} &bull; ${m.release_year || '—'}</p>
        <button class="watch-pill" type="button" onclick="openMovieDetail(${m.id})">Reviews &amp; Rate</button>
        <div class="imdb-card-foot">
          <a class="trailer-link" href="${trailerHref}" target="_blank" rel="noopener noreferrer">&#9654; Trailer</a>
          <button class="info-circle-btn" type="button" title="Edit / Info" onclick="openEditMovie(${m.id})">i</button>
        </div>
      </div>
    </article>
  `;
}

function renderTopPicks(movies) {
  const sortedTop = [...movies]
    .sort((a, b) => Number(b.average_rating) - Number(a.average_rating) || Number(b.review_count) - Number(a.review_count))
    .slice(0, 10);

  if (!sortedTop.length) {
    topPicksRow.innerHTML = '<div class="empty-state"><p>No movies found.</p></div>';
    return;
  }
  topPicksRow.innerHTML = sortedTop.map(createImdbCardHtml).join('');
}

function renderMoviesGrid(movies) {
  if (!movies.length) {
    moviesGrid.innerHTML = `
      <div class="empty-state">
        <p>No movies match your search. Click "+ Add Any Movie" to add any movie ever made!</p>
      </div>
    `;
    return;
  }
  moviesGrid.innerHTML = movies.map(createImdbCardHtml).join('');
}

// Global movie search ("Add any movie ever made")
async function runGlobalSearch() {
  const q = globalSearchInput.value.trim();
  if (!q) return;

  globalSearchResults.innerHTML = '<p style="font-size:0.84rem;color:var(--muted);">Searching global catalog...</p>';
  try {
    const data = await apiRequest(`/api/catalog/search?q=${encodeURIComponent(q)}`);
    if (!data.results.length) {
      globalSearchResults.innerHTML = '<p style="font-size:0.84rem;color:var(--muted);">No matches found. You can still add it manually below.</p>';
      return;
    }

    globalSearchResults.innerHTML = data.results
      .map((item, idx) => {
        const thumb = item.poster_url || fallbackPosterUrl(item);
        return `
          <div class="global-result-item">
            <div class="global-result-left">
              <img class="global-thumb" src="${escapeHtml(thumb)}" alt="" onerror="this.style.display='none'" />
              <div>
                <div class="global-title">${escapeHtml(item.title)} (${item.release_year || '—'})</div>
                <div class="global-meta">${escapeHtml(item.genre || 'Drama')} &bull; ${escapeHtml(item.director || 'Cast / Crew')}</div>
              </div>
            </div>
            <button type="button" class="btn btn-primary btn-sm" data-add-idx="${idx}">+ Add</button>
          </div>
        `;
      })
      .join('');

    globalSearchResults.querySelectorAll('[data-add-idx]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const picked = data.results[Number(btn.dataset.addIdx)];
        try {
          await apiRequest('/api/movies', {
            method: 'POST',
            body: JSON.stringify(picked)
          });
          showToast(`Added "${picked.title}"!`);
          closeModal('movieModal');
          await Promise.all([loadMovies(), loadProfile()]);
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });
  } catch (err) {
    globalSearchResults.innerHTML = `<p style="font-size:0.84rem;color:var(--danger);">${escapeHtml(err.message)}</p>`;
  }
}

globalSearchBtn.addEventListener('click', runGlobalSearch);
globalSearchInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    runGlobalSearch();
  }
});

window.openEditMovie = function (id) {
  const movie = currentMovies.find((m) => m.id === id);
  if (!movie) return;

  movieModalTitle.textContent = 'Edit Movie';
  globalSearchSection.classList.add('hidden');
  deleteFromEditBtn.classList.remove('hidden');

  movieIdInput.value = movie.id;
  movieTitleInput.value = movie.title;
  movieGenreInput.value = movie.genre;
  movieYearInput.value = movie.release_year || '';
  movieDirectorInput.value = movie.director || '';
  moviePosterInput.value = movie.poster_url || '';
  movieDescInput.value = movie.description || '';
  openModal(movieModal);
};

deleteFromEditBtn.addEventListener('click', async () => {
  const id = movieIdInput.value;
  if (!id || !confirm('Delete this movie and all of its reviews?')) return;
  try {
    await apiRequest(`/api/movies/${id}`, { method: 'DELETE' });
    showToast('Movie deleted.');
    closeModal('movieModal');
    await Promise.all([loadMovies(), loadProfile()]);
  } catch (err) {
    showToast(err.message, 'error');
  }
});

movieForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = movieIdInput.value;
  const payload = {
    title: movieTitleInput.value,
    genre: movieGenreInput.value,
    release_year: movieYearInput.value || null,
    director: movieDirectorInput.value,
    poster_url: moviePosterInput.value,
    description: movieDescInput.value
  };

  try {
    if (id) {
      await apiRequest(`/api/movies/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
      showToast('Movie updated!');
    } else {
      await apiRequest('/api/movies', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      showToast('Movie added!');
    }
    closeModal('movieModal');
    await Promise.all([loadMovies(), loadProfile()]);
  } catch (err) {
    showToast(err.message, 'error');
  }
});

window.openMovieDetail = async function (id) {
  activeMovieId = id;
  try {
    const [detailData, ratingData] = await Promise.all([
      apiRequest(`/api/movies/${id}`),
      apiRequest(`/api/movies/${id}/rating`)
    ]);

    const { movie, reviews } = detailData;
    activeMovieTitle = movie.title;
    activeMovieReviews = reviews;
    activeSourceFilter = 'All';

    detailTitle.textContent = movie.title;
    detailMeta.textContent = `${movie.genre} • ${movie.release_year || 'N/A'} • ${movie.director || 'Unknown Director'}`;
    detailPoster.src = getPosterSrc(movie);
    detailPoster.onerror = () => {
      detailPoster.onerror = null;
      detailPoster.src = fallbackPosterUrl(movie);
    };
    detailDesc.textContent = movie.description || 'No description provided.';

    imdbExternalLink.href = `https://www.imdb.com/find/?q=${encodeURIComponent(movie.title)}`;
    rtExternalLink.href = `https://www.rottentomatoes.com/search?search=${encodeURIComponent(movie.title)}`;
    bmsExternalLink.href = `https://in.bookmyshow.com/explore/movies?q=${encodeURIComponent(movie.title)}`;

    criticsAvg.textContent = ratingData.critics && ratingData.critics.count > 0 ? `${ratingData.critics.average} ★` : 'N/A';
    criticsCount.textContent = `${ratingData.critics ? ratingData.critics.count : 0} critic review(s)`;
    publicAvg.textContent = ratingData.public && ratingData.public.count > 0 ? `${ratingData.public.average} ★` : 'N/A';
    publicCount.textContent = `${ratingData.public ? ratingData.public.count : 0} public review(s)`;

    const avg = Number(ratingData.average_rating || 0).toFixed(2);
    const total = Number(ratingData.review_count || 0);
    detailAvg.textContent = total > 0 ? avg : '0.00';
    detailStars.textContent = renderStars(ratingData.average_rating);
    detailCount.textContent = `${total} ${total === 1 ? 'review' : 'reviews'}`;

    ratingBars.innerHTML = [5, 4, 3, 2, 1]
      .map((star) => {
        const count = ratingData.distribution[star] || 0;
        const pct = total > 0 ? Math.round((count / total) * 100) : 0;
        return `
          <div class="bar-row">
            <span>${star}★</span>
            <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
            <span>${count}</span>
          </div>
        `;
      })
      .join('');

    renderSourceChips(reviews);
    renderReviews(reviews);
    openModal(detailModal);
  } catch (err) {
    showToast(err.message, 'error');
  }
};

function renderSourceChips(reviews) {
  const sources = ['All', ...new Set(reviews.map((r) => r.source || 'User'))];
  sourceFilterChips.innerHTML = sources
    .map(
      (src) => `<button type="button" class="chip-btn ${src === activeSourceFilter ? 'active' : ''}" data-source="${escapeHtml(src)}">${escapeHtml(src)}</button>`
    )
    .join('');

  sourceFilterChips.querySelectorAll('.chip-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeSourceFilter = btn.dataset.source;
      renderSourceChips(activeMovieReviews);
      const filtered = activeSourceFilter === 'All'
        ? activeMovieReviews
        : activeMovieReviews.filter((r) => (r.source || 'User') === activeSourceFilter);
      renderReviews(filtered);
    });
  });
}

syncImdbBtn.addEventListener('click', async () => {
  if (!activeMovieId) return;
  try {
    const res = await apiRequest(`/api/movies/${activeMovieId}/sync-sources`, {
      method: 'POST'
    });
    showToast(res.message);
    await Promise.all([openMovieDetail(activeMovieId), loadMovies(), loadProfile()]);
  } catch (err) {
    showToast(err.message, 'error');
  }
});

function isCriticSource(source) {
  return source === 'Rotten Tomatoes (Critics)' || source === 'Metacritic';
}

function isOwnReview(review) {
  if ((review.source || 'User') !== 'User') return false;
  const reviewer = String(review.reviewer_name || '').trim().toLowerCase();
  const profileFull = String((currentProfile && currentProfile.name) || 'Priyanshu Rawat').trim().toLowerCase();
  const profileFirst = profileFull.split(/\s+/)[0];
  return reviewer === profileFull || reviewer === profileFirst || reviewer === 'priyanshu';
}

function getSourceLink(source, movieTitle) {
  const q = encodeURIComponent(movieTitle || '');
  const s = String(source || 'User').toLowerCase();
  if (s === 'imdb') return `https://www.imdb.com/find/?q=${q}`;
  if (s.includes('rotten tomatoes')) return `https://www.rottentomatoes.com/search?search=${q}`;
  if (s === 'bookmyshow') return `https://in.bookmyshow.com/explore/movies?q=${q}`;
  if (s === 'letterboxd') return `https://letterboxd.com/search/${q}/`;
  if (s === 'metacritic') return `https://www.metacritic.com/search/${q}/`;
  if (s === 'google reviews') return `https://www.google.com/search?q=${q}+movie+reviews`;
  return null;
}

function renderReviewCardHtml(r) {
  const src = r.source || 'User';
  const extUrl = getSourceLink(src, activeMovieTitle);
  const canDelete = isOwnReview(r);
  const attribution = extUrl
    ? `Taken from <a href="${extUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(src)} &nearr;</a>`
    : 'Submitted by your profile';

  return `
    <div class="review-item">
      <div class="review-head">
        <div>
          <span class="review-author">${escapeHtml(r.reviewer_name)}</span>
          <span class="review-source ${getSourceClass(src)}">${escapeHtml(src)}</span>
        </div>
        <div style="display:flex;align-items:center;gap:10px;">
          <span class="review-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
          ${canDelete ? `<button class="btn btn-danger btn-sm" onclick="deleteReview(${r.id})">Delete</button>` : ''}
        </div>
      </div>
      <p class="review-comment">${escapeHtml(r.comment)}</p>
      <p class="review-taken-from">${attribution}</p>
    </div>
  `;
}

function renderReviews(reviews) {
  const critics = reviews.filter((r) => isCriticSource(r.source));
  const publicRevs = reviews.filter((r) => !isCriticSource(r.source));

  criticsSectionBadge.textContent = critics.length;
  publicSectionBadge.textContent = publicRevs.length;

  criticsReviewsList.innerHTML = critics.length
    ? critics.map(renderReviewCardHtml).join('')
    : '<p style="color:var(--muted);font-size:0.86rem;">No critic reviews in this filter.</p>';

  publicReviewsList.innerHTML = publicRevs.length
    ? publicRevs.map(renderReviewCardHtml).join('')
    : '<p style="color:var(--muted);font-size:0.86rem;">No general public reviews in this filter.</p>';
}

window.deleteReview = async function (reviewId) {
  try {
    await apiRequest(`/api/reviews/${reviewId}`, { method: 'DELETE' });
    showToast('Review deleted.');
    if (activeMovieId) {
      await openMovieDetail(activeMovieId);
    }
    await Promise.all([loadMovies(), loadProfile()]);
  } catch (err) {
    showToast(err.message, 'error');
  }
};

function setStarPicker(val) {
  selectedRating = val;
  starValueLabel.textContent = `${val} / 5`;
  starButtons.forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.value) <= val);
  });
}

starButtons.forEach((btn) => {
  btn.addEventListener('click', () => setStarPicker(Number(btn.dataset.value)));
});

reviewForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!activeMovieId) return;

  try {
    await apiRequest(`/api/movies/${activeMovieId}/reviews`, {
      method: 'POST',
      body: JSON.stringify({
        reviewer_name: reviewerNameInput.value,
        rating: selectedRating,
        source: reviewSourceInput.value,
        comment: reviewCommentInput.value
      })
    });
    reviewForm.reset();
    reviewerNameInput.value = 'Priyanshu';
    setStarPicker(5);
    showToast('Review submitted!');
    await Promise.all([openMovieDetail(activeMovieId), loadMovies(), loadProfile()]);
  } catch (err) {
    showToast(err.message, 'error');
  }
});

let searchDebounce = null;
searchInput.addEventListener('input', () => {
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(loadMovies, 200);
});

genreFilter.addEventListener('change', loadMovies);
sortSelect.addEventListener('change', loadMovies);

loadProfile();
loadMovies();

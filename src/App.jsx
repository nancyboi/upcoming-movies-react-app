import { useEffect, useState } from 'react'
import './App.css'
import Block from './components/block'

/**
 * Base URL for TMDB "upcoming" movies.
 * - We include `region=US` so TMDB tailors the list for that market.
 * - We will append `&page=<n>` for pagination inside the effect.
 */
const API_URL_BASE = "https://api.themoviedb.org/3/movie/upcoming?region=US";

/**
 * Request options for TMDB.
 * - `Authorization` should be a TMDB v4 Bearer token exposed by Vite.
 *   Example .env: VITE_REACT_APP_AUTHORIZATION="Bearer eyJhbGciOi..."
 * - Accept JSON responses.
 */
const REQUEST_OPTIONS = {
  method: 'GET',
  headers: {
    accept: 'application/json',
    Authorization: import.meta.env.VITE_REACT_APP_AUTHORIZATION,
  },
};

/**
 * Helper: returns true if the given date string (YYYY-MM-DD) is strictly AFTER "today".
 *
 * Why compare at *UTC midnight*?
 * - Comparing at UTC eliminates local-time edge cases (e.g., near midnight)
 *   where a local date might appear "today" or "tomorrow" depending on timezone.
 *
 * If you want to include titles releasing *today*, change the final comparison from `>` to `>=`.
 */
function isFutureDate(ymd) {
  if (!ymd) return false;

  // Parse YYYY-MM-DD
  const [y, m, d] = ymd.split('-').map(Number);

  // Convert the release date to a UTC timestamp at midnight
  const releaseUTC = Date.UTC(y, m - 1, d);

  // Compute "today" at UTC midnight
  const now = new Date();
  const todayUTC = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

  // Strictly in the future (use >= to include today)
  return releaseUTC > todayUTC;
}

/**
 * Desired number of movies to *always* display.
 * We'll paginate and collect future-dated titles until we reach this count
 * (or we run out of API pages).
 */
const TARGET_COUNT = 20;

function App() {
  /**
   * `futureMovies` holds only the movies with a release_date after today.
   * `isLoading` controls a simple loading state while we fetch/paginate.
   */
  const [futureMovies, setFutureMovies] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  /**
   * On mount, fetch from TMDB and keep paging until we have TARGET_COUNT
   * future-dated movies, or until TMDB indicates there are no more pages.
   */
  useEffect(() => {
    (async () => {
      try {
        let page = 1;        // start from page 1
        let collected = [];  // accumulator for future-dated results

        // Request more pages until we've collected enough or run out
        while (collected.length < TARGET_COUNT) {
          const res = await fetch(`${API_URL_BASE}&page=${page}`, REQUEST_OPTIONS);

          // Optional: throw on HTTP errors for catch/finally flow
          if (!res.ok) {
            throw new Error(`TMDB request failed with ${res.status}`);
          }

          const data = await res.json();

          // Defensive guards in case of unexpected shapes
          if (!data || !Array.isArray(data.results)) break;

          // Keep only titles releasing after today
          const futureOnly = data.results.filter(m => isFutureDate(m.release_date));

          // Accumulate into our list
          collected = collected.concat(futureOnly);

          // Stop if we've reached the last page or the page was empty
          const noMorePages =
            !data.total_pages || page >= data.total_pages || data.results.length === 0;

          if (noMorePages) break;

          page += 1; // next page
        }

        // Trim to exactly TARGET_COUNT (or fewer if not enough found)
        setFutureMovies(collected.slice(0, TARGET_COUNT));
      } catch (err) {
        console.error("Failed to load upcoming movies:", err);
      } finally {
        // Hide loading regardless of success/failure
        setIsLoading(false);
      }
    })();
  }, []);

  // Basic loading UI while we fetch/paginate
  if (isLoading) return <p>Loading...</p>;

  // If nothing future-dated was found across all pages
  if (!futureMovies.length) return <p>No upcoming movies found.</p>;

  // Sort futureMovies by release date
  futureMovies.sort((a, b) => (a.release_date > b.release_date) ? 1:-1)


  /**
   * Render the movie cards.
   * - `key` helps React reconcile items efficiently.
   * - Use HTTPS for TMDB images to avoid mixed-content warnings.
   * - Guard `poster_path` since it can be null/undefined for some titles.
   */

  const movieCards = futureMovies.map(movie => (
    <Block
      key={movie.id}
      title={movie.title}
      imgUrl={movie.poster_path ? `https://image.tmdb.org/t/p/w500/${movie.poster_path}` : undefined}
      backdrop={movie.backdrop_path ? `https://image.tmdb.org/t/p/w500/${movie.backdrop_path}` : undefined}
      overview={movie.overview}
      releaseDate={movie.release_date}
    />
  ));

  // Final UI
  return <>{movieCards}</>;
}

export default App;

/**
 * IDKstream — Geographic Game Services
 *
 * Core mathematical models for distance calculations (Haversine formula),
 * point scoring distributions, and local session persistence.
 */

import type { CountryCentroid, GameSession } from '../types';
import { COUNTRY_CENTROIDS } from '../assets/geo/countryCentroids';

/**
 * Calculates the great-circle distance between two points on the Earth's surface
 * using the Haversine formula.
 *
 * @param lat1 Latitude of first point in degrees
 * @param lon1 Longitude of first point in degrees
 * @param lat2 Latitude of second point in degrees
 * @param lon2 Longitude of second point in degrees
 * @returns Distance in kilometers
 */
export function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
      
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Computes proximity-based score based on distance in kilometers.
 * Tiers:
 * - 0 km (exact match): 5,000 pts
 * - <= 500 km: 4,000 - 4,999 pts (linear)
 * - <= 2,000 km: 2,000 - 3,999 pts (linear)
 * - <= 5,000 km: 500 - 1,999 pts (linear)
 * - > 5,000 km: 0 pts
 *
 * @param distanceKm Great-circle distance in km
 * @returns Point score (0 to 5000)
 */
export function calculateScore(distanceKm: number): number {
  if (distanceKm < 1) return 5000; // Let's allow <= 1km to count as exact match
  if (distanceKm <= 500) {
    // Range [0, 500] maps to [5000, 4000]
    const ratio = distanceKm / 500;
    return Math.round(5000 - 1000 * ratio);
  }
  if (distanceKm <= 2000) {
    // Range [500, 2000] maps to [4000, 2000]
    const ratio = (distanceKm - 500) / 1500;
    return Math.round(4000 - 2000 * ratio);
  }
  if (distanceKm <= 5000) {
    // Range [2000, 5000] maps to [2000, 500]
    const ratio = (distanceKm - 2000) / 3000;
    return Math.round(2000 - 1500 * ratio);
  }
  return 0;
}

/**
 * Look up centroid coordinates for a country code.
 *
 * @param countryCode ISO 3166-1 alpha-2 code
 * @returns Country centroid object or null
 */
export function getCountryCentroid(countryCode: string): CountryCentroid | null {
  if (!countryCode) return null;
  const upper = countryCode.toUpperCase();
  return COUNTRY_CENTROIDS[upper] || null;
}

const STORAGE_KEY = 'idkstream_game_session_v2';

/**
 * Loads the game session state from localStorage.
 * Initializes a new session if none is saved.
 */
export function loadSession(): GameSession {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
      const session = JSON.parse(data) as GameSession;
      if (
        typeof session.totalScore === 'number' &&
        typeof session.roundsPlayed === 'number' &&
        Array.isArray(session.rounds)
      ) {
        return session;
      }
    }
  } catch (error) {
    console.error('Failed to load game session from localStorage:', error);
  }

  return {
    totalScore: 0,
    roundsPlayed: 0,
    currentRound: 1,
    highScore: 0,
    rounds: [],
  };
}

/**
 * Persists the game session to localStorage.
 */
export function saveSession(session: GameSession): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch (error) {
    console.error('Failed to save game session to localStorage:', error);
  }
}

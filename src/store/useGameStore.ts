/**
 * IDKstream — Zustand Game Store
 *
 * Manages game sessions, active rounds, high scores, coordinate states,
 * and guess submission workflows. Decoupled from the streaming store.
 */

import { create } from 'zustand';
import type { GameRound, GameSession, IPTVChannel } from '../types';
import { useIDKStreamStore } from './useIDKStreamStore';
import {
  calculateScore,
  haversineDistance,
  getCountryCentroid,
  loadSession,
  saveSession,
} from '../services/gameService';

interface GameState {
  // States
  gameActive: boolean;
  currentRound: GameRound | null;
  session: GameSession;
  hoveredCountry: string | null;   // ISO 3166-1 alpha-2 code
  selectedCountry: string | null;  // ISO 3166-1 alpha-2 code
  isRevealing: boolean;            // Transition state during trajectory line drawing
  trajectoryData: {
    from: { lat: number; lng: number; name: string };
    to: { lat: number; lng: number; name: string };
  } | null;

  // Actions
  startGame: () => void;
  endGame: () => void;
  resetGame: () => void;
  selectCountry: (code: string | null) => void;
  setHoveredCountry: (code: string | null) => void;
  initRoundForStream: (stream: IPTVChannel) => void;
  submitGuess: () => void;
  nextRound: () => void;
}

export const useGameStore = create<GameState>((set, get) => ({
  // Initial states
  gameActive: false,
  currentRound: null,
  session: {
    totalScore: 0,
    roundsPlayed: 0,
    currentRound: 1,
    highScore: 0,
    rounds: [],
  },
  hoveredCountry: null,
  selectedCountry: null,
  isRevealing: false,
  trajectoryData: null,

  startGame: () => {
    if (get().gameActive) return;

    const session = loadSession();
    
    set({
      gameActive: true,
      session,
      hoveredCountry: null,
      selectedCountry: null,
      isRevealing: false,
      trajectoryData: null,
    });

    const currentStream = useIDKStreamStore.getState().currentStream;
    if (!currentStream) {
      useIDKStreamStore.getState().playNextRandomStream();
    } else {
      get().initRoundForStream(currentStream);
    }
  },

  endGame: () => {
    set({
      gameActive: false,
      currentRound: null,
      selectedCountry: null,
      hoveredCountry: null,
      isRevealing: false,
      trajectoryData: null,
    });
  },

  resetGame: () => {
    const freshSession: GameSession = {
      totalScore: 0,
      roundsPlayed: 0,
      currentRound: 1,
      highScore: get().session.highScore, // Retain high score
      rounds: [],
    };
    saveSession(freshSession);

    set({
      session: freshSession,
      currentRound: null,
      selectedCountry: null,
      hoveredCountry: null,
      isRevealing: false,
      trajectoryData: null,
    });

    // Start a fresh stream
    useIDKStreamStore.getState().playNextRandomStream();
  },

  selectCountry: (code) => {
    const { currentRound, isRevealing } = get();
    if (isRevealing || (currentRound && currentRound.isRevealed)) return;
    set({ selectedCountry: code ? code.toUpperCase() : null });
  },

  setHoveredCountry: (code) => {
    set({ hoveredCountry: code ? code.toUpperCase() : null });
  },

  initRoundForStream: (stream) => {
    const { session } = get();
    const roundNumber = session.rounds.length + 1;
    
    const newRound: GameRound = {
      roundNumber,
      targetStream: stream,
      targetCountryCode: stream.country.toUpperCase(),
      guessedCountryCode: null,
      isRevealed: false,
      score: 0,
      distanceKm: null,
    };

    set({
      currentRound: newRound,
      selectedCountry: null,
      hoveredCountry: null,
      isRevealing: false,
      trajectoryData: null,
    });
  },

  submitGuess: () => {
    const { currentRound, selectedCountry, isRevealing } = get();
    if (!currentRound || !selectedCountry || currentRound.isRevealed || isRevealing) return;

    const targetCode = currentRound.targetCountryCode;
    const guessCode = selectedCountry;

    const targetCentroid = getCountryCentroid(targetCode);
    const guessCentroid = getCountryCentroid(guessCode);

    let distanceKm = 15000; // Large penalty fallback if centroids are missing
    let score = 0;

    if (targetCentroid && guessCentroid) {
      distanceKm = haversineDistance(
        guessCentroid.lat,
        guessCentroid.lng,
        targetCentroid.lat,
        targetCentroid.lng
      );
      score = calculateScore(distanceKm);
    } else if (targetCode === guessCode) {
      // Centroid lookup failure but codes matched (e.g. edge cases)
      distanceKm = 0;
      score = 5000;
    }

    const updatedRound: GameRound = {
      ...currentRound,
      guessedCountryCode: guessCode,
      isRevealed: true,
      score,
      distanceKm,
    };

    // Calculate trajectory line data for the WebGL scene
    const trajectoryData = (targetCentroid && guessCentroid) ? {
      from: {
        lat: guessCentroid.lat,
        lng: guessCentroid.lng,
        name: guessCentroid.name,
      },
      to: {
        lat: targetCentroid.lat,
        lng: targetCentroid.lng,
        name: targetCentroid.name,
      },
    } : null;

    set({
      currentRound: updatedRound,
      isRevealing: true,
      trajectoryData,
    });

    // Animate and apply score after trajectory duration
    setTimeout(() => {
      const currentSession = get().session;
      const nextRounds = [...currentSession.rounds, updatedRound];
      const nextTotalScore = currentSession.totalScore + score;
      const nextHighScore = Math.max(currentSession.highScore, nextTotalScore);

      const updatedSession: GameSession = {
        ...currentSession,
        totalScore: nextTotalScore,
        roundsPlayed: currentSession.roundsPlayed + 1,
        currentRound: currentSession.currentRound + 1,
        highScore: nextHighScore,
        rounds: nextRounds,
      };

      saveSession(updatedSession);

      set({
        session: updatedSession,
        isRevealing: false,
      });
    }, 2500); // 2.5 second trajectory draw time
  },

  nextRound: () => {
    if (get().isRevealing) return;
    useIDKStreamStore.getState().playNextRandomStream();
  },
}));

// Reactive bridge to the stream store
useIDKStreamStore.subscribe((state) => {
  const currentStream = state.currentStream;
  const gameStore = useGameStore.getState();

  if (gameStore.gameActive && currentStream) {
    // If the game currentRound is null or tracking a different stream
    if (!gameStore.currentRound || gameStore.currentRound.targetStream.id !== currentStream.id) {
      gameStore.initRoundForStream(currentStream);
    }
  }
});

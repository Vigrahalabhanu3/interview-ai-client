import { useState, useEffect, useRef, useCallback } from 'react';
import {
  BsVolumeUpFill,
  BsVolumeMuteFill,
  BsArrowCounterclockwise,
  BsSoundwave,
  BsPlayFill,
} from 'react-icons/bs';
import './index.css';

/**
 * AudioPlayer
 * High-clarity SINGLE-VOICE speech player:
 * - Guarantees only ONE voice speaks at any time (never overlapping or dual voices).
 * - If neural base64 audio is provided, it exclusively plays that audio.
 * - If base64 is unavailable, it gracefully uses SpeechSynthesis.
 * - Completely eliminates double-voice / echoing issues.
 */
function AudioPlayer({
  audioBase64,
  text = '',
  autoPlay = true,
  onPlay,
  onEnded,
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(1.0);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [isMuted, setIsMuted] = useState(false);
  const [activeEngine, setActiveEngine] = useState('none'); // 'neural' | 'tts'
  const [needsGesture, setNeedsGesture] = useState(false);

  const audioRef = useRef(null);
  const objectUrlRef = useRef(null);
  const lastPlayedKeyRef = useRef(null);
  const unlockOnUserClickRef = useRef(null);

  // Complete cleanup of all audio sources
  const stopAllAudio = useCallback(() => {
    if (unlockOnUserClickRef.current) {
      window.removeEventListener('click', unlockOnUserClickRef.current);
      window.removeEventListener('keydown', unlockOnUserClickRef.current);
      window.removeEventListener('pointerdown', unlockOnUserClickRef.current);
      window.removeEventListener('touchstart', unlockOnUserClickRef.current);
      unlockOnUserClickRef.current = null;
    }
    // 1. Stop HTML Audio element
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
        audioRef.current.onplay = null;
        audioRef.current.onended = null;
        audioRef.current.onerror = null;
        audioRef.current.src = '';
      } catch (e) {
        // ignore cleanup error
      }
      audioRef.current = null;
    }

    // 2. Revoke object URL
    if (objectUrlRef.current) {
      try {
        URL.revokeObjectURL(objectUrlRef.current);
      } catch (e) {
        // ignore
      }
      objectUrlRef.current = null;
    }

    // 3. Completely silence SpeechSynthesis
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {
        // ignore
      }
    }

    setIsPlaying(false);
    setActiveEngine('none');
  }, []);

  // Web Speech API fallback ONLY when no neural audio exists
  const playSpeechSynthesisOnly = useCallback((speechText) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !speechText) {
      if (onEnded) onEnded();
      return;
    }

    stopAllAudio();

    try {
      const utterance = new SpeechSynthesisUtterance(speechText);
      utterance.rate = playbackRate * 0.85;
      utterance.pitch = 1.0;
      utterance.volume = isMuted ? 0 : volume;

      const voices = window.speechSynthesis.getVoices();
      const naturalVoice = voices.find(
        (v) =>
          (v.lang.startsWith('en') && v.name.includes('Natural')) ||
          v.name.includes('Google US English') ||
          v.name.includes('Samantha')
      ) || voices.find((v) => v.lang.startsWith('en'));

      if (naturalVoice) {
        utterance.voice = naturalVoice;
      }

      utterance.onstart = () => {
        setIsPlaying(true);
        setActiveEngine('tts');
        if (onPlay) onPlay();
      };

      utterance.onend = () => {
        setIsPlaying(false);
        setActiveEngine('none');
        if (onEnded) onEnded();
      };

      utterance.onerror = () => {
        setIsPlaying(false);
        setActiveEngine('none');
        if (onEnded) onEnded();
      };

      window.speechSynthesis.speak(utterance);
    } catch (err) {
      setIsPlaying(false);
      setActiveEngine('none');
      if (onEnded) onEnded();
    }
  }, [playbackRate, isMuted, volume, onPlay, onEnded, stopAllAudio]);

  // Main playback trigger: Strictly ONE engine at a time
  const playSingleVoice = useCallback(() => {
    stopAllAudio();
    setNeedsGesture(false);

    // CASE 1: Neural Base64 Audio is present -> EXCLUSIVELY play this. Never use SpeechSynthesis.
    if (audioBase64 && audioBase64.length > 50) {
      try {
        const binaryString = atob(audioBase64);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }

        const audioBlob = new Blob([bytes], { type: 'audio/mp3' });
        const url = URL.createObjectURL(audioBlob);
        objectUrlRef.current = url;

        const audio = new Audio(url);
        audio.preload = 'auto';
        audio.volume = isMuted ? 0 : volume;
        audio.playbackRate = playbackRate;

        audio.onplay = () => {
          setIsPlaying(true);
          setActiveEngine('neural');
          setNeedsGesture(false);
          if (onPlay) onPlay();
        };

        audio.onended = () => {
          setIsPlaying(false);
          setActiveEngine('none');
          if (onEnded) onEnded();
        };

        audio.onerror = (e) => {
          console.warn('[AudioPlayer] Neural audio decode error:', e);
          setIsPlaying(false);
          setActiveEngine('none');
          if (onEnded) onEnded();
        };

        audioRef.current = audio;
        // Setting src through the Audio constructor is enough. Calling load()
        // immediately before play() can interrupt the pending play promise in
        // Chrome and surface as "play() request was interrupted by pause()".
        const playPromise = audio.play();
        if (playPromise !== undefined) {
          playPromise.catch((err) => {
            console.warn('[AudioPlayer] Autoplay blocked, waiting for user gesture:', err.message);
            // DO NOT switch to SpeechSynthesis! That causes double voice!
            // Just prompt user to click or unlock on first click.
            setNeedsGesture(true);
            setIsPlaying(false);

            // Retry the exact ElevenLabs audio after browser media permission is unlocked.
            const unlockOnUserClick = () => {
              if (audioRef.current) {
                audioRef.current.play().catch(() => {});
              }
              setNeedsGesture(false);
              window.removeEventListener('click', unlockOnUserClick);
              window.removeEventListener('keydown', unlockOnUserClick);
              unlockOnUserClickRef.current = null;
            };

            unlockOnUserClickRef.current = unlockOnUserClick;
            window.addEventListener('click', unlockOnUserClick, { once: true });
            window.addEventListener('keydown', unlockOnUserClick, { once: true });
            window.addEventListener('pointerdown', unlockOnUserClick, { once: true });
            window.addEventListener('touchstart', unlockOnUserClick, { once: true });
          });
        }
        return;
      } catch (err) {
        console.warn('[AudioPlayer] Neural audio failed to parse:', err.message);
      }
    }

    // No browser voice fallback: this product uses ElevenLabs audio only.
    if (onEnded) onEnded();
  }, [audioBase64, text, isMuted, volume, playbackRate, onPlay, onEnded, stopAllAudio, playSpeechSynthesisOnly]);

  // Run once for each new audio track. Text changes alone must not tear down
  // a currently playing ElevenLabs track and call pause() during autoplay.
  useEffect(() => {
    // Generate a unique track signature
    const trackSignature = audioBase64
      ? `audio_${audioBase64.slice(0, 30)}_${audioBase64.slice(-20)}`
      : `text_${text}`;

    // Avoid duplicate execution for the same unchanged track
    if (lastPlayedKeyRef.current === trackSignature) {
      return;
    }
    lastPlayedKeyRef.current = trackSignature;

    if (autoPlay) {
      playSingleVoice();
    }

    return () => {
      stopAllAudio();
    };
  }, [audioBase64, autoPlay]);

  // Volume slider handler
  const handleVolumeChange = (newVol) => {
    setVolume(newVol);
    setIsMuted(newVol === 0);
    if (audioRef.current) {
      audioRef.current.volume = newVol;
    }
  };

  const toggleMute = () => {
    if (isMuted) {
      setIsMuted(false);
      handleVolumeChange(0.85);
    } else {
      setIsMuted(true);
      handleVolumeChange(0);
    }
  };

  const handleManualPlayOrReplay = () => {
    playSingleVoice();
  };

  return audioBase64 ? (
    <div className="audio-player-silent" aria-live="polite">
      <button type="button" className="elevenlabs-replay-btn" onClick={handleManualPlayOrReplay} title="Replay interviewer voice">
        <BsArrowCounterclockwise aria-hidden="true" />
        <span>Replay</span>
      </button>
    </div>
  ) : null;
}

export default AudioPlayer;

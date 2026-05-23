import { useState, useRef, useEffect, useCallback } from "react";
import { base44 } from "../api/base44Client"; 
import { Plus, Music } from "lucide-react";

import { Button } from "../components/ui/button";
import PlayerControls from "../components/player/PlayerControls";
import ProgressBar from "../components/player/ProgressBar";
import VolumeControl from "../components/player/VolumeControl";
import TrackList from "../components/player/TrackList";
import TrackUpload from "../components/player/TrackUpload";
import { motion, AnimatePresence } from "framer-motion";

export default function Player() {
  const [tracks, setTracks] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [loading, setLoading] = useState(true);

  const audioRef = useRef(null);
  const currentTrack = tracks[currentIndex] || null;

  const loadTracks = useCallback(async () => {
    setLoading(true);
    try {
      const data = await base44.entities.Track.list("-created_date");
      setTracks(data);
    } catch (error) {
      console.error("Error loading tracks:", error);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadTracks();
  }, [loadTracks]);

  // Sync audio src when track changes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    audio.src = currentTrack.file_url;
    audio.load();
    if (isPlaying) audio.play().catch(err => console.log("Playback error:", err));
  }, [currentIndex, currentTrack?.file_url, isPlaying]);

  // Sync volume/muted
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    audio.muted = muted;
  }, [volume, muted]);

  const handlePlayPause = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play().catch(err => console.log("Playback error:", err));
      setIsPlaying(true);
    }
  };

  const handleSeek = (value) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = value;
    setCurrentTime(value);
  };

  const goToTrack = (index) => {
    setCurrentIndex(index);
    setIsPlaying(true);
    setTimeout(() => audioRef.current?.play().catch(err => console.log(err)), 50);
  };

  const handlePrev = () => {
    if (currentTime > 3) {
      handleSeek(0);
    } else {
      const prev = currentIndex > 0 ? currentIndex - 1 : tracks.length - 1;
      goToTrack(prev);
    }
  };

  const handleNext = useCallback(() => {
    if (tracks.length === 0) return;
    let next;
    if (shuffle) {
      next = Math.floor(Math.random() * tracks.length);
    } else {
      next = (currentIndex + 1) % tracks.length;
    }
    goToTrack(next);
  }, [tracks, currentIndex, shuffle]);

  const handleEnded = () => {
    if (repeat) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(err => console.log(err));
    } else {
      handleNext();
    }
  };

  const handleDelete = async (id) => {
    try {
      await base44.entities.Track.delete(id);
      const newTracks = tracks.filter((t) => t.id !== id);
      setTracks(newTracks);
      
      if (newTracks.length === 0) {
        setIsPlaying(false);
        setCurrentIndex(0);
      } else if (currentIndex >= newTracks.length) {
        setCurrentIndex(newTracks.length - 1);
      }
    } catch (error) {
      console.error("Error deleting track:", error);
    }
  };

  const glowColors = [
    "263 90% 70%", "200 90% 65%", "320 85% 65%",
    "160 80% 55%", "30 90% 65%", "280 85% 68%"
  ];
  const glowColor = glowColors[currentIndex % glowColors.length];

  return (
    <div className="min-h-screen bg-background flex flex-col lg:flex-row">
      <audio
        ref={audioRef}
        onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime || 0)}
        onDurationChange={() => setDuration(audioRef.current?.duration || 0)}
        onEnded={handleEnded}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />

      {/* Left panel - Now Playing */}
      <div className="lg:w-[400px] lg:min-h-screen flex flex-col items-center justify-center p-8 relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-10 transition-all duration-1000"
          style={{
            background: `radial-gradient(ellipse at 50% 40%, hsl(${glowColor}) 0%, transparent 70%)`,
          }}
        />

        <div className="relative z-10 w-full max-w-sm flex flex-col items-center gap-8">
          <div className="self-start">
            <h1 className="font-grotesk text-2xl font-bold text-foreground tracking-tight">
              Wave<span className="text-primary">.</span>
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">Your music, your way</p>
          </div>

          {/* Album art */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIndex}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.3 }}
              className="w-56 h-56 rounded-3xl flex items-center justify-center shadow-2xl"
              style={{
                background: currentTrack?.cover_url
                  ? "transparent"
                  : `linear-gradient(135deg, hsl(${glowColor} / 0.3), hsl(${glowColor} / 0.1))`,
                boxShadow: `0 20px 60px hsl(${glowColor} / 0.25)`,
                border: `1px solid hsl(${glowColor} / 0.2)`,
              }}
            >
              {currentTrack?.cover_url ? (
                <img
                  src={currentTrack.cover_url}
                  alt={currentTrack.title}
                  className="w-full h-full rounded-3xl object-cover"
                />
              ) : (
                <Music
                  className="w-20 h-20"
                  style={{ color: `hsl(${glowColor})`, opacity: 0.6 }}
                />
              )}
            </motion.div>
          </AnimatePresence>

          {/* Track info */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIndex + "-info"}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="text-center w-full"
            >
              <p className="text-xl font-grotesk font-semibold text-foreground truncate">
                {currentTrack?.title || "No track selected"}
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                {currentTrack?.artist || (tracks.length > 0 ? "Unknown Artist" : "Add tracks to begin")}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* Progress */}
          <div className="w-full">
            <ProgressBar
              currentTime={currentTime}
              duration={duration}
              onSeek={handleSeek}
            />
          </div>

          {/* Controls */}
          <PlayerControls
            isPlaying={isPlaying}
            onPlayPause={handlePlayPause}
            onPrev={handlePrev}
            onNext={handleNext}
            shuffle={shuffle}
            onShuffleToggle={() => setShuffle((s) => !s)}
            repeat={repeat}
            onRepeatToggle={() => setRepeat((r) => !r)}
            disabled={tracks.length === 0}
          />

          {/* Volume */}
          <div className="w-full flex items-center justify-end">
            <VolumeControl
              volume={volume}
              onVolumeChange={setVolume}
              muted={muted}
              onMuteToggle={() => setMuted((m) => !m)}
            />
          </div>
        </div>
      </div>

      {/* Right panel - Track list */}
      <div className="flex-1 border-t lg:border-t-0 lg:border-l border-border flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 border-b border-border">
          <div>
            <h2 className="font-grotesk font-semibold text-foreground">Library</h2>
            <p className="text-xs text-muted-foreground mt-0.5">{tracks.length} tracks</p>
          </div>
          <Button
            onClick={() => setShowUpload(true)}
            size="sm"
            className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2"
          >
            <Plus className="w-4 h-4" /> Add Track
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {showUpload ? (
            <TrackUpload onComplete={() => { setShowUpload(false); loadTracks(); }} onCancel={() => setShowUpload(false)} />
          ) : (
            <TrackList
              tracks={tracks}
              currentIndex={currentIndex}
              isPlaying={isPlaying}
              onTrackSelect={goToTrack}
              onTrackDelete={handleDelete}
              loading={loading}
            />
          )}
        </div>
      </div>
    </div>
  );
}

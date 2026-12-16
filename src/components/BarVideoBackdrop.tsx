import {useState} from 'react';
import {BAR_MATRIX_VIDEO_URL} from '../data/mediaAssets.ts';

interface BarVideoBackdropProps {
  opacityClass?: string;
}

/**
 * Renders the user-provided looping video silently like an animated GIF
 * behind platform bars with a high-contrast neon dark tint scrim.
 */
export function BarVideoBackdrop({opacityClass = 'opacity-50'}: BarVideoBackdropProps) {
  const [videoFailed, setVideoFailed] = useState(false);

  return (
    <div
      aria-hidden="true"
      data-testid="bar-video-backdrop"
      className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none"
    >
      {!videoFailed && (
        <video
          src={BAR_MATRIX_VIDEO_URL}
          autoPlay
          loop
          muted
          playsInline
          disablePictureInPicture
          preload="auto"
          onError={() => setVideoFailed(true)}
          className={`w-full h-full object-cover object-center saturate-125 ${opacityClass}`}
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-[#040D1A]/75 via-[#071527]/60 to-[#040D1A]/78" />
    </div>
  );
}

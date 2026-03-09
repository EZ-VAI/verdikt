import { useState, useEffect, useRef } from 'react';
import judgeCat from '@/assets/judge-cat-new.png';

interface CatTypingPeekProps {
  isTyping: boolean;
}

/**
 * Animation 1: Cat peeks up from below the textarea after 3s of typing.
 * Hides when user stops typing for 2s.
 * Must be placed inside a relative + overflow-hidden container.
 */
const CatTypingPeek = ({ isTyping }: CatTypingPeekProps) => {
  const [show, setShow] = useState(false);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isTyping) {
      // Clear hide timer
      if (hideTimer.current) clearTimeout(hideTimer.current);

      // Start show timer (3s of typing)
      if (!show && !typingTimer.current) {
        typingTimer.current = setTimeout(() => {
          setShow(true);
          typingTimer.current = null;
        }, 3000);
      }
    } else {
      // Clear show timer
      if (typingTimer.current) {
        clearTimeout(typingTimer.current);
        typingTimer.current = null;
      }

      // Start hide timer (2s idle)
      if (show) {
        hideTimer.current = setTimeout(() => {
          setShow(false);
        }, 2000);
      }
    }

    return () => {
      if (typingTimer.current) clearTimeout(typingTimer.current);
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, [isTyping, show]);

  return (
    <div
      className="cat-typing-peek-container"
      style={{
        position: 'absolute',
        bottom: 0,
        right: 12,
        width: 40,
        height: 40,
        pointerEvents: 'none',
        overflow: 'hidden',
        zIndex: 10,
      }}
    >
      <div
        className={`cat-typing-peek ${show ? 'cat-typing-peek--visible' : ''}`}
        style={{
          position: 'absolute',
          bottom: 0,
          width: 40,
          height: 40,
          transition: 'transform 0.4s ease-in-out, opacity 0.2s ease',
          transform: show ? 'translateY(40%)' : 'translateY(110%)',
          opacity: show ? 1 : 0,
        }}
      >
        <img
          src={judgeCat}
          alt=""
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'top center',
            borderRadius: '50% 50% 0 0',
          }}
        />
        {/* Reading eyes overlay */}
        {show && (
          <div
            className="cat-reading-eyes"
            style={{
              position: 'absolute',
              top: 6,
              left: 0,
              width: '100%',
              height: 10,
              background: 'transparent',
            }}
          />
        )}
      </div>
    </div>
  );
};

export default CatTypingPeek;

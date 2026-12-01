import { useEffect, useRef, useState } from 'react';

const ORIGIN = 'https://www.youtube-nocookie.com';

/**
 * Tells the kids' lesson when its YouTube episode has finished. The player reports its state by
 * message once asked; in case a browser blocks that, an "I watched it" button is offered after
 * the video's own length, so a child is never stuck.
 */
export function useYouTubeEnd(video, onEnd) {
  const frameRef = useRef(null);
  const onEndRef = useRef(onEnd);
  const [canConfirm, setCanConfirm] = useState(false);
  useEffect(() => { onEndRef.current = onEnd; });

  const id = video?.id;
  const seconds = video?.seconds;
  useEffect(() => {
    if (!id) return undefined;
    const listen = (event) => {
      if (event.origin !== ORIGIN || event.source !== frameRef.current?.contentWindow) return;
      let data;
      try { data = JSON.parse(event.data); } catch { return; }
      const state = data.event === 'onStateChange' ? data.info : data.info?.playerState;
      if (state === 0) onEndRef.current();
    };
    window.addEventListener('message', listen);
    const timer = window.setTimeout(() => setCanConfirm(true), seconds * 1000);
    return () => { window.removeEventListener('message', listen); window.clearTimeout(timer); };
  }, [id, seconds]);

  const onFrameLoad = () => {
    const target = frameRef.current?.contentWindow;
    target?.postMessage(JSON.stringify({ event: 'listening', id, channel: 'widget' }), ORIGIN);
    target?.postMessage(JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'], id, channel: 'widget' }), ORIGIN);
  };

  return { frameRef, onFrameLoad, canConfirm };
}

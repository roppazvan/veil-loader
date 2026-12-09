// React 18 or 19. The package only needs to be imported once, anywhere in the client bundle.
import { useEffect, useRef } from 'react';
import 'veil-loader';

/**
 * Shows the loader until `src` is set, then reveals the picture.
 * `onRevealed` is called once the picture is fully shown.
 */
export function GeneratedImage({ src, alt = '', onRevealed, style }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !onRevealed) return;
    el.addEventListener('veil-revealed', onRevealed);
    return () => el.removeEventListener('veil-revealed', onRevealed);
  }, [onRevealed]);

  return (
    <veil-loader ref={ref} phase={src ? 'done' : 'loading'} style={style}>
      {/* Keep the <img> mounted; the loader hides it until the reveal has finished. */}
      <img src={src || undefined} alt={alt} />
    </veil-loader>
  );
}

// Usage:
//   const [src, setSrc] = useState(null);
//   useEffect(() => { generateImage(prompt).then(setSrc); }, [prompt]);
//   return <GeneratedImage src={src} style={{ width: 400 }} />;

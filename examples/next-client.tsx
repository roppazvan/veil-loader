'use client';
// Next.js App Router. The element is defined in the browser only, so import the package in an effect.
import { useEffect } from 'react';

export function GeneratedImage({ src, alt = '' }: { src: string | null; alt?: string }) {
  useEffect(() => {
    import('veil-loader');
  }, []);

  return (
    <veil-loader phase={src ? 'done' : 'loading'} style={{ width: 400 }}>
      <img src={src ?? undefined} alt={alt} />
    </veil-loader>
  );
}

// Add this file to a React + TypeScript project so <veil-loader> type-checks in JSX.
import type { DetailedHTMLProps, HTMLAttributes } from 'react';
import type { VeilLoader, VeilLoaderAttributes } from 'veil-loader';

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'veil-loader': DetailedHTMLProps<HTMLAttributes<VeilLoader>, VeilLoader> & VeilLoaderAttributes;
    }
  }
}

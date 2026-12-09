/** Attributes understood by `<veil-loader>`. Lengths are pixels ("24") or a share of the width ("3.4%"). */
export interface VeilLoaderAttributes {
  /** "loading" (default) runs the loop; "done" reveals the slotted picture. */
  phase?: 'loading' | 'done';
  /** Corner radius of the loading shape. Default "14%". */
  radius?: string;
  /** Width of the soft edge. Default "3.4%". */
  feather?: string;
  /** Corner radius of the revealed picture. Default "5.6%". */
  'result-radius'?: string;
  /** Loop speed multiplier. Default 1. */
  speed?: string | number;
  /** Keep the loader's own shape on reveal and crop the picture to it. */
  'keep-ratio'?: boolean | '';
}

/**
 * `<veil-loader>` custom element. Importing the package registers it.
 * Put exactly one `<img>` inside; it stays hidden until the reveal has finished.
 */
export declare class VeilLoader extends HTMLElement {
  /** "loading" or "done". Mirrors the `phase` attribute. */
  phase: 'loading' | 'done';
  /** Starts the reveal (same as `phase = "done"`). Resolves once the picture is fully shown. */
  reveal(): Promise<void>;
}
export default VeilLoader;

declare global {
  interface HTMLElementTagNameMap {
    'veil-loader': VeilLoader;
  }
  interface HTMLElementEventMap {
    /** Fired on `<veil-loader>` once the picture is fully shown. Bubbles. */
    'veil-revealed': CustomEvent<void>;
  }
}

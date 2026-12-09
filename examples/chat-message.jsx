// A message part for a chat UI where an agent generates images through a tool call.
// It is driven by the tool call's status, whatever SDK you use to stream it.
import 'veil-loader';

/**
 * @param {object}  props
 * @param {'running' | 'done' | 'error'} props.status  State of the image tool call.
 * @param {string}  [props.url]          Image URL, once the tool has returned it.
 * @param {string}  [props.aspectRatio]  The size that was requested, as a CSS ratio. Default "1 / 1".
 * @param {string}  [props.alt]          Usually the prompt.
 */
export function GeneratedImagePart({ status, url, aspectRatio = '1 / 1', alt = '' }) {
  // The loader has no error state: swap it for your own message.
  if (status === 'error') return <p role="alert">The image could not be generated.</p>;

  return (
    // keep-ratio: the slot already has its final shape, so the loader should not resize on reveal.
    <veil-loader
      phase={status === 'done' && url ? 'done' : 'loading'}
      keep-ratio=""
      style={{ width: 'min(100%, 420px)', aspectRatio }}
    >
      {/* Keep the <img> mounted from the start; the loader hides it until the reveal has finished. */}
      <img src={url || undefined} alt={alt} />
    </veil-loader>
  );
}

// In a message renderer:
//
//   message.parts.map((part) =>
//     part.type === 'image-generation'
//       ? <GeneratedImagePart key={part.id} status={part.status} url={part.url} aspectRatio={part.aspectRatio} alt={part.prompt} />
//       : <TextPart key={part.id} text={part.text} />
//   )

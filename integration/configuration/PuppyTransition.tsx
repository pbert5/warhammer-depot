import './puppy-transition.css';

/** The route controls the timing. Keep the decorative layer out of the focus order. */
export function PuppyTransition() {
  return (
    <div className="puppy-transition" aria-hidden="true">
      <span>✦</span>
      <span>♡</span>
      <span>✧</span>
    </div>
  );
}

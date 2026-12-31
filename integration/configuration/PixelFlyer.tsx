import './pixel-flyer.css';

/**
 * The tiny flyer deliberately returns a group, rather than an SVG root. The
 * parade owns the viewBox, translation, trail and hit target around it.
 * Coordinates are a 32 × 24 integer pixel grid; the contour is part of the
 * sprite so it stays crisp when the art is scaled up.
 */
export function PixelFlyer() {
  return (
    <g className="pixel-flyer" shapeRendering="crispEdges" aria-hidden="true">
      {/* segmented, ribbon-like tail at the left edge */}
      <g className="pixel-flyer__tail">
        <path className="pixel-flyer__tail-line" d="M12 14C9 14 9 11 7 11C5 11 5 8 3 8C1 8 1 6 2 4" />
        <path className="pixel-flyer__tail-segment" d="M9 13h2v2H9Zm-3-3h2v2H6ZM2 6h2v2H2Z" />
      </g>

      {/* body silhouette and soft violet shaded tuxedo coat */}
      <path
        className="pixel-flyer__contour"
        d="M8 10h3V8h3V6h6v2h3v2h2v6h-2v3H11v-2H8Z"
      />
      <path className="pixel-flyer__coat" d="M10 11h3V9h3V8h4v2h3v2h2v4h-2v2H12v-2h-2Z" />
      <path className="pixel-flyer__coat-light" d="M13 9h4v2h3v4h-7v-3h2v-2h-2Z" />
      <path className="pixel-flyer__bib" d="M19 11h4v2h2v4h-2v2h-4v-2h-2v-4h2Z" />
      <path className="pixel-flyer__bib-shadow" d="M22 13h3v4h-2v2h-2v-2h1Z" />

      {/* rear and forward ears; the ear-inner blocks read at small sizes */}
      <g className="pixel-flyer__ears">
        <path className="pixel-flyer__contour" d="M21 10V3h2V1h3v8h-2v2Z" />
        <path className="pixel-flyer__ear" d="M23 8V3h2v5Z" />
        <path className="pixel-flyer__contour" d="M26 10V4h2v2h2v7h-2Z" />
        <path className="pixel-flyer__ear" d="M28 11V6h1v5Z" />
      </g>

      {/* face, tiny smile and rosy cheek */}
      <g className="pixel-flyer__head">
        <path className="pixel-flyer__face" d="M21 9h6v2h3v5h-2v3h-7v-2h-2v-5h2Z" />
        <path className="pixel-flyer__eye" d="M22 11h2v2h-2Z" />
        <path className="pixel-flyer__eye pixel-flyer__eye--far" d="M27 11h2v2h-2Z" />
        <path className="pixel-flyer__eye-glint" d="M22 11h1v1h-1Zm5 0h1v1h-1Z" />
        <path className="pixel-flyer__cheek" d="M21 14h2v1h-2Zm7 0h2v1h-2Z" />
        <path className="pixel-flyer__smile" d="M24 15h1v1h2v1h-3Z" />
        <path className="pixel-flyer__nose" d="M29 14h1v1h-1Z" />
        <path className="pixel-flyer__eyelid" d="M27 12h2" />
      </g>

      {/* four stubby paws, each a separately animated pose */}
      <g className="pixel-flyer__feet">
        <g className="pixel-flyer__leg pixel-flyer__leg--one"><path className="pixel-flyer__contour" d="M10 17h3v4h-1v2H9v-2h1Z" /><path className="pixel-flyer__paw" d="M11 18h1v3h-1v1h-1v-1h1Z" /></g>
        <g className="pixel-flyer__leg pixel-flyer__leg--two"><path className="pixel-flyer__contour" d="M14 18h3v3h1v2h-4Z" /><path className="pixel-flyer__paw" d="M15 19h2v2h-2Z" /></g>
        <g className="pixel-flyer__leg pixel-flyer__leg--three"><path className="pixel-flyer__contour" d="M22 18h3v3h1v2h-4Z" /><path className="pixel-flyer__paw" d="M23 19h2v2h-2Z" /></g>
        <g className="pixel-flyer__leg pixel-flyer__leg--four"><path className="pixel-flyer__contour" d="M26 17h3v4h1v2h-4Z" /><path className="pixel-flyer__paw" d="M27 18h1v3h-1v1h-1v-1h1Z" /></g>
      </g>

      {/* hot-pink little jetpack and heart tag */}
      <g className="pixel-flyer__jetpack">
        <path className="pixel-flyer__contour" d="M8 11h3v2h1v5H9v-2H7v-3h1Z" />
        <path className="pixel-flyer__jet" d="M9 12h2v4H9v-1H8v-2h1Z" />
        <path className="pixel-flyer__flame" d="M9 16h2v2H9Z" />
      </g>
      <g className="pixel-flyer__tag">
        <path className="pixel-flyer__tag-chain" d="M22 17h1v2h-1Z" />
        <path className="pixel-flyer__tag-heart" d="M22 19h1v-1h1v1h1v2h-1v1h-1v-1h-1Z" />
        <path className="pixel-flyer__tag-glint" d="M23 19h1v1h-1Z" />
      </g>
    </g>
  );
}

export default PixelFlyer;

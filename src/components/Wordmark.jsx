// "ANH BIEN" as strokes, drawn three times in red, green and blue. Together they make
// white; the halo engine pulls them apart with --dx and --dy.
export default function Wordmark() {
  return (
    <svg className="mark" viewBox="0 0 412 224" aria-hidden="true">
      <defs>
        <g id="wordmark">
          <path d="M8 100L62 9L116 100M152 100V0M152 6L254 94M254 100V0M298 0V100M404 0V100M298 50H404" />
          <circle cx="62" cy="80" r="10" strokeWidth="8" />
          <path d="M8 124V224M0 131.5H74a21 21 0 0 1 0 42H8M74 173.5h8a21.5 21.5 0 0 1 0 43H0M137 124V224M170 131.5H274M178 174H264M170 216.5H274M178 124V224M306 224V124M306 130L404 218M404 224V124" />
        </g>
      </defs>
      <use href="#wordmark" className="r" />
      <use href="#wordmark" className="g" />
      <use href="#wordmark" className="b" />
    </svg>
  );
}

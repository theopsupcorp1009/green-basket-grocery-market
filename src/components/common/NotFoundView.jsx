// Shared illustration + layout for every "not found" screen in the app.
// Pure presentational component so it can be used from Server and Client Components.

export const primaryActionClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2";

export const secondaryActionClass =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:border-emerald-400 hover:text-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2";

export const NotFoundIllustration = ({
  className = "h-44 w-auto sm:h-52",
}) => (
  <svg
    viewBox="0 0 280 210"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <circle cx="140" cy="105" r="92" fill="#ECFDF5" />
    <circle
      cx="140"
      cy="105"
      r="102"
      stroke="#A7F3D0"
      strokeWidth="2"
      strokeDasharray="6 10"
      strokeLinecap="round"
    />

    {/* Floating accents */}
    <circle cx="42" cy="52" r="5" fill="#6EE7B7" />
    <circle cx="238" cy="160" r="7" fill="#FDE68A" />
    <circle cx="228" cy="44" r="4" fill="#A7F3D0" />
    <path
      d="M34 138l6 6m0-6l-6 6"
      stroke="#6EE7B7"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path
      d="M244 84l4 4m0-4l-4 4"
      stroke="#FCD34D"
      strokeWidth="3"
      strokeLinecap="round"
    />

    {/* Grocery basket */}
    <path
      d="M104 96c0-22 12-36 27-36s27 14 27 36"
      stroke="#047857"
      strokeWidth="7"
      strokeLinecap="round"
    />
    <path
      d="M92 96h78l-8 58a12 12 0 0 1-12 10h-38a12 12 0 0 1-12-10l-8-58Z"
      fill="#059669"
    />
    <path
      d="M118 112l3 36M140 112v36M162 112l-3 36"
      stroke="#A7F3D0"
      strokeWidth="5"
      strokeLinecap="round"
    />
    <rect x="86" y="90" width="90" height="12" rx="6" fill="#34D399" />

    {/* Magnifying glass */}
    <circle
      cx="198"
      cy="112"
      r="30"
      fill="#FFFFFF"
      stroke="#059669"
      strokeWidth="7"
    />
    <circle cx="198" cy="112" r="20" fill="#D1FAE5" />
    <path
      d="M220 134l19 19"
      stroke="#059669"
      strokeWidth="9"
      strokeLinecap="round"
    />
    <path
      d="M190 113c6 2 12 0 16-6M191 119c5 6 13 7 19 3"
      stroke="#059669"
      strokeWidth="4"
      strokeLinecap="round"
    />

    {/* 404 tag */}
    <rect
      x="40"
      y="148"
      width="70"
      height="32"
      rx="16"
      fill="#FFFFFF"
      stroke="#A7F3D0"
      strokeWidth="2"
    />
    <text
      x="75"
      y="169"
      textAnchor="middle"
      fontSize="15"
      fontWeight="800"
      fill="#059669"
      fontFamily="ui-sans-serif, system-ui, sans-serif"
      letterSpacing="2"
    >
      404
    </text>
  </svg>
);

const NotFoundView = ({
  badge = "Error 404",
  title,
  description,
  children,
  variant = "page",
}) => {
  if (variant === "panel") {
    return (
      <section
        aria-labelledby="not-found-title"
        className="mt-2 flex flex-col items-center justify-center rounded-3xl border border-slate-200/80 bg-white px-5 py-10 text-center shadow-sm sm:px-8 sm:py-14"
      >
        <NotFoundIllustration className="h-36 w-auto sm:h-44" />
        <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-amber-100 bg-amber-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-700 sm:text-xs">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          {badge}
        </span>
        <h1
          id="not-found-title"
          className="mt-3 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl"
        >
          {title}
        </h1>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">
          {description}
        </p>
        {children && (
          <div className="mt-6 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row sm:flex-wrap">
            {children}
          </div>
        )}
      </section>
    );
  }

  return (
    <section
      aria-labelledby="not-found-title"
      className="relative flex min-h-[70vh] w-full flex-col items-center justify-center overflow-hidden bg-slate-50 px-4 py-14 text-center sm:px-6 sm:py-20"
    >
      <div className="pointer-events-none absolute -left-24 top-10 h-64 w-64 rounded-full bg-emerald-100/60 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-amber-100/50 blur-3xl" />

      <div className="relative flex w-full max-w-xl flex-col items-center">
        <NotFoundIllustration />

        <span className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700 sm:text-xs">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          {badge}
        </span>

        <h1
          id="not-found-title"
          className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl"
        >
          {title}
        </h1>

        <p className="mt-3 max-w-lg text-sm leading-relaxed text-slate-500 sm:text-base">
          {description}
        </p>

        {children && (
          <div className="mt-7 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row sm:flex-wrap">
            {children}
          </div>
        )}
      </div>
    </section>
  );
};

export default NotFoundView;

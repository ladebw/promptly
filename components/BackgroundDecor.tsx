/**
 * Understated decorative wash behind every page: a few very soft blurred orbs
 * so the cream background never reads as a flat fill. Purely presentational.
 */
export function BackgroundDecor() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div
        className="absolute -top-44 left-1/2 h-[560px] w-[560px] -translate-x-1/2 rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, rgba(255,176,126,0.42), rgba(255,208,178,0.16) 48%, rgba(255,255,255,0) 72%)",
        }}
      />
      <div
        className="absolute -right-40 top-16 h-[440px] w-[440px] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(255,214,180,0.5), rgba(255,238,218,0) 70%)",
        }}
      />
      <div
        className="absolute -left-48 top-[36%] h-[460px] w-[460px] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(238,227,241,0.7), rgba(238,227,241,0) 70%)",
        }}
      />
      <div
        className="absolute -bottom-40 right-[6%] h-[400px] w-[400px] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(235,240,216,0.8), rgba(235,240,216,0) 70%)",
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-[34%]"
        style={{
          background:
            "linear-gradient(to bottom, rgba(255,252,247,0), rgba(255,250,243,0.9))",
        }}
      />
    </div>
  );
}

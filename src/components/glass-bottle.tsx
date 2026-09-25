type Pose = "idle" | "cast" | "wash" | "still";

export function GlassBottle({ pose }: { pose: Pose }) {
  return (
    <div className={`bottle-wrap pose-${pose}`} aria-hidden="true">
      <img src="/bottle.jpg" alt="" className="bottle-photo" />
      <div className="splash" />
    </div>
  );
}

export function Sea() {
  return (
    <div className="sea" aria-hidden="true">
      <div className="stars" />
      <div className="moon" />
      <div className="wave wave-back" />
      <div className="wave wave-front" />
    </div>
  );
}

const artwork = {
  listen: "clay-03-listening.png",
  write: "clay-study.png",
  wave: "clay-01-say-hi.png",
  read: "clay-study.png",
} as const;

export function CardPose({ pose }: { pose: keyof typeof artwork }) {
  return (
    <div className="card-pose" data-pose={pose} aria-hidden="true">
      <img src={"/mascot/transparent/" + artwork[pose]}
        width={320} height={320} loading="lazy" draggable={false} alt="" />
    </div>
  );
}

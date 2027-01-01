import buddyUrl from "../assets/cardboard-buddy.svg";

/** The box from the app icon with its flaps open: Cardboard's mascot. */
export function CardboardBuddy({ className }: { className?: string }) {
  return <img alt="" className={className} draggable={false} src={buddyUrl} />;
}

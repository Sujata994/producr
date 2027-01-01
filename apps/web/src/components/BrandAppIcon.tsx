// The production icon, as GitHub shows the Producr app, whatever this build's channel.
import appIconUrl from "../../../../assets/prod/black-web-apple-touch-180.png";

export function BrandAppIcon(props: { readonly className?: string }) {
  return <img src={appIconUrl} alt="" className={props.className} />;
}

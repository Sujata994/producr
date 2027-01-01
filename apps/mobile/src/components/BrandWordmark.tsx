import type { ColorValue } from "react-native";
import Svg, { Path } from "react-native-svg";
import { withUniwind } from "uniwind";

const ThemedPath = withUniwind(Path);

export function BrandWordmark(props: {
  readonly height: number;
  readonly color?: ColorValue;
  readonly colorClassName?: string;
}) {
  return (
    <Svg
      accessibilityLabel="Producr"
      height={props.height}
      width={props.height}
      viewBox="15.5309 37 56.96 56.96"
    >
      <ThemedPath
        d="M23.838 37L66.602 37L71.48 49.746L16.964 49.746ZM15.531 52.383L72.491 52.383L72.491 93.96L15.531 93.96ZM36.32 66.051C33.771 66.051 31.705 69.239 31.705 73.171C31.705 77.104 33.771 80.291 36.32 80.291C38.868 80.291 40.934 77.104 40.934 73.171C40.934 69.239 38.868 66.051 36.32 66.051ZM53.504 66.051C50.956 66.051 48.889 69.239 48.889 73.171C48.889 77.104 50.956 80.291 53.504 80.291C56.053 80.291 58.119 77.104 58.119 73.171C58.119 69.239 56.053 66.051 53.504 66.051Z"
        color={props.color}
        colorClassName={props.colorClassName}
        fill="currentColor"
      />
    </Svg>
  );
}

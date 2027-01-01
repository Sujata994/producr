import Svg, { Circle, Ellipse, Path, Rect } from "react-native-svg";

/** The Cardboard theme's mascot: the box from the app icon. */
export function CardboardBuddy(props: { readonly width: number }) {
  return (
    <Svg
      accessibilityElementsHidden
      height={props.width * 0.84}
      viewBox="0 0 100 84"
      width={props.width}
    >
      <Path d="M14 30 2 14l30-4 6 20Z" fill="#edc090" />
      <Path d="m86 30 12-16-30-4-6 20Z" fill="#edc090" />
      <Path d="M26 16h48l12 14H14Z" fill="#c68a4c" />
      <Rect fill="#e0a468" height="52" rx="4" width="72" x="14" y="30" />
      <Path d="M44 30h12v13l-3-2-3 2-3-2-3 2Z" fill="#f8ddbb" />
      <Ellipse cx="38" cy="56" fill="#2a1608" rx="4.5" ry="7" />
      <Ellipse cx="62" cy="56" fill="#2a1608" rx="4.5" ry="7" />
      <Circle cx="39.5" cy="53" fill="#fff6ea" r="1.5" />
      <Circle cx="63.5" cy="53" fill="#fff6ea" r="1.5" />
      <Ellipse cx="28" cy="65" fill="#e58a6b" opacity={0.75} rx="5" ry="3" />
      <Ellipse cx="72" cy="65" fill="#e58a6b" opacity={0.75} rx="5" ry="3" />
      <Path d="M46 65q4 4 8 0" fill="none" stroke="#2a1608" strokeLinecap="round" strokeWidth="2" />
    </Svg>
  );
}

import type { SVGProps } from "react";

import { BRAND_MARK_PATH } from "./brandWordmarkPath";

export function BrandWordmark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} viewBox="15.5309 37 56.96 56.96" xmlns="http://www.w3.org/2000/svg">
      <path d={BRAND_MARK_PATH} fill="currentColor" />
    </svg>
  );
}

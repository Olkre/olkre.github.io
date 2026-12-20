import { createRoot } from "react-dom/client";
import dialStyles from "dialkit/styles.css?inline";
import BlurDialKitPanel from "./BlurDialKitPanel";

export function mountBlurDialKit(container: HTMLElement) {
  const style = document.createElement("style");
  style.textContent = dialStyles;
  document.head.append(style);
  createRoot(container).render(<BlurDialKitPanel />);
}

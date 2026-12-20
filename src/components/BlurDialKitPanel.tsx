import { useEffect } from "react";
import { DialRoot, useDialKit } from "dialkit";
import "dialkit/styles.css";

export default function BlurDialKitPanel() {
  const values = useDialKit(
    "Blur Settings",
    {
      apronHeight: [52, 20, 120, 1],
      topBlur: [3, 0, 20, 0.5],
      topBlurStart: [16, 0, 60, 1],
      bottomBlur: [8, 0, 32, 0.5],
      bottomBlurStart: [38, 10, 80, 1],
      fadeStrength: [34, 0, 100, 1],
      bottomOpacity: [96, 40, 100, 1],
      sidebar: {
        blur: [34, 0, 60, 1],
        opacity: [0.45, 0, 1, 0.01],
        saturate: [2.8, 0.5, 4, 0.1],
      },
    },
    { id: "blur-settings", persist: true },
  );

  useEffect(() => {
    document.documentElement.dataset.dial = "on";
    return () => {
      delete document.documentElement.dataset.dial;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty("--peek-apron", `${values.apronHeight}px`);
    root.setProperty("--peek-blur-1", `${values.topBlur}px`);
    root.setProperty("--peek-blur-1-start", `${values.topBlurStart}%`);
    root.setProperty("--peek-blur-1-end", `${Math.min(100, values.topBlurStart + 28)}%`);
    root.setProperty("--peek-blur-2", `${values.bottomBlur}px`);
    root.setProperty("--peek-blur-2-start", `${values.bottomBlurStart}%`);
    root.setProperty("--peek-blur-2-end", `${Math.min(100, values.bottomBlurStart + 28)}%`);
    root.setProperty("--peek-fade-mid", `${values.fadeStrength}%`);
    root.setProperty("--peek-fade-bottom", `${values.bottomOpacity}%`);
    root.setProperty("--sidebar-blur", `${values.sidebar.blur}px`);
    root.setProperty("--sidebar-opacity", String(values.sidebar.opacity));
    root.setProperty("--sidebar-saturate", String(values.sidebar.saturate));
  }, [values]);

  return <DialRoot position="top-right" defaultOpen={true} />;
}

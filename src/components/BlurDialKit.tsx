import { lazy, Suspense, useEffect, useState } from "react";

const BlurDialKitPanel = lazy(() => import("./BlurDialKitPanel"));

function hasDialFlag() {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  return params.has("dial") || params.has("blur") || params.has("tweak");
}

export default function BlurDialKit() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    setEnabled(hasDialFlag());
  }, []);

  if (!enabled) return null;

  return (
    <Suspense fallback={null}>
      <BlurDialKitPanel />
    </Suspense>
  );
}

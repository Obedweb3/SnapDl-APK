import { Capacitor } from "@capacitor/core";
import { Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";

// Always points at the newest release built by .github/workflows/android.yml
export const APK_URL = "https://github.com/Obedweb3/obedtech-tube-fetch/releases/latest/download/SnapDL.apk";

export function AndroidAppButton() {
  // No need to offer the app to someone already using it.
  if (Capacitor.isNativePlatform()) return null;

  return (
    <Button asChild variant="outline" size="sm" className="gap-2">
      <a href={APK_URL} aria-label="Download Android app">
        <Smartphone className="w-4 h-4" />
        <span className="hidden sm:inline">Download Android app</span>
        <span className="sm:hidden">APK</span>
      </a>
    </Button>
  );
}

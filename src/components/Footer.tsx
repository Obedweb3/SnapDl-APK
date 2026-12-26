import { motion } from "framer-motion";
import { Heart, Music } from "lucide-react";
import { APP_VERSION } from "@/lib/app-version";
import { AndroidAppButton } from "./AndroidAppButton";

export function Footer() {
  return (
    <motion.footer
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 1 }}
      className="w-full py-8 mt-auto"
    >
      <div className="container mx-auto px-4">
        <div className="flex flex-col items-center gap-4">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Music className="w-4 h-4 text-primary" />
            <span className="font-display text-sm tracking-wider">SNAPDL · SNAP DOWNLOADER</span>
          </div>
          
          <p className="text-sm text-muted-foreground flex items-center gap-1">
            Made with <Heart className="w-4 h-4 text-secondary fill-secondary" /> for music lovers
          </p>
          
          <AndroidAppButton />

          <div className="flex items-center gap-2 text-xs text-muted-foreground/60">
            <span>© {new Date().getFullYear()} SnapDL.</span>
            <span>•</span>
            <span>Version {APP_VERSION}</span>
            <span>•</span>
            <span>For personal use only.</span>
          </div>
        </div>
      </div>
    </motion.footer>
  );
}

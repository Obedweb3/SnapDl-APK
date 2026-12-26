import { motion } from "framer-motion";
import { Music, Zap } from "lucide-react";
import { InstallButton } from "./InstallButton";
import { ShareButton } from "./ShareButton";
import { AndroidAppButton } from "./AndroidAppButton";

export function Header() {
  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="w-full py-4 px-4 sticky top-0 z-40 glass"
    >
      <div className="container mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <motion.div
            animate={{ rotate: [0, 10, -10, 0] }}
            transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
            className="relative"
          >
            <div className="absolute inset-0 bg-primary/30 blur-xl rounded-full" />
            <div className="relative p-2 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 border border-primary/30">
              <Music className="w-6 h-6 sm:w-8 sm:h-8 text-primary" />
            </div>
          </motion.div>
          <div>
            <h1 className="font-display text-lg sm:text-xl md:text-2xl font-bold tracking-wider">
              <span className="text-gradient">SnapDL</span>
            </h1>
            <p className="text-[10px] sm:text-xs text-muted-foreground tracking-widest uppercase">
              Snap downloader
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden md:flex items-center gap-2 text-xs text-muted-foreground mr-4">
            <Zap className="w-4 h-4 text-primary animate-pulse" />
            <span>Powered by Advanced API</span>
          </div>
          <ShareButton />
          <AndroidAppButton />
          <InstallButton />
        </div>
      </div>
    </motion.header>
  );
}

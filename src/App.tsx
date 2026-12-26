import { useEffect, useState } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import Downloads from "./pages/Downloads";
import { NotificationPrompt } from "@/components/NotificationPrompt";
import { OfflineIndicator } from "@/components/OfflineIndicator";
import { DesktopInstallBanner } from "@/components/DesktopInstallBanner";
import { FloatingInstallButton } from "@/components/FloatingInstallButton";
import { initializeNotifications } from "@/lib/notifications";
import SplashScreen from "@/components/SplashScreen";
import { MusicPlayerProvider } from "@/contexts/MusicPlayerContext";
import { MiniPlayer } from "@/components/MiniPlayer";
import { DownloadProgress } from "@/components/DownloadProgress";

const queryClient = new QueryClient();

const App = () => {
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    // Initialize notifications on app load
    initializeNotifications();
  }, []);

  const handleSplashComplete = () => {
    setShowSplash(false);
  };

  if (showSplash) {
    return <SplashScreen onComplete={handleSplashComplete} />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <MusicPlayerProvider>
          <Toaster />
          <Sonner />
          <OfflineIndicator />
          <NotificationPrompt />
          <DesktopInstallBanner />
          <FloatingInstallButton />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/downloads" element={<Downloads />} />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
          <MiniPlayer />
          <DownloadProgress />
        </MusicPlayerProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;

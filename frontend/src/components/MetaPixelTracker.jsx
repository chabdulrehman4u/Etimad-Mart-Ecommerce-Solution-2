// src/components/MetaPixelTracker.jsx
import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

const MetaPixelTracker = () => {
  const location = useLocation();
  const lastTrackedPath = useRef(location.pathname);

  useEffect(() => {
    // index.html owns the initial PageView. Track subsequent SPA navigation only.
    if (lastTrackedPath.current === location.pathname) {
      return;
    }

    lastTrackedPath.current = location.pathname;
    // Defer to idle to avoid blocking rendering
    const trackPageView = () => {
      if (window.fbq && typeof window.fbq === 'function') {
        try {
          window.fbq('track', 'PageView');

        } catch (error) {
          console.warn('MetaPixelTracker error:', error);
        }
      }
    };

    if (window.requestIdleCallback) {
      window.requestIdleCallback(trackPageView, { timeout: 1000 });
    } else {
      setTimeout(trackPageView, 100);
    }
  }, [location.pathname]);

  return null;
};

export default MetaPixelTracker;
'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export default function NavigationHandler() {
  const pathname = usePathname();

  useEffect(() => {
    // Handle navigation errors
    const handleError = (event: ErrorEvent) => {
      if (event.message.includes('Failed to fetch') || event.message.includes('NetworkError')) {
        console.log('Navigation error detected, attempting recovery...');
        
        // Try to reload the current page
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      }
    };

    window.addEventListener('error', handleError);
    
    return () => {
      window.removeEventListener('error', handleError);
    };
  }, []);

  useEffect(() => {
    // Scroll to top on route change
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

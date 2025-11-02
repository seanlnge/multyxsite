import { useEffect, useState } from "react";

export function useDarkMode() {
    const [isDarkMode, setIsDarkMode] = useState(false);

    useEffect(() => {
        // Set initial dark mode state
        setIsDarkMode(document.documentElement.classList.contains("dark"));

        // Update the theme when the user toggles dark mode
        const observer = new MutationObserver(() => {
            setIsDarkMode(document.documentElement.classList.contains("dark"));
        });
        
        observer.observe(document.documentElement, { 
            attributes: true, 
            attributeFilter: ['class'] 
        });

        // Cleanup observer on unmount
        return () => {
            observer.disconnect();
        };
    }, []);

    return isDarkMode;
}
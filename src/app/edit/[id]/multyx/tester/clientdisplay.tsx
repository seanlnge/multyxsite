"use client";

/**
 * Tester client display currently depends on code compilation/loading, which has been removed
 * from the reducer for now. This placeholder keeps the UI buildable until the tester is rebuilt.
 */

export default function ClientDisplayContent() {
  return (
    <div className="h-full w-full flex items-center justify-center text-muted-foreground">
      Tester client display is currently disabled.
    </div>
  );
}



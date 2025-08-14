// Custom CSS for dark mode controls
export const customStyles = `
  .react-flow__controls {
    background: transparent !important;
  }
  
  .react-flow__controls button {
    background: white !important;
    border: 1px solid #e5e7eb !important;
    color: #374151 !important;
  }
  
  .dark .react-flow__controls button {
    background: black !important;
    border: 1px solid #374151 !important;
    color: #d1d5db !important;
  }
  
  .react-flow__controls button:hover {
    background: #f3f4f6 !important;
  }
  
  .dark .react-flow__controls button:hover {
    background: #374151 !important;
  }
`;
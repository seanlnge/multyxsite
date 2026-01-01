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

  /*
    XYFlow positions handles with transforms that place them half-outside the node by default.
    Since our handles are fairly large (w-3/h-3), edges terminate outside the node and you see a gap.
    Keep handles inside the node bounds so edges visually connect flush to the node.
  */
  .react-flow__handle-bottom {
    transform: translate(-50%, 0) !important;
  }

  .react-flow__handle-top {
    transform: translate(-50%, 0) !important;
  }

  .react-flow__handle-left {
    transform: translate(0, -50%) !important;
  }

  .react-flow__handle-right {
    transform: translate(0, -50%) !important;
  }
`;
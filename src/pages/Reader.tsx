import React from 'react';
import PdfViewer from '../components/PdfViewer';

export default function Reader() {
  return (
    <div className="mx-auto max-w-6xl px-2 py-4">
      <PdfViewer file="/YouOnTrack.pdf" />
    </div>
  );
}


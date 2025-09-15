import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import pdfjsPkg from 'pdfjs-dist/package.json';

{
  const version = (pdfjsPkg as any)?.version || 'v';
  const u = new URL(pdfWorker as unknown as string, window.location.origin);
  u.searchParams.set('v', version);
  pdfjs.GlobalWorkerOptions.workerSrc = u.toString();
}

type Props = {
  file: string;
};

function useContainerWidth<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [width, setWidth] = useState<number>(0);

  React.useEffect(() => {
    if (!ref.current) return;
    const el = ref.current;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        setWidth(w);
      }
    });
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  return [ref, width] as const;
}

export default function PdfViewer({ file }: Props) {
  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [scale, setScale] = useState<number>(1);
  const [containerRef, containerWidth] = useContainerWidth<HTMLDivElement>();

  const onDocumentLoadSuccess = useCallback(({ numPages }: { numPages: number }) => {
    setNumPages(numPages);
    setPageNumber(1);
  }, []);

  const pageWidth = useMemo(() => {
    // Fit to container width, then apply scale
    const base = Math.min(containerWidth, 1000); // cap for readability
    return Math.max(320, Math.floor(base * scale));
  }, [containerWidth, scale]);

  const goPrev = () => setPageNumber((n) => Math.max(1, n - 1));
  const goNext = () => setPageNumber((n) => Math.min(numPages || 1, n + 1));
  const zoomIn = () => setScale((s) => Math.min(3, parseFloat((s + 0.1).toFixed(2))));
  const zoomOut = () => setScale((s) => Math.max(0.5, parseFloat((s - 0.1).toFixed(2))));

  return (
    <div className="w-full">
      <div className="sticky top-0 z-10 backdrop-blur supports-[backdrop-filter]:bg-white/60 bg-white/80 border rounded-md">
        <div className="mx-auto max-w-4xl px-2 py-2 flex items-center gap-2">
          <button onClick={goPrev} disabled={pageNumber <= 1} className="px-3 py-1.5 rounded border disabled:opacity-40">Prev</button>
          <button onClick={goNext} disabled={pageNumber >= numPages} className="px-3 py-1.5 rounded border disabled:opacity-40">Next</button>
          <div className="mx-2 text-sm text-gray-600">
            Page {pageNumber} of {numPages || '…'}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={zoomOut} className="px-3 py-1.5 rounded border">-</button>
            <button onClick={zoomIn} className="px-3 py-1.5 rounded border">+</button>
            <a href={file} download className="px-3 py-1.5 rounded bg-black text-white hover:bg-gray-800">Download</a>
          </div>
        </div>
      </div>

      <div ref={containerRef} className="mx-auto max-w-4xl p-2">
        <Document file={file} onLoadSuccess={onDocumentLoadSuccess} loading={<Loader />}>
          <div className="flex justify-center">
            <Page
              pageNumber={pageNumber}
              width={pageWidth}
              renderTextLayer
              renderAnnotationLayer
            />
          </div>
        </Document>
      </div>
    </div>
  );
}

function Loader() {
  return (
    <div className="w-full py-20 flex items-center justify-center text-gray-500">
      Loading…
    </div>
  );
}


/**
 * CrypticStorage - the strip a test deployment shows on every screen.
 * Off unless the client is built with VITE_TEST_NOTICE=true (see deploy/house/README.md).
 * index.css moves the page and the fixed bars down by its height while it is on screen.
 */

import React from 'react';

export const TestNotice: React.FC = () => {
  if (import.meta.env.VITE_TEST_NOTICE !== 'true') return null;
  return (
    <div
      role="note"
      aria-label="Test copy"
      data-test-notice=""
      className="fixed inset-x-0 top-0 z-40 flex h-8 items-center justify-center whitespace-nowrap border-b border-warn-line bg-warn-soft px-2 font-sans text-xs font-medium text-warn-text md:text-[13px]"
    >
      Test copy: no real secrets. Data may be wiped.
    </div>
  );
};

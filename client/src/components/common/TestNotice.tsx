/**
 * CrypticStorage - the strip a test deployment shows on every screen.
 * Off unless the client is built with VITE_TEST_NOTICE=true (see deploy/house/README.md);
 * VITE_TEST_MAIL_URL adds a link to the inbox where that deployment's mail lands.
 * index.css moves the page and the fixed bars down by its height while it is on screen.
 */

import React from 'react';

export const TestNotice: React.FC = () => {
  if (import.meta.env.VITE_TEST_NOTICE !== 'true') return null;
  const inbox = import.meta.env.VITE_TEST_MAIL_URL;
  return (
    <div
      role="note"
      aria-label="Test copy"
      data-test-notice=""
      className="fixed inset-x-0 top-0 z-40 flex h-[var(--notice-h)] flex-col items-center justify-center border-b border-warn-line bg-warn-soft px-2 text-center font-sans text-xs font-medium text-warn-text md:flex-row md:gap-1.5 md:text-[13px]"
    >
      <span>Test copy: no real secrets. Data may be wiped.</span>
      {inbox && (
        <span>
          {/* A new tab: leaving the page would lock the safe. */}
          <a href={inbox} target="_blank" rel="noopener noreferrer" className="text-warn-text underline">
            Mail inbox
          </a>
          , shared by everyone in the house
        </span>
      )}
    </div>
  );
};

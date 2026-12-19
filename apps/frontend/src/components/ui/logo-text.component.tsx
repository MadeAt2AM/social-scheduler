import React from 'react';

// social-scheduler: Schedulify wordmark on a white card, so its dark lettering
// stays readable on the app's dark backgrounds (see CUSTOMIZATIONS.md)
export const LogoTextComponent = () => {
  return (
    <div
      className="inline-flex rounded-[10px] px-[10px] py-[6px]"
      style={{ backgroundColor: '#ffffff' }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/schedulify-wordmark.png"
        alt="Schedulify by MadeAt2Am"
        height={44}
        style={{ height: 44, width: 'auto' }}
      />
    </div>
  );
};

import React from 'react';

interface TextmodeFrameProps {
  children: React.ReactNode;
  className?: string;
  as?: 'section' | 'div';
  ariaLabel?: string;
}

/**
 * Exact extension.textmode.art architectural frame: razor-sharp 0px corners and
 * crisp 1px outer border that flips seamlessly between Dark (#f2f2ec) and Light (#0a0a0a).
 */
export function TextmodeFrame({
  children,
  className = '',
  as = 'section',
  ariaLabel,
}: TextmodeFrameProps) {
  const Tag = as;

  return (
    <Tag aria-label={ariaLabel} className={`surface-panel ${className}`}>
      {children}
    </Tag>
  );
}

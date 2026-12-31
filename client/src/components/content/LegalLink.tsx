import type { ReactNode } from 'react';
import { legalDocs, type LegalDocKey } from '@/config/site';

/** Връзка, която изтегля правния документ като PDF (файловете са в client/public/documents). */
export function LegalLink({
  doc,
  className,
  children,
}: {
  doc: LegalDocKey;
  className?: string;
  children?: ReactNode;
}) {
  const { label, file } = legalDocs[doc];
  return (
    <a href={file} download={`${label}.pdf`} className={className}>
      {children ?? label}
      <span className="sr-only"> (изтегляне на PDF)</span>
    </a>
  );
}

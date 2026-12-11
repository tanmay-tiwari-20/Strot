'use client';

import { Printer } from 'lucide-react';

export default function PrintCertificate() {
  return <button className="button button-primary print-action" onClick={() => window.print()}><Printer size={17} /> Print or save as PDF</button>;
}

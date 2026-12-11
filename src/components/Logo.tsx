import Image from 'next/image';

export default function Logo() {
  return (
    <Image src="/strot-logo.png" alt="Strot" width={96} height={34} unoptimized />
  );
}

import Image from "next/image";

export function LogoMark({ size = 40 }: { size?: number }) {
  return <Image src="/brand-mark.png" alt="" width={size} height={size} className="shrink-0" priority />;
}

export function Logo({ size = 40 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className="font-extrabold tracking-tight text-heading" style={{ fontSize: size * 0.62 }}>
        Ved<span className="text-saffron">Rit</span>
      </span>
    </span>
  );
}

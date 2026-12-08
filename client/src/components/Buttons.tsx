import { MessageCircle, Phone } from "lucide-react";
import { PLAY_URL, telUrl, waUrl } from "../lib/api";

export function PlayButton({ className = "" }: { className?: string }) {
  return (
    <a href={PLAY_URL} target="_blank" rel="noopener" className={`inline-flex items-center gap-3 rounded-2xl bg-[#120B08] px-5 py-2.5 text-white transition-transform hover:scale-[1.02] ${className}`}>
      <svg viewBox="0 0 24 24" className="h-7 w-7" aria-hidden>
        <path fill="#34D1FF" d="M3.6 2.3c-.4.3-.6.8-.6 1.4v16.6c0 .6.2 1.1.6 1.4L13 12z" />
        <path fill="#FFD23F" d="M16.3 15.3 13 12l3.3-3.3 4.2 2.4c1 .6 1 1.9 0 2.5z" />
        <path fill="#FF4D67" d="M16.3 15.3 13 12l-9.400 9.700c.5.5 1.2.5 2 .1z" />
        <path fill="#22E08A" d="M16.3 8.7 5.600 2.200c-.8-.4-1.500-.4-2 .1L13 12z" />
      </svg>
      <span className="text-left leading-tight">
        <span className="block text-[10px] font-medium uppercase tracking-wider text-white/70">Get it on</span>
        <span className="block text-base font-bold">Google Play</span>
      </span>
    </a>
  );
}

export function WhatsAppButton({ number, message, label = "WhatsApp", className = "" }: { number: string; message: string; label?: string; className?: string }) {
  if (!number) return null;
  return (
    <a href={waUrl(number, message)} target="_blank" rel="noopener" className={`inline-flex items-center justify-center gap-2 rounded-full bg-[#15803D] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#166534] ${className}`}>
      <MessageCircle className="h-4 w-4" aria-hidden /> {label}
    </a>
  );
}

export function CallButton({ phone, label = "Call", className = "" }: { phone: string; label?: string; className?: string }) {
  if (!phone) return null;
  return (
    <a href={telUrl(phone)} className={`inline-flex items-center justify-center gap-2 rounded-full border border-line bg-surface px-5 py-3 text-sm font-bold text-heading transition-colors hover:border-saffron hover:text-saffron ${className}`}>
      <Phone className="h-4 w-4" aria-hidden /> {label}
    </a>
  );
}

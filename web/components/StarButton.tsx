import { GITHUB } from "@/lib/links";

export function StarButton({ className = "" }: { className?: string }) {
  return (
    <a href={GITHUB} target="_blank" rel="noopener noreferrer" className={`btn btn-line ${className}`}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
        <path d="m12 3 2.8 5.8 6.2.9-4.5 4.400 1.100 6.200L12 17.400l-5.600 2.900 1.100-6.200L3 9.700l6.200-.9z" />
      </svg>
      Star on GitHub
    </a>
  );
}

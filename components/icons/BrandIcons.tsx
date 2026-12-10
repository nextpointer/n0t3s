"use client";

/**
 * App icons drawn with `currentColor`, so they follow the surrounding text
 * colour exactly like the rest of the icon set. `size` matches the solar
 * glyphs' box (15-16px in the chrome).
 */

export function CopyIcon({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
    >
      <path d="M0 0h24v24H0z" fill="none" />
      <g fill="none">
        <path
          fill="currentColor"
          d="M22.24 7.92c0-2.83 0-4.24-.88-5.12s-2.3-.88-5.12-.88H10.8a3 3 0 0 0-2.88 2.92v.52a3 3 0 0 0 2.89 2.85h1.04c.78 0 1.16 0 1.5.08a3 3 0 0 1 2.14 1.88c.12.32.17.7.27 1.48l.24 1.89l.03.2a3 3 0 0 0 2.87 2.52h.42a3 3 0 0 0 2.9-2.9V7.92"
          opacity=".2"
        />
        <path
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.5"
          d="M8.76 7.93h.35c3.3 0 4.95 0 5.97 1.02c1.03 1.03 1.03 2.68 1.03 5.98v.34c0 3.3 0 4.95-1.03 5.97c-1.02 1.03-2.67 1.03-5.97 1.03h-.35c-3.3 0-4.95 0-5.97-1.03c-1.03-1.02-1.03-2.67-1.03-5.97v-.34c0-3.3 0-4.95 1.03-5.98c1.02-1.02 2.67-1.02 5.97-1.02"
        />
        <path
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.5"
          d="M7.9 7.59c0-2.2 0-3.3.47-4.13q.47-.79 1.26-1.25c.81-.48 1.92-.48 4.12-.48h1.49c3.3 0 4.95 0 5.97 1.03c1.03 1.02 1.03 2.67 1.03 5.97v1.45c0 2.24 0 3.36-.5 4.18q-.46.76-1.21 1.22c-.83.5-1.95.5-4.19.5"
        />
      </g>
    </svg>
  );
}

export function FilterIcon({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
    >
      <path d="M0 0h24v24H0z" fill="none" />
      <g fill="none">
        <path
          fill="currentColor"
          d="M6.62 11.22L2.87 7.46l-.18-.18a3 3 0 0 1-.8-1.9v-.26c0-.3 0-.44.02-.57a3 3 0 0 1 2.74-2.74h14.77a3 3 0 0 1 2.75 2.74v.82a3 3 0 0 1-.97 2.1l-3.75 3.75c-.87.87-1.3 1.3-1.53 1.85s-.23 1.16-.23 2.4v.67c0 .93 0 1.4-.13 1.82a3 3 0 0 1-.35.76c-.24.37-.6.67-1.3 1.27c-1.91 1.6-2.86 2.4-3.67 2.35a2 2 0 0 1-1.3-.6c-.56-.58-.56-1.83-.56-4.32v-1.96c0-1.23 0-1.84-.23-2.39s-.66-.98-1.53-1.85"
          opacity=".2"
        />
        <path
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.5"
          d="m2.87 7.46l3.75 3.76c.87.87 1.3 1.3 1.53 1.85s.23 1.16.23 2.4v1.95c0 2.5 0 3.74.56 4.32a2 2 0 0 0 1.3.6c.8.06 1.76-.74 3.66-2.35c.71-.6 1.07-.9 1.31-1.27a3 3 0 0 0 .35-.76c.13-.43.13-.9.13-1.82v-.68c0-1.23 0-1.84.23-2.39s.66-.98 1.53-1.85l3.75-3.76l.18-.18a3 3 0 0 0 .8-1.9v-.26l-.01-.57a3 3 0 0 0-2.75-2.74H4.65A3 3 0 0 0 1.9 4.55l-.01.57v.25a3 3 0 0 0 .97 2.1"
        />
      </g>
    </svg>
  );
}

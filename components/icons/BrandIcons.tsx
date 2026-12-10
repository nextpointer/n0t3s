"use client";

import { useId } from "react";

/**
 * Wrapper for the hand-drawn SVGs below: their gradients, filters and masks are
 * referenced by id, so every instance gets a unique id prefix (two copies of
 * the same icon on one page would otherwise collide).
 */
function BrandIcon({
  raw,
  idPrefix,
  size = 16,
  className,
}: {
  raw: string;
  idPrefix: string;
  size?: number;
  className?: string;
}) {
  const uid = `k${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const html = raw
    .replaceAll(idPrefix, uid)
    .replace('width="96"', `width="${size}"`)
    .replace('height="96"', `height="${size}"`);
  return (
    <span
      aria-hidden="true"
      className={className}
      style={{ display: "inline-flex", width: size, height: size, flexShrink: 0 }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

const COPY_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2.5 -5.5 36 36" width="96" height="96" fill="none"><defs><linearGradient id="loS-xcopycolor2E3036" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7C7D81"></stop><stop offset="1" stop-color="#636469"></stop></linearGradient><linearGradient id="upS-xcopycolor2E3036" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C1C2C4"></stop><stop offset="1" stop-color="#9B9C9F"></stop></linearGradient><linearGradient id="up-xcopycolor2E3036-923" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C1C2C4"></stop><stop offset="0.923" stop-color="#A1A2A4"></stop><stop offset="0.923" stop-color="#707175"></stop><stop offset="1" stop-color="#818286"></stop></linearGradient><filter id="sh-xcopycolor2E3036" x="-22" y="-22" width="66" height="66" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feFlood flood-opacity="0" result="BackgroundImageFix"></feFlood><feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha"></feColorMatrix><feOffset dy="2"></feOffset><feGaussianBlur stdDeviation="2"></feGaussianBlur><feComposite in2="hardAlpha" operator="out"></feComposite><feColorMatrix type="matrix" values="0 0 0 0 0.4431 0 0 0 0 0.451 0 0 0 0 0.4667 0 0 0 0.21 0"></feColorMatrix><feBlend in2="BackgroundImageFix" mode="normal" result="shadow"></feBlend><feBlend in="SourceGraphic" in2="shadow" mode="normal"></feBlend></filter><filter id="hi-xcopycolor2E3036" x="-22" y="-22" width="66" height="66" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="a"></feColorMatrix><feOffset in="a" dy="0.7"></feOffset><feGaussianBlur stdDeviation="0.35"></feGaussianBlur><feComposite in2="a" operator="arithmetic" k2="-1" k3="1"></feComposite><feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.5 0"></feColorMatrix><feBlend in2="SourceGraphic" mode="overlay"></feBlend></filter><mask id="ol-xcopycolor2E3036-0" maskUnits="userSpaceOnUse" x="-40" y="-40" width="111" height="109"><rect x="-40" y="-40" width="111" height="109" fill="#fff"></rect><path d="M0 2.2Q0 0 2.2 0L11.4 0Q13.6 0 13.6 2.2L13.6 13.4Q13.6 15.6 11.4 15.6L2.2 15.6Q0 15.6 0 13.4Z" fill="#000"></path></mask><mask id="ol-xcopycolor2E3036-1" maskUnits="userSpaceOnUse" x="-40" y="-40" width="111" height="109"><rect x="-40" y="-40" width="111" height="109" fill="#fff"></rect><path d="M0 2.2Q0 0 2.2 0L11.4 0Q13.6 0 13.6 2.2L13.6 13.4Q13.6 15.6 11.4 15.6L2.2 15.6Q0 15.6 0 13.4Z" fill="#000"></path></mask></defs><g transform="translate(5.2 2.2)"><path d="M0 2.2Q0 0 2.2 0L11.4 0Q13.6 0 13.6 2.2L13.6 13.4Q13.6 15.6 11.4 15.6L2.2 15.6Q0 15.6 0 13.4Z" fill="none" stroke-width="1" data-under="0" stroke="url(#loS-xcopycolor2E3036)"></path><g filter="url(#sh-xcopycolor2E3036)"><g filter="url(#hi-xcopycolor2E3036)"><path d="M0 2.2Q0 0 2.2 0L11.4 0Q13.6 0 13.6 2.2L13.6 13.4Q13.6 15.6 11.4 15.6L2.2 15.6Q0 15.6 0 13.4Z" fill="url(#loS-xcopycolor2E3036)" data-over="0"></path></g></g><path d="M0 2.2Q0 0 2.2 0L11.4 0Q13.6 0 13.6 2.2L13.6 13.4Q13.6 15.6 11.4 15.6L2.2 15.6Q0 15.6 0 13.4Z" mask="url(#ol-xcopycolor2E3036-0)" fill="none" stroke-width="2" stroke="#2E3036"></path></g><g transform="translate(12.2 7.2)"><path d="M0 2.2Q0 0 2.2 0L11.4 0Q13.6 0 13.6 2.2L13.6 13.4Q13.6 15.6 11.4 15.6L2.2 15.6Q0 15.6 0 13.4Z" fill="none" stroke-width="1" data-under="1" stroke="url(#up-xcopycolor2E3036-923)"></path><g filter="url(#sh-xcopycolor2E3036)"><g filter="url(#hi-xcopycolor2E3036)"><path d="M0 2.2Q0 0 2.2 0L11.4 0Q13.6 0 13.6 2.2L13.6 13.4Q13.6 15.6 11.4 15.6L2.2 15.6Q0 15.6 0 13.4Z" fill="url(#up-xcopycolor2E3036-923)" data-over="1"></path></g></g><path d="M0 2.2Q0 0 2.2 0L11.4 0Q13.6 0 13.6 2.2L13.6 13.4Q13.6 15.6 11.4 15.6L2.2 15.6Q0 15.6 0 13.4Z" mask="url(#ol-xcopycolor2E3036-1)" fill="none" stroke-width="2" stroke="#2E3036"></path><path d="M2.6 4.2H11M2.6 7.2H8.2" stroke-opacity=".55" fill="none" stroke-width="1.6" stroke-linecap="round" stroke="#222327"></path></g></svg>`;

const FILTER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2.5 -5.5 36 36" width="96" height="96" fill="none"><defs><linearGradient id="loS-xfiltercolor2E3036" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7C7D81"></stop><stop offset="1" stop-color="#636469"></stop></linearGradient><linearGradient id="upS-xfiltercolor2E3036" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C1C2C4"></stop><stop offset="1" stop-color="#9B9C9F"></stop></linearGradient><filter id="sh-xfiltercolor2E3036" x="-22" y="-22" width="66" height="66" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feFlood flood-opacity="0" result="BackgroundImageFix"></feFlood><feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha"></feColorMatrix><feOffset dy="2"></feOffset><feGaussianBlur stdDeviation="2"></feGaussianBlur><feComposite in2="hardAlpha" operator="out"></feComposite><feColorMatrix type="matrix" values="0 0 0 0 0.4431 0 0 0 0 0.451 0 0 0 0 0.4667 0 0 0 0.21 0"></feColorMatrix><feBlend in2="BackgroundImageFix" mode="normal" result="shadow"></feBlend><feBlend in="SourceGraphic" in2="shadow" mode="normal"></feBlend></filter><filter id="hi-xfiltercolor2E3036" x="-22" y="-22" width="66" height="66" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="a"></feColorMatrix><feOffset in="a" dy="0.7"></feOffset><feGaussianBlur stdDeviation="0.35"></feGaussianBlur><feComposite in2="a" operator="arithmetic" k2="-1" k3="1"></feComposite><feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.5 0"></feColorMatrix><feBlend in2="SourceGraphic" mode="overlay"></feBlend></filter><mask id="ol-xfiltercolor2E3036-0" maskUnits="userSpaceOnUse" x="-40" y="-40" width="111" height="109"><rect x="-40" y="-40" width="111" height="109" fill="#fff"></rect><path d="M6.156 3.883Q5.2 2.6 6.8 2.6L24.2 2.6Q25.8 2.6 24.844 3.883L18.678 12.158Q18.2 12.8 17.4 12.8L13.6 12.8Q12.8 12.8 12.322 12.158Z" fill="#000"></path></mask><mask id="ol-xfiltercolor2E3036-1" maskUnits="userSpaceOnUse" x="-40" y="-40" width="111" height="109"><rect x="-40" y="-40" width="111" height="109" fill="#fff"></rect><path d="M12.8 12.4Q12.8 12 13.2 12L17.8 12Q18.2 12 18.2 12.4L18.2 20.4Q18.2 21.4 17.299 21.834L13.701 23.566Q12.8 24 12.8 23Z" fill="#000"></path></mask></defs><path d="M6.156 3.883Q5.2 2.6 6.8 2.6L24.2 2.6Q25.8 2.6 24.844 3.883L18.678 12.158Q18.2 12.8 17.4 12.8L13.6 12.8Q12.8 12.8 12.322 12.158Z" fill="none" stroke-width="1" data-under="0" stroke="url(#loS-xfiltercolor2E3036)"></path><g filter="url(#sh-xfiltercolor2E3036)"><g filter="url(#hi-xfiltercolor2E3036)"><path d="M6.156 3.883Q5.2 2.6 6.8 2.6L24.2 2.6Q25.8 2.6 24.844 3.883L18.678 12.158Q18.2 12.8 17.4 12.8L13.6 12.8Q12.8 12.8 12.322 12.158Z" fill="url(#loS-xfiltercolor2E3036)" data-over="0"></path></g></g><path d="M6.156 3.883Q5.2 2.6 6.8 2.6L24.2 2.6Q25.8 2.6 24.844 3.883L18.678 12.158Q18.2 12.8 17.4 12.8L13.6 12.8Q12.8 12.8 12.322 12.158Z" mask="url(#ol-xfiltercolor2E3036-0)" fill="none" stroke-width="2" stroke="#2E3036"></path><path d="M12.8 12.4Q12.8 12 13.2 12L17.8 12Q18.2 12 18.2 12.4L18.2 20.4Q18.2 21.4 17.299 21.834L13.701 23.566Q12.8 24 12.8 23Z" fill="none" stroke-width="1" data-under="1" stroke="url(#upS-xfiltercolor2E3036)"></path><g filter="url(#sh-xfiltercolor2E3036)"><g filter="url(#hi-xfiltercolor2E3036)"><path d="M12.8 12.4Q12.8 12 13.2 12L17.8 12Q18.2 12 18.2 12.4L18.2 20.4Q18.2 21.4 17.299 21.834L13.701 23.566Q12.8 24 12.8 23Z" fill="url(#upS-xfiltercolor2E3036)" data-over="1"></path></g></g><path d="M12.8 12.4Q12.8 12 13.2 12L17.8 12Q18.2 12 18.2 12.4L18.2 20.4Q18.2 21.4 17.299 21.834L13.701 23.566Q12.8 24 12.8 23Z" mask="url(#ol-xfiltercolor2E3036-1)" fill="none" stroke-width="2" stroke="#2E3036"></path><path d="M10.9 5.8H20.1M13.2 8.8H17.8" fill="none" stroke-width="1.6" stroke-linecap="round" stroke="#FFFFFF"></path></svg>`;

// The artwork ships with fixed greys; map them onto currentColor (keeping the
// same tonal steps) so it matches every other icon in both themes.
const COPY_TONES: [string, string][] = [
  ['stop-color="#7C7D81"', 'stop-color="currentColor" stop-opacity=".75"'],
  ['stop-color="#636469"', 'stop-color="currentColor" stop-opacity=".55"'],
  ['stop-color="#C1C2C4"', 'stop-color="currentColor" stop-opacity=".95"'],
  ['stop-color="#9B9C9F"', 'stop-color="currentColor" stop-opacity=".7"'],
  ['stop-color="#A1A2A4"', 'stop-color="currentColor" stop-opacity=".85"'],
  ['stop-color="#707175"', 'stop-color="currentColor" stop-opacity=".55"'],
  ['stop-color="#818286"', 'stop-color="currentColor" stop-opacity=".65"'],
  ['stroke="#2E3036"', 'stroke="currentColor"'],
  ['stroke="#222327"', 'stroke="currentColor"'],
  ['stroke="#FFFFFF"', 'stroke="currentColor"'],
];
const COPY_RECOLOURED = COPY_TONES.reduce((svg, [from, to]) => svg.replaceAll(from, to), COPY_SVG);

export function CopyIcon({ size = 16, className }: { size?: number; className?: string }) {
  return <BrandIcon raw={COPY_RECOLOURED} idPrefix="xcopycolor2E3036" size={size} className={className} />;
}

export function FilterIcon({ size = 16, className }: { size?: number; className?: string }) {
  return <BrandIcon raw={FILTER_SVG} idPrefix="xfiltercolor2E3036" size={size} className={className} />;
}

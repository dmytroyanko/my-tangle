import type { SVGProps } from 'react'

// The Ultimate Detangler's silhouette (as in the catalog menu), drawn as an outline like the lucide icons next
// to it, which have no hairbrush: the head as a shape, the handle as one line, so it stays clear at icon size.
export function HairbrushIcon({ strokeWidth = 2, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={24}
      height={24}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M9.4 2.3C10.5 1.4 13.2 1.6 14.7 2.6 15.9 3.4 15.8 5.7 15.5 7.7 15.1 10.4 14 12.6 12.4 14.6 12.2 14.8 11.9 14.8 11.7 14.6 9.9 12.6 8.6 10 8.6 7 8.6 4.9 8.8 2.8 9.4 2.3Z" />
      <path d="M12.05 15v6.8" strokeWidth={Number(strokeWidth) * 1.33} />
    </svg>
  )
}

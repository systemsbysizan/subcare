import { useState } from 'react'
import { domainFor } from '../data/services'

const TILE_COLORS = [
  'bg-indigo-500',
  'bg-purple-500',
  'bg-sky-500',
  'bg-emerald-500',
  'bg-rose-500',
  'bg-amber-500',
  'bg-teal-500',
  'bg-fuchsia-500',
]

// The same name always gets the same colour.
function colorFor(name: string): string {
  let sum = 0
  for (const ch of name) sum += ch.charCodeAt(0)
  return TILE_COLORS[sum % TILE_COLORS.length]
}

// Up to two letters from the service name.
function initials(name: string): string {
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('')
  return letters === '' ? '?' : letters
}

interface Props {
  name: string
  size?: number
  // Set to false to never ask the internet for the icon.
  enabled?: boolean
}

// Shows the service icon from the internet. If the icon cannot be loaded
// (offline, blocked, unknown service) it shows a coloured badge with letters.
export default function ServiceLogo({ name, size = 40, enabled = true }: Props) {
  const domain = domainFor(name)
  const [failedDomain, setFailedDomain] = useState<string | null>(null)
  const showImage =
    enabled && domain !== undefined && failedDomain !== domain
  const box = { width: size, height: size }

  if (showImage) {
    const inner = Math.round(size * 0.7)
    return (
      <span
        className="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-white"
        style={box}
      >
        <img
          src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`}
          alt=""
          width={inner}
          height={inner}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedDomain(domain)}
        />
      </span>
    )
  }

  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full font-bold text-white ${colorFor(name)}`}
      style={{ ...box, fontSize: Math.round(size * 0.35) }}
    >
      {initials(name)}
    </span>
  )
}
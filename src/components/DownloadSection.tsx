import { Download, Globe, Laptop, Monitor, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { markStarted } from '../api/localStore'

/** Installer links, set at build time (e.g. GitHub Releases "latest" URLs). Unset = "Coming soon". */
const MAC_URL = import.meta.env.VITE_MAC_DOWNLOAD_URL as string | undefined
const WINDOWS_URL = import.meta.env.VITE_WINDOWS_DOWNLOAD_URL as string | undefined

type Platform = 'mac' | 'windows' | 'other'

function detectPlatform(): Platform {
  if (typeof navigator === 'undefined') return 'other'
  const ua = navigator.userAgent
  // iPads report a Mac user agent; touch support gives them away.
  if (/iPhone|iPad|iPod|Android/i.test(ua) || navigator.maxTouchPoints > 1) return 'other'
  if (/Macintosh|Mac OS X/i.test(ua)) return 'mac'
  if (/Windows/i.test(ua)) return 'windows'
  return 'other'
}

type Option = {
  id: Platform
  icon: LucideIcon
  title: string
  requirement: string
  text: string
  href?: string
  cta: string
}

const OPTIONS: Option[] = [
  {
    id: 'mac',
    icon: Laptop,
    title: 'Mac',
    requirement: 'macOS 11 or later',
    text: 'A native window with a menu bar icon, so your list is one click away.',
    href: MAC_URL,
    cta: 'Download for Mac',
  },
  {
    id: 'windows',
    icon: Monitor,
    title: 'Windows',
    requirement: 'Windows 10 or 11',
    text: 'Runs in its own window and sits in the system tray while you work.',
    href: WINDOWS_URL,
    cta: 'Download for Windows',
  },
  {
    id: 'other',
    icon: Globe,
    title: 'Phone & browser',
    requirement: 'iPhone, Android, any browser',
    text: 'Use it on the web, or add it to your home screen from the browser menu to install it like an app.',
    cta: 'Open in browser',
  },
]

const SECONDARY = 'btn-ghost ring-1 ring-slate-200 ring-inset dark:ring-slate-700'

export default function DownloadSection() {
  const current = detectPlatform()

  return (
    <section id="download" className="mx-auto max-w-5xl scroll-mt-20 px-4 py-16">
      <h2 className="text-center text-2xl font-bold tracking-tight sm:text-3xl">Get it on every device</h2>
      <p className="mx-auto mt-3 max-w-xl text-center text-slate-600 dark:text-slate-300">
        One account, synced everywhere. Check something off on your phone and it's done on your computer too.
      </p>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {OPTIONS.map((o) => {
          const recommended = o.id === current
          return (
            <div
              key={o.id}
              className={`card relative flex flex-col p-5 ${recommended ? 'ring-2 ring-indigo-500 dark:ring-indigo-400' : ''}`}
            >
              {recommended && (
                <span className="absolute -top-2.5 right-4 rounded-full bg-indigo-600 px-2.5 py-0.5 text-xs font-medium text-white">
                  For this device
                </span>
              )}
              <div className="grid size-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
                <o.icon className="size-5" />
              </div>
              <h3 className="mt-4 font-semibold">{o.title}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">{o.requirement}</p>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{o.text}</p>
              <div className="mt-5">
                {o.id === 'other' ? (
                  <Link to="/" onClick={markStarted} className={`${recommended ? 'btn-primary' : SECONDARY} w-full`}>
                    <Globe className="size-4" /> {o.cta}
                  </Link>
                ) : o.href ? (
                  <a href={o.href} className={`${recommended ? 'btn-primary' : SECONDARY} w-full`} download>
                    <Download className="size-4" /> {o.cta}
                  </a>
                ) : (
                  <span className={`${SECONDARY} w-full cursor-default opacity-60 hover:bg-transparent dark:hover:bg-transparent`} aria-disabled="true">
                    Coming soon
                  </span>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

import { type SVGProps } from "react";

/**
 * Minimal inline icon set (stroke-based, inherits `currentColor`).
 * We avoid pulling an icon library to keep the bundle small and the surface
 * auditable. Each icon is `aria-hidden` by default since labels should be
 * provided by adjacent text; pass `title` to make one decorative-but-labeled.
 *
 * Icons use 1.5 stroke width and `round` caps/joins for a consistent feel.
 */
type IconProps = SVGProps<SVGSVGElement> & {
  size?: number;
  title?: string;
};

function base(size: number): SVGProps<SVGSVGElement> {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };
}

export function DashboardIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <rect x="3" y="3" width="7" height="9" rx="1" />
      <rect x="14" y="3" width="7" height="5" rx="1" />
      <rect x="14" y="12" width="7" height="9" rx="1" />
      <rect x="3" y="16" width="7" height="5" rx="1" />
    </svg>
  );
}

export function LearningIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <path d="M2 7l10-4 10 4-10 4z" />
      <path d="M6 9.5V15c0 1 2.7 2.5 6 2.5s6-1.5 6-2.5V9.5" />
      <path d="M22 7v5" />
    </svg>
  );
}

export function TasksIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <path d="M9 4h6a1 1 0 0 1 1 1v1h2a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h2V5a1 1 0 0 1 1-1z" />
      <path d="m9 13 2 2 4-4" />
    </svg>
  );
}

export function ProfileIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  );
}

export function BellIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.7 21a2 2 0 0 1-3.4 0" />
    </svg>
  );
}

export function MarketplaceIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <path d="M3 9 4 4h16l1 5" />
      <path d="M4 9v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9" />
      <path d="M9 13a3 3 0 0 0 6 0" />
    </svg>
  );
}

export function HelpIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 1.7-2.5 2-2.5 4" />
      <path d="M12 17v.01" />
    </svg>
  );
}

export function AdminIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <path d="M12 2 4 6v6c0 5 3.5 8 8 10 4.5-2 8-5 8-10V6z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

export function SearchIcon({ size = 18, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

export function MenuIcon({ size = 22, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}

export function CloseIcon({ size = 22, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

export function CheckIcon({ size = 18, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

export function CoinIcon({ size = 18, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v10M9.5 9.2c0-1.2 1.1-2 2.5-2s2.5.8 2.5 2-1.1 1.8-2.5 1.8-2.5.6-2.5 1.8 1.1 2 2.5 2 2.5-.8 2.5-2" />
    </svg>
  );
}

export function ChevronLeftIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

export function CalendarIcon({ size = 18, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}

export function ClockIcon({ size = 18, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

export function PlusIcon({ size = 18, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function TeamsIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

export function FilesIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}

export function SettingsIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}

export function SunIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  );
}

export function MoonIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  );
}

export function ContrastIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <circle cx="12" cy="12" r="10" />
      <path d="M12 18a6 6 0 0 0 0-12v12z" />
    </svg>
  );
}

export function LightningIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
    </svg>
  );
}

export function ResourcesIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    </svg>
  );
}

export function FolderIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
      <line x1="12" y1="11" x2="12" y2="17" />
      <line x1="9" y1="14" x2="15" y2="14" />
    </svg>
  );
}

export function TrophyIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>
  );
}

export function WarningIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

export function CheckCircleIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}

export function XCircleIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <circle cx="12" cy="12" r="10" />
      <line x1="15" y1="9" x2="9" y2="15" />
      <line x1="9" y1="9" x2="15" y2="15" />
    </svg>
  );
}

export function ActivityIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  );
}

export function SparklesIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
      <path d="M5 3v4" />
      <path d="M19 17v4" />
      <path d="M3 5h4" />
      <path d="M17 19h4" />
    </svg>
  );
}


export function CommunityIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  );
}

export function LibraryIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  );
}

/**
 * Map of hub key → icon, used by the navigation sidebar.
 * Only active hubs are listed here.
 */

export function TrendUpIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
      <polyline points="17 6 23 6 23 12" />
    </svg>
  );
}

export function AwardIcon({ size = 20, title, ...rest }: IconProps) {
  return (
    <svg {...base(size)} role={title ? "img" : undefined} aria-label={title} {...rest}>
      {title && <title>{title}</title>}
      <circle cx="12" cy="8" r="7" />
      <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
    </svg>
  );
}

export const HUB_ICONS = {
  dashboard: DashboardIcon,
  learning: LearningIcon,
  library: LibraryIcon,
  tasks: TasksIcon,
  profile: ProfileIcon,
  notifications: BellIcon,
  marketplace: MarketplaceIcon,
  help: HelpIcon,
  admin: AdminIcon,
  teams: TeamsIcon,
  files: FilesIcon,
  settings: SettingsIcon,
  community: CommunityIcon,
} as const;

export type HubKey = keyof typeof HUB_ICONS;

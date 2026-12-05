const stroke = { stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' };

export function GridIcon({ className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
            <path d="M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 7v-7h7v7h-7Z" fill="currentColor" />
        </svg>
    );
}

export function ClipboardIcon({ className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
            <path d="M9 4h6m-8 3h10m-11 0v12.5A1.5 1.5 0 0 0 7.5 21h9a1.5 1.5 0 0 0 1.5-1.5V7m-11 0A1.5 1.5 0 0 1 8.5 5.5H9m8-1.5h-2.5M9 4a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 4" {...stroke} />
        </svg>
    );
}

export function ChartIcon({ className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
            <path d="M4 19h16M7 15v-4m5 4V7m5 8v-2" {...stroke} />
        </svg>
    );
}

export function UserIcon({ className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
            <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0" {...stroke} />
        </svg>
    );
}

export function TrophyIcon({ className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
            <path d="M8 21h8m-4-4v4m-5-17h10v4a5 5 0 0 1-10 0V4Zm10 2h2a2 2 0 0 1-2 4M7 6H5a2 2 0 0 0 2 4" {...stroke} />
        </svg>
    );
}

export function ClockIcon({ className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
            <circle cx="12" cy="12" r="9" {...stroke} />
            <path d="M12 7v5l3 2" {...stroke} />
        </svg>
    );
}

export function BookIcon({ className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
            <path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H20v17.5H7.5A2.5 2.5 0 1 0 10 22H4.5A2.5 2.5 0 0 1 2 19.5V7a2.5 2.5 0 0 1 3-2.5Z" {...stroke} />
        </svg>
    );
}

export function SparkIcon({ className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
            <path d="m12 3 1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3Z" fill="currentColor" />
        </svg>
    );
}

export function ArrowRightIcon({ className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
            <path d="M5 12h14m-6-6 6 6-6 6" {...stroke} />
        </svg>
    );
}

export function CheckIcon({ className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
            <path d="m5 12 5 5 9-10" {...stroke} strokeWidth={2.2} />
        </svg>
    );
}

export function FlagIcon({ className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
            <path d="M5 21V4m0 0h11l-2 4 2 4H5" {...stroke} />
        </svg>
    );
}

export function LockIcon({ className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
            <path d="M7 11V7a5 5 0 0 1 10 0v4M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z" {...stroke} />
        </svg>
    );
}

export function MailIcon({ className = 'h-5 w-5' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
            <path d="M4 6h16v12H4V6Zm0 0 8 7 8-7" {...stroke} />
        </svg>
    );
}

export function EyeIcon({ className = 'h-5 w-5', off = false }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" {...stroke} />
            <circle cx="12" cy="12" r="3" {...stroke} />
            {off && <path d="M4 4l16 16" {...stroke} />}
        </svg>
    );
}

export function HamburgerIcon({ className = 'h-5 w-5' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
            <path d="M4 7h16M4 12h16M4 17h16" {...stroke} />
        </svg>
    );
}

export function SchoolIcon({ className = 'h-5 w-5' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
            <path d="m3 9 9-5 9 5-9 5-9-5Zm4 2.5V16c0 1.5 2.2 3 5 3s5-1.5 5-3v-4.5" {...stroke} />
        </svg>
    );
}

export function ShieldIcon({ className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
            <path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6l-7-3Z" {...stroke} />
        </svg>
    );
}

export function UploadIcon({ className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
            <path d="M12 16V4m0 0-4.5 4.5M12 4l4.5 4.5M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15" {...stroke} />
        </svg>
    );
}

export function DownloadIcon({ className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
            <path d="M12 4v12m0 0-4.5-4.5M12 16l4.5-4.5M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15" {...stroke} />
        </svg>
    );
}

export function PlusIcon({ className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
            <path d="M12 5v14M5 12h14" {...stroke} />
        </svg>
    );
}

export function PencilIcon({ className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
            <path d="m4 20 4-1 10.5-10.5a2.1 2.1 0 0 0-3-3L5 16l-1 4Zm10-13 3 3" {...stroke} />
        </svg>
    );
}

export function TrashIcon({ className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
            <path d="M4 7h16M10 11v6m4-6v6M6 7l1 12.5A1.5 1.5 0 0 0 8.5 21h7a1.5 1.5 0 0 0 1.5-1.5L18 7M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7" {...stroke} />
        </svg>
    );
}

export function ChevronIcon({ className = 'h-4 w-4', direction = 'down' }) {
    const d = { up: 'm6 15 6-6 6 6', down: 'm6 9 6 6 6-6', left: 'm15 6-6 6 6 6', right: 'm9 6 6 6-6 6' }[direction];
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
            <path d={d} {...stroke} />
        </svg>
    );
}

export function UsersIcon({ className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
            <path d="M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1m17 0v-1a4 4 0 0 0-3-3.9M14 4.1a4 4 0 0 1 0 7.8M13.5 7.5a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" {...stroke} />
        </svg>
    );
}

export function KeyIcon({ className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
            <path d="M14.5 9.5a4.5 4.5 0 1 1-1.3-3.2 4.5 4.5 0 0 1 1.3 3.2Zm-1.3 3.2L21 20.5m-3-3 2-2m-4.5-.5 2-2" {...stroke} />
        </svg>
    );
}

export function CopyIcon({ className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
            <path d="M9 9h10.5A1.5 1.5 0 0 1 21 10.5v9a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 9 19.5V9Zm-3 6H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V6" {...stroke} />
        </svg>
    );
}

export function RefreshIcon({ className = 'h-4 w-4' }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" className={className}>
            <path d="M20 11a8 8 0 0 0-14.6-4.5M4 5v4h4m-4 4a8 8 0 0 0 14.6 4.5M20 19v-4h-4" {...stroke} />
        </svg>
    );
}

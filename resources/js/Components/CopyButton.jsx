import { CheckIcon, CopyIcon } from '@/Components/Icons';
import { copyText } from '@/utils/clipboard';
import { useState } from 'react';

export default function CopyButton({ text, label = 'Salin', className = '' }) {
    const [copied, setCopied] = useState(false);

    const copy = async () => {
        await copyText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    };

    return (
        <button
            type="button"
            onClick={copy}
            className={`inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-curious-blue hover:text-curious-blue ${className}`}
        >
            {copied ? <CheckIcon /> : <CopyIcon />} {copied ? 'Tersalin' : label}
        </button>
    );
}

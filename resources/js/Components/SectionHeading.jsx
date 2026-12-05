export default function SectionHeading({ eyebrow, title, description, className = '' }) {
    return (
        <div className={`max-w-3xl ${className}`}>
            {eyebrow && <p className="text-sm font-semibold uppercase tracking-[0.3em] text-curious-blue">{eyebrow}</p>}
            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 md:text-4xl">{title}</h1>
            {description && <p className="mt-5 text-base leading-8 text-slate-600 md:text-lg">{description}</p>}
        </div>
    );
}

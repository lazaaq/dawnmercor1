import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

export default forwardRef(function TextInput(
    { type = 'text', className = '', isFocused = false, icon = null, endIcon = null, ...props },
    ref,
) {
    const localRef = useRef(null);

    useImperativeHandle(ref, () => ({
        focus: () => localRef.current?.focus(),
    }));

    useEffect(() => {
        if (isFocused) {
            localRef.current?.focus();
        }
    }, [isFocused]);

    return (
        <div className="relative w-full">
            {icon && (
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                    {icon}
                </span>
            )}
            <input
                {...props}
                type={type}
                ref={localRef}
                className={
                    `w-full rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3.5 text-slate-900 transition placeholder:text-slate-400 focus:border-curious-blue focus:bg-white focus:outline-none focus:ring-0 ${icon ? 'pl-11' : ''} ${endIcon ? 'pr-11' : ''} ` +
                    className
                }
            />
            {endIcon}
        </div>
    );
});

import { forwardRef } from 'react';

export default forwardRef(function TextArea({ className = '', rows = 4, ...props }, ref) {
    return (
        <textarea
            {...props}
            ref={ref}
            rows={rows}
            className={
                'w-full rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-slate-900 transition placeholder:text-slate-400 focus:border-curious-blue focus:bg-white focus:outline-none focus:ring-0 ' +
                className
            }
        />
    );
});

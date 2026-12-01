/**
 * The site's own confirmation box, instead of the browser pop-up. Built on the native <dialog>,
 * which keeps keyboard focus inside and closes on Esc.
 * Resolves with the typed text ('' when there is no text box) or null when the user backs out.
 */
type Options = {
    title: string;
    message?: string;
    action?: string;
    danger?: boolean;
    cancel?: boolean; // false = a notice with one button
    input?: { label: string; required?: boolean };
};

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
}

export function ask({ title, message, action = 'Confirm', danger = false, cancel = true, input }: Options): Promise<string | null> {
    return new Promise((resolve) => {
        const dialog = el('dialog', 'm-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl bg-white p-0 text-[#151d19] shadow-2xl backdrop:bg-black/50 dark:bg-neutral-900 dark:text-white');
        const form = el('form', 'space-y-4 p-5');
        form.method = 'dialog';

        const heading = el('h2', 'text-lg font-extrabold break-words', title);
        heading.id = 'fl-ask-title';
        dialog.setAttribute('aria-labelledby', heading.id);
        form.append(heading);
        if (message) form.append(el('p', 'text-sm break-words text-[#5A6B62] dark:text-white/70', message));

        let field: HTMLTextAreaElement | null = null;
        if (input) {
            const label = el('label', 'block space-y-1 text-sm font-semibold', input.label);
            field = el('textarea', 'block w-full rounded-xl border border-[#d1d9ce] bg-white p-3 text-base font-normal text-[#151d19] outline-none focus:border-[#0D3B2E]');
            field.rows = 3;
            field.maxLength = 500;
            field.required = !!input.required;
            label.append(field);
            form.append(label);
        }

        const buttons = el('div', 'flex flex-col-reverse gap-2 sm:flex-row sm:justify-end');
        if (cancel) {
            const back = el('button', 'h-11 rounded-full border px-5 text-sm font-bold', 'Go back');
            back.type = 'button';
            back.onclick = () => dialog.close('');
            buttons.append(back);
        }
        const ok = el('button', `h-11 rounded-full px-6 text-sm font-bold ${danger ? 'bg-red-700 text-white hover:bg-red-800' : 'bg-[#0D3B2E] text-[#D4F34A] hover:bg-[#0a2f25]'}`, action);
        ok.value = 'ok';
        buttons.append(ok);
        form.append(buttons);
        dialog.append(form);

        dialog.addEventListener('close', () => {
            const typed = field?.value.trim() ?? '';
            dialog.remove();
            resolve(dialog.returnValue === 'ok' && !(input?.required && !typed) ? typed : null);
        });
        document.body.append(dialog);
        dialog.showModal();
    });
}

export const confirmAsk = async (options: Options) => (await ask(options)) !== null;

export const notify = (title: string, message?: string) => ask({ title, message, action: 'OK', cancel: false });

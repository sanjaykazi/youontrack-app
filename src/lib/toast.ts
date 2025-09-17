export type ToastShowInput = { id?: string; message: string; kind?: 'info'|'success'|'error'|'loading'; duration?: number };

const SHOW = 'youontrack:toast:show';
const UPDATE = 'youontrack:toast:update';
const DISMISS = 'youontrack:toast:dismiss';

function uid() { return `${Date.now()}-${Math.random().toString(36).slice(2,8)}`; }

export const toast = {
  show(input: ToastShowInput) {
    const id = input.id || uid();
    const ev = new CustomEvent(SHOW, { detail: { id, message: input.message, kind: input.kind || 'info', duration: input.duration } });
    window.dispatchEvent(ev);
    return id;
  },
  update(id: string, patch: Partial<{ message: string; kind: 'info'|'success'|'error'|'loading'; duration: number }>) {
    const ev = new CustomEvent(UPDATE, { detail: { id, patch } });
    window.dispatchEvent(ev);
  },
  dismiss(id: string) {
    const ev = new CustomEvent(DISMISS, { detail: { id } });
    window.dispatchEvent(ev);
  }
};

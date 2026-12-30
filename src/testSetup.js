// jsdom has no showModal().
HTMLDialogElement.prototype.showModal = function () { this.open = true; };
// jsdom has no layout, so nothing resizes or comes into view.
globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
globalThis.IntersectionObserver = globalThis.ResizeObserver;

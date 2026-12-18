// jsdom has no showModal().
HTMLDialogElement.prototype.showModal = function () { this.open = true; };

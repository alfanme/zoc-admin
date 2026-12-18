// The longest start of the text, cut at a whole word and ending in "...", that fits.
export const cutWords = (text, fits) => {
    const words = text.split(' ');
    const cut = (count) => `${words.slice(0, count).join(' ').replace(/[ ,.(]+$/, '')}...`;

    let fitting = 1;
    let tooMany = words.length;
    while (tooMany - fitting > 1) {
        const middle = Math.floor((fitting + tooMany) / 2);
        if (fits(cut(middle))) fitting = middle;
        else tooMany = middle;
    }
    return cut(fitting);
};

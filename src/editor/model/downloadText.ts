/** Offer a text as a downloaded .obspanel file. Quietly does nothing where downloads are blocked (OBS docks often do). */
export function downloadText(name: string, text: string): void {
    try {
        const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = name.replace(/[^\w.-]+/g, '_') + '.obspanel';
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (e) {
        /* the sheet still shows the text */
    }
}

/** A member id (letters and digits) not used by `taken`: m1, m2 ... */
export function newMemberId(taken: string[]): string {
    let n = taken.length + 1;
    while (taken.includes('m' + n)) n++;
    return 'm' + n;
}

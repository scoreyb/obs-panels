/** What the view is actually doing with one group member right now (which trails what the state asks for while a sequence plays). */
export interface MemberAir {
    /** shown (entrance played, or playing) */
    air: boolean;
    /** laid out as nothing, so what hangs from it moves up to its own target */
    collapsed: boolean;
}

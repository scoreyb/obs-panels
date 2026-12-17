/** A parsed `when`: a name (`minutes` or `clock.done`) that must be truthy, or falsy when `not` is set. */
export interface Condition {
    name: string;
    not: boolean;
}

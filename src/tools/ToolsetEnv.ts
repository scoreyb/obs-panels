export interface ToolsetEnv {
    now?: () => number;
    rng?: () => number;
    shownAt?: number;
    onChange?: () => void;
}

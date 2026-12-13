import { type State } from './rules.js';
export interface Loaded {
    state: State;
    /** What the state was read from: `save` writes only on top of this. */
    base?: string;
}
export interface Store {
    /** Throws where the state cannot be reached. */
    load(): Loaded;
    /** Saves on top of `base`. False where the state has moved on since it was loaded: load again and retry. */
    save(state: State, base: string | undefined, message: string): boolean;
}
export declare const STATE_FILE = "state.json";
/** The state in a local file: for a store of your own (a cache, a bucket), and for trying things out. */
export declare function fileStore(path: string): Store;
/** The state on `branch` of `remote`, from the repository at `cwd`. */
export declare function gitStore(cwd: string, remote: string, branch: string): Store;

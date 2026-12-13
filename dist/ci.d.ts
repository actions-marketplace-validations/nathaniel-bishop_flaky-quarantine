import type { Run } from './rules.js';
export interface RunFlags {
    sha?: string;
    branch?: string;
    job?: string;
    /** What tells this job from others of the same name: a matrix's Node version, say. */
    variant?: string;
}
export interface RunInfo {
    run: Run;
    /**
     * Which of `sha`, `branch` and `job` nothing says. A run recorded without them could not be told from another: a
     * failure in one job and a pass in a second would be taken for one flaky test.
     */
    unknown: string[];
}
export declare function runInfo(env: NodeJS.ProcessEnv, cwd: string, flags: RunFlags): RunInfo;

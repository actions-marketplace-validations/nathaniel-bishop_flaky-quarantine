import type { Config } from './config.js';
import { type Event, type Issue, type State } from './rules.js';
export interface GitHub {
    /** The open issues that carry {@link LABEL}. */
    openIssues(): Promise<Array<Issue & {
        title: string;
    }>>;
    createIssue(title: string, body: string): Promise<Issue>;
    isClosed(number: number): Promise<boolean>;
    closeIssue(number: number, comment: string): Promise<void>;
}
/** On every issue flaky-quarantine opens: the issues it lists to find one that another job has just opened. */
export declare const LABEL = "flaky-quarantine";
/** GitHub's REST API, for the repository the environment names. Throws where it names none, or no token. */
export declare function gitHub(env: NodeJS.ProcessEnv, fetchImpl?: typeof fetch): GitHub;
/** GitHub's limit on a title; ids are cut the same way every time, so a title still finds its issue. */
export declare const issueTitle: (id: string) => string;
export declare function issueBody(id: string, events: readonly Event[], config: Config): string;
export interface Issues {
    /** The state without the tests whose issue a person has closed: fixed, so released. */
    release(state: State): Promise<State>;
    /** The state with an issue for each test quarantined on its evidence: found by its title, or opened. */
    open(state: State): Promise<State>;
    /** After `after` is saved on top of `before`: closes the issues of the tests that aged out. */
    close(before: State, after: State): Promise<void>;
}
/** Where config `issues` is off: nothing is kept. */
export declare const NO_ISSUES: Issues;
/** Keeps the issues for the state's saves in one process: what it learns is kept across a save's retries. */
export declare function issueKeeper(github: GitHub, config: Config, warn: (text: string) => void): Issues;

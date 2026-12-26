/** Names of the environments Spectra can target. */
export type EnvName = 'dev' | 'staging' | 'prod';

/** Names of the systems (apps under test) Spectra can target. */
export type SystemName = 'system-a' | 'lanternreach';

/** Test layers a system can be tested on. */
export type Layer = 'web' | 'api' | 'mobile' | 'performance';

/** Mobile platforms Spectra can target. */
export type Platform = 'android' | 'ios';

/**
 * Per-system configuration. A system defines its URLs per environment plus
 * its mobile app identifiers. Add a new file under `config/systems/` and
 * register it in `systems/index.ts` to onboard another system.
 */
export interface SystemConfig {
  name: SystemName;
  displayName: string;
  /** The layers this system is tested on; Playwright projects are built from this list. */
  layers: Layer[];
  /** Web base URL per environment (systems with the `web` layer). */
  web?: Record<EnvName, string>;
  /** API base URL per environment (systems with the `api` layer). */
  api?: Record<EnvName, string>;
  /**
   * Mobile app identifiers used by Maestro flows. Native iOS and Android apps
   * have different identifiers, so both are declared per system.
   */
  mobile?: {
    /** Android package name (applicationId). */
    android?: string;
    /** iOS bundle identifier (CFBundleIdentifier). */
    ios?: string;
  };
}

/**
 * Per-environment configuration: behavioural knobs that apply regardless of
 * which system is under test (timeouts, retries, headless mode, ...).
 */
export interface EnvironmentConfig {
  name: EnvName;
  /** Default action/assertion timeout in milliseconds. */
  timeout: number;
  /** Number of retries on failure. */
  retries: number;
  /** Run browsers headless (true) or headed (false). */
  headless: boolean;
}

/** Credentials for the system under test, sourced from environment variables. */
export interface Credentials {
  username: string;
  password: string;
}

/**
 * Fully resolved configuration for a single test run — the merge of the active
 * {@link SystemConfig} and {@link EnvironmentConfig}, plus runtime credentials.
 * This is what test code consumes via `getConfig()`.
 */
export interface ResolvedConfig {
  system: SystemName;
  env: EnvName;
  platform: Platform;
  layers: Layer[];
  /** Undefined when the system has no `web` layer. */
  webBaseUrl?: string;
  /** Undefined when the system has no `api` layer. */
  apiBaseUrl?: string;
  /** App id for the active {@link Platform}; undefined when the system has none. */
  appId?: string;
  timeout: number;
  retries: number;
  headless: boolean;
  credentials: Credentials;
}

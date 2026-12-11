import { version } from "../../package.json";

/** Console releases are versioned independently from protocol layers. */
export const consoleVersion = version;
export const consoleVersionLabel = `V${version.replace("-beta.", " BETA.")}`;

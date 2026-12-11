import { protocol, type DataSource } from "./protocol";
import { v4IndexConfig } from "./v4-indexer";

/** Upstreams come only from operator configuration, never request URLs. */
export function graphSource(source: DataSource) {
  if (source !== "v4")
    return { endpoint: protocol.subgraphs[source], root: null };
  const config = v4IndexConfig(process.env);
  if (!config)
    throw new Error("V4 indexer is not configured on this deployment.");
  return { endpoint: config.endpoint, root: config.registry };
}

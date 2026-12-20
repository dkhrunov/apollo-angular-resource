import type { ResourceStatus } from "@angular/core";
import { NetworkStatus } from "@apollo/client/core";

export const ResourceNetworkStatus: Record<NetworkStatus, ResourceStatus> = {
  [NetworkStatus.loading]: "loading",
  [NetworkStatus.setVariables]: "reloading",
  [NetworkStatus.fetchMore]: "reloading",
  [NetworkStatus.refetch]: "reloading",
  [NetworkStatus.poll]: "reloading",
  [NetworkStatus.ready]: "resolved",
  [NetworkStatus.error]: "error",
  [NetworkStatus.streaming]: "loading",
};

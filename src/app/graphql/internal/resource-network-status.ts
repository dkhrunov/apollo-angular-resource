import { ResourceStatus } from "@angular/core";
import { NetworkStatus } from "@apollo/client/core";

export const ResourceNetworkStatus: Record<NetworkStatus, ResourceStatus> = {
  [NetworkStatus.loading]: ResourceStatus.Loading,
  [NetworkStatus.setVariables]: ResourceStatus.Reloading,
  [NetworkStatus.fetchMore]: ResourceStatus.Reloading,
  [NetworkStatus.refetch]: ResourceStatus.Reloading,
  [NetworkStatus.poll]: ResourceStatus.Reloading,
  [NetworkStatus.ready]: ResourceStatus.Resolved,
  [NetworkStatus.error]: ResourceStatus.Error,
};

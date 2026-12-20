import {
  inject,
  type ResourceParamsContext,
  type ResourceRef,
  computed,
  signal,
  type Signal,
} from "@angular/core";
import { rxResource, type RxResourceOptions } from "@angular/core/rxjs-interop";
import {
  NetworkStatus,
  type DocumentNode,
  type OperationVariables,
  type TypedDocumentNode,
} from "@apollo/client/core";
import { Apollo, type QueryRef } from "apollo-angular";
import type { GraphQLFormattedError } from "graphql";
import { filter, finalize, map, tap } from "rxjs";
import {
  getGraphQLErrors,
  resolveApolloClient,
  shouldFailOnError,
  withAbortSignal,
} from "../internal";

export type QueryResourceOptions<
  TData,
  TVariables extends OperationVariables,
> = Omit<Apollo.WatchQueryOptions<TData, TVariables>, "query" | "variables"> &
  Pick<
    RxResourceOptions<TData | undefined, TVariables | undefined>,
    "equal" | "injector" | "defaultValue" | "id" | "debugName"
  > & {
    query: DocumentNode | TypedDocumentNode<TData, TVariables>;
    client?: string;
    params?: (ctx: ResourceParamsContext) => TVariables | undefined;
  };

export interface QueryResourceRef<
  TData,
  TVariables extends OperationVariables,
> extends ResourceRef<TData | undefined> {
  errors: Signal<readonly GraphQLFormattedError[] | undefined>;
  networkStatus: Signal<NetworkStatus | undefined>;
  partial: Signal<boolean | undefined>;
  startPolling: (pollInterval: number) => void;
  stopPolling: () => void;
  refetch: QueryRef<TData, TVariables>["refetch"];
}

export function queryResource<
  TData,
  TVariables extends OperationVariables = OperationVariables,
>(
  options: QueryResourceOptions<TData, TVariables>,
): QueryResourceRef<TData, TVariables> {
  const {
    query,
    params,
    client: clientName,
    equal,
    injector,
    defaultValue,
    id,
    debugName,
    ...queryOptions
  } = options;

  const client = resolveApolloClient(inject(Apollo), clientName);
  const networkStatus = signal<NetworkStatus | undefined>(undefined);
  const partial = signal<boolean | undefined>(undefined);

  let activeQueryRef: QueryRef<TData, TVariables> | undefined;

  const resourceRef = rxResource<TData | undefined, TVariables | undefined>({
    params: params ?? (() => ({}) as TVariables),
    stream: ({ params, abortSignal }) => {
      const queryRef = client.watchQuery<TData, TVariables>({
        query,
        variables: params,
        notifyOnNetworkStatusChange: true,
        ...queryOptions,
        context: withAbortSignal(queryOptions.context, abortSignal),
      });

      activeQueryRef = queryRef;
      networkStatus.set(NetworkStatus.loading);

      const stopWatching = () => {
        queryRef.stopPolling();
        if (activeQueryRef === queryRef) {
          activeQueryRef = undefined;
        }
      };

      abortSignal.addEventListener("abort", stopWatching);

      return queryRef.valueChanges.pipe(
        tap((result) => {
          networkStatus.set(result.networkStatus);
          partial.set(result.partial);
        }),
        filter(
          (result) =>
            !result.loading || result.data != null || result.error != null,
        ),
        map((result) => {
          if (result.error && shouldFailOnError(queryOptions.errorPolicy)) {
            throw result.error;
          }

          return result.data as TData | undefined;
        }),
        finalize(() => {
          abortSignal.removeEventListener("abort", stopWatching);
        }),
      );
    },
    equal,
    injector,
    defaultValue,
    id,
    debugName,
  });

  return Object.assign(resourceRef, {
    errors: computed(() => getGraphQLErrors(resourceRef.error())),
    networkStatus,
    partial,
    startPolling: (pollInterval: number) => {
      activeQueryRef?.startPolling(pollInterval);
    },
    stopPolling: () => {
      activeQueryRef?.stopPolling();
    },
    refetch: ((variables) => {
      if (!activeQueryRef) {
        return Promise.reject(
          new Error("Query is idle and cannot be refetched."),
        );
      }

      return activeQueryRef.refetch(variables);
    }) as QueryRef<TData, TVariables>["refetch"],
  });
}

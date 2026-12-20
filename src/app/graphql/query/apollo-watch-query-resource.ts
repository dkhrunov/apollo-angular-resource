import {
  inject,
  ResourceRef,
  type BaseResourceOptions,
  signal,
  WritableSignal,
  computed,
  Signal,
  DestroyRef,
  effect,
} from "@angular/core";
import {
  OperationVariables,
  DocumentNode,
  TypedDocumentNode,
  QueryOptions,
  NetworkStatus,
  type ErrorLike,
} from "@apollo/client/core";
import { Apollo } from "apollo-angular";
import { tap, map, takeUntil, fromEvent } from "rxjs";
import { getGraphQLErrors, ResourceNetworkStatus } from "../internal";
import { rxResource } from "@angular/core/rxjs-interop";
import { GraphQLFormattedError } from "graphql";

export type ApolloWatchQueryResourceOptions<
  TData,
  TVariables extends OperationVariables,
> = Partial<Omit<QueryOptions<TVariables, TData>, "query">> &
  Pick<BaseResourceOptions<TData | undefined, TVariables>, "equal" | "injector"> & {
    client?: string;
    variables?: TVariables;
  };

export interface ApolloWatchQueryResourceRef<
  TData,
  TVariables extends OperationVariables,
> extends ResourceRef<TData | undefined> {
  variables: WritableSignal<TVariables>;
  error: Signal<ErrorLike | undefined>;
  errors: Signal<readonly GraphQLFormattedError[] | undefined>;
  networkStatus: Signal<NetworkStatus | undefined>;
  partial: Signal<boolean | undefined>;
  reload: (variables?: Partial<TVariables>) => boolean;
  startPolling: (pollInterval: number) => void;
  stopPolling: () => void;
}

export const apolloWatchQueryResource = <
  TData,
  TVariables extends OperationVariables,
>(
  document: DocumentNode | TypedDocumentNode<TData, TVariables>,
  options: ApolloWatchQueryResourceOptions<TData, TVariables> = {},
): ApolloWatchQueryResourceRef<TData, TVariables> => {
  const { variables: variablesValue, client: clientName, ...restOptions } =
    options;

  const variables = signal<TVariables>(variablesValue ?? ({} as TVariables));

  const loading = signal(false);

  const value = signal<TData | undefined>(undefined);

  const error = signal<ErrorLike | undefined>(undefined);

  const errors = signal<readonly GraphQLFormattedError[] | undefined>(
    undefined,
  );

  const networkStatus = signal<NetworkStatus>(NetworkStatus.loading);

  const partial = signal<boolean | undefined>(undefined);

  const apollo = inject(Apollo);

  const client = clientName ? apollo.use(clientName) : apollo;

  const queryRef = client.watchQuery<TData, TVariables>({
    query: document,
    variables: variables(),
    notifyOnNetworkStatusChange: true,
    ...restOptions,
  });

  const watchQuerySubscription = queryRef.valueChanges
    .pipe(
      tap((x) => {
        loading.set(x.loading);
        value.set(x.data as TData | undefined);
        error.set(x.error);
        errors.set(getGraphQLErrors(x.error));
        networkStatus.set(x.networkStatus);
        partial.set(x.partial);
      }),
    )
    .subscribe();

  const variablesEffectRef = effect(() => queryRef.setVariables(variables()));

  const resourceRef = rxResource({
    params: () => variables(),
    stream: ({ abortSignal }) => {
      const abortSignal$ = fromEvent(abortSignal, "abort");

      return queryRef.valueChanges.pipe(
        map((x) => x.data as TData | undefined),
        takeUntil(abortSignal$),
      );
    },
    equal: options.equal,
    injector: options.injector,
  });

  const originIsLoading = resourceRef.isLoading;

  const isLoading = computed(() => originIsLoading() || loading());

  const syncNetworkStatusEffectRef = effect(() => {
    originIsLoading();
    status.set(ResourceNetworkStatus[networkStatus()]);
  });

  const status = signal(ResourceNetworkStatus[networkStatus()]);

  const reload = (variables?: Partial<TVariables>) => {
    queryRef.refetch(variables as TVariables | undefined);
    return true;
  };

  const startPolling = (pollInterval: number) => {
    queryRef?.startPolling(pollInterval);
  };

  const stopPolling = () => {
    queryRef?.stopPolling();
  };

  const originDestroy = resourceRef.destroy.bind(resourceRef);

  const destroy = () => {
    originDestroy();
    networkStatus.set(NetworkStatus.ready);
    queryRef.stopPolling();
    watchQuerySubscription.unsubscribe();
    variablesEffectRef.destroy();
    syncNetworkStatusEffectRef.destroy();
  };

  inject(DestroyRef).onDestroy(() => {
    networkStatus.set(NetworkStatus.ready);
    queryRef.stopPolling();
    watchQuerySubscription.unsubscribe();
    variablesEffectRef.destroy();
    syncNetworkStatusEffectRef.destroy();
  });

  return Object.assign(resourceRef, {
    value,
    variables,
    isLoading,
    status,
    error,
    errors,
    networkStatus,
    partial,
    reload,
    startPolling,
    stopPolling,
    destroy,
  }) as ApolloWatchQueryResourceRef<TData, TVariables>;
};

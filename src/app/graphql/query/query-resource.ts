import {
  inject,
  ResourceRef,
  ResourceOptions,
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
  ApolloError,
  NetworkStatus,
} from "@apollo/client/core";
import { Apollo } from "apollo-angular";
import { tap, map, takeUntil, fromEvent } from "rxjs";
import { ResourceNetworkStatus } from "../internal";
import { rxResource } from "@angular/core/rxjs-interop";
import { GraphQLFormattedError } from "graphql";

export type QueryResourceOptions<
  TData,
  TVariables extends OperationVariables,
> = Omit<QueryOptions<TVariables, TData>, "query"> &
  Pick<ResourceOptions<TData, TVariables>, "equal" | "injector"> & {
    client?: string;
  };

export interface QueryResourceRef<
  TData,
  TVariables extends OperationVariables,
> extends ResourceRef<TData> {
  variables: WritableSignal<TVariables>;
  error: Signal<ApolloError | undefined>;
  errors: Signal<readonly GraphQLFormattedError[] | undefined>;
  networkStatus: Signal<NetworkStatus | undefined>;
  partial: Signal<boolean | undefined>;
  reload: (variables?: Partial<TVariables>) => boolean;
  startPolling: (pollInterval: number) => void;
  stopPolling: () => void;
}

export const queryResource = <TData, TVariables extends OperationVariables>(
  document: DocumentNode | TypedDocumentNode<TData, TVariables>,
  options: QueryResourceOptions<TData, TVariables> = {},
): QueryResourceRef<TData, TVariables> => {
  const { variables: variablesValue, ...restOptions } = options;

  const variables = signal<TVariables>(variablesValue ?? ({} as TVariables));

  const loading = signal(false);

  const value = signal<TData | undefined>(undefined);

  const error = signal<ApolloError | undefined>(undefined);

  const errors = signal<readonly GraphQLFormattedError[] | undefined>(
    undefined,
  );

  const networkStatus = signal<NetworkStatus>(NetworkStatus.loading);

  const partial = signal<boolean | undefined>(undefined);

  const apollo = inject(Apollo);

  const client = restOptions.client ? apollo.use(restOptions.client) : apollo;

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
        value.set(x.data);
        error.set(x.error);
        errors.set(x.errors);
        networkStatus.set(x.networkStatus);
        partial.set(x.partial);
      }),
    )
    .subscribe();

  const variablesEffectRef = effect(() => queryRef.setVariables(variables()));

  const resourceRef = rxResource({
    request: () => variables(),
    loader: ({ abortSignal }) => {
      const abortSignal$ = fromEvent(abortSignal, "abort");

      return queryRef.valueChanges.pipe(
        map((x) => x.data),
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
  });
};

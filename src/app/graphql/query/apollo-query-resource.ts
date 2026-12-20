import {
  inject,
  ResourceRef,
  type BaseResourceOptions,
  signal,
  WritableSignal,
  computed,
  Signal,
} from "@angular/core";
import { rxResource } from "@angular/core/rxjs-interop";
import {
  OperationVariables,
  DocumentNode,
  TypedDocumentNode,
  QueryOptions,
  NetworkStatus,
  type ErrorLike,
} from "@apollo/client/core";
import { Apollo } from "apollo-angular";
import { tap, map } from "rxjs";

export type ApolloQueryResourceOptions<
  TData,
  TVariables extends OperationVariables,
> = Partial<Omit<QueryOptions<TVariables, TData>, "query">> &
  Pick<BaseResourceOptions<TData | undefined, TVariables>, "equal" | "injector"> & {
    client?: string;
    variables?: TVariables;
    abortSignal?: AbortSignal;
  };

export interface ApolloQueryResourceRef<
  TData,
  TVariables extends OperationVariables,
> extends ResourceRef<TData | undefined> {
  variables: WritableSignal<TVariables>;
  error: Signal<ErrorLike | undefined>;
  networkStatus: Signal<NetworkStatus | undefined>;
  partial: Signal<boolean | undefined>;
}

export const apolloQueryResource = <
  TData,
  TVariables extends OperationVariables,
>(
  query: DocumentNode | TypedDocumentNode<TData, TVariables>,
  options?: ApolloQueryResourceOptions<TData, TVariables>,
): ApolloQueryResourceRef<TData, TVariables> => {
  const {
    variables: variablesValue,
    client: clientName,
    abortSignal: _abortSignal,
    ...restOptions
  } = options ?? {};

  const variables = signal<TVariables>(variablesValue ?? ({} as TVariables));

  const loading = signal(false);

  const value = signal<TData | undefined>(undefined);

  const error = signal<ErrorLike | undefined>(undefined);

  const networkStatus = signal<NetworkStatus>(NetworkStatus.loading);

  const partial = signal<boolean | undefined>(undefined);

  const apollo = inject(Apollo);

  const client = clientName ? apollo.use(clientName) : apollo;

  const resourceRef = rxResource({
    params: () => variables(),
    stream: ({ params }) => {
      loading.set(true);
      networkStatus.set(NetworkStatus.loading);

      return client
        .query({
          query,
          variables: params,
          ...restOptions,
        })
        .pipe(
          tap((x) => {
            loading.set(false);
            value.set(x.data as TData | undefined);
            error.set(x.error);
            networkStatus.set(
              x.error ? NetworkStatus.error : NetworkStatus.ready,
            );
            partial.set(undefined);
          }),
          map((x) => x.data as TData | undefined),
        );
    },
    equal: options?.equal,
    injector: options?.injector,
  });

  const originIsLoading = resourceRef.isLoading;

  const isLoading = computed(() => originIsLoading() || loading());

  return Object.assign(resourceRef, {
    value,
    variables,
    isLoading,
    error,
    networkStatus,
    partial,
  }) as ApolloQueryResourceRef<TData, TVariables>;
};

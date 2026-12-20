import {
  inject,
  ResourceRef,
  ResourceOptions,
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
  ApolloError,
  NetworkStatus,
} from "@apollo/client/core";
import { Apollo } from "apollo-angular";
import { tap, map } from "rxjs";

export type InstantQueryResourceOptions<
  TData,
  TVariables extends OperationVariables
> = Omit<QueryOptions<TVariables, TData>, "query"> &
  Pick<ResourceOptions<TData, TVariables>, "equal" | "injector"> & {
    client?: string;
    abortSignal?: AbortSignal;
  };

export interface InstantQueryResourceRef<
  TData,
  TVariables extends OperationVariables
> extends ResourceRef<TData> {
  variables: WritableSignal<TVariables>;
  error: Signal<ApolloError | undefined>;
  networkStatus: Signal<NetworkStatus | undefined>;
  partial: Signal<boolean | undefined>;
}

export const instantQueryResource = <
  TData,
  TVariables extends OperationVariables
>(
  query: DocumentNode | TypedDocumentNode<TData, TVariables>,
  options?: InstantQueryResourceOptions<TData, TVariables>
): InstantQueryResourceRef<TData, TVariables> => {
  const { variables: variablesValue, ...restOptions } = options ?? {};

  const variables = signal<TVariables>(variablesValue ?? ({} as TVariables));

  const loading = signal(false);

  const value = signal<TData | undefined>(undefined);

  const error = signal<ApolloError | undefined>(undefined);

  const networkStatus = signal<NetworkStatus>(NetworkStatus.loading);

  const partial = signal<boolean | undefined>(undefined);

  const apollo = inject(Apollo);

  const client = restOptions.client ? apollo.use(restOptions.client) : apollo;

  const resourceRef = rxResource({
    request: () => variables(),
    loader: ({ request }) => {
      return client
        .query({
          query,
          variables: request,
          ...restOptions,
        })
        .pipe(
          tap((x) => console.log(x)),
          tap((x) => {
            loading.set(x.loading);
            value.set(x.data);
            error.set(x.error);
            networkStatus.set(x.networkStatus);
            partial.set(x.partial);
          }),
          map((x) => x.data)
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
  });
};

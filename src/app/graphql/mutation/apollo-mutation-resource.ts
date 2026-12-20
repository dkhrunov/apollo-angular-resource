import {
  inject,
  ResourceRef,
  type BaseResourceOptions,
  signal,
  WritableSignal,
  computed,
  Signal,
  ValueEqualityFn,
} from "@angular/core";
import {
  OperationVariables,
  DocumentNode,
  TypedDocumentNode,
  MutationOptions,
} from "@apollo/client/core";
import { Apollo } from "apollo-angular";
import { tap, map, takeUntil, fromEvent } from "rxjs";
import { rxResource } from "@angular/core/rxjs-interop";
import { GraphQLFormattedError } from "graphql";
import { getGraphQLErrors } from "../internal";

export type ApolloMutationResourceOptions<
  TData,
  TVariables extends OperationVariables,
> = Partial<Omit<MutationOptions<TData, TVariables>, "mutation">> &
  Pick<
    BaseResourceOptions<TData | null | undefined, TVariables>,
    "equal" | "injector"
  > & {
    client?: string;
    variables?: TVariables;
  };

export interface ApolloMutationResourceRef<
  TData,
  TVariables extends OperationVariables,
> extends ResourceRef<TData> {
  variables: WritableSignal<TVariables>;
  errors: Signal<readonly GraphQLFormattedError[] | undefined>;
  extensions: Signal<Record<string, any> | undefined>;
}

export const apolloMutationResource = <
  TData,
  TVariables extends OperationVariables,
>(
  document: DocumentNode | TypedDocumentNode<TData, TVariables>,
  options: ApolloMutationResourceOptions<TData, TVariables> = {},
): ApolloMutationResourceRef<TData | null | undefined, TVariables> => {
  const {
    variables: variablesValue,
    client: clientName,
    ...restOptions
  } = options ?? {};

  const variables = signal<TVariables>(variablesValue ?? ({} as TVariables));

  const loading = signal(false);

  const value = signal<TData | null | undefined>(undefined);

  const errors = signal<readonly GraphQLFormattedError[] | undefined>(
    undefined,
  );

  const extensions = signal<Record<string, any> | undefined>(undefined);

  const apollo = inject(Apollo);

  const client = clientName ? apollo.use(clientName) : apollo;

  const idle = signal(true);

  const resourceRef = rxResource<
    TData | null | undefined,
    TVariables | undefined
  >({
    params: () => (idle() ? undefined : variables()),
    stream: ({ params, abortSignal }) => {
      const abortSignal$ = fromEvent(abortSignal, "abort");

      const ref = client
        .mutate({
          mutation: document,
          variables: params,
          ...restOptions,
        })
        .pipe(
          tap((x) => {
            loading.set(x.loading ?? false);
            value.set(x.data);
            errors.set(getGraphQLErrors(x.error));
            extensions.set(x.extensions);
          }),
          map((x) => x.data),
          takeUntil(abortSignal$),
        );

      ref.subscribe();

      return ref;
    },
    equal: options.equal ? wrapEqualityFn(options.equal) : undefined,
    injector: options.injector,
  });

  const originIsLoading = resourceRef.isLoading;

  const isLoading = computed(() => originIsLoading() || loading());

  const originReload = resourceRef.reload.bind(resourceRef);

  const reload = (vars?: TVariables) => {
    if (vars) {
      variables.set(vars);
    }

    if (idle()) {
      idle.set(false);
      return true;
    }

    return originReload();
  };

  return Object.assign(resourceRef, {
    value,
    variables,
    isLoading,
    errors,
    extensions,
    reload,
  }) as ApolloMutationResourceRef<TData | null | undefined, TVariables>;
};

/**
 * Wraps an equality function to handle either value being `undefined` or `null`.
 */
function wrapEqualityFn<T>(
  equal: ValueEqualityFn<T>,
): ValueEqualityFn<T | null | undefined> {
  return (a, b) =>
    a === undefined || a === null || b === undefined || b === null
      ? a === b
      : equal(a, b);
}

import {
  inject,
  type ResourceRef,
  computed,
  signal,
  type Signal,
  type ValueEqualityFn,
} from "@angular/core";
import { rxResource, type RxResourceOptions } from "@angular/core/rxjs-interop";
import type {
  DocumentNode,
  OperationVariables,
  TypedDocumentNode,
} from "@apollo/client/core";
import { Apollo } from "apollo-angular";
import type { GraphQLFormattedError } from "graphql";
import { filter, map, tap } from "rxjs";
import {
  getGraphQLErrors,
  resolveApolloClient,
  shouldFailOnError,
  withAbortSignal,
} from "../internal";

export type MutationResourceOptions<
  TData,
  TVariables extends OperationVariables,
> = Omit<Apollo.MutateOptions<TData, TVariables>, "mutation" | "variables"> &
  Pick<
    RxResourceOptions<TData | null | undefined, number | undefined>,
    "equal" | "injector" | "defaultValue" | "id" | "debugName"
  > & {
    mutation: DocumentNode | TypedDocumentNode<TData, TVariables>;
    client?: string;
  };

export interface MutationResourceRef<
  TData,
  TVariables extends OperationVariables,
> extends ResourceRef<TData> {
  errors: Signal<readonly GraphQLFormattedError[] | undefined>;
  extensions: Signal<Record<string, unknown> | undefined>;
  mutate: (variables?: TVariables) => boolean;
}

export function mutationResource<
  TData,
  TVariables extends OperationVariables = OperationVariables,
>(
  options: MutationResourceOptions<TData, TVariables>,
): MutationResourceRef<TData | null | undefined, TVariables> {
  const {
    mutation,
    client: clientName,
    equal,
    injector,
    defaultValue,
    id,
    debugName,
    ...mutateOptions
  } = options;

  const client = resolveApolloClient(inject(Apollo), clientName);
  const requestId = signal<number | undefined>(undefined);
  const extensions = signal<Record<string, unknown> | undefined>(undefined);

  let currentVariables: TVariables | undefined;

  const resourceRef = rxResource<
    TData | null | undefined,
    number | undefined
  >({
    params: () => requestId(),
    stream: ({ abortSignal }) =>
      client
        .mutate({
          mutation,
          variables: currentVariables ?? ({} as TVariables),
          ...mutateOptions,
          context: withAbortSignal(mutateOptions.context, abortSignal),
        })
        .pipe(
          tap((result) => {
            extensions.set(result.extensions);
          }),
          filter((result) => !result.loading),
          map((result) => {
            if (result.error && shouldFailOnError(mutateOptions.errorPolicy)) {
              throw result.error;
            }

            return result.data;
          }),
        ),
    equal: equal ? wrapEqualityFn(equal) : undefined,
    injector,
    defaultValue,
    id,
    debugName,
  });

  const mutate = (variables?: TVariables) => {
    if (variables) {
      currentVariables = variables;
    }

    requestId.update((current) => (current ?? 0) + 1);
    return true;
  };

  return Object.assign(resourceRef, {
    errors: computed(() => getGraphQLErrors(resourceRef.error())),
    extensions,
    mutate,
  });
}

function wrapEqualityFn<T>(
  equal: ValueEqualityFn<T>,
): ValueEqualityFn<T | null | undefined> {
  return (a, b) =>
    a === undefined || a === null || b === undefined || b === null
      ? a === b
      : equal(a, b);
}

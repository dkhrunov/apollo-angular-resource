import {
  inject,
  ResourceRef,
  ResourceOptions,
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

export type MutationResourceOptions<
  TData,
  TVariables extends OperationVariables
> = Omit<MutationOptions<TData, TVariables>, "mutation"> &
  Pick<ResourceOptions<TData, TVariables>, "equal" | "injector"> & {
    client?: string;
  };

export interface MutationResourceRef<
  TData,
  TVariables extends OperationVariables
> extends ResourceRef<TData> {
  variables: WritableSignal<TVariables>;
  errors: Signal<readonly GraphQLFormattedError[] | undefined>;
  extensions: Signal<Record<string, any> | undefined>;
}

export const mutationResource = <TData, TVariables extends OperationVariables>(
  document: DocumentNode | TypedDocumentNode<TData, TVariables>,
  options: MutationResourceOptions<TData, TVariables> = {}
): MutationResourceRef<TData | null | undefined, TVariables> => {
  const { variables: variablesValue, ...restOptions } = options ?? {};

  const variables = signal<TVariables>(variablesValue ?? ({} as TVariables));

  const loading = signal(false);

  const value = signal<TData | null | undefined>(undefined);

  const errors = signal<readonly GraphQLFormattedError[] | undefined>(
    undefined
  );

  const extensions = signal<Record<string, any> | undefined>(undefined);

  const apollo = inject(Apollo);

  const client = restOptions.client ? apollo.use(restOptions.client) : apollo;

  const resourceRef = rxResource<TData | null | undefined, TVariables>({
    request: () => variables(),
    loader: ({ abortSignal }) => {
      const abortSignal$ = fromEvent(abortSignal, "abort");

      const ref = client
        .mutate({
          mutation: document,
          variables: variables(),
          ...restOptions,
        })
        .pipe(
          tap((x) => {
            loading.set(x.loading ?? false);
            value.set(x.data);
            errors.set(x.errors);
            extensions.set(x.extensions);
          }),
          map((x) => x.data),
          takeUntil(abortSignal$)
        );

      ref.subscribe();

      return ref;
    },
    equal: options.equal ? wrapEqualityFn(options.equal) : undefined,
    injector: options.injector,
  });

  const originIsLoading = resourceRef.isLoading;

  const isLoading = computed(() => originIsLoading() || loading());

  const reload = (vars: TVariables) => {
    variables.set(vars);
    return true;
  };

  return Object.assign(resourceRef, {
    value,
    variables,
    isLoading,
    errors,
    extensions,
    reload,
  });
};

/**
 * Wraps an equality function to handle either value being `undefined` or `null`.
 */
function wrapEqualityFn<T>(
  equal: ValueEqualityFn<T>
): ValueEqualityFn<T | null | undefined> {
  return (a, b) =>
    a === undefined || a === null || b === undefined || b === null
      ? a === b
      : equal(a, b);
}

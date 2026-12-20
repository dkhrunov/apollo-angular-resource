import {
  inject,
  Injector,
  runInInjectionContext,
  Resource,
  WritableResource,
  WritableSignal,
  ResourceStatus,
  signal,
  isDevMode,
} from "@angular/core";
import {
  OperationVariables,
  DocumentNode,
  TypedDocumentNode,
} from "@apollo/client/core";
import {
  QueryResourceRef,
  QueryResourceOptions,
  queryResource,
} from "./query-resource";

export type LazyQueryLoadFunction<
  TData,
  TVariables extends OperationVariables
> = (vriables?: TVariables) => void;

export interface LazyQueryResourceRef<
  TData,
  TVariables extends OperationVariables
> extends QueryResourceRef<TData, TVariables> {
  load: LazyQueryLoadFunction<TData, TVariables>;
}

export const lazyQueryResource = <TData, TVariables extends OperationVariables>(
  document: DocumentNode | TypedDocumentNode<TData, TVariables>,
  options: QueryResourceOptions<TData, TVariables> = {}
): LazyQueryResourceRef<TData, TVariables> => {
  const injector = inject(Injector);

  const lazyResourceRef: LazyQueryResourceRef<TData, TVariables> = {
    variables: signal(undefined as unknown as TVariables),
    error: signal(undefined),
    errors: signal(undefined),
    networkStatus: signal(undefined),
    partial: signal(undefined),
    value: signal(undefined),
    status: signal(ResourceStatus.Idle),
    isLoading: signal(false),

    load: function (variables?: TVariables): void {
      const resourceRef = runInInjectionContext(injector, () => {
        return queryResource<TData, TVariables>(document, {
          ...options,
          variables: {
            ...(options.variables ?? {}),
            ...variables,
          } as TVariables,
        });
      });

      try {
        this.destroy();
      } catch {}

      Object.assign(this, resourceRef);
    },

    startPolling: function (): void {
      if (isDevMode()) {
        throw new Error(
          "LazyQuery is not loaded yet, first call load() function"
        );
      }

      return;
    },

    stopPolling: function (): void {
      if (isDevMode()) {
        throw new Error(
          "LazyQuery is not loaded yet, first call load() function"
        );
      }

      return;
    },

    destroy: function (): void {
      if (isDevMode()) {
        throw new Error(
          "LazyQuery is not loaded yet, first call load() function"
        );
      }

      return;
    },

    hasValue: function (): this is WritableResource<TData> & {
      value: WritableSignal<TData>;
    } {
      if (isDevMode()) {
        throw new Error(
          "LazyQuery is not loaded yet, first call load() function"
        );
      }

      return undefined as any;
    },

    set: function (): void {
      if (isDevMode()) {
        throw new Error(
          "LazyQuery is not loaded yet, first call load() function"
        );
      }

      return;
    },

    update: function (): void {
      if (isDevMode()) {
        throw new Error(
          "LazyQuery is not loaded yet, first call load() function"
        );
      }

      return;
    },

    asReadonly: function (): Resource<TData> {
      if (isDevMode()) {
        throw new Error(
          "LazyQuery is not loaded yet, first call load() function"
        );
      }

      return undefined as any;
    },

    reload: function (): boolean {
      if (isDevMode()) {
        throw new Error(
          "LazyQuery is not loaded yet, first call load() function"
        );
      }

      return undefined as any;
    },
  };

  return lazyResourceRef;
};

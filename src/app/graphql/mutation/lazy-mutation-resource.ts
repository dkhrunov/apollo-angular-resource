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
  MutationResourceRef,
  MutationResourceOptions,
  mutationResource,
} from "./mutation-resource";

export type LazyMutationLoadFunction<
  TData,
  TVariables extends OperationVariables
> = (vriables?: TVariables) => void;

export interface LazyMutationResourceRef<
  TData,
  TVariables extends OperationVariables
> extends MutationResourceRef<TData, TVariables> {
  mutate: LazyMutationLoadFunction<TData, TVariables>;
}

export const lazyMutationResource = <
  TData,
  TVariables extends OperationVariables
>(
  document: DocumentNode | TypedDocumentNode<TData, TVariables>,
  options: MutationResourceOptions<TData, TVariables> = {}
): LazyMutationResourceRef<TData, TVariables> => {
  const injector = inject(Injector);

  const lazyResourceRef: LazyMutationResourceRef<TData, TVariables> = {
    variables: signal(undefined as unknown as TVariables),
    error: signal(undefined),
    errors: signal(undefined),
    value: signal(undefined),
    extensions: signal(undefined),
    status: signal(ResourceStatus.Idle),
    isLoading: signal(false),

    mutate: function (variables?: TVariables): void {
      const resourceRef = runInInjectionContext(injector, () => {
        return mutationResource(document, {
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

    destroy: function (): void {
      if (isDevMode()) {
        throw new Error(
          "LazyMutation is not loaded yet, first call mutate() function"
        );
      }

      return;
    },

    hasValue: function (): this is WritableResource<TData> & {
      value: WritableSignal<TData>;
    } {
      if (isDevMode()) {
        throw new Error(
          "LazyMutation is not loaded yet, first call mutate() function"
        );
      }

      return undefined as any;
    },

    set: function (): void {
      if (isDevMode()) {
        throw new Error(
          "LazyMutation is not loaded yet, first call mutate() function"
        );
      }

      return;
    },

    update: function (): void {
      if (isDevMode()) {
        throw new Error(
          "LazyMutation is not loaded yet, first call mutate() function"
        );
      }

      return;
    },

    asReadonly: function (): Resource<TData> {
      if (isDevMode()) {
        throw new Error(
          "LazyMutation is not loaded yet, first call mutate() function"
        );
      }

      return undefined as any;
    },

    reload: function (): boolean {
      if (isDevMode()) {
        throw new Error(
          "LazyMutation is not loaded yet, first call mutate() function"
        );
      }

      return undefined as any;
    },
  };

  return lazyResourceRef;
};

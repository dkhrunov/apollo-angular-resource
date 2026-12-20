import type {
  DefaultContext,
  ErrorPolicy,
} from "@apollo/client/core";
import { Apollo, ApolloBase } from "apollo-angular";

export function resolveApolloClient(
  apollo: Apollo,
  clientName?: string,
): ApolloBase {
  return clientName ? apollo.use(clientName) : apollo;
}

export function withAbortSignal(
  context: DefaultContext | undefined,
  abortSignal: AbortSignal,
): DefaultContext {
  return {
    ...context,
    fetchOptions: {
      ...(context?.["fetchOptions"] ?? {}),
      signal: abortSignal,
    },
  };
}

export function shouldFailOnError(errorPolicy?: ErrorPolicy): boolean {
  return errorPolicy !== "all" && errorPolicy !== "ignore";
}

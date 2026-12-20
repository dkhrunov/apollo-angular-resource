import {
  CombinedGraphQLErrors,
  type ErrorLike,
} from "@apollo/client/core";
import type { GraphQLFormattedError } from "graphql";

export function getGraphQLErrors(
  error: ErrorLike | undefined,
): readonly GraphQLFormattedError[] | undefined {
  return CombinedGraphQLErrors.is(error) ? error.errors : undefined;
}

import { APOLLO_FLAGS, provideApollo } from "apollo-angular";
import { HttpLink } from "apollo-angular/http";
import { provideHttpClient, withXhr } from "@angular/common/http";
import { ApplicationConfig, inject } from "@angular/core";
import { InMemoryCache } from "@apollo/client/core";

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(withXhr()),
    provideApollo(() => {
      const httpLink = inject(HttpLink);

      return {
        link: httpLink.create({
          uri: "https://graphqlzero.almansi.me/api",
        }),
        cache: new InMemoryCache(),
      };
    }),
    {
      provide: APOLLO_FLAGS,
      useValue: {
        useMutationLoading: true,
      },
    },
  ],
};

/*!
 * @license
 * Copyright Google LLC All Rights Reserved.
 *
 * Use of this source code is governed by an MIT-style license that can be
 * found in the LICENSE file at https://angular.dev/license
 */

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
          uri: "https://spacex-production.up.railway.app/",
        }),
        cache: new InMemoryCache(),
        // other options...
      };
    }),
    {
      provide: APOLLO_FLAGS,
      useValue: {
        useInitialLoading: true,
        useMutationLoading: true,
      },
    },
  ],
};

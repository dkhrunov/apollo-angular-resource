# `@dkhrunov/apollo-angular-resource`

Angular Resource API wrappers for Apollo Client.

`queryResource()` keeps a live `watchQuery` and exposes the result as a `ResourceRef`. `mutationResource()` stays idle until `mutate()` is called.

## Install

```bash
npm install @dkhrunov/apollo-angular-resource
```

Peer dependencies: `@angular/core`, `@apollo/client`, `apollo-angular`, `graphql`, `rxjs`.

## Query

```ts
import { Component, signal } from "@angular/core";
import { gql } from "apollo-angular";
import { queryResource } from "@dkhrunov/apollo-angular-resource";

const POSTS_QUERY = gql`
  query Posts($page: Int, $limit: Int) {
    posts(options: { paginate: { page: $page, limit: $limit } }) {
      data {
        id
        title
      }
    }
  }
`;

@Component({
  selector: "app-posts",
  template: `
    @if (posts.isLoading()) {
      Loading...
    } @else if (posts.hasValue()) {
      @for (post of posts.value()?.posts?.data; track post.id) {
        <p>{{ post.title }}</p>
      }
    }
  `,
})
export class PostsComponent {
  protected readonly page = signal(1);

  protected readonly posts = queryResource({
    query: POSTS_QUERY,
    params: () => ({ page: this.page(), limit: 3 }),
  });
}
```

`params` is reactive. Returning `undefined` keeps the resource idle.

```ts
protected readonly postId = signal<string | undefined>(undefined);

protected readonly post = queryResource({
  query: POST_QUERY,
  params: () => {
    const id = this.postId();
    return id ? { id } : undefined;
  },
});
```

Call `reload()` to fetch the current `params` again.

## Chaining resources

Use `chain` in `params` when one query depends on the result of another. `chain(resource)` returns the upstream value only when that resource is `resolved` or `local`, and otherwise propagates `idle`, `loading`, `reloading`, or `error`.

```ts
import { Component, signal } from "@angular/core";
import { gql } from "apollo-angular";
import { queryResource } from "@dkhrunov/apollo-angular-resource";

const USER_QUERY = gql`
  query User($id: ID!) {
    user(id: $id) {
      id
      companyId
    }
  }
`;

const COMPANY_QUERY = gql`
  query Company($id: ID!) {
    company(id: $id) {
      id
      name
    }
  }
`;

@Component({
  selector: "app-user-company",
  template: `
    @if (company.hasValue()) {
      <p>{{ company.value()?.company?.name }}</p>
    }
  `,
})
export class UserCompanyComponent {
  protected readonly userId = signal("1");

  protected readonly user = queryResource({
    query: USER_QUERY,
    params: () => ({ id: this.userId() }),
  });

  protected readonly company = queryResource({
    query: COMPANY_QUERY,
    params: ({ chain }) => {
      const companyId = chain(this.user)?.user?.companyId;
      return companyId ? { id: companyId } : undefined;
    },
  });
}
```

Return `undefined` from `params` when the chained value is missing. A variables object such as `{ id: undefined }` is still a defined request, so the query would run.

Prefer `chain()` over reading `user.value()` inside `params`. Direct reads do not copy the upstream `loading` and `error` states.

## Mutation

```ts
import { mutationResource } from "@dkhrunov/apollo-angular-resource";

const createPost = mutationResource({
  mutation: CREATE_POST,
});

createPost.mutate({
  input: { title: "Hello", body: "World" },
});
```

Mutations do not run when the resource is created and do not re-run when input signals change. Call `mutate()` or `reload()`.

To refresh a list after a write, pass Apollo `refetchQueries`:

```ts
const createPost = mutationResource({
  mutation: CREATE_POST,
  refetchQueries: ["Posts"],
});
```

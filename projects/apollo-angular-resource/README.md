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

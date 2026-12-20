import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { JsonPipe } from "@angular/common";
import { gql } from "apollo-angular";
import { mutationResource } from "@dkhrunov/apollo-angular-resource";

type MutationRequest = {
  input: { title: string; body: string };
};

type MutationResponse = {
  createPost: {
    id: string;
    title: string;
    body: string;
  };
};

const mutationDocument = gql<MutationResponse, MutationRequest>`
  mutation CreatePost($input: CreatePostInput!) {
    createPost(input: $input) {
      id
      title
      body
    }
  }
`;

@Component({
  selector: "mutation-example",
  imports: [JsonPipe],
  template: `
    <h1>mutationResource</h1>

    <h3>Loading</h3>
    <ul>
      <li><b>isLoading:</b> {{ mutation.isLoading() }}</li>
    </ul>

    <h3>Data</h3>
    <pre>{{ mutation.hasValue() ? (mutation.value() | json) : null }}</pre>

    <h3>Errors</h3>
    <pre>{{ mutation.error() ?? null | json }}</pre>

    <h3>Misc</h3>
    <ul>
      <li><b>status:</b> {{ mutation.status() }}</li>
    </ul>

    <div class="buttons">
      <button (click)="mutate()">mutate</button>
      <button (click)="reload()">reload</button>
    </div>

    <div class="buttons">
      <button (click)="setVariables()">setVariables</button>
      <button (click)="updateVariables()">updateVariables</button>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: `
    .buttons {
      display: flex;
      flex-direction: row;
      gap: 1rem;
      padding: 1rem 0;
    }
  `,
})
export class MutationExampleComponent {
  protected readonly title = signal("demo post");
  protected readonly body = signal("created from mutationResource");

  protected readonly mutation = mutationResource({
    mutation: mutationDocument,
    fetchPolicy: "no-cache",
  });

  protected mutate(): void {
    this.mutation.mutate({
      input: { title: this.title(), body: this.body() },
    });
  }

  protected reload(): void {
    this.mutation.reload();
  }

  protected setVariables(): void {
    this.title.set("updated title");
    this.body.set("updated body");
  }

  protected updateVariables(): void {
    this.title.update((title) => `${title}!`);
  }
}

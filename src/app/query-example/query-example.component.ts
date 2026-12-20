import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { JsonPipe } from "@angular/common";
import { gql } from "apollo-angular";
import { queryResource } from "@dkhrunov/apollo-angular-resource";

type QueryRequest = { page?: number; limit?: number };

type QueryResponse = {
  posts: {
    data: {
      id: string;
      title: string;
    }[];
  };
};

const queryDocument = gql<QueryResponse, QueryRequest>`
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
  selector: "query-example",
  imports: [JsonPipe],
  template: `
    <h1>queryResource</h1>

    <h3>Loading</h3>
    <ul>
      <li><b>isLoading:</b> {{ query.isLoading() }}</li>
    </ul>

    <h3>Data</h3>
    <pre>{{ query.hasValue() ? (query.value() | json) : null }}</pre>

    <h3>Errors</h3>
    <pre>{{ query.error() ?? null | json }}</pre>

    <h3>Misc</h3>
    <ul>
      <li><b>status:</b> {{ query.status() }}</li>
      <li><b>networkStatus:</b> {{ query.networkStatus() }}</li>
      <li><b>partial:</b> {{ query.partial() }}</li>
    </ul>

    <div class="buttons">
      <button (click)="reload()">reload</button>
      <button (click)="refetch()">refetch</button>
    </div>

    <div class="buttons">
      <button (click)="startPolling(5000)">startPolling</button>
      <button (click)="stopPolling()">stopPolling</button>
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
export class QueryExampleComponent {
  protected readonly page = signal(1);
  protected readonly limit = signal(3);

  protected readonly query = queryResource({
    query: queryDocument,
    fetchPolicy: "no-cache",
    params: () => ({ page: this.page(), limit: this.limit() }),
  });

  protected reload(): void {
    this.query.reload();
  }

  protected refetch(): void {
    void this.query.refetch({ page: 2, limit: this.limit() });
  }

  protected setVariables(): void {
    this.page.set(1);
    this.limit.set(3);
  }

  protected updateVariables(): void {
    this.page.set(2);
  }

  protected startPolling(time: number): void {
    this.query.startPolling(time);
  }

  protected stopPolling(): void {
    this.query.stopPolling();
  }
}

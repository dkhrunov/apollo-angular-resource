import { Component, ChangeDetectionStrategy } from "@angular/core";
import { JsonPipe } from "@angular/common";
import { gql } from "apollo-angular";
import { lazyQueryResource, lazyMutationResource } from "./graphql";

type QueryRequest = { offset?: number; limit?: number };

type QueryResponse = {
  ships: {
    id: string;
    name: string;
    year_built: number;
  };
};

const queryDocument = gql<QueryResponse, QueryRequest>`
  query ExampleQuery($offset: Int, $limit: Int) {
    ships(offset: $offset, limit: $limit) {
      id
      name
      year_built
    }
  }
`;

@Component({
  selector: "query-example",
  imports: [JsonPipe],
  template: `
    <h1>UseQuery:</h1>
    <br />

    <h3>Загрузка:</h3>
    <ul>
      <li><b>isLoading:</b>{{ query.isLoading() }}</li>
    </ul>

    <h3>Данные:</h3>
    <pre>{{ query.value() ?? null | json }}</pre>
    <br />

    <h3>Ошибки:</h3>
    <pre>{{ query.error() ?? null | json }}</pre>

    <h3>Misc:</h3>
    <ul>
      <li><b>status:</b> {{ query.status() }}</li>
      <li><b>networkStatus:</b> {{ query.networkStatus() }}</li>
      <li><b>partial:</b> {{ query.partial() }}</li>
    </ul>

    <div class="buttons">
      <button (click)="load()">load</button>
      <button (click)="reload()">reload</button>
    </div>

    <div class="buttons">
      <button (click)="startPolling(1000)">startPolling</button>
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
  protected readonly query = lazyQueryResource(queryDocument, {
    fetchPolicy: "no-cache",
    variables: { offset: 0, limit: 3 },
  });

  // protected readonly loadResource = lazyResource(() =>
  //   queryResource(queryDocument, {
  //     variables: { offset: 0, limit: 3 },
  //   })
  // );

  protected load(): void {
    this.query.load({ offset: 0, limit: 3 });
  }

  protected reload(): void {
    this.query.reload({ offset: 9 });
  }

  protected setVariables(): void {
    this.query.variables.set({ offset: 0, limit: 3 });
  }

  protected updateVariables(): void {
    this.query.variables.update((x) => ({ ...x, offset: 3 }));
  }

  protected startPolling(time: number): void {
    this.query.startPolling(time);
  }

  protected stopPolling(): void {
    this.query.stopPolling();
  }
}

type MutationRequest = {
  objects: { id: string; name: string; rocket: string }[];
};

type MutationResponse = {
  affected_rows: number;
  returning: {
    id: string;
    name: string;
    rocket: string;
  };
};

const mutationDocument = gql<MutationResponse, MutationRequest>`
  mutation Insert_users($objects: [users_insert_input!]!) {
    insert_users(objects: $objects) {
      affected_rows
      returning {
        id
        name
        rocket
      }
    }
  }
`;

@Component({
  selector: "mutation-example",
  imports: [JsonPipe],
  template: `
    <h1>UseMutation:</h1>
    <br />

    <h3>Загрузка:</h3>
    <ul>
      <li><b>isLoading:</b>{{ mutation.isLoading() }}</li>
    </ul>

    <h3>Данные:</h3>
    <pre>{{ mutation.value() ?? null | json }}</pre>
    <br />

    <h3>Ошибки:</h3>
    <pre>{{ mutation.error() ?? null | json }}</pre>

    <h3>Misc:</h3>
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
  protected readonly mutation = lazyMutationResource(mutationDocument, {
    fetchPolicy: "no-cache",
    variables: {
      objects: [{ id: "abcd1", name: "test", rocket: "crew dragon" }],
    },
  });

  protected mutate(): void {
    this.mutation.mutate();
  }

  protected reload(): void {
    this.mutation.reload();
  }

  protected setVariables(): void {
    this.mutation.variables.set({
      objects: [{ id: "abcd2", name: "test2", rocket: "crew dragon" }],
    });
  }

  protected updateVariables(): void {
    this.mutation.variables.update((x) => {
      return {
        ...x,
        objects: [
          ...x.objects,
          { id: "99", name: "99", rocket: "crew dragon" },
        ],
      };
    });
  }
}

@Component({
  selector: "app-root",
  imports: [QueryExampleComponent, MutationExampleComponent],
  template: `
    <div class="flex-row">
      <query-example></query-example>
      <mutation-example></mutation-example>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: `
    :host {
      display: block;
      padding: 2rem 3rem;
    }

    .flex-row {
      display: flex;
      flex-direction: row;
      justify-content: space-between;
    }
  `,
})
export class AppComponent {}
